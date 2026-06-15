FROM node:22-alpine AS builder

# Check https://github.com/nodejs/docker-node/tree/b4117f9333da4138b03a546ec926ef50a31506c3#nodealpine to understand why libc6-compat might be needed.
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@9

# Copy root workspace files
COPY package.json pnpm-workspace.yaml pnpm-lock.yam[l] ./
COPY prisma ./prisma

# Copy packages and the specific app
COPY packages ./packages
COPY apps/crm-service ./apps/crm-service

# Install dependencies for the workspace
RUN pnpm install

# Generate Prisma client
RUN npx prisma generate

# Build the crm-service
RUN pnpm --filter @xeno/crm-service build

# Production image
FROM node:22-alpine AS runner
WORKDIR /app

RUN npm install -g pnpm@9

ENV NODE_ENV production

# Copy root workspace and install prod dependencies
COPY package.json pnpm-workspace.yaml pnpm-lock.yam[l] ./
COPY prisma ./prisma
COPY packages ./packages
COPY apps/crm-service/package.json ./apps/crm-service/

RUN pnpm install --prod
RUN npx prisma generate

# Copy built artifacts from builder
COPY --from=builder /app/apps/crm-service/dist ./apps/crm-service/dist

EXPOSE 4000

ENV PORT 4000

CMD ["node", "apps/crm-service/dist/index.js"]
