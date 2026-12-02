FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm install --no-save esbuild

COPY assets ./assets
COPY skills ./skills
COPY src ./src
COPY plugin.json mcp_config.json ./

RUN npm run build:ui

ENV NODE_ENV=production
ENV APP_MODE=web_public
ENV HOST=0.0.0.0
ENV PORT=3789

EXPOSE 3789

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/healthz || exit 1

CMD ["node", "src/web-server.mjs", "--data-dir=/app/data"]
