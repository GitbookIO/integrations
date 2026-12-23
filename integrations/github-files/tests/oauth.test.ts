import { afterEach, describe, expect, it, mock, spyOn } from 'bun:test';
import { createOAuthHandler } from '@gitbook/runtime';
import { getGithubOAuthConfiguration } from '../src/oauth';
import type { GithubRuntimeContext } from '../src/types';

const existingConfiguration = {
    oauth_credentials: { access_token: 'token-of-the-previous-oauth-app' },
    installations: [{ id: 1, account: 'first' }],
    selected_installations: ['1'],
};
const transactionId = 't'.repeat(43);

function createContext() {
    const updateInstallation = mock(async () => ({ data: {} }));
    const context = {
        environment: {
            integration: {
                name: 'github-files-test',
                urls: { publicEndpoint: 'https://example.com/github-files' },
            },
            installation: {
                id: 'test-installation',
                configuration: existingConfiguration,
            },
            secrets: { CLIENT_ID: 'test-client', CLIENT_SECRET: 'test-secret' },
        },
        api: {
            integrations: {
                consumeIntegrationOAuthTransaction: mock(async () => ({
                    data: { installation: 'test-installation', codeVerifier: 'test-code-verifier' },
                })),
                getIntegrationInstallationById: mock(async () => ({
                    data: { configuration: existingConfiguration },
                })),
                updateIntegrationInstallation: updateInstallation,
            },
        },
    } as unknown as GithubRuntimeContext;

    return { context, updateInstallation };
}

function callbackRequest(state = transactionId) {
    const url = new URL('https://example.com/github-files/oauth');
    url.searchParams.set('code', 'test-code');
    url.searchParams.set('state', state);
    return new Request(url);
}

afterEach(() => {
    mock.restore();
});

describe('GitHub Files OAuth callback', () => {
    for (const error of [
        'bad_verification_code',
        'incorrect_client_credentials',
        'redirect_uri_mismatch',
        'unverified_user_email',
    ]) {
        it(`preserves the existing connection when GitHub returns ${error} with HTTP 200`, async () => {
            spyOn(console, 'debug').mockImplementation(() => {});
            const fetch = spyOn(globalThis, 'fetch').mockResolvedValue(
                Response.json({ error, error_description: 'Test OAuth error' }),
            );
            const { context, updateInstallation } = createContext();
            const handler = createOAuthHandler(getGithubOAuthConfiguration(context));

            await expect(handler(callbackRequest(), context)).rejects.toThrow(
                'GitHub authorization did not return an access token',
            );

            expect(fetch).toHaveBeenCalledTimes(1);
            expect(updateInstallation).not.toHaveBeenCalled();
        });
    }

    for (const body of [
        null,
        {},
        { access_token: '' },
        { access_token: '   ' },
        { access_token: 123 },
        { error: 'bad_verification_code', access_token: 'unusable-test-token' },
    ]) {
        it(`does not save malformed credentials: ${JSON.stringify(body)}`, async () => {
            spyOn(console, 'debug').mockImplementation(() => {});
            spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(body));
            const { context, updateInstallation } = createContext();
            const handler = createOAuthHandler(getGithubOAuthConfiguration(context));

            await expect(handler(callbackRequest(), context)).rejects.toThrow(
                'GitHub authorization did not return an access token',
            );

            expect(updateInstallation).not.toHaveBeenCalled();
        });
    }

    /** Mock the token exchange, then the installations GitHub lists for the user. */
    function mockConnection(pages: { id: number; account: { login: string } }[][]) {
        spyOn(console, 'debug').mockImplementation(() => {});
        const fetch = spyOn(globalThis, 'fetch').mockResolvedValueOnce(
            Response.json({ access_token: 'user-token', refresh_token: 'refresh-token' }),
        );
        for (const installations of pages) {
            fetch.mockResolvedValueOnce(Response.json({ installations }));
        }
        return fetch;
    }

    async function connect() {
        const { context, updateInstallation } = createContext();
        const handler = createOAuthHandler(getGithubOAuthConfiguration(context), {
            replace: false,
        });
        const response = await handler(callbackRequest(), context);
        expect(response.status).toBe(200);
        expect(updateInstallation).toHaveBeenCalledTimes(1);
        const [, , update] = updateInstallation.mock.calls[0] as unknown as [
            string,
            string,
            object,
        ];
        // As sent to the API.
        return JSON.parse(JSON.stringify(update));
    }

    it('saves and selects the only installation, without any token', async () => {
        const fetch = mockConnection([[{ id: 2, account: { login: 'org' } }]]);

        expect(await connect()).toEqual({
            configuration: {
                installations: [{ id: 2, account: 'org' }],
                selected_installations: ['2'],
            },
            oauthTransaction: transactionId,
        });
        expect(fetch.mock.calls[0][1]?.body).toContain('code_verifier=test-code-verifier');
        expect(new Headers(fetch.mock.calls[1][1]?.headers).get('authorization')).toBe(
            'Bearer user-token',
        );
    });

    it('keeps the selection when the user can access several installations', async () => {
        mockConnection([
            [
                { id: 1, account: { login: 'first' } },
                { id: 2, account: { login: 'second' } },
            ],
        ]);

        expect((await connect()).configuration).toEqual({
            installations: [
                { id: 1, account: 'first' },
                { id: 2, account: 'second' },
            ],
            selected_installations: ['1'],
        });
    });

    it('lists every page of installations', async () => {
        const page = Array.from({ length: 100 }, (_, id) => ({ id, account: { login: `${id}` } }));
        mockConnection([page, [{ id: 100, account: { login: '100' } }]]);
        expect((await connect()).configuration.installations).toHaveLength(101);
    });

    it('does not change the connection when installations cannot be listed', async () => {
        spyOn(console, 'debug').mockImplementation(() => {});
        spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(Response.json({ access_token: 'user-token' }))
            .mockResolvedValueOnce(new Response(null, { status: 503 }));
        const { context, updateInstallation } = createContext();
        const handler = createOAuthHandler(getGithubOAuthConfiguration(context));

        await expect(handler(callbackRequest(), context)).rejects.toThrow('HTTP 503');
        expect(updateInstallation).not.toHaveBeenCalled();
    });

    it('also preserves the existing connection for a failed legacy callback', async () => {
        spyOn(console, 'debug').mockImplementation(() => {});
        spyOn(globalThis, 'fetch').mockResolvedValue(
            Response.json({ error: 'bad_verification_code' }),
        );
        const { context, updateInstallation } = createContext();
        const handler = createOAuthHandler(getGithubOAuthConfiguration(context));

        await expect(
            handler(
                callbackRequest(JSON.stringify({ installationId: 'test-installation' })),
                context,
            ),
        ).rejects.toThrow('GitHub authorization did not return an access token');

        expect(updateInstallation).not.toHaveBeenCalled();
        expect(context.api.integrations.consumeIntegrationOAuthTransaction).not.toHaveBeenCalled();
    });
});
