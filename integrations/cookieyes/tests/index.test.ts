import { describe, expect, it, mock } from 'bun:test';

// The gitbook CLI bundles *.raw.js imports as text (see packages/cli/src/build.ts),
// bun test does not, so provide the file content as module mock.
const rawScript = await Bun.file(new URL('../src/script.raw.js', import.meta.url)).text();
mock.module('../src/script.raw.js', () => ({ default: rawScript }));

const { handleFetchEvent } = await import('../src/index');

describe('fetch_published_script', () => {
    const ID = '0a1b2c3d4e5f60718293a4b5';

    async function generateScript(cookieyes_id?: string) {
        const response = (await handleFetchEvent(
            {} as any,
            { environment: { siteInstallation: { configuration: { cookieyes_id } } } } as any,
        )) as Response | undefined;
        return response?.text();
    }

    it('injects the ID into the script', async () => {
        expect(await generateScript(` ${ID} `)).toContain(
            `'https://cdn-cookieyes.com/client_data/${ID}/script.js'`,
        );
    });

    it('returns nothing when the ID is missing or invalid', async () => {
        expect(await generateScript()).toBeUndefined();
        expect(await generateScript('../evil')).toBeUndefined();
        expect(await generateScript("a'; alert(1); '")).toBeUndefined();
    });
});

describe('browser script', () => {
    const ALL = { necessary: true, analytics: true, advertisement: true };
    const PARTIAL = { necessary: true, analytics: true, advertisement: false };
    const NONE = { necessary: true, analytics: false, advertisement: false };

    // One page load, up to the moment CookieYes fires the given event.
    function load({
        categories,
        hasChosen = true,
        isDisabled,
        gpc = false,
        session = new Map<string, string>(),
        event = 'cookieyes_banner_load',
        timers = [],
    }: {
        categories: Record<string, boolean> | undefined;
        hasChosen?: boolean;
        isDisabled: boolean | undefined;
        gpc?: boolean;
        session?: Map<string, string>;
        event?: 'cookieyes_banner_load' | 'cookieyes_consent_update';
        timers?: (() => void)[];
    }) {
        const calls: string[] = [];
        const listeners: Record<string, () => void> = {};
        const win = {
            addEventListener: (_type: string, callback: () => void) => callback(),
            sessionStorage: {
                getItem: (key: string) => session.get(key) ?? null,
                setItem: (key: string, value: string) => session.set(key, value),
                removeItem: (key: string) => session.delete(key),
            },
            getCkyConsent: () => ({ categories, isUserActionCompleted: hasChosen }),
            GitBook: {
                registerCookieBanner: (handler: any) =>
                    handler({
                        onApprove: () => calls.push('approve'),
                        onReject: () => calls.push('reject'),
                    }),
                isCookiesTrackingDisabled: () => isDisabled,
                isGlobalPrivacyControlEnabled: () => gpc,
            },
        };
        const doc = {
            getElementById: () => null,
            createElement: () => ({}),
            head: { appendChild: () => {} },
            addEventListener: (type: string, callback: () => void) => {
                listeners[type] = callback;
            },
        };
        const setTimeout = (callback: () => void) => timers.push(callback);
        new Function('window', 'document', 'setTimeout', rawScript)(win, doc, setTimeout);
        listeners[event]!();
        return calls;
    }

    it('approves only when every category is accepted', () => {
        expect(load({ categories: ALL, isDisabled: undefined })).toEqual(['approve']);
        expect(load({ categories: PARTIAL, isDisabled: undefined })).toEqual(['reject']);
        expect(load({ categories: NONE, isDisabled: undefined })).toEqual(['reject']);
    });

    it('waits while the visitor has not chosen', () => {
        expect(load({ categories: NONE, hasChosen: false, isDisabled: undefined })).toEqual([]);
    });

    it('does not count an unreadable consent state as a refusal', () => {
        expect(load({ categories: undefined, isDisabled: undefined })).toEqual([]);
        expect(load({ categories: undefined, isDisabled: false })).toEqual(['reject']);
    });

    it('forwards a choice made on the page after a delay', () => {
        const timers: (() => void)[] = [];
        const event = 'cookieyes_consent_update';
        const calls = load({ categories: ALL, isDisabled: undefined, event, timers });
        expect(calls).toEqual([]);
        timers.forEach((run) => run());
        expect(calls).toEqual(['approve']);
    });

    it('approves where CookieYes shows no banner and grants everything', () => {
        expect(load({ categories: ALL, hasChosen: false, isDisabled: undefined })).toEqual([
            'approve',
        ]);
    });

    it('does not reload when GitBook already holds the decision', () => {
        expect(load({ categories: ALL, isDisabled: false })).toEqual([]);
        expect(load({ categories: NONE, isDisabled: true })).toEqual([]);
    });

    it('turns tracking off when consent was withdrawn or has expired', () => {
        expect(load({ categories: NONE, isDisabled: false })).toEqual(['reject']);
        expect(load({ categories: NONE, hasChosen: false, isDisabled: false })).toEqual(['reject']);
    });

    it('rejects under Global Privacy Control', () => {
        expect(load({ categories: ALL, isDisabled: undefined, gpc: true })).toEqual(['reject']);
    });

    it('forwards a change of mind after another tab changed the decision', () => {
        const session = new Map<string, string>();
        expect(load({ categories: NONE, isDisabled: undefined, session })).toEqual(['reject']);
        expect(load({ categories: NONE, isDisabled: true, session })).toEqual([]);
        expect(load({ categories: NONE, isDisabled: false, session })).toEqual(['reject']);
    });

    it('does not approve when only necessary cookies exist', () => {
        const categories = { necessary: true };
        expect(load({ categories, hasChosen: false, isDisabled: undefined })).toEqual([]);
    });

    it('does not reload forever when CookieYes deletes the GitBook consent cookie', () => {
        const session = new Map<string, string>();
        expect(load({ categories: NONE, isDisabled: undefined, session })).toEqual(['reject']);
        expect(load({ categories: NONE, isDisabled: undefined, session })).toEqual([]);
    });
});
