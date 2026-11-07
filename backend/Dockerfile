FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
# Install build dependencies needed for native modules (node-gyp)
RUN apk add --no-cache python3 make g++ gcc libc-dev linux-headers
# Use the matching headers bundled in the Node image for native modules.
RUN npm_config_nodedir=/usr/local npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
# Reuse node_modules from the builder stage to avoid rebuilding native modules
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/lessons ./lessons
COPY --from=builder /app/docker/configure-lab-sudo.sh ./docker/configure-lab-sudo.sh

# Non-root user; Render secret files are readable by members of GID 1000.
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 backend \
    && addgroup backend node
USER backend

EXPOSE 3000
CMD ["node", "dist/index.js"]
