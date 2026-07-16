FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY lessons ./lessons

# Non-root user
RUN addgroup --system --gid 1001 nodejs \
    && adduser --system --uid 1001 backend
USER backend

EXPOSE 3000
CMD ["node", "dist/index.js"]
