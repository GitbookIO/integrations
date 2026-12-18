import * as http from 'http';
import type { AddressInfo } from 'net';

import {
    decryptDevSessionRequest,
    DEV_SESSION_CONTENT_TYPE,
    DevSessionEncryptionError,
    encryptDevSessionResponse,
} from './devSessionEncryption';

/**
 * How far a request's timestamp may be from this machine's clock. Requests outside this window
 * are rejected, and nonces are remembered for as long, so a request captured on the way can't be
 * sent again.
 */
export const DEV_SESSION_MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

/** Headers that describe the transport of a response rather than its content. */
const HOP_BY_HOP_HEADERS = new Set([
    'connection',
    'content-length',
    'keep-alive',
    'transfer-encoding',
]);

export interface DevSessionProxy {
    port: number;
    close(): Promise<void>;
}

/**
 * Start a proxy on 127.0.0.1 between the tunnel and the local dev server. It forwards only the
 * requests GitBook encrypted with the session key, decrypted, and encrypts the dev server's
 * responses, so the tunnel can neither read the traffic nor be used to call the integration by
 * anyone else.
 */
export async function startDevSessionProxy(input: {
    sessionKey: string;
    targetPort: number;
    port?: number;
    now?: () => number;
}): Promise<DevSessionProxy> {
    const { sessionKey, targetPort, port = 0, now = Date.now } = input;
    /** Nonces of the requests accepted within the clock skew window, with their timestamps. */
    const seenNonces = new Map<string, number>();

    const reject = (res: http.ServerResponse, status: number, message: string) => {
        res.writeHead(status, { 'content-type': 'text/plain' }).end(message);
    };

    const server = http.createServer(async (req, res) => {
        if (req.method !== 'POST' || req.headers['content-type'] !== DEV_SESSION_CONTENT_TYPE) {
            reject(res, 401, 'Not an encrypted request of this development session');
            return;
        }

        let decrypted: ReturnType<typeof decryptDevSessionRequest>;
        try {
            decrypted = decryptDevSessionRequest(sessionKey, await readBody(req));
        } catch (error) {
            if (error instanceof DevSessionEncryptionError) {
                reject(res, 401, 'Not an encrypted request of this development session');
                return;
            }
            reject(res, 400, 'Could not read the request');
            return;
        }

        const { request, nonce } = decrypted;
        const current = now();
        for (const [seen, timestamp] of seenNonces) {
            if (Math.abs(current - timestamp) > DEV_SESSION_MAX_CLOCK_SKEW_MS) {
                seenNonces.delete(seen);
            }
        }
        const nonceKey = Buffer.from(nonce).toString('base64');
        if (
            Math.abs(current - request.timestamp) > DEV_SESSION_MAX_CLOCK_SKEW_MS ||
            seenNonces.has(nonceKey)
        ) {
            reject(res, 401, 'Expired or replayed request');
            return;
        }
        seenNonces.set(nonceKey, request.timestamp);

        let response: Awaited<ReturnType<typeof forward>>;
        try {
            response = await forward(targetPort, req.url ?? '/', request);
        } catch {
            reject(res, 502, 'The local dev server is not reachable');
            return;
        }

        res.writeHead(200, { 'content-type': DEV_SESSION_CONTENT_TYPE }).end(
            encryptDevSessionResponse(sessionKey, nonce, response),
        );
    });

    await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, '127.0.0.1', () => resolve());
    });

    return {
        port: (server.address() as AddressInfo).port,
        close: () =>
            new Promise((resolve) => {
                server.closeAllConnections();
                server.close(() => resolve());
            }),
    };
}

/**
 * Send a decrypted request to the local dev server and read its whole response.
 */
function forward(
    targetPort: number,
    path: string,
    request: { method: string; headers: Record<string, string>; body: Uint8Array },
): Promise<{ status: number; headers: Array<[string, string]>; body: Uint8Array }> {
    return new Promise((resolve, reject) => {
        const upstream = http.request(
            {
                host: '127.0.0.1',
                port: targetPort,
                method: request.method,
                path,
                headers: { ...request.headers, 'content-length': String(request.body.length) },
            },
            (upstreamRes) => {
                readBody(upstreamRes).then((body) => {
                    const headers: Array<[string, string]> = [];
                    const raw = upstreamRes.rawHeaders;
                    for (let index = 0; index < raw.length; index += 2) {
                        if (!HOP_BY_HOP_HEADERS.has(raw[index]!.toLowerCase())) {
                            headers.push([raw[index]!, raw[index + 1]!]);
                        }
                    }
                    resolve({ status: upstreamRes.statusCode ?? 502, headers, body });
                }, reject);
            },
        );
        upstream.on('error', reject);
        upstream.end(request.body);
    });
}

async function readBody(stream: AsyncIterable<Buffer>): Promise<Uint8Array> {
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
        chunks.push(chunk);
    }
    return new Uint8Array(Buffer.concat(chunks));
}
