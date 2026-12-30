import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * Encryption of the traffic between GitBook and the dev server, through the tunnel.
 *
 * The CLI registers a random 256-bit session key with GitBook. GitBook encrypts every request it
 * sends to the tunnel with it, and the dev server encrypts its response, both with AES-256-GCM,
 * so the tunnel provider (Cloudflare terminates TLS) sees neither the event, the installation's
 * secrets nor the response, and cannot forge or alter either. The format is described in the API
 * reference of `setIntegrationDevelopmentMode` and implemented the same way in GitBook
 * (GitbookIO/gitbook-x, `packages/backend-integrations/src/devSessionEncryption.ts`); the tests
 * of both share test vectors.
 *
 * Envelope: version (1 byte, 1) ‖ nonce (12 random bytes) ‖ ciphertext ‖ GCM tag (16 bytes).
 * Plaintext: length of head (4 bytes, big-endian) ‖ head (UTF-8 JSON) ‖ body.
 * Additional authenticated data: `gitbook-dev-session:v1:request` for a request, and
 * `gitbook-dev-session:v1:response:` followed by the request's nonce for its response.
 */

/**
 * Content type of encrypted requests and responses. The API spec defines it as
 * `IntegrationDevSessionContentType` (GitbookIO/gitbook-x#29442): import
 * `INTEGRATION_DEV_SESSION_CONTENT_TYPE` from `@gitbook/api` once it is bumped, along with
 * removing the cast in `dev.ts`.
 */
export const DEV_SESSION_CONTENT_TYPE = 'application/vnd.gitbook.dev-session';

const VERSION = 1;
const KEY_BYTES = 32;
const NONCE_BYTES = 12;
const TAG_BYTES = 16;
const REQUEST_AAD = Buffer.from('gitbook-dev-session:v1:request');
const RESPONSE_AAD_PREFIX = Buffer.from('gitbook-dev-session:v1:response:');

export interface DevSessionRequest {
    /** Milliseconds since the epoch, to reject replayed requests. */
    timestamp: number;
    method: string;
    headers: Record<string, string>;
    body: Uint8Array;
}

export interface DevSessionResponse {
    status: number;
    /** Pairs rather than a record, to keep repeated headers such as `Set-Cookie`. */
    headers: Array<[string, string]>;
    body: Uint8Array;
}

/** A request or response that could not be encrypted or decrypted with the session key. */
export class DevSessionEncryptionError extends Error {
    name = 'DevSessionEncryptionError';
}

/**
 * Generate the key of a development session: 32 random bytes, in unpadded base64url.
 */
export function generateDevSessionKey(): string {
    return randomBytes(KEY_BYTES).toString('base64url');
}

/**
 * Decrypt a request from GitBook. It doesn't check the timestamp or the nonce for replays; that
 * is up to the caller.
 */
export function decryptDevSessionRequest(
    sessionKey: string,
    envelope: Uint8Array,
): { request: DevSessionRequest; nonce: Uint8Array } {
    const { head, body } = open(sessionKey, REQUEST_AAD, envelope);
    const { timestamp, method, headers } = head as Partial<DevSessionRequest>;
    if (
        !Number.isInteger(timestamp) ||
        typeof method !== 'string' ||
        !headers ||
        typeof headers !== 'object' ||
        !Object.values(headers).every((value) => typeof value === 'string')
    ) {
        throw new DevSessionEncryptionError('Invalid development session request');
    }
    return {
        request: { timestamp: timestamp!, method, headers, body },
        nonce: envelope.subarray(1, 1 + NONCE_BYTES),
    };
}

/**
 * Encrypt the response to a request decrypted with {@link decryptDevSessionRequest}.
 */
export function encryptDevSessionResponse(
    sessionKey: string,
    requestNonce: Uint8Array,
    response: DevSessionResponse,
    nonce: Uint8Array = randomBytes(NONCE_BYTES),
): Uint8Array {
    return seal(
        sessionKey,
        nonce,
        Buffer.concat([RESPONSE_AAD_PREFIX, requestNonce]),
        { status: response.status, headers: response.headers },
        response.body,
    );
}

