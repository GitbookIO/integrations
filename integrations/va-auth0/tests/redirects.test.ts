import { afterEach, beforeEach, describe, expect, it, setSystemTime } from 'bun:test';
import { jwtVerify } from 'jose';

import integration from '../src';

const endpoint = 'https://integrations.example.test/site';
const callbackURL = endpoint + '/visitor-auth/response';
const root = 'https://docs.example.test/guide/share-key/';
const secret = 'test-site-signing-secret';
const mode = Object.getOwnPropertyDescriptor(globalThis, 'MODE');

function startServer() {
    const data = {
        published: undefined as string | undefined,
        site: 'site_1',
        lookup: undefined as string | undefined,
        redirects: new Map<string, { target: 'application' | 'content'; redirect: string }>(),
        revoked: false,
        exchanges: 0,
    };
    const server = Bun.serve({
        hostname: '127.0.0.1',
        port: 0,
        async fetch(request) {
            const url = new URL(request.url);
            switch (request.method + ' ' + url.pathname) {
                case 'GET /v1/orgs/org/sites/site_1':
                    return Response.json({ urls: { published: data.published } });
                case 'POST /v1/urls/published': {
                    const { url: location } = (await request.json()) as { url: string };
                    data.lookup = location;
                    const redirect = data.redirects.get(location);
                    if (redirect) {
                        return Response.json(redirect);
                    }
                    if (data.revoked) {
                        return Response.json(
                            { error: { message: 'Inactive link' } },
                            { status: 401 },
                        );
                    }
                    return Response.json({
                        site: data.site,
                        organization: 'org',
                        canonicalUrl: root,
                        siteBasePath: '/guide/share-key/',
                        shareKey: 'share-key',
                    });
                }
                case 'POST /oauth/token/': {
                    data.exchanges++;
                    const form = await request.formData();
                    if (
                        form.get('code') !== 'test-code' ||
                        form.get('redirect_uri') !== callbackURL
                    ) {
                        return new Response(null, { status: 400 });
                    }
                    return Response.json({ access_token: 'access', expires_in: 3600 });
                }
                case 'GET /userinfo/':
                    if (request.headers.get('authorization') !== 'Bearer access') {
                        return new Response(null, { status: 401 });
                    }
                    return Response.json({ staff: true });
                default:
                    return new Response(null, { status: 404 });
            }
        },
    });
    return { server, data };
}

let fixture: ReturnType<typeof startServer>;

beforeEach(() => {
    Object.assign(globalThis, { MODE: 'production' });
    fixture = startServer();
});

afterEach(async () => {
    if (mode) Object.defineProperty(globalThis, 'MODE', mode);
    else Reflect.deleteProperty(globalThis, 'MODE');
    setSystemTime();
    await fixture.server.stop(true);
});

async function run(event: object, config = {}) {
    const form = new FormData();
    form.set(
        'environment',
        JSON.stringify({
            apiEndpoint: fixture.server.url.origin,
            apiTokens: { installation: 'token' },
            integration: { name: 'va-auth0', version: '1' },
            installation: { target: { organization: 'org' } },
            signingSecrets: { siteInstallation: secret },
            siteInstallation: {
                site: 'site_1',
                urls: { publicEndpoint: endpoint },
                configuration: {
                    client_id: 'client',
                    client_secret: 'secret',
                    issuer_base_url: fixture.server.url.origin,
                    enrich_session: true,
                    ...config,
                },
            },
        }),
    );
    form.set('event', JSON.stringify(event));
    return integration.fetch(
        new Request('https://integration.example.test/v1', { method: 'POST', body: form }),
        {},
        {
            waitUntil() {},
            passThroughOnException() {},
            exports: {},
            props: {},
            abort(reason) {
                throw reason;
            },
        },
    );
}

function logout(location: string, config = {}) {
    return run({ type: 'fetch_visitor_authentication', location, action: 'logout' }, config);
}

function callback(state: string) {
    return run({
        type: 'fetch',
        request: {
            method: 'GET',
            headers: {},
            url: callbackURL + '?code=test-code&state=' + encodeURIComponent(state),
        },
    });
}

function redirect(response: Response) {
    expect(response.status).toBe(302);
    return new URL(response.headers.get('location') ?? '');
}

async function login(location: string) {
    const url = redirect(await run({ type: 'fetch_visitor_authentication', location }));
    expect(url.origin + url.pathname).toBe(fixture.server.url.origin + '/authorize');
    expect(url.searchParams.get('redirect_uri')).toBe(callbackURL);
    expect(url.searchParams.get('scope')).toBe('openid');
    const state = url.searchParams.get('state');
    if (!state) throw new Error('Missing Auth0 state');
    return state;
}

