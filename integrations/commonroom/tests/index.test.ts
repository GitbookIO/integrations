import { describe, expect, it, mock } from 'bun:test';

// The gitbook CLI bundles *.raw.js imports as text (see packages/cli/src/build.ts),
// bun test does not, so provide the file content as module mock.
const rawScript = await Bun.file(new URL('../src/script.raw.js', import.meta.url)).text();
mock.module('../src/script.raw.js', () => ({ default: rawScript }));

const { handleFetchEvent } = await import('../src/index');

describe('fetch_published_script', () => {
    const ID = '0f1e2d3c-4b5a-6978-8796-a5b4c3d2e1f0';

    async function generateScript(site_id?: string) {
        const response = (await handleFetchEvent(
            {} as any,
            { environment: { siteInstallation: { configuration: { site_id } } } } as any,
        )) as Response | undefined;
        return response?.text();
    }

    it('injects the ID into the script', async () => {
        expect(await generateScript(` ${ID} `)).toContain(
            `'https://cdn.cr-relay.com/v1/site/${ID}/signals.js'`,
        );
    });

    it('returns nothing when the ID is missing or invalid', async () => {
        expect(await generateScript()).toBeUndefined();
        expect(await generateScript('../evil')).toBeUndefined();
        expect(await generateScript("a'; alert(1); '")).toBeUndefined();
    });
});

describe('browser script', () => {
    function run({ cookie, hostname = 'docs.example.com' }: { cookie: string; hostname?: string }) {
        const scripts: object[] = [];
        const win: { location: { hostname: string }; signals?: { _opts?: object } } = {
            location: { hostname },
        };
        new Function('window', 'document', rawScript)(win, {
            cookie,
            createElement: () => ({}),
            head: { appendChild: (element: object) => scripts.push(element) },
        });
        return { scripts, signals: win.signals };
    }

    it('loads nothing before the visitor accepts', () => {
        expect(run({ cookie: '' }).scripts).toHaveLength(0);
        expect(run({ cookie: 'a=b; __gitbook_cookie_granted=no' }).scripts).toHaveLength(0);
        expect(run({ cookie: 'a=b; __gitbook_cookie_granted=yes' }).scripts).toHaveLength(1);
    });

    it('keeps cookies on the hostname only on gitbook.io', () => {
        const cookie = '__gitbook_cookie_granted=yes';
        expect(run({ cookie }).signals?._opts).toBeUndefined();
        expect(run({ cookie, hostname: 'acme.gitbook.io' }).signals?._opts).toEqual({
            strictDomain: true,
        });
    });
});
