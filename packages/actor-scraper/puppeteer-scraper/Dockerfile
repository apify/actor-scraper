# Build context is the monorepo root (dockerContextDir in .actor/actor.json), so the build uses the
# root pnpm-lock.yaml for a deterministic install.
#
# The base is pinned by digest (reproducible Chrome + OS deps). The actor pins puppeteer to the version
# this base ships (26-25.16.0 -> puppeteer 25.16.0) and bundles it, so the bundled driver matches the
# Chrome binary it drives. Renovate bumps the base digest and the puppeteer pin together.
FROM apify/actor-node-puppeteer-chrome:26-25.16.0@sha256:66b8d97f24e3706a70417465845b0169e9fed4522a4b86070ee71344e23f2885 AS builder

# The browser base runs as `myuser`; the build stage needs root for corepack + a writable workdir.
USER root
WORKDIR /app

RUN corepack enable

# Whole workspace (root .dockerignore keeps node_modules/.git/dist out of the context).
COPY . ./

# Deterministic install (frozen lockfile, honors minimumReleaseAge) of the actor + its workspace deps.
RUN pnpm install --frozen-lockfile --filter actor-puppeteer-scraper...

# Build the actor and its workspace dependency @apify/scraper-tools.
RUN pnpm --filter actor-puppeteer-scraper... build

# Self-contained production bundle; inject-workspace-packages copies the built @apify/scraper-tools
# into node_modules instead of symlinking it.
RUN pnpm --config.inject-workspace-packages=true --filter actor-puppeteer-scraper deploy --prod /deploy

FROM apify/actor-node-puppeteer-chrome:26-25.16.0@sha256:66b8d97f24e3706a70417465845b0169e9fed4522a4b86070ee71344e23f2885

# Apify no longer rebuilds 26-25.16.0, which ships Node 26.12.1; take node from the official image until
# the base moves on.
COPY --from=node:26.15.0-trixie-slim@sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818 /usr/local/bin/node /usr/local/bin/node

# Base WORKDIR is /home/myuser and ships Chrome plus the Xvfb entrypoint. Replace only the template
# node_modules with the lean production bundle (which carries the matching puppeteer); Chrome itself
# stays in the base image.
RUN rm -rf node_modules
COPY --from=builder --chown=myuser /deploy ./

# The base announces its Chrome via APIFY_CHROME_EXECUTABLE_PATH, but the apify 3.x / crawlee 3.x
# launcher reads only PUPPETEER_EXECUTABLE_PATH — mirror the base's own value so we follow whatever
# Chrome the base ships.
ENV PUPPETEER_EXECUTABLE_PATH=${APIFY_CHROME_EXECUTABLE_PATH} \
    APIFY_DISABLE_OUTDATED_WARNING=1

CMD ["node", "dist/main.js"]
