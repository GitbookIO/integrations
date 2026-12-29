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
    function run(cookie: string) {
        const scripts: { src?: string }[] = [];
        new Function('window', 'document', rawScript)(
            {},
            {
                cookie,
                createElement: () => ({}),
                head: { appendChild: (element: { src?: string }) => scripts.push(element) },
            },
        );
        return scripts;
    }

    it('loads nothing before the visitor accepts', () => {
        expect(run('')).toHaveLength(0);
        expect(run('a=b; __gitbook_cookie_granted=no')).toHaveLength(0);
        expect(run('a=b; __gitbook_cookie_granted=yes')).toHaveLength(1);
    });
});
