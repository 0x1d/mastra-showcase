FROM node:22-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx mastra build --studio

FROM node:22-slim
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends curl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=builder /app/.mastra/output/package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/.mastra/output .
EXPOSE 4111
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:4111/api/openapi.json || curl -f http://localhost:4111/ || exit 1
CMD ["node", "index.mjs"]
