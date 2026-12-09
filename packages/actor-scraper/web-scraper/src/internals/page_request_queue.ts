import type { Request, RequestOptions, RequestQueueOperationOptions, RequestQueueV2 } from '@crawlee/puppeteer';

import type { RequestMetadata } from '@apify/scraper-tools';
import { constants, tools } from '@apify/scraper-tools';

const { META_KEY } = constants;

const isWebUrl = (url: string) => URL.canParse(url) && /^https?:$/.test(new URL(url).protocol);

/**
 * The request queue as the page function gets it. The site's own scripts run in the same page and can call it too,
 * so it takes only http(s) URLs, as Chrome would open a local file just the same, and it sets the crawling depth
 * itself, as the maximum crawling depth relies on it.
 */
export function createPageRequestQueue(queue: RequestQueueV2, parentRequest: Request) {
    return {
        async addRequest(requestOptions: RequestOptions, options?: RequestQueueOperationOptions) {
            // The queue would download the list in Node, from inside the container.
            if ('requestsFromUrl' in requestOptions) {
                throw new Error('The "requestsFromUrl" option cannot be used from the page function.');
            }
            if (!isWebUrl(requestOptions.url)) {
                throw new Error(
                    `Only http and https URLs can be enqueued from the page function, got "${requestOptions.url}".`,
                );
            }

            // The page can call this before the request handler adds the metadata.
            tools.ensureMetaData(parentRequest);
            const { depth } = parentRequest.userData[META_KEY] as RequestMetadata;

            return queue.addRequest(
                {
                    ...requestOptions,
                    userData: {
                        ...requestOptions.userData,
                        [META_KEY]: {
                            parentRequestId: parentRequest.id || parentRequest.uniqueKey,
                            depth: depth + 1,
                        },
                    },
                },
                options,
            );
        },
    };
}
