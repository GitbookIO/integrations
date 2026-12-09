import { afterEach, expect, it, mock } from 'bun:test';

import { ExposableError, IntegrationError } from '@gitbook/runtime';

import { fetchOktaCustomAuthServer } from '../src/custom-auth-server';

const ORIGINAL_FETCH = globalThis.fetch;

afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
});

it('uses the default authorization server when no ID is entered', async () => {
    const fetchMock = mock(async (_url: URL) =>
        Response.json({
            authorization_endpoint: 'https://example.okta.com/oauth2/default/v1/authorize',
            token_endpoint: 'https://example.okta.com/oauth2/default/v1/token',
        }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    expect(await fetchOktaCustomAuthServer('example.okta.com', ' ')).toEqual({
        id: 'default',
        authorization_endpoint: 'https://example.okta.com/oauth2/default/v1/authorize',
        token_endpoint: 'https://example.okta.com/oauth2/default/v1/token',
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
        'https://example.okta.com/oauth2/default/.well-known/openid-configuration',
    );
});

// A 401 or 403 code would be shown as a broken connection instead of this message.
it.each([401, 403])(
    'explains that Okta HTTP %s means custom authorization servers are unavailable',
    async (status) => {
        mockFetchStatus(status);

        const error = await fetchOktaCustomAuthServer('example.okta.com', 'default').catch(
            (error) => error,
        );
        expect(error).toBeInstanceOf(ExposableError);
        expect(error).not.toBeInstanceOf(IntegrationError);
        expect(error).toMatchObject({
            code: 400,
            message: expect.stringContaining('API Access Management'),
        });
    },
);

it('names the authorization server ID Okta does not know', async () => {
    mockFetchStatus(404);

    await expect(fetchOktaCustomAuthServer('example.okta.com', 'aus123')).rejects.toThrow(
        'No custom authorization server with the ID "aus123"',
    );
});

it('keeps Okta HTTP 503 unexpected', async () => {
    mockFetchStatus(503);

    const error = await fetchOktaCustomAuthServer('example.okta.com', 'default').catch(
        (error) => error,
    );
    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(ExposableError);
});

function mockFetchStatus(status: number) {
    globalThis.fetch = mock(async () => new Response(null, { status })) as unknown as typeof fetch;
}
