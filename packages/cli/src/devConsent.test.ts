import { describe, expect, it, mock } from 'bun:test';

import { confirmDevSession, getDevConsentMessage } from './devConsent';

const BASE = { integrationName: 'my-integration', all: false, print: () => {} };

describe('getDevConsentMessage', () => {
    it('says a Cloudflare tunnel is opened and events from the organization are routed', () => {
        expect(getDevConsentMessage(BASE)).toBe(
            [
                'gitbook integration dev will:',
                '  • Open a Cloudflare tunnel to this machine',
                '  • Route integration events from your organization to it',
            ].join('\n'),
        );
    });

    it('names every installation with --all and the tunnel brought with --tunnel-url', () => {
        const message = getDevConsentMessage({
            ...BASE,
            all: true,
            tunnelUrl: 'https://dev.example.com/',
        });
        expect(message).toContain('Route traffic from https://dev.example.com/ to this machine');
        expect(message).toContain('from all installations of my-integration');
        expect(message).not.toContain('Cloudflare');
    });
});

describe('confirmDevSession', () => {
    it('starts without asking with --yes', async () => {
        const ask = mock(async () => false);
        expect(await confirmDevSession({ ...BASE, yes: true, interactive: false, ask })).toBe(true);
        expect(ask).not.toHaveBeenCalled();
    });

    it('refuses to start in a non-interactive environment without --yes', async () => {
        const ask = mock(async () => true);
        await expect(
            confirmDevSession({ ...BASE, yes: false, interactive: false, ask }),
        ).rejects.toThrow('Pass --yes to confirm');
        expect(ask).not.toHaveBeenCalled();
    });

    it('starts only if the developer confirms', async () => {
        expect(
            await confirmDevSession({
                ...BASE,
                yes: false,
                interactive: true,
                ask: async () => true,
            }),
        ).toBe(true);
        expect(
            await confirmDevSession({
                ...BASE,
                yes: false,
                interactive: true,
                ask: async () => false,
            }),
        ).toBe(false);
    });

    it('asks a distinct question when routing every installation', async () => {
        const ask = mock(async (_message: string) => true);
        await confirmDevSession({ ...BASE, all: true, yes: false, interactive: true, ask });
        expect(ask).toHaveBeenCalledWith('Continue for all installations?');
    });
});
