import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { createHash } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

import { getCloudflaredAsset, installCloudflared } from './cloudflared';

const BINARY = Buffer.from('#!/bin/sh\necho cloudflared\n');
const BINARY_SHA256 = createHash('sha256').update(BINARY).digest('hex');

let server: ReturnType<typeof Bun.serve>;
let dir: string;

beforeEach(async () => {
    server = Bun.serve({ port: 0, fetch: () => new Response(BINARY) });
    dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'cloudflared-test-'));
});

afterEach(async () => {
    server.stop(true);
    await fs.promises.rm(dir, { recursive: true, force: true });
});

describe('getCloudflaredAsset', () => {
    it('picks the native Apple Silicon build', () => {
        expect(getCloudflaredAsset('darwin', 'arm64')?.name).toBe('cloudflared-darwin-arm64.tgz');
    });

    it('has no asset for unsupported platforms', () => {
        expect(getCloudflaredAsset('freebsd', 'x64')).toBeUndefined();
        expect(getCloudflaredAsset('linux', 'mips')).toBeUndefined();
    });
});

describe('installCloudflared', () => {
    it('installs a download matching its digest as an executable', async () => {
        const destination = path.join(dir, 'bin', 'cloudflared');

        await installCloudflared({
            url: server.url.href,
            asset: { name: 'cloudflared-linux-amd64', sha256: BINARY_SHA256, archive: false },
            destination,
        });

        expect(await fs.promises.readFile(destination)).toEqual(BINARY);
        if (process.platform !== 'win32') {
            expect((await fs.promises.stat(destination)).mode & 0o111).not.toBe(0);
        }
    });

    it('refuses a download that does not match its digest and leaves nothing behind', async () => {
        const destination = path.join(dir, 'bin', 'cloudflared');

        await expect(
            installCloudflared({
                url: server.url.href,
                asset: { name: 'cloudflared-linux-amd64', sha256: '0'.repeat(64), archive: false },
                destination,
            }),
        ).rejects.toThrow('does not match its expected SHA-256');

        expect(await fs.promises.readdir(path.join(dir, 'bin'))).toEqual([]);
    });
});
