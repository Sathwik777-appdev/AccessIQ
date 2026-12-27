FROM mcr.microsoft.com/playwright:v1.63.0-jammy

WORKDIR /app
ENV DEBIAN_FRONTEND=noninteractive
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# Copy root and package manifests
COPY package*.json ./
COPY types/package*.json ./types/
COPY scanner/package*.json ./scanner/
COPY server/package*.json ./server/
COPY client/package*.json ./client/
COPY tsconfig*.json ./

# Install monorepo dependencies
RUN npm ci

# Copy source code and demo assets
COPY types ./types
COPY scanner ./scanner
COPY server ./server
COPY demo-pages ./demo-pages

# Generate Prisma client and compile TypeScript
RUN npx prisma generate --schema=./server/prisma/schema.prisma
RUN npx tsc -b

# Setup SQLite storage directory
RUN mkdir -p /app/data
ENV DATABASE_URL="file:/app/data/accessiq.db"
ENV PORT=10000

# Start server: sync DB schema and launch API
CMD npx prisma db push --schema=./server/prisma/schema.prisma --accept-data-loss && (node server/dist/seed.js || true) && node server/dist/index.js
