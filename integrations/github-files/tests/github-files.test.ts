import { afterEach, describe, it, expect, mock } from 'bun:test';

import jwt from '@tsndr/cloudflare-worker-jwt';
import { generateKeyPairSync } from 'node:crypto';

import { IntegrationError } from '@gitbook/runtime';
import { getGithubContent, splitGithubUrl } from '../src/github';
import { embedBlock } from '../src/index';
import type { GithubInstallationConfiguration, GithubRuntimeContext } from '../src/types';

const ORIGINAL_FETCH = globalThis.fetch;
const FILE_URL = 'https://github.com/org/repo/blob/main/file.md';
const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const CONNECTED: GithubInstallationConfiguration = {
    installations: [
        { id: 1, account: 'other' },
        { id: 2, account: 'Org' },
        { id: 3, account: 'unselected' },
    ],
    selected_installations: ['1', '2'],
};

function createContext(configuration: object = CONNECTED) {
    return {
        environment: {
            installation: { configuration },
            secrets: { CLIENT_ID: 'client-id', PRIVATE_KEY: privateKey },
        },
    } as unknown as GithubRuntimeContext;
}

/** Mock GitHub: token requests get `tokenResponses` in order, file requests get `file`. */
function mockGithub(tokenResponses: Response[], file = new Response(null, { status: 404 })) {
    const tokenRequests: { installation: string; body: unknown; appToken: string }[] = [];
    const fileRequests: { url: string; authorization: string | null }[] = [];
    globalThis.fetch = mock(async (url: string, init: RequestInit) => {
        const authorization = new Headers(init.headers).get('authorization');
        const installation = url.match(/\/app\/installations\/(\d+)\/access_tokens$/)?.[1];
        if (installation) {
            tokenRequests.push({
                installation,
                body: JSON.parse(init.body as string),
                appToken: authorization!.replace('Bearer ', ''),
            });
            return tokenResponses.shift()!;
        }
        fileRequests.push({ url, authorization });
        return file;
    }) as unknown as typeof fetch;
    return { tokenRequests, fileRequests };
}

const token = (value = 'installation-token') => Response.json({ token: value }, { status: 201 });

afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
});

describe('GitHub access tokens', () => {
    it('reads a file with a read-only token limited to its repository', async () => {
        const { tokenRequests, fileRequests } = mockGithub(
            [token()],
            Response.json({ content: btoa('one\ntwo\nthree') }),
        );

        expect(await getGithubContent(`${FILE_URL}#L2-L3`, createContext())).toEqual({
            content: 'two\nthree',
            fileName: 'file.md',
        });

        expect(tokenRequests).toHaveLength(1);
        expect(tokenRequests[0]).toMatchObject({
            installation: '2',
            body: { repositories: ['repo'], permissions: { contents: 'read' } },
        });
        const verified = await jwt.verify(tokenRequests[0].appToken, publicKey, {
            algorithm: 'RS256',
        });
        expect(verified?.payload).toMatchObject({ iss: 'client-id' });
        expect(fileRequests).toEqual([
            {
                url: 'https://api.github.com/repos/org/repo/contents/file.md?ref=main',
                authorization: 'Bearer installation-token',
            },
        ]);
    });

    it('decodes the file as UTF-8', async () => {
        const text = 'Café – 東京 🚀';
        mockGithub(
            [token()],
            Response.json({ content: Buffer.from(text, 'utf8').toString('base64') }),
        );

        expect((await getGithubContent(FILE_URL, createContext()))?.content).toBe(text);
    });

    it('does not read the file when the repository is not selected on GitHub', async () => {
        const { tokenRequests, fileRequests } = mockGithub([new Response(null, { status: 422 })]);

        expect(await getGithubContent(FILE_URL, createContext())).toEqual({
            content: false,
            fileName: 'file.md',
        });
        expect(tokenRequests).toHaveLength(1);
        expect(fileRequests).toEqual([]);
    });

    it.each(['unselected', 'unknown'])(
        'does not call GitHub for the %s account',
        async (account) => {
            const { tokenRequests, fileRequests } = mockGithub([]);

            expect(
                await getGithubContent(
                    `https://github.com/${account}/repo/blob/main/file.md`,
                    createContext(),
                ),
            ).toEqual({ content: false, fileName: 'file.md' });
            expect([...tokenRequests, ...fileRequests]).toEqual([]);
        },
    );

    it('requires connecting when only a token of the previous OAuth app is saved', async () => {
        const { tokenRequests, fileRequests } = mockGithub([]);
        await expect(
            getGithubContent(
                FILE_URL,
                createContext({ oauth_credentials: { access_token: 'old-token' } }),
            ),
        ).rejects.toMatchObject({ reason: 'authentication_required' });
        expect([...tokenRequests, ...fileRequests]).toEqual([]);
    });

    it('requires selecting an account', async () => {
        await expect(
            getGithubContent(FILE_URL, createContext({ installations: CONNECTED.installations })),
        ).rejects.toMatchObject({ reason: 'configuration_required' });
    });

    it.each([403, 404])('requires reconnecting when token creation answers %s', async (status) => {
        mockGithub([new Response(null, { status })]);
        await expect(getGithubContent(FILE_URL, createContext())).rejects.toMatchObject({
            reason: 'authentication_required',
        });
    });

    it('does not blame the connection when the app credentials are rejected', async () => {
        mockGithub([new Response(null, { status: 401 })]);
        const error = await getGithubContent(FILE_URL, createContext()).catch((error) => error);
        expect(error).toBeInstanceOf(Error);
        expect(error).not.toBeInstanceOf(IntegrationError);
    });
});

