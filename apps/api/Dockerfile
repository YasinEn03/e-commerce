# --- Build: needs all dependencies, including the TypeScript compiler ---
FROM node:24-alpine AS build
WORKDIR /app

# Copied first, so dependencies are only installed again when they change.
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts

COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts

# --- Runtime: only what is needed to run the API ---
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app

# Forwards stop signals to Node, which otherwise ignores some of them as process 1.
RUN apk add --no-cache tini

# Lets Node verify that an encrypted database connection really leads to AWS.
ADD --chmod=644 https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/rds-ca.pem
ENV NODE_EXTRA_CA_CERTS=/app/rds-ca.pem

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./

USER node
EXPOSE 3000
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]
