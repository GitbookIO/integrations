import { afterEach, expect, it } from 'bun:test';
import integration from '../src';
Object.assign(globalThis, { MODE: 'production' });

const endpoint = 'https://integrations.example.test/site';
const root = 'https://docs.example.test/guide/share-key';
const original = globalThis.fetch;
afterEach(() => {
    globalThis.fetch = original;
});

function setup(published?: string, site = 'site_1') {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = new URL(input instanceof Request ? input.url : input);
        switch (url.pathname) {
            case '/v1/orgs/org/sites/site_1':
                return Response.json({ urls: { published } });
            case '/v1/urls/published':
                return Response.json({
                    site,
                    organization: 'org',
                    canonicalUrl: root,
                    siteBasePath: '/guide/share-key/',
                    shareKey: 'share-key',
                });
            case '/oauth/token/':
                return Response.json({ access_token: 'access', expires_in: 3600 });
            case '/userinfo/':
                return Response.json({ staff: true });
            default:
                throw new Error(url.pathname);
        }
    }) as typeof fetch;
}

async function run(event: object, config = {}) {
    const form = new FormData();
    form.set(
        'environment',
        JSON.stringify({
            apiEndpoint: 'https://api.example.test',
            apiTokens: { installation: 'token' },
            integration: { name: 'va-auth0', version: '1' },
            installation: { target: { organization: 'org' } },
            signingSecrets: { siteInstallation: 'test-secret' },
            siteInstallation: {
                site: 'site_1',
                urls: { publicEndpoint: endpoint },
                configuration: {
                    client_id: 'client',
                    client_secret: 'secret',
                    issuer_base_url: 'https://auth.example.test',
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
        { waitUntil() {}, passThroughOnException() {} } as unknown as Parameters<
            typeof integration.fetch
        >[2],
    );
}

function start(location: string, action?: string, config = {}) {
    return run({ type: 'fetch_visitor_authentication', location, action }, config);
}

function callback(state: string) {
    return run({
        type: 'fetch',
        request: {
            method: 'GET',
            headers: {},
            url: endpoint + '/visitor-auth/response?code=test&state=' + encodeURIComponent(state),
        },
    });
}

async function login(location: string) {
    const redirect = await start(location);
    return new URL(redirect.headers.get('location')!).searchParams.get('state')!;
}

it('returns staff claims to the original shared page', async () => {
    setup();
    const state = await login(root + '/staff?q=1');
    const response = await callback(state);
    expect(response.status, await response.clone().text()).toBe(302);
    const url = new URL(response.headers.get('location')!);
    const token = url.searchParams.get('jwt_token')!;
    expect(JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).staff).toBe(true);
    url.searchParams.delete('jwt_token');
    expect(url.href).toBe(root + '/staff?q=1');
    expect(state).not.toContain('share-key');
});

it('returns to the shared site on logout', async () => {
    setup();
    expect((await start(root, 'logout')).headers.get('location')).toBe(root);
});

it('uses the shared root for the configured Auth0 logout returnTo only when enabled', async () => {
    setup();
    const logout_url = 'https://auth.example.test/v2/logout';
    for (const enabled of [false, true]) {
        const response = await start(root, 'logout', {
            logout_url,
            redirect_to_site_on_logout: enabled,
        });
        const target = new URL(response.headers.get('location')!);
        expect(target.origin + target.pathname).toBe(logout_url);
        expect(target.searchParams.get('returnTo')).toBe(enabled ? root : null);
    }
});

it('preserves public-site login and logout', async () => {
    setup('https://docs.example.test/guide');
    const response = await callback(await login('/page?q=1'));
    const target = new URL(response.headers.get('location')!);
    expect(target.searchParams.has('jwt_token')).toBe(true);
    target.searchParams.delete('jwt_token');
    expect(target.href).toBe('https://docs.example.test/guide/page?q=1');
    expect((await start('/', 'logout')).headers.get('location')).toBe(
        'https://docs.example.test/guide',
    );
});

it('refuses another site, an untrusted origin or a different base path', async () => {
    setup(undefined, 'site_other');
    expect((await callback(await login(root))).status).toBe(400);
    setup();
    for (const location of [
        'https://other.example.test/guide/share-key',
        'https://docs.example.test/guide/share-key-other',
    ]) {
        const response = await callback(await login(location));
        expect(response.status).toBe(400);
        expect(response.headers.has('location')).toBe(false);
    }
});

it('rejects altered, absent and unencrypted share destinations', async () => {
    setup();
    const state = await login(root);
    for (const value of [state + 'xx', '', root, 'share:bad']) {
        expect((await callback(value)).status).toBe(400);
    }
});

it('rejects a revoked link before exchanging the authorization code', async () => {
    const state = await login(root);
    globalThis.fetch = (async (input: RequestInfo | URL) => {
        const url = new URL(input instanceof Request ? input.url : input);
        if (url.pathname !== '/v1/urls/published') throw new Error('Unexpected token exchange');
        return Response.json({ error: { message: 'Inactive link' } }, { status: 401 });
    }) as typeof fetch;
    expect((await callback(state)).status).toBe(400);
});