describe('GitHub content failures', () => {
    it.each([403, 404])('retains the existing unavailable-file fallback for %s', async (status) => {
        mockGithub([token()], new Response(null, { status }));
        expect(await getGithubContent(FILE_URL, createContext())).toEqual({
            content: false,
            fileName: 'file.md',
        });
    });

    it.each([
        [403, { 'x-ratelimit-remaining': '0' }],
        [403, { 'retry-after': '60' }],
        [429, {}],
        [503, {}],
    ])(
        'fails without blaming the connection for HTTP %s with headers %j',
        async (status, headers) => {
            mockGithub(
                [token()],
                new Response(null, { status, headers: headers as Record<string, string> }),
            );
            const error = await getGithubContent(FILE_URL, createContext()).catch((error) => error);
            expect(error).toBeInstanceOf(Error);
            expect(error).not.toBeInstanceOf(IntegrationError);
        },
    );
});

describe('GitHub file block', () => {
    async function renderBlock(file: Response, visible = true) {
        mockGithub([token()], file);
        const context = createContext();
        Object.assign(context.environment, { integration: { urls: {} } });
        const response = await embedBlock.render(
            {
                componentId: 'github-code-block',
                props: { url: FILE_URL, visible },
                context: {},
            } as unknown as Parameters<typeof embedBlock.render>[0],
            context,
        );
        return JSON.stringify(await (response as Response).json());
    }

    it.each([true, false])(
        "explains when GitBook can't access the file, with title visibility %s",
        async (visible) => {
            const output = await renderBlock(new Response(null, { status: 404 }), visible);
            expect(output).toContain("GitBook can't access this file");
            expect(output).toContain(`"title":"${FILE_URL}"`);
        },
    );

    it.each(['code', ''])('shows no message for a readable file containing %j', async (content) => {
        expect(await renderBlock(Response.json({ content: btoa(content) }))).not.toContain(
            "GitBook can't access this file",
        );
    });
});

