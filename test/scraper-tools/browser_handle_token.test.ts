import { browserTools } from '@apify/scraper-tools';

describe('createBrowserHandleToken()', () => {
    it('makes handles of the page run only with the token', async () => {
        let exposed!: (...args: unknown[]) => unknown;
        const page = {
            exposeFunction: async (_name: string, fun: typeof exposed) => {
                exposed = fun;
            },
        } as unknown as browserTools.Page;
        const fun = vitest.fn((...args: unknown[]) => args);

        const token = await browserTools.createBrowserHandleToken(page);
        await browserTools.createBrowserHandle(page, fun);

        expect(() => exposed('a', 'b')).toThrow('without its token');
        expect(fun).not.toHaveBeenCalled();
        expect(exposed(token, 'a', 'b')).toEqual(['a', 'b']);
    });
});
