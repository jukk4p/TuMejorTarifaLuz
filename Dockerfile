# Build Stage
# better-sqlite3@13 requires Node >=22 (npm only warns, doesn't block install,
# but the compiled native addon segfaults the Next.js build worker under
# Node 20 — SIGSEGV during "Collecting page data").
FROM node:22-alpine AS builder
WORKDIR /app

# Declare Build Arguments (EasyPanel passes these as --build-arg)
ARG NEXT_PUBLIC_FIREBASE_API_KEY
ARG NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ARG NEXT_PUBLIC_FIREBASE_PROJECT_ID
ARG NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
ARG NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
ARG NEXT_PUBLIC_FIREBASE_APP_ID

# Set them as Environment Variables for the build process
ENV NEXT_PUBLIC_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY
ENV NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ENV NEXT_PUBLIC_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID
ENV NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=$NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
ENV NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
ENV NEXT_PUBLIC_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID

ENV NEXT_TELEMETRY_DISABLED=1

# better-sqlite3 ships no prebuilt binary (no prebuild-install in its
# package.json, just node-gyp + binding.gyp) so npm install always compiles
# it from source here. node:20-alpine has no C/C++ toolchain by default,
# so without these the compile step fails outright.
RUN apk add --no-cache python3 make g++

# Install dependencies based on the preferred package manager.
# npm install (not npm ci): sharp's optional wasm32 fallback
# (@img/sharp-wasm32 -> @emnapi/core, @emnapi/runtime) isn't fully
# expanded in package-lock.json by npm on Windows, which makes npm ci's
# stricter lockfile-completeness check fail here with "Missing: X from
# lock file" even though the resolved versions are correct.
COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

# Copy all files
COPY . .

# Invalidate cache for production build
ARG CACHEBUST=1

# Build the application
RUN npm run build

# Production Stage
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# better-sqlite3's native addon is compiled with g++ in the builder stage and
# dynamically links libstdc++ at runtime; node:20-alpine doesn't include it.
# curl is for Coolify's HTTP healthcheck, which otherwise falls back to
# busybox's wget and fails with "Connection refused" against "localhost"
# (its IPv6 ::1 resolves first, but the server only binds IPv4 0.0.0.0).
RUN apk add --no-cache libstdc++ curl

# Create a non-privileged user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy only necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Pre-create cache and data directories and grant permissions to nextjs user.
# /app/data is where the SQLite tariffs DB lives; mount a persistent volume
# there in Coolify so it survives redeploys (mounting onto this pre-created,
# correctly-owned empty dir makes Docker seed a fresh volume with the right
# permissions instead of defaulting to root).
RUN mkdir -p .next/cache data && chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV DATABASE_PATH=/app/data/tariffs.db

CMD ["node", "server.js"]