describe('splitGithubUrl', () => {
    describe('valid GitHub URLs', () => {
        it('should split a basic GitHub URL', () => {
            const url = 'https://github.com/gitbookio/gitbook/blob/master/README.md';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'gitbookio',
                repoName: 'gitbook',
                fileName: 'README.md',
                ref: 'master',
                lines: [],
            });
        });

        it('should split GitHub URL with line range', () => {
            const url = 'https://github.com/gitbookio/gitbook/blob/master/README.md#L1-L2';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'gitbookio',
                repoName: 'gitbook',
                fileName: 'README.md',
                ref: 'master',
                lines: [1, 2],
            });
        });

        it('should split GitHub URL with single line', () => {
            const url = 'https://github.com/gitbookio/gitbook/blob/master/README.md#L1';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'gitbookio',
                repoName: 'gitbook',
                fileName: 'README.md',
                ref: 'master',
                lines: [1, 1],
            });
        });

        it('should handle repo names with dots', () => {
            const url = 'https://github.com/vercel/next.js/blob/canary/package.json';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'vercel',
                repoName: 'next.js',
                fileName: 'package.json',
                ref: 'canary',
                lines: [],
            });
        });

        it('should handle repo names with hyphens and underscores', () => {
            const url = 'https://github.com/vercel/next-learn/blob/main/package.json';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'vercel',
                repoName: 'next-learn',
                fileName: 'package.json',
                ref: 'main',
                lines: [],
            });
        });

        it('should handle nested file paths', () => {
            const url = 'https://github.com/facebook/react/blob/main/src/index.js';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'facebook',
                repoName: 'react',
                fileName: 'src/index.js',
                ref: 'main',
                lines: [],
            });
        });

        it('should handle deeply nested file paths', () => {
            const url =
                'https://github.com/microsoft/vscode/blob/main/src/vs/workbench/contrib/terminal/browser/terminal.ts';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'microsoft',
                repoName: 'vscode',
                fileName: 'src/vs/workbench/contrib/terminal/browser/terminal.ts',
                ref: 'main',
                lines: [],
            });
        });

        it('should handle URLs with query parameters', () => {
            const url = 'https://github.com/gitbookio/gitbook/blob/master/README.md?query=test';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'gitbookio',
                repoName: 'gitbook',
                fileName: 'README.md',
                ref: 'master',
                lines: [],
            });
        });

        it('should handle URLs with both query parameters and line numbers', () => {
            const url =
                'https://github.com/gitbookio/gitbook/blob/master/README.md?query=test#L5-L10';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'gitbookio',
                repoName: 'gitbook',
                fileName: 'README.md',
                ref: 'master',
                lines: [5, 10],
            });
        });

        it('should handle HTTP URLs', () => {
            const url = 'http://github.com/gitbookio/gitbook/blob/master/README.md';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'gitbookio',
                repoName: 'gitbook',
                fileName: 'README.md',
                ref: 'master',
                lines: [],
            });
        });

        it('should handle organization names with hyphens', () => {
            const url = 'https://github.com/microsoft-docs/azure-docs/blob/main/README.md';
            const result = splitGithubUrl(url);
            expect(result).toEqual({
                orgName: 'microsoft-docs',
                repoName: 'azure-docs',
                fileName: 'README.md',
                ref: 'main',
                lines: [],
            });
        });
    });

    describe('invalid GitHub URLs', () => {
        it('should return undefined for non-GitHub URLs', () => {
            const url = 'https://gitlab.com/gitbookio/gitbook/blob/master/README.md';
            const result = splitGithubUrl(url);
            expect(result).toBeUndefined();
        });

        it('should return undefined for malformed GitHub URLs', () => {
            const url = 'https://github.com/gitbookio/gitbook/README.md';
            const result = splitGithubUrl(url);
            expect(result).toBeUndefined();
        });

        it('should return undefined for GitHub URLs without blob', () => {
            const url = 'https://github.com/gitbookio/gitbook/tree/master/README.md';
            const result = splitGithubUrl(url);
            expect(result).toBeUndefined();
        });

        it('should return undefined for empty string', () => {
            const result = splitGithubUrl('');
            expect(result).toBeUndefined();
        });

        it('should return undefined for malformed URLs', () => {
            const testCases = [
                'not-a-url',
                'http://',
                'https://',
                'ftp://example.com',
                'mailto:test@example.com',
                'javascript:alert("test")',
                '://github.com/test/repo',
                'github.com/test/repo', // missing protocol
            ];

            for (const url of testCases) {
                const result = splitGithubUrl(url);
                expect(result).toBeUndefined();
            }
        });
    });
});
