import type { RequestQueueV2 } from '@crawlee/puppeteer';
import { Request } from '@crawlee/puppeteer';
import { describe, expect, it, vi } from 'vitest';

import { constants } from '@apify/scraper-tools';

import { createPageRequestQueue } from '../src/internals/page_request_queue';

const { META_KEY } = constants;

describe('createPageRequestQueue', () => {
    it('enqueues only web pages and sets their crawling depth itself', async () => {
        const queue = { addRequest: vi.fn() };
        const parentRequest = new Request({
            id: 'parent-id',
            url: 'https://example.com',
            userData: { [META_KEY]: { depth: 2, parentRequestId: null } },
        });
        const pageQueue = createPageRequestQueue(queue as unknown as RequestQueueV2, parentRequest);

        for (const requestOptions of [
            { url: 'file:///proc/self/environ' },
            { url: ' FILE:///etc/passwd' },
            { url: 'data:text/html,<p>hi</p>' },
            { url: '/relative' },
            { url: 'https://example.com', requestsFromUrl: 'https://example.com/urls.txt' },
        ]) {
            await expect(pageQueue.addRequest(requestOptions)).rejects.toThrow('from the page function');
        }
        expect(queue.addRequest).not.toHaveBeenCalled();

        await pageQueue.addRequest(
            { url: 'https://example.com/next', userData: { label: 'NEXT', [META_KEY]: { depth: -1000 } } },
            { forefront: true },
        );
        expect(queue.addRequest).toHaveBeenCalledWith(
            {
                url: 'https://example.com/next',
                userData: { label: 'NEXT', [META_KEY]: { depth: 3, parentRequestId: 'parent-id' } },
            },
            { forefront: true },
        );
    });
});
