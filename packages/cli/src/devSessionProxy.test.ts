import { afterEach, describe, expect, it } from 'bun:test';
import * as http from 'http';
import type { AddressInfo } from 'net';

import {
    DEV_SESSION_TOKEN_HEADER,
    generateDevSessionToken,
    startDevSessionProxy,
    type DevSessionProxy,
} from './devSessionProxy';

const TOKEN = generateDevSessionToken();

let upstream: http.Server | undefined;
let proxy: DevSessionProxy | undefined;
let upstreamRequests: http.IncomingHttpHeaders[] = [];

afterEach(async () => {
    await proxy?.close();
    await new Promise((resolve) => upstream?.close(resolve));
    upstreamRequests = [];
});

/** Start a dev server stand-in that echoes the request body, and the proxy in front of it. */
async function start() {
    upstream = http.createServer((req, res) => {
        upstreamRequests.push(req.headers);
        req.pipe(res);
    });
    await new Promise<void>((resolve) => upstream!.listen(0, '127.0.0.1', resolve));
    proxy = await startDevSessionProxy({
        sessionToken: TOKEN,
        targetPort: (upstream.address() as AddressInfo).port,
    });
    return `http://127.0.0.1:${proxy.port}/`;
}

describe('startDevSessionProxy', () => {
    it('forwards requests carrying the session token, without the token', async () => {
        const url = await start();

        const response = await fetch(url, {
            method: 'POST',
            headers: { [DEV_SESSION_TOKEN_HEADER]: TOKEN },
            body: 'event',
        });

        expect(response.status).toBe(200);
        expect(await response.text()).toBe('event');
        expect(upstreamRequests).toHaveLength(1);
        expect(upstreamRequests[0]![DEV_SESSION_TOKEN_HEADER]).toBeUndefined();
    });

    it.each([
        ['no token', {}],
        ['another token', { [DEV_SESSION_TOKEN_HEADER]: generateDevSessionToken() }],
        ['a prefix of the token', { [DEV_SESSION_TOKEN_HEADER]: TOKEN.slice(0, 10) }],
    ])('rejects requests with %s before they reach the dev server', async (_label, headers) => {
        const url = await start();

        const response = await fetch(url, { method: 'POST', headers, body: 'event' });

        expect(response.status).toBe(401);
        expect(upstreamRequests).toHaveLength(0);
    });
});
