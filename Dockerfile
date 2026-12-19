# Nhá Artista — produção no EasyPanel (node 24)
FROM node:24.22.1-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:24.22.1-alpine AS runtime-deps
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:24.22.1-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=runtime-deps /app/node_modules ./node_modules
COPY migrations ./migrations
COPY scripts ./scripts
RUN mkdir -p /app/.data/uploads
EXPOSE 3000
CMD ["sh", "-c", "exec node scripts/bootstrap.mjs && exec node .next/standalone/server.js"]
