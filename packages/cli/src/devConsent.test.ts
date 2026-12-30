import { describe, expect, it, mock } from 'bun:test';

import {
    confirmDevSession,
    formatDevSessionExpiry,
    getDevConsentMessage,
    parseDevSessionExpiry,
} from './devConsent';

const BASE = { integrationName: 'my-integration', all: false, print: () => {} };

describe('getDevConsentMessage', () => {
    it('says a public tunnel is opened, events are routed, and other requests are rejected', () => {
        expect(getDevConsentMessage(BASE)).toBe(
            [
                'gitbook integration dev will:',
                '  • Open a public Cloudflare tunnel to this machine',
                '  • Route integration events from your organization to it',
                '',
                "GitBook encrypts every event with a key only this session holds, so Cloudflare can't read it.",
                "The local dev server behind this tunnel rejects any request it can't decrypt.",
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
        expect(message).toContain("so your tunnel provider can't read it");
    });
});

describe('confirmDevSession', () => {
    const neverAsked = () => mock(async (): Promise<number | null | undefined> => 900);

    it('starts without asking with --yes, for 1 hour unless --expiry is passed', async () => {
        const ask = mock(async () => false);
        const askExpiry = neverAsked();
        expect(
            await confirmDevSession({ ...BASE, yes: true, interactive: false, ask, askExpiry }),
        ).toEqual({ expiry: 3600 });
        expect(
            await confirmDevSession({ ...BASE, yes: true, expiry: null, interactive: false, ask }),
        ).toEqual({ expiry: null });
        expect(ask).not.toHaveBeenCalled();
        expect(askExpiry).not.toHaveBeenCalled();
    });

    it('refuses to start in a non-interactive environment without --yes', async () => {
        const ask = mock(async () => true);
        await expect(
            confirmDevSession({ ...BASE, yes: false, interactive: false, ask }),
        ).rejects.toThrow('Pass --yes to confirm');
        expect(ask).not.toHaveBeenCalled();
    });

    it('asks for the expiry, then starts only if the developer confirms', async () => {
        expect(
            await confirmDevSession({
                ...BASE,
                yes: false,
                interactive: true,
                askExpiry: async () => null,
                ask: async () => true,
            }),
        ).toEqual({ expiry: null });
        expect(
            await confirmDevSession({
                ...BASE,
                yes: false,
                interactive: true,
                askExpiry: async () => 900,
                ask: async () => false,
            }),
        ).toBeUndefined();
    });

    it('cancels when the expiry prompt is aborted', async () => {
        const ask = mock(async () => true);
        expect(
            await confirmDevSession({
                ...BASE,
                yes: false,
                interactive: true,
                askExpiry: async () => undefined,
                ask,
            }),
        ).toBeUndefined();
        expect(ask).not.toHaveBeenCalled();
    });

    it('does not ask for the expiry when --expiry is passed', async () => {
        const askExpiry = neverAsked();
        expect(
            await confirmDevSession({
                ...BASE,
                yes: false,
                expiry: 900,
                interactive: true,
                askExpiry,
                ask: async () => true,
            }),
        ).toEqual({ expiry: 900 });
        expect(askExpiry).not.toHaveBeenCalled();
    });

    it('asks a distinct question when routing every installation', async () => {
        const ask = mock(async (_message: string) => true);
        await confirmDevSession({
            ...BASE,
            all: true,
            yes: false,
            interactive: true,
            askExpiry: async () => 3600,
            ask,
        });
        expect(ask).toHaveBeenCalledWith('Continue for all installations?');
    });
});

describe('parseDevSessionExpiry', () => {
    it('parses minutes, hours and never', () => {
        expect(parseDevSessionExpiry('15m')).toBe(900);
        expect(parseDevSessionExpiry('1h')).toBe(3600);
        expect(parseDevSessionExpiry('24h')).toBe(86400);
        expect(parseDevSessionExpiry('never')).toBeNull();
    });

    it.each(['0m', '25h', '1441m', '1d', '1.5h', 'forever', ''])('rejects %p', (value) => {
        expect(() => parseDevSessionExpiry(value)).toThrow('Must be a duration');
    });
});

describe('formatDevSessionExpiry', () => {
    it('describes the choices', () => {
        expect(formatDevSessionExpiry(900)).toBe('15 minutes');
        expect(formatDevSessionExpiry(3600)).toBe('1 hour');
        expect(formatDevSessionExpiry(7200)).toBe('2 hours');
        expect(formatDevSessionExpiry(null)).toBe('No expiry');
    });
});
