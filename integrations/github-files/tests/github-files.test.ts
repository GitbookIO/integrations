import { afterEach, describe, it, expect, mock } from 'bun:test';

import type { RuntimeContext } from '@gitbook/runtime';
import { getGithubContent, splitGithubUrl } from '../src/github';

const ORIGINAL_FETCH = globalThis.fetch;
const CONTEXT = {
    environment: {
        // Installations connected before the integration became public-only still hold a token.
        installation: { configuration: { oauth_credentials: { access_token: 'user-token' } } },
        secrets: { CLIENT_ID: 'client-id', CLIENT_SECRET: 'client-secret' },
    },
} as unknown as RuntimeContext;

afterEach(() => {
    globalThis.fetch = ORIGINAL_FETCH;
});

describe('GitHub content access', () => {
    it('authenticates as the app and ignores a saved user token', async () => {
        const fetchMock = mock(async (_url: string, _init: RequestInit) =>
            Response.json({ content: btoa('one\ntwo\nthree') }),
        );
        globalThis.fetch = fetchMock as unknown as typeof fetch;

        expect(
            await getGithubContent('https://github.com/org/repo/blob/main/file.md#L2-L3', CONTEXT),
        ).toEqual({ content: 'two\nthree', fileName: 'file.md' });

        expect(fetchMock).toHaveBeenCalledTimes(1);
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('https://api.github.com/repos/org/repo/contents/file.md?ref=main');
        expect(new Headers(init.headers).get('authorization')).toBe(
            `Basic ${btoa('client-id:client-secret')}`,
        );
    });
});

describe('GitHub content failures', () => {
    it.each([403, 404])('retains the existing unavailable-file fallback for %s', async (status) => {
        globalThis.fetch = mock(
            async () => new Response(null, { status }),
        ) as unknown as typeof fetch;
        expect(
            await getGithubContent('https://github.com/org/repo/blob/main/file.md', CONTEXT),
        ).toEqual({ content: false, fileName: 'file.md' });
    });

    it.each([
        [401, {}],
        [403, { 'x-ratelimit-remaining': '0' }],
        [403, { 'retry-after': '60' }],
        [429, {}],
        [503, {}],
    ])('fails the render for HTTP %s with headers %j', async (status, headers) => {
        globalThis.fetch = mock(
            async () => new Response(null, { status, headers: headers as Record<string, string> }),
        ) as unknown as typeof fetch;

        await expect(
            getGithubContent('https://github.com/org/repo/blob/main/file.md', CONTEXT),
        ).rejects.toThrow(`: ${status}`);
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
