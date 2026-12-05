# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates gosu && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/core/package.json ./packages/core/
COPY packages/core/tsconfig.json ./packages/core/
COPY packages/web/package.json ./packages/web/
COPY packages/agent/package.json ./packages/agent/
RUN npm ci --omit=dev --workspace=@canta/core
COPY packages/core/src ./packages/core/src
COPY packages/core/scripts/serve.ts ./packages/core/scripts/serve.ts
COPY --chmod=755 scripts/container-entrypoint.sh /usr/local/bin/canta-entrypoint
EXPOSE 3000
ENTRYPOINT ["canta-entrypoint"]
CMD ["npm", "run", "serve", "--workspace=@canta/core"]
