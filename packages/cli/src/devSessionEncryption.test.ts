import { describe, expect, it } from 'bun:test';

import {
    decryptDevSessionRequest,
    decryptDevSessionResponse,
    DevSessionEncryptionError,
    encryptDevSessionRequest,
    encryptDevSessionResponse,
    generateDevSessionKey,
} from './devSessionEncryption';

/**
 * Test vectors shared with GitBook (GitbookIO/gitbook-x,
 * packages/backend-integrations/src/devSessionEncryption.unit.test.ts), so that both sides agree
 * on the format byte for byte.
 */
const KEY = 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8';
const REQUEST_NONCE = new Uint8Array(12).fill(1);
const RESPONSE_NONCE = new Uint8Array(12).fill(2);
const REQUEST = {
    timestamp: 1797600000000,
    method: 'POST',
    headers: { 'content-type': 'multipart/form-data; boundary=x', 'x-gitbook-proxy': 'false' },
    body: new Uint8Array(Buffer.from('hello')),
};
const REQUEST_ENVELOPE =
    'AQEBAQEBAQEBAQEBAXfD5bcTpxwPuTEUbHkKIvrxX7jiprUm7MPrN9ytOdITwbMWJ4nyeAl6criMZoeiUuOAKWkrjfI7xw0GXahM/7pkG23M/FWsT98fLSNEn0zGndP0vwGgL0jAJLrNmBlw//6/UfTP0OiVg9rY4jUhUnpCMuSWv38fAI0EmfBKN1U17p/5CF5uM9KVFI6/F69FvZeT2PolC/26aM6Z';
const RESPONSE = {
    status: 302,
    headers: [
        ['location', 'https://example.com/'],
        ['set-cookie', 'a=1'],
        ['set-cookie', 'b=2'],
    ] as Array<[string, string]>,
    body: new Uint8Array(Buffer.from('{"ok":true}')),
};
const RESPONSE_ENVELOPE =
    'AQICAgICAgICAgICApsoGdPC+0IvqvHXixFD6SMuxY0E8TUclDAt8zksMGuuv5u5FnZZnfr1SOrFnog9ol32aeUnxKgIafwp3XA2TAnwmHEeWl5y8oXSZq4pHCbEnIu+lf/p5cVE2NWCwOZHwij6Lv0KWkgzgPYM8odbPIkvQLXwZ08iCfRSUbADE3lI3B48ncYpHg==';

const base64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');
const fromBase64 = (value: string) => new Uint8Array(Buffer.from(value, 'base64'));

describe('test vectors', () => {
    it('decrypts a request from GitBook', () => {
        const { request, nonce } = decryptDevSessionRequest(KEY, fromBase64(REQUEST_ENVELOPE));
        expect(request).toEqual(REQUEST);
        expect(nonce).toEqual(REQUEST_NONCE);
    });

    it('encrypts a response for GitBook', () => {
        expect(
            base64(encryptDevSessionResponse(KEY, REQUEST_NONCE, RESPONSE, RESPONSE_NONCE)),
        ).toBe(RESPONSE_ENVELOPE);
    });

    it('matches the request and response GitBook produces and expects', () => {
        expect(base64(encryptDevSessionRequest(KEY, REQUEST, REQUEST_NONCE).envelope)).toBe(
            REQUEST_ENVELOPE,
        );
        expect(
            decryptDevSessionResponse(KEY, REQUEST_NONCE, fromBase64(RESPONSE_ENVELOPE)),
        ).toEqual(RESPONSE);
    });
});

describe('rejects', () => {
    it('another key', () => {
        expect(() =>
            decryptDevSessionRequest(generateDevSessionKey(), fromBase64(REQUEST_ENVELOPE)),
        ).toThrow(DevSessionEncryptionError);
    });

    it('any altered byte', () => {
        const envelope = fromBase64(REQUEST_ENVELOPE);
        for (const index of [0, 5, 20, envelope.length - 1]) {
            const altered = new Uint8Array(envelope);
            altered[index] = altered[index]! ^ 1;
            expect(() => decryptDevSessionRequest(KEY, altered)).toThrow(DevSessionEncryptionError);
        }
    });

    it('a response envelope passed off as a request', () => {
        expect(() => decryptDevSessionRequest(KEY, fromBase64(RESPONSE_ENVELOPE))).toThrow(
            DevSessionEncryptionError,
        );
    });
});

describe('generateDevSessionKey', () => {
    it('generates 32 random bytes in unpadded base64url', () => {
        const key = generateDevSessionKey();
        expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/);
        expect(Buffer.from(key, 'base64url')).toHaveLength(32);
        expect(generateDevSessionKey()).not.toBe(key);
    });
});
