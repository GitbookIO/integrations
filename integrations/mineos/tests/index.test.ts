import { describe, expect, it, mock } from 'bun:test';

// The gitbook CLI bundles *.raw.js imports as text (see packages/cli/src/build.ts),
// bun test does not, so provide the file content as module mock.
const rawScript = await Bun.file(new URL('../src/script.raw.js', import.meta.url)).text();
mock.module('../src/script.raw.js', () => ({ default: rawScript }));

const { handleFetchEvent, resolveConfigUrl } = await import('../src/index');

const CONFIG_URL = 'https://cmp.mineos.ai/dg-0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0/configuration.js';

describe('resolveConfigUrl', () => {
    it('builds the URL from the ID', () => {
        expect(resolveConfigUrl('dg-0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0')).toBe(CONFIG_URL);
        expect(resolveConfigUrl('  dg-0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0 ')).toBe(CONFIG_URL);
    });

    it('accepts the full configuration.js URL', () => {
        expect(resolveConfigUrl(CONFIG_URL)).toBe(CONFIG_URL);
    });

    it('rejects anything that could leave the MineOS CDN', () => {
        expect(resolveConfigUrl('')).toBeUndefined();
        expect(resolveConfigUrl('../evil')).toBeUndefined();
        expect(resolveConfigUrl('a/b')).toBeUndefined();
        expect(resolveConfigUrl("dg-1'; alert(1); '")).toBeUndefined();
        expect(
            resolveConfigUrl(
                'https://evil.com/dg-0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0/configuration.js',
            ),
        ).toBeUndefined();
        expect(
            resolveConfigUrl(
                'http://cmp.mineos.ai/dg-0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0/configuration.js',
            ),
        ).toBeUndefined();
    });
});

describe('fetch_published_script', () => {
    async function generateScript(configuration: Record<string, unknown>) {
        return handleFetchEvent(
            {} as any,
            { environment: { siteInstallation: { configuration } } } as any,
        ) as Promise<Response | undefined>;
    }

    it('injects the configuration URL into the script', async () => {
        const response = await generateScript({
            config_id: 'dg-0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0',
        });
        const script = await response!.text();
        expect(script).toContain(`'${CONFIG_URL}'`);
        expect(script).not.toContain('<CONFIG_URL>');
        expect(response!.headers.get('Content-Type')).toBe('application/javascript');
    });

    it('returns nothing when the ID is missing or invalid', async () => {
        expect(await generateScript({})).toBeUndefined();
        expect(await generateScript({ config_id: 'a/b' })).toBeUndefined();
    });
});

describe('browser script', () => {
    class FakeElement {
        attributes: Record<string, string> = {};
        src = '';
        onload: () => void = () => {};
        setAttribute(name: string, value: string) {
            this.attributes[name] = value;
        }
    }

    function run({
        consent,
        recorded,
        gpc = false,
    }: {
        consent: unknown;
        recorded: boolean | undefined;
        gpc?: boolean;
    }) {
        const calls: string[] = [];
        const scripts: FakeElement[] = [];
        let onWindowLoad = () => {};
        let onClick: (event: any) => void = () => {};
        let onConsentChange = () => {};

        const cmp = {
            consent,
            getConsent: () => {
                if (cmp.consent instanceof Error) throw cmp.consent;
                return cmp.consent;
            },
            onReady: (callback: () => void) => callback(),
            onConsentChange: (callback: () => void) => {
                onConsentChange = callback;
            },
            show: (layer: string) => calls.push(`show:${layer}`),
        };
        const win: any = {
            addEventListener: (type: string, callback: () => void) => {
                if (type === 'load') onWindowLoad = callback;
            },
            GitBook: {
                registerCookieBanner: (handler: any) =>
                    handler({
                        onApprove: () => calls.push('approve'),
                        onReject: () => calls.push('reject'),
                    }),
                isCookiesTrackingDisabled: () => recorded,
                isGlobalPrivacyControlEnabled: () => gpc,
            },
        };
        const doc = {
            createElement: () => new FakeElement(),
            head: { appendChild: (element: FakeElement) => scripts.push(element) },
            addEventListener: (_type: string, callback: (event: any) => void) => {
                onClick = callback;
            },
        };

        new Function('window', 'document', 'Element', rawScript)(win, doc, FakeElement);
        onWindowLoad();
        scripts[0]!.onload();
        win.MineCMP = cmp;
        scripts[1]!.onload();

        return { calls, scripts, cmp, onClick, changeConsent: () => onConsentChange() };
    }

    it('loads configuration.js, then cmp.js without auto-blocking', () => {
        const { scripts } = run({ consent: null, recorded: undefined });
        expect(scripts.map((script) => script.src)).toEqual([
            '<CONFIG_URL>',
            'https://cmp.mineos.ai/cmp.js',
        ]);
        expect(scripts[1]!.attributes['data-auto-blocking']).toBe('disabled');
    });

    it('waits while the visitor has not chosen', () => {
        expect(run({ consent: null, recorded: undefined }).calls).toEqual([]);
    });

    it('approves when a non-essential category is accepted', () => {
        const consent = { necessary: true, analytics: true, marketing: false };
        expect(run({ consent, recorded: undefined }).calls).toEqual(['approve']);
    });

    it('rejects when only always-on categories are granted', () => {
        const consent = { Necessary: true, unclassified: true, analytics: false };
        expect(run({ consent, recorded: undefined }).calls).toEqual(['reject']);
    });

    it('does not reload when GitBook already holds the decision', () => {
        expect(run({ consent: { analytics: true }, recorded: false }).calls).toEqual([]);
        expect(run({ consent: { analytics: false }, recorded: true }).calls).toEqual([]);
    });

    it('rejects under Global Privacy Control', () => {
        expect(run({ consent: { analytics: true }, recorded: undefined, gpc: true }).calls).toEqual(
            ['reject'],
        );
    });

    it('rejects when the consent state cannot be read', () => {
        expect(run({ consent: new Error('broken'), recorded: undefined }).calls).toEqual([
            'reject',
        ]);
    });

    it('forwards a later change in the banner', () => {
        const result = run({ consent: { analytics: true }, recorded: false });
        result.cmp.consent = { analytics: false };
        result.changeConsent();
        expect(result.calls).toEqual(['reject']);
    });

    it('opens the preferences from a link ending with #mineos-cookie-settings', () => {
        const { calls, onClick } = run({ consent: null, recorded: undefined });
        let prevented = false;
        const target = Object.assign(new FakeElement(), {
            closest: () => ({ hash: '#mineos-cookie-settings' }),
        });
        onClick({ target, preventDefault: () => (prevented = true) });
        expect(prevented).toBe(true);
        expect(calls).toEqual(['show:second']);
    });
});
