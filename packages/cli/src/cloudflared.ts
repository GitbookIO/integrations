import { execFile } from 'child_process';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { promisify } from 'util';

/**
 * Version of `cloudflared` used for the `dev` tunnel. Each asset is checked against the SHA-256
 * digest GitHub publishes for it, so bumping the version means updating the digests too:
 * `gh api repos/cloudflare/cloudflared/releases/tags/<version> -q '.assets[] | "\(.name) \(.digest)"'`
 */
export const CLOUDFLARED_VERSION = '2026.12.2';

export interface CloudflaredAsset {
    /** Name of the release asset to download. */
    name: string;
    /** Expected SHA-256 of the downloaded asset (the archive, on macOS). */
    sha256: string;
    /** Whether the asset is a `.tgz` archive containing the binary. */
    archive: boolean;
}

const ASSETS: Partial<Record<NodeJS.Platform, Partial<Record<string, CloudflaredAsset>>>> = {
    darwin: {
        arm64: {
            name: 'cloudflared-darwin-arm64.tgz',
            sha256: '9a01239dc2fbdb1af4b7ea7230db612069ae2e6a2ca4466ee70e18b04b7156e3',
            archive: true,
        },
        x64: {
            name: 'cloudflared-darwin-amd64.tgz',
            sha256: 'f64432dc7b116f78f70853900cc2bb2fd8bc2d9b38acd704b23dcdce2cacfa97',
            archive: true,
        },
    },
    linux: {
        arm64: {
            name: 'cloudflared-linux-arm64',
            sha256: '4dcab96c353485a9b7f3919c2762f2875560553469460c821a696b6f16e2d947',
            archive: false,
        },
        arm: {
            name: 'cloudflared-linux-arm',
            sha256: 'e175a36a85d351d0eb2078bd1f7b7b1ce65330644ab85ce30849244f4eb60010',
            archive: false,
        },
        x64: {
            name: 'cloudflared-linux-amd64',
            sha256: '758796d8fdea3c095a6899865e50a7a80b99d12d63a6e0e881ac14dcb1da51c2',
            archive: false,
        },
        ia32: {
            name: 'cloudflared-linux-386',
            sha256: 'ebd67ce26bd6853563b4c1d54ab08f9a48dae125a5de07fd3274c9e1dccc85a2',
            archive: false,
        },
    },
    win32: {
        x64: {
            name: 'cloudflared-windows-amd64.exe',
            sha256: '6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264',
            archive: false,
        },
        ia32: {
            name: 'cloudflared-windows-386.exe',
            sha256: '017709a6d7e6bebb1e6691a0e856002a78ba1431531a31495ce85a04c69305b1',
            archive: false,
        },
    },
};

/**
 * The release asset for a platform and architecture, if `cloudflared` publishes one.
 */
export function getCloudflaredAsset(
    platform: NodeJS.Platform = process.platform,
    arch: string = process.arch,
): CloudflaredAsset | undefined {
    return ASSETS[platform]?.[arch];
}

/**
 * Where the pinned `cloudflared` binary lives. The version is part of the file name, so a CLI
 * that pins a newer version downloads it instead of reusing an older binary.
 */
export function getCloudflaredPath(platform: NodeJS.Platform = process.platform): string {
    return path.join(
        getDataDirectory(platform),
        'bin',
        `cloudflared-${CLOUDFLARED_VERSION}${platform === 'win32' ? '.exe' : ''}`,
    );
}

/**
 * Return the path to the pinned `cloudflared` binary, downloading it first if it isn't there.
 */
export async function ensureCloudflared(options: { onDownload?: () => void } = {}) {
    const binaryPath = getCloudflaredPath();
    if (await isExecutable(binaryPath)) {
        return binaryPath;
    }

    const asset = getCloudflaredAsset();
    if (!asset) {
        throw new Error(
            `cloudflared is not available for ${process.platform}/${process.arch}. Use --tunnel-url to bring your own tunnel.`,
        );
    }

    options.onDownload?.();
    await installCloudflared({
        url: `https://github.com/cloudflare/cloudflared/releases/download/${CLOUDFLARED_VERSION}/${asset.name}`,
        asset,
        destination: binaryPath,
    });
    return binaryPath;
}

/**
 * Download a `cloudflared` asset, check its digest and move the binary into place.
 * Everything happens in a temporary directory next to the destination: an interrupted or
 * tampered download never leaves a binary at the destination.
 */
export async function installCloudflared(input: {
    url: string;
    asset: CloudflaredAsset;
    destination: string;
}) {
    const { url, asset, destination } = input;
    await fs.promises.mkdir(path.dirname(destination), { recursive: true });
    const workDir = await fs.promises.mkdtemp(path.join(path.dirname(destination), '.download-'));

    try {
        const downloaded = path.join(workDir, asset.name);
        const sha256 = await download(url, downloaded);
        if (sha256 !== asset.sha256) {
            throw new Error(
                `Downloaded ${asset.name} does not match its expected SHA-256 (got ${sha256}). Not installing it.`,
            );
        }

        let binary = downloaded;
        if (asset.archive) {
            await promisify(execFile)('tar', ['-xzf', downloaded, '-C', workDir]);
            binary = path.join(workDir, 'cloudflared');
        }

        await fs.promises.chmod(binary, 0o755);
        await fs.promises.rename(binary, destination);
    } finally {
        await fs.promises.rm(workDir, { recursive: true, force: true });
    }
}

/**
 * Download a URL to a file and return the SHA-256 of what was written.
 */
async function download(url: string, to: string): Promise<string> {
    const response = await fetch(url, { redirect: 'follow' });
    if (!response.ok || !response.body) {
        throw new Error(`Failed to download ${url}: ${response.status} ${response.statusText}`);
    }

    const hash = createHash('sha256');
    const body = Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0]);
    body.on('data', (chunk: Buffer) => hash.update(chunk));
    await pipeline(body, fs.createWriteStream(to));
    return hash.digest('hex');
}

async function isExecutable(filePath: string) {
    try {
        await fs.promises.access(
            filePath,
            process.platform === 'win32' ? fs.constants.F_OK : fs.constants.X_OK,
        );
        return true;
    } catch {
        return false;
    }
}

function getDataDirectory(platform: NodeJS.Platform) {
    if (platform === 'darwin') {
        return path.join(os.homedir(), 'Library', 'Application Support', 'gitbook');
    }
    if (platform === 'win32') {
        return path.join(
            process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
            'gitbook',
        );
    }
    return path.join(
        process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'),
        'gitbook',
    );
}
