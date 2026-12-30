import { describe, expect, it } from 'bun:test';

const rawScript = await Bun.file(new URL('../src/script.raw.js', import.meta.url)).text();

// A visitor who accepted cookies lands on page A.
function load() {
    const scripts: { onload?: () => void }[] = [];
    const doc = {
        cookie: '__gitbook_cookie_granted=yes',
        title: 'Page A',
        createElement: () => ({}),
        getElementsByTagName: () => [
            { parentNode: { insertBefore: (element: object) => scripts.push(element) } },
        ],
    };
    const win: any = {
        document: doc,
        location: { pathname: '/a', href: 'https://docs.example.com/a' },
        history: {
            pushState: (_data: unknown, _title: string, path: string) => {
                win.location = { pathname: path, href: `https://docs.example.com${path}` };
            },
        },
    };
    new Function('window', 'document', rawScript)(win, doc);
    scripts[0]?.onload?.();

    const views = () =>
        win.dataLayer
            .filter((args: ArrayLike<any>) => args[1] === 'page_view')
            .map((args: ArrayLike<any>) => [args[2].page_path, args[2].page_title]);
    return { win, doc, views };
}

describe('page views', () => {
    it('sends the URL and title of the new page', async () => {
        const { win, doc, views } = load();
        win.history.pushState({}, '', '/b');
        doc.title = 'Page B';
        await Bun.sleep(10);
        expect(views()).toEqual([
            ['/a', 'Page A'],
            ['/b', 'Page B'],
        ]);
    });

    it('waits for the title when it arrives late', async () => {
        const { win, doc, views } = load();
        win.history.pushState({}, '', '/b');
        doc.title = '';
        await Bun.sleep(10);
        expect(views()).toEqual([['/a', 'Page A']]);
        doc.title = 'Page B';
        await Bun.sleep(100);
        expect(views().at(-1)).toEqual(['/b', 'Page B']);
    });

    it('does not mix up two pages during a quick navigation', async () => {
        const { win, doc, views } = load();
        win.history.pushState({}, '', '/b');
        doc.title = '';
        await Bun.sleep(10);
        win.history.pushState({}, '', '/c');
        doc.title = 'Page C';
        await Bun.sleep(100);
        expect(views()).toEqual([
            ['/a', 'Page A'],
            ['/c', 'Page C'],
        ]);
    });
});
