# Build the browser client from a pinned upstream revision.
FROM node:18-alpine AS build
RUN apk add --no-cache git
WORKDIR /app

ARG CLIENT_REF=a781948aeb990980adb8e9150b137ecdb201b4ca
RUN git init -q \
    && git remote add origin https://github.com/zardoy/minecraft-web-client.git \
    && git fetch --depth 1 origin "${CLIENT_REF}" \
    && git checkout -q --detach FETCH_HEAD

COPY config.json /app/config.json
COPY ui-overrides /tmp/ui-overrides
RUN node /tmp/ui-overrides/apply.mjs /app /tmp/ui-overrides

RUN corepack enable \
    && node ./scripts/dockerPrepare.mjs \
    && pnpm install \
    && node /tmp/ui-overrides/patch-renderer.mjs /app

ARG DOWNLOAD_SOUNDS=false
ARG DISABLE_SERVICE_WORKER=false
RUN if [ "${DOWNLOAD_SOUNDS}" = "true" ]; then node scripts/downloadSoundsMap.mjs; fi
RUN DISABLE_SERVICE_WORKER="${DISABLE_SERVICE_WORKER}" \
    CONFIG_JSON_SOURCE=BUNDLED \
    pnpm run build

FROM node:18-alpine AS runtime
RUN apk add --no-cache git
WORKDIR /app

COPY --from=build /app/dist /app/dist
COPY --from=build /app/server.js /app/server.js
COPY --from=build /app/config.json /app/config.json

RUN npm install --global pnpm@10.8.0 \
    && npm init -y \
    && pnpm install express github:zardoy/prismarinejs-net-browserify compression cors

EXPOSE 8080
VOLUME ["/app/public"]
HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["node", "server.js", "--prod"]
