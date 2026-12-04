# Shared image for the backend services. Build with --build-arg SERVICE=<catalog|accounts|playback>.
FROM node:22-alpine

ARG SERVICE
RUN test -n "$SERVICE" || (echo "SERVICE build arg is required" && exit 1)

ENV NODE_ENV=production \
    SERVICE=${SERVICE}

WORKDIR /app
COPY packages/shared ./packages/shared
COPY services/${SERVICE} ./services/${SERVICE}

USER node
CMD ["sh", "-c", "exec node --disable-warning=ExperimentalWarning services/$SERVICE/src/server.ts"]
