FROM node:26-alpine AS build
RUN npm install -g pnpm@11.22.0
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN pnpm run build

FROM caddy:2-alpine AS runner
LABEL org.opencontainers.image.source="https://github.com/ejdhindsa/unwreck-web"

ENV XDG_DATA_HOME=/tmp/caddy/data
ENV XDG_CONFIG_HOME=/tmp/caddy/config

COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv

USER 1000:1000

EXPOSE 8080

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
