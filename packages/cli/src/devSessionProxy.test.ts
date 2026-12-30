import { afterEach, describe, expect, it } from 'bun:test';
import * as http from 'http';
import type { AddressInfo } from 'net';

import {
    decryptDevSessionResponse,
    DEV_SESSION_CONTENT_TYPE,
    encryptDevSessionRequest,
    generateDevSessionKey,
} from './devSessionEncryption';
import {
    DEV_SESSION_MAX_CLOCK_SKEW_MS,
    startDevSessionProxy,
    type DevSessionProxy,
} from './devSessionProxy';

const KEY = generateDevSessionKey();

let upstream: http.Server | undefined;
let proxy: DevSessionProxy | undefined;
let upstreamRequests: Array<{ headers: http.IncomingHttpHeaders; body: string }> = [];

afterEach(async () => {
    await proxy?.close();
    await new Promise((resolve) => upstream?.close(resolve));
    upstreamRequests = [];
});

/** Start a dev server stand-in that echoes the request body, and the proxy in front of it. */
async function start() {
    upstream = http.createServer(async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
            chunks.push(chunk);
        }
        const body = Buffer.concat(chunks).toString();
        upstreamRequests.push({ headers: req.headers, body });
        res.setHeader('set-cookie', ['a=1', 'b=2']);
        res.writeHead(201, { 'content-type': 'text/plain' }).end(`echo: ${body}`);
    });
    await new Promise<void>((resolve) => upstream!.listen(0, '127.0.0.1', resolve));
    proxy = await startDevSessionProxy({
        sessionKey: KEY,
        targetPort: (upstream.address() as AddressInfo).port,
    });
    return `http://127.0.0.1:${proxy.port}/`;
}

function encrypt(body: string, options: { key?: string; timestamp?: number } = {}) {
    return encryptDevSessionRequest(options.key ?? KEY, {
        timestamp: options.timestamp ?? Date.now(),
        method: 'POST',
        headers: { 'content-type': 'multipart/form-data; boundary=x', 'x-gitbook-proxy': 'false' },
        body: new Uint8Array(Buffer.from(body)),
    });
}

function send(url: string, envelope: Uint8Array, contentType = DEV_SESSION_CONTENT_TYPE) {
    return fetch(url, {
        method: 'POST',
        headers: { 'content-type': contentType },
        body: Buffer.from(envelope),
    });
}

describe('startDevSessionProxy', () => {
    it('forwards a decrypted request and returns the encrypted response', async () => {
        const url = await start();
        const { envelope, nonce } = encrypt('event');

        const response = await send(url, envelope);

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe(DEV_SESSION_CONTENT_TYPE);
        const encrypted = new Uint8Array(await response.arrayBuffer());
        expect(Buffer.from(encrypted).includes('echo')).toBe(false);

        const decrypted = decryptDevSessionResponse(KEY, nonce, encrypted);
        expect(decrypted.status).toBe(201);
        expect(Buffer.from(decrypted.body).toString()).toBe('echo: event');
        expect(decrypted.headers).toContainEqual(['set-cookie', 'a=1']);
        expect(decrypted.headers).toContainEqual(['set-cookie', 'b=2']);
        expect(decrypted.headers.map(([name]) => name.toLowerCase())).not.toContain(
            'content-length',
        );

        expect(upstreamRequests).toEqual([
            {
                headers: expect.objectContaining({
                    'content-type': 'multipart/form-data; boundary=x',
                    'x-gitbook-proxy': 'false',
                }),
                body: 'event',
            },
        ]);
    });

    it.each([
        ['a plain request', () => new Uint8Array(Buffer.from('event')), 'text/plain'],
        [
            'a request encrypted with another key',
            () => encrypt('event', { key: generateDevSessionKey() }).envelope,
            DEV_SESSION_CONTENT_TYPE,
        ],
        [
            'a request from too long ago',
            () =>
                encrypt('event', { timestamp: Date.now() - DEV_SESSION_MAX_CLOCK_SKEW_MS - 1000 })
                    .envelope,
            DEV_SESSION_CONTENT_TYPE,
        ],
    ])('rejects %s before it reaches the dev server', async (_label, envelope, contentType) => {
        const url = await start();

        const response = await send(url, envelope(), contentType);

        expect(response.status).toBe(401);
        expect(upstreamRequests).toHaveLength(0);
    });

    it('rejects a request sent again', async () => {
        const url = await start();
        const { envelope } = encrypt('event');

        expect((await send(url, envelope)).status).toBe(200);
        expect((await send(url, envelope)).status).toBe(401);
        expect(upstreamRequests).toHaveLength(1);
    });
});
