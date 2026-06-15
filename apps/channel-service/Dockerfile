FROM node:22-alpine AS builder

RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@9

# Copy root workspace files
COPY package.json pnpm-workspace.yaml pnpm-lock.yam[l] ./

# Copy root tsconfig so workspace projects can extend it during build
COPY tsconfig.json ./

# Copy packages and the specific app
COPY packages ./packages
COPY apps/channel-service ./apps/channel-service

# Install dependencies for the workspace
RUN pnpm install

# Build the channel-service
RUN pnpm --filter @xeno/channel-service build

# Production image
FROM node:22-alpine AS runner
WORKDIR /app

RUN npm install -g pnpm@9

ENV NODE_ENV production

# Copy root workspace and install prod dependencies
COPY package.json pnpm-workspace.yaml pnpm-lock.yam[l] ./
COPY packages ./packages
COPY apps/channel-service/package.json ./apps/channel-service/

RUN pnpm install --prod

# Copy built artifacts from builder
COPY --from=builder /app/apps/channel-service/dist ./apps/channel-service/dist

EXPOSE 4001

ENV PORT 4001

CMD ["node", "apps/channel-service/dist/index.js"]
