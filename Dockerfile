FROM node:24-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY prisma ./prisma
RUN pnpm prisma:generate

COPY nest-cli.json prisma.config.ts tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN pnpm build
RUN mkdir -p dist/src/content/assets \
  && cp src/content/assets/*.png dist/src/content/assets/

ENV NODE_ENV=production
EXPOSE 3000

CMD ["sh", "-c", "pnpm prisma:migrate:deploy && pnpm start:prod"]
