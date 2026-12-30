import chokidar from 'chokidar';
import getPort from 'get-port';
import { Log, LogLevel, Miniflare, MiniflareOptions } from 'miniflare';
import ora from 'ora';
import * as path from 'path';

import { buildScriptFromManifest } from './build';
import { ensureCloudflared } from './cloudflared';
import { confirmDevSession, DevSessionExpiry, formatDevSessionExpiry } from './devConsent';
import { generateDevSessionKey } from './devSessionEncryption';
import { startDevSessionProxy } from './devSessionProxy';
import { resolveFile } from './manifest';
import { getAPIClient } from './remote';
import { createDevTunnel } from './tunnel';

/**
 * Get the global miniflare options for an integration.
 */
export function getMiniflareOptions(scriptPath: string): MiniflareOptions {
    return {
        scriptPath,
        modules: true,
        modulesRoot: path.dirname(scriptPath),
        compatibilityDate: '2025-05-25',
        compatibilityFlags: ['nodejs_compat'],
    };
}

/**
 * Start the integrations dev server.
 *
 * GitBook reaches it through a tunnel: a Cloudflare quick tunnel, or one the developer brings
 * with `tunnelUrl`. Requests and responses are encrypted with this session's key: a local proxy
 * decrypts the requests GitBook encrypted with it, rejects any other, and encrypts the responses. The dev server reloads the integration script when it changes.
 */
export async function startIntegrationsDevServer(
    manifestSpecPath: string,
    options: {
        all?: boolean;
        yes?: boolean;
        tunnelUrl?: string;
        port?: number;
        /** Expiry passed with `--expiry`; the developer is asked for one if not set. */
        expiry?: DevSessionExpiry;
    } = {},
) {
    const { all = false, yes = false, tunnelUrl: customTunnelUrl, port } = options;
    const spinner = ora({ color: 'blue' });

    spinner.start('Building integration script...');
    const { path: scriptPath, manifest } = await buildScriptFromManifest(manifestSpecPath, {
        mode: 'development',
    });
    spinner.succeed(`Integration built`);

    const session = await confirmDevSession({
        integrationName: manifest.name,
        all,
        tunnelUrl: customTunnelUrl,
        yes,
        expiry: options.expiry,
    });
    if (!session) {
        spinner.info('Development session cancelled.');
        return;
    }
    const { expiry } = session;

    // Fail on missing credentials before downloading anything or opening a tunnel.
    const api = await getAPIClient(true);

    const cloudflaredPath = customTunnelUrl
        ? undefined
        : await ensureCloudflared({
              onDownload: () => spinner.start('Downloading cloudflared...'),
          });

    /**
     * Everything this session starts registers how to stop it. On exit, however the process
     * is asked to stop, the session expires, or starting fails halfway, they run in reverse
     * order. If they never run (e.g. SIGKILL), GitBook still stops routing events to this
     * machine once the session expires.
     */
    const cleanups: Array<() => unknown> = [];
    let exiting = false;
    const exit = async (exitCode: number) => {
        if (exiting) {
            return;
        }
        exiting = true;
        spinner.start('Stopping the development session...');
        for (const cleanup of cleanups.reverse()) {
            await Promise.resolve()
                .then(cleanup)
                .catch(() => {});
        }
        spinner.succeed('Development session stopped');
        process.exit(exitCode);
    };
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
        process.once(signal, () => void exit(0));
    }

    try {
        spinner.start('Starting dev server...');
        const miniflareOptions: MiniflareOptions = {
            ...getMiniflareOptions(scriptPath),
            host: '127.0.0.1',
            port: await getPort(),
            verbose: true,
            log: new Log(LogLevel.DEBUG, {
                prefix: manifest.name,
            }),
        };
        const mf = new Miniflare(miniflareOptions);
        cleanups.push(() => mf.dispose());
        await mf.ready;

        const sessionKey = generateDevSessionKey();
        const proxy = await startDevSessionProxy({
            sessionKey,
            targetPort: miniflareOptions.port!,
            port,
        });
        cleanups.push(() => proxy.close());
        spinner.succeed(`Dev server listening on 127.0.0.1:${proxy.port}`);

        let tunnelUrl = customTunnelUrl;
        if (cloudflaredPath) {
            spinner.start('Opening Cloudflare tunnel...');
            const tunnel = await createDevTunnel(proxy.port, cloudflaredPath, (code) => {
                spinner.fail(`cloudflared stopped unexpectedly (exit code ${code}).`);
                void exit(1);
            });
            cleanups.push(() => tunnel.close());
            tunnelUrl = tunnel.url;
            spinner.succeed(`Tunnel open at ${tunnel.url}`);
        } else {
            spinner.info(`Using ${tunnelUrl}: route it to 127.0.0.1:${proxy.port}`);
        }

        spinner.start(`Enabling development mode for ${manifest.name}...`);
        cleanups.push(() => api.integrations.disableIntegrationDevelopmentMode(manifest.name));
        await api.integrations.setIntegrationDevelopmentMode(manifest.name, {
            tunnelUrl: tunnelUrl!,
            all,
            // Accepted by the API since GitbookIO/gitbook-x#29442; drop the cast once
            // @gitbook/api includes them.
            sessionKey,
            ...(expiry === null ? {} : { expiresIn: expiry }),
        } as Parameters<typeof api.integrations.setIntegrationDevelopmentMode>[1]);

        if (expiry === null) {
            spinner.succeed('Development mode enabled with no expiry');
        } else {
            const endsAt = new Date(Date.now() + expiry * 1000);
            spinner.succeed(
                `Development mode enabled until ${endsAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            );
            const timeout = setTimeout(() => {
                spinner.info(
                    `The development session ended after ${formatDevSessionExpiry(expiry).toLowerCase()}. Run gitbook integration dev again to start a new one.`,
                );
                void exit(0);
            }, expiry * 1000);
            cleanups.push(() => clearTimeout(timeout));
        }

        /**
         * Watch the directory of the script file for changes. When a change is detected,
         * rebuild the script and miniflare will automatically reload it in the dev server.
         */
        const watcher = chokidar
            .watch(path.dirname(resolveFile(manifestSpecPath, manifest.script)), {
                ignoreInitial: true,
            })
            .on('all', async () => {
                const p1 = performance.now();
                spinner.start('🛠  Detected changes, rebuilding...');
                try {
                    await buildScriptFromManifest(manifestSpecPath, { mode: 'development' });
                    await mf.setOptions(miniflareOptions);
                    spinner.succeed(
                        `📦 Rebuilt in ${((performance.now() - p1) / 1000).toFixed(2)}s`,
                    );
                } catch (error) {
                    spinner.fail((error as Error).message);
                }
            });
        cleanups.push(() => watcher.close());

        spinner.info(
            all
                ? `Integration events from all installations of ${manifest.name} are sent to this machine.`
                : 'Integration events from your organization are sent to this machine.',
        );
        spinner.info(`Use the integration in the GitBook application and see the logs here.`);
        spinner.info(`The integration will be updated when code changes.`);
        spinner.info(`Press Ctrl/CMD+C to exit.`);
    } catch (error) {
        spinner.fail((error as Error).message);
        await exit(1);
    }
}