/**
 * Encrypt a request as GitBook does. Used in tests.
 */
export function encryptDevSessionRequest(
    sessionKey: string,
    request: DevSessionRequest,
    nonce: Uint8Array = randomBytes(NONCE_BYTES),
): { envelope: Uint8Array; nonce: Uint8Array } {
    const head = { timestamp: request.timestamp, method: request.method, headers: request.headers };
    return { envelope: seal(sessionKey, nonce, REQUEST_AAD, head, request.body), nonce };
}

/**
 * Decrypt a response as GitBook does. Used in tests.
 */
export function decryptDevSessionResponse(
    sessionKey: string,
    requestNonce: Uint8Array,
    envelope: Uint8Array,
): DevSessionResponse {
    const { head, body } = open(
        sessionKey,
        Buffer.concat([RESPONSE_AAD_PREFIX, requestNonce]),
        envelope,
    );
    const { status, headers } = head as DevSessionResponse;
    return { status, headers, body };
}

function seal(
    sessionKey: string,
    nonce: Uint8Array,
    aad: Uint8Array,
    head: unknown,
    body: Uint8Array,
): Uint8Array {
    if (nonce.length !== NONCE_BYTES) {
        throw new DevSessionEncryptionError('Invalid nonce');
    }
    const headBytes = Buffer.from(JSON.stringify(head));
    const headLength = Buffer.alloc(4);
    headLength.writeUInt32BE(headBytes.length);

    const cipher = createCipheriv('aes-256-gcm', decodeSessionKey(sessionKey), nonce, {
        authTagLength: TAG_BYTES,
    });
    cipher.setAAD(aad);
    const ciphertext = Buffer.concat([
        cipher.update(headLength),
        cipher.update(headBytes),
        cipher.update(body),
        cipher.final(),
    ]);
    return new Uint8Array(
        Buffer.concat([Buffer.from([VERSION]), nonce, ciphertext, cipher.getAuthTag()]),
    );
}

function open(
    sessionKey: string,
    aad: Uint8Array,
    envelope: Uint8Array,
): { head: unknown; body: Uint8Array } {
    const data = Buffer.from(envelope.buffer, envelope.byteOffset, envelope.byteLength);
    if (data.length < 1 + NONCE_BYTES + 4 + TAG_BYTES || data[0] !== VERSION) {
        throw new DevSessionEncryptionError('Invalid development session envelope');
    }

    const nonce = data.subarray(1, 1 + NONCE_BYTES);
    const ciphertext = data.subarray(1 + NONCE_BYTES, data.length - TAG_BYTES);
    const tag = data.subarray(data.length - TAG_BYTES);

    let plaintext: Buffer;
    try {
        const decipher = createDecipheriv('aes-256-gcm', decodeSessionKey(sessionKey), nonce, {
            authTagLength: TAG_BYTES,
        });
        decipher.setAAD(aad);
        decipher.setAuthTag(tag);
        plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    } catch {
        throw new DevSessionEncryptionError('Could not decrypt the development session envelope');
    }

    const headLength = plaintext.readUInt32BE(0);
    if (4 + headLength > plaintext.length) {
        throw new DevSessionEncryptionError('Invalid development session envelope');
    }
    let head: unknown;
    try {
        head = JSON.parse(plaintext.subarray(4, 4 + headLength).toString('utf8'));
    } catch {
        throw new DevSessionEncryptionError('Invalid development session envelope');
    }
    return { head, body: new Uint8Array(plaintext.subarray(4 + headLength)) };
}

function decodeSessionKey(sessionKey: string): Buffer {
    const key = Buffer.from(sessionKey, 'base64url');
    if (key.length !== KEY_BYTES) {
        throw new DevSessionEncryptionError('The session key must be 32 bytes');
    }
    return key;
}
