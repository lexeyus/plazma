# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS base

ENV NUXT_TELEMETRY_DISABLED=1
WORKDIR /app
RUN npm install --global pnpm@11.25.0

# Install from the lockfile, then copy the application. This order keeps the
# dev image self-contained and lets the same dependencies feed a prod build.
COPY . .
RUN pnpm install --frozen-lockfile

FROM base AS dev
ENV NODE_ENV=development \
    CHOKIDAR_USEPOLLING=true \
    CHOKIDAR_INTERVAL=500
EXPOSE 3000
CMD ["pnpm", "dev", "--host", "0.0.0.0", "--port", "3000"]

FROM base AS build
RUN pnpm build

FROM node:24-bookworm-slim AS prod
WORKDIR /app
ENV NODE_ENV=production \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
