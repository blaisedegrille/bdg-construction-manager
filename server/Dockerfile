# Build context: the repository root.
FROM node:24-slim
# Prisma's migration engine needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* && npm install -g pnpm@12.8.1
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY contracts contracts
COPY server server
RUN pnpm install --frozen-lockfile --filter @bdg/contracts --filter @bdg/server \
  && pnpm --filter @bdg/server build && pnpm store prune
ENV NODE_ENV=production HOST=0.0.0.0 DATA_DIR=/data
WORKDIR /app/server
CMD ["sh", "-c", "../node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
