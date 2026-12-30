import { spawn } from 'child_process';

const TUNNEL_READY_TIMEOUT_MS = 30_000;

export interface DevTunnel {
    url: string;
    /** Stop the tunnel. Calling it more than once is fine. */
    close(): void;
}

/**
 * Open a Cloudflare quick tunnel to `127.0.0.1:{port}` with the given `cloudflared` binary.
 * `onExit` is called if `cloudflared` stops on its own once the tunnel is up.
 */
export function createDevTunnel(
    port: number,
    cloudflaredPath: string,
    onExit: (code: number | null) => void,
): Promise<DevTunnel> {
    return new Promise((resolve, reject) => {
        let url: string | undefined;
        let ready = false;
        let closing = false;
        let output = '';

        const cloudflared = spawn(
            cloudflaredPath,
            ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`],
            { stdio: ['ignore', 'ignore', 'pipe'] },
        );

        const close = () => {
            closing = true;
            if (cloudflared.exitCode === null) {
                cloudflared.kill('SIGTERM');
            }
        };

        const timeout = setTimeout(() => {
            close();
            reject(new Error(`cloudflared did not open a tunnel in time:\n${output.trim()}`));
        }, TUNNEL_READY_TIMEOUT_MS);

        cloudflared.stderr.on('data', (data: Buffer) => {
            const text = data.toString();
            if (!ready) {
                // Keep the output for the error message if the tunnel never comes up.
                output = (output + text).slice(-4000);
            }

            url ??= text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0];
            if (!ready && url && /Registered tunnel connection/.test(text)) {
                ready = true;
                clearTimeout(timeout);
                resolve({ url, close });
            }
        });

        cloudflared.on('error', (error) => {
            clearTimeout(timeout);
            reject(error);
        });

        cloudflared.on('exit', (code) => {
            clearTimeout(timeout);
            if (!ready) {
                reject(new Error(`cloudflared exited with code ${code}:\n${output.trim()}`));
            } else if (!closing) {
                onExit(code);
            }
        });
    });
}
