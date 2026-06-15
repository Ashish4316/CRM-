FROM node:22-alpine AS builder

RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm@9

# Copy root workspace files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Copy packages and the frontend app
COPY packages ./packages
COPY apps/frontend ./apps/frontend

# Install dependencies
RUN pnpm install

# Build the frontend Next.js app
RUN pnpm --filter @xeno/frontend build

# Production image
FROM node:22-alpine AS runner
WORKDIR /app

RUN npm install -g pnpm@9

ENV NODE_ENV production

# Copy workspace and install prod dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
COPY apps/frontend/package.json ./apps/frontend/
COPY apps/frontend/next.config.ts ./apps/frontend/

RUN pnpm install --prod

# Copy built assets
COPY --from=builder /app/apps/frontend/.next ./apps/frontend/.next
COPY --from=builder /app/apps/frontend/public ./apps/frontend/public

EXPOSE 3000

ENV PORT 3000

# Start Next.js
CMD ["pnpm", "--filter", "@xeno/frontend", "start"]
