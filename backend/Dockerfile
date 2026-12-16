FROM node:22-alpine AS build
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/backend/dist ./dist
COPY backend/scripts/migrate.mjs ./scripts/migrate.mjs
COPY database /app/database
RUN mkdir -p /app/backend/storage/uploads && chown -R node:node /app/backend/storage
USER node
EXPOSE 4000
CMD ["node","dist/server.js"]