describe('Auth0 login', () => {
    it.each(['', 'staff?q=1'])(
        'returns a signed staff session to the shared site at /%s',
        async (path) => {
            const destination = root + path;
            const state = await login(destination);
            const url = redirect(await callback(state));
            expect(fixture.data.lookup).toBe(destination.split('?')[0]);
            expect(url.searchParams.getAll('jwt_token')).toHaveLength(1);
            const token = url.searchParams.get('jwt_token');
            if (!token) throw new Error('Missing visitor token');
            const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
                algorithms: ['HS256'],
            });
            expect(payload.staff).toBe(true);
            url.searchParams.delete('jwt_token');
            expect(url.href).toBe(destination);
        },
    );

    it('keeps the share key out of readable OAuth state', async () => {
        expect(await login(root)).not.toContain('share-key');
    });

    it('keeps the page and query on a public site', async () => {
        fixture.data.published = 'https://docs.example.test/guide';
        const url = redirect(await callback(await login('/page?q=1')));
        expect(url.searchParams.get('jwt_token')).toBeTruthy();
        url.searchParams.delete('jwt_token');
        expect(url.href).toBe('https://docs.example.test/guide/page?q=1');
    });

    it.each([
        ['another site', root, 'site_other'],
        ['an untrusted origin', 'https://other.example.test/guide/share-key/', 'site_1'],
        ['a sibling path', 'https://docs.example.test/guide/share-key-other', 'site_1'],
    ])('rejects a resolution for %s', async (_, location, id) => {
        fixture.data.site = id;
        const response = await callback(await login(location));
        expect(response.status).toBe(400);
        expect(response.headers.has('location')).toBe(false);
        expect(fixture.data.lookup).toBe(location);
        expect(fixture.data.exchanges).toBe(0);
    });

    it.each(['', root, 'share:bad'])('rejects missing or untrusted state "%s"', async (state) => {
        expect((await callback(state)).status).toBe(400);
    });

    it('returns to a shared page whose URL has a canonical redirect', async () => {
        const destination = root + 'default-section/page?q=1';
        fixture.data.redirects.set(root + 'default-section/page', {
            target: 'content',
            redirect: root + 'page',
        });
        const url = redirect(await callback(await login(destination)));
        expect(fixture.data.lookup).toBe(root + 'page');
        expect(url.searchParams.getAll('jwt_token')).toHaveLength(1);
        url.searchParams.delete('jwt_token');
        expect(url.href).toBe(destination);
    });

    it.each([
        ['another origin', 'content', 'https://other.example.test/guide/share-key/page'],
        ['the GitBook app', 'application', root + 'page'],
        ['another redirect', 'content', root + 'moved'],
    ] as const)('rejects a shared page redirecting to %s', async (_, target, destination) => {
        fixture.data.redirects.set(root + 'start', { target, redirect: destination });
        fixture.data.redirects.set(root + 'moved', { target: 'content', redirect: root + 'page' });
        const response = await callback(await login(root + 'start'));
        expect(response.status).toBe(400);
        expect(fixture.data.exchanges).toBe(0);
    });

    it.each([
        ['belonging to another site', { site: 'site_other' }],
        ['that was revoked', { revoked: true }],
    ])('rejects a canonical redirect to a link %s', async (_, state) => {
        Object.assign(fixture.data, state);
        fixture.data.redirects.set(root + 'start', { target: 'content', redirect: root + 'page' });
        const response = await callback(await login(root + 'start'));
        expect(fixture.data.lookup).toBe(root + 'page');
        expect(response.status).toBe(400);
        expect(fixture.data.exchanges).toBe(0);
    });

    it('rejects state older than 30 minutes', async () => {
        const state = await login(root);
        setSystemTime(Date.now() + 31 * 60 * 1000);
        expect((await callback(state)).status).toBe(400);
        expect(fixture.data.exchanges).toBe(0);
    });

    it('rejects altered state', async () => {
        const state = await login(root);
        expect((await callback(state + 'xx')).status).toBe(400);
    });

    it('rejects a link revoked during sign-in before exchanging the code', async () => {
        const state = await login(root);
        fixture.data.revoked = true;
        const response = await callback(state);
        expect(response.status).toBe(400);
        expect(fixture.data.exchanges).toBe(0);
    });
});

describe('Auth0 logout', () => {
    it('returns to the shared root without an upstream logout URL', async () => {
        expect(redirect(await logout(root)).href).toBe(root);
    });

    it('omits the logout return URL for a link belonging to another site', async () => {
        fixture.data.site = 'site_other';
        const logout_url = 'https://auth.example.test/v2/logout';
        const target = redirect(
            await logout(root, { logout_url, redirect_to_site_on_logout: true }),
        );
        expect(target.href).toBe(logout_url);
    });

    it('returns to the public site root', async () => {
        fixture.data.published = 'https://docs.example.test/guide';
        expect(redirect(await logout('/')).href).toBe(fixture.data.published);
    });

    it.each([false, true])('respects redirect_to_site_on_logout=%s', async (enabled) => {
        const logout_url = 'https://auth.example.test/v2/logout';
        const target = redirect(
            await logout(root, { logout_url, redirect_to_site_on_logout: enabled }),
        );
        expect(target.origin + target.pathname).toBe(logout_url);
        expect(Object.fromEntries(target.searchParams)).toStrictEqual(
            enabled ? { client_id: 'client', returnTo: root } : {},
        );
    });
});
