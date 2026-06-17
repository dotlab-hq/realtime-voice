# ─── Build stage ──────────────────────────────────────────────────────
FROM oven/bun:1 AS builder

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package.json ./
RUN bun install

# Copy source code
COPY tsconfig.json drizzle.config.ts ./
COPY src/ ./src/
COPY drizzle/ ./drizzle/

# ─── Production stage ─────────────────────────────────────────────────
FROM oven/bun:1-slim AS runner

WORKDIR /app

# Copy dependencies and source from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./
COPY --from=builder /app/tsconfig.json ./
COPY --from=builder /app/src ./src
COPY --from=builder /app/drizzle ./drizzle

# Runtime environment
ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD bun -e "const r = await fetch('http://localhost:8080/health'); process.exit(r.ok ? 0 : 1)"

CMD ["bun", "run", "src/index.ts"]
