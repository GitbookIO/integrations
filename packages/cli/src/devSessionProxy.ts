import { createHash, randomBytes, timingSafeEqual } from 'crypto';
import * as http from 'http';
import type { AddressInfo } from 'net';

/**
 * Header GitBook sends with every request to the tunnel of a development session.
 * The API spec defines it as `IntegrationDevSessionTokenHeader` (GitbookIO/gitbook-x#29442):
 * import `INTEGRATION_DEV_SESSION_TOKEN_HEADER` from `@gitbook/api` once it is bumped, along
 * with removing the `sessionToken` cast in `dev.ts`. Keep it lowercased: Node lowercases the
 * names of incoming headers.
 */
export const DEV_SESSION_TOKEN_HEADER = 'x-gitbook-dev-session-token';

/**
 * Generate the secret of a development session.
 */
export function generateDevSessionToken(): string {
    return randomBytes(32).toString('base64url');
}

export interface DevSessionProxy {
    port: number;
    close(): Promise<void>;
}

/**
 * Start a proxy on 127.0.0.1 that forwards to the local dev server only the requests carrying
 * the session token, so the public tunnel can't be used to call the integration by anyone else.
 */
export async function startDevSessionProxy(input: {
    sessionToken: string;
    targetPort: number;
    port?: number;
}): Promise<DevSessionProxy> {
    const { sessionToken, targetPort, port = 0 } = input;
    const expected = digest(sessionToken);

    const server = http.createServer((req, res) => {
        const received = req.headers[DEV_SESSION_TOKEN_HEADER];
        if (typeof received !== 'string' || !timingSafeEqual(digest(received), expected)) {
            res.writeHead(401, { 'content-type': 'text/plain' }).end(
                'Missing or invalid development session token',
            );
            return;
        }

        const headers = { ...req.headers };
        delete headers[DEV_SESSION_TOKEN_HEADER];

        const upstream = http.request(
            {
                host: '127.0.0.1',
                port: targetPort,
                method: req.method,
                path: req.url,
                headers,
            },
            (upstreamRes) => {
                res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
                upstreamRes.pipe(res);
            },
        );
        upstream.on('error', () => {
            if (!res.headersSent) {
                res.writeHead(502, { 'content-type': 'text/plain' });
            }
            res.end('The local dev server is not reachable');
        });
        req.pipe(upstream);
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
 * Compare digests rather than the raw values, so that the comparison is constant-time
 * whatever the length of the received token.
 */
function digest(value: string) {
    return createHash('sha256').update(value).digest();
}
