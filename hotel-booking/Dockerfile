# Compile TypeScript with development dependencies.
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY nest-cli.json ./
COPY prisma ./prisma
COPY prisma7.config.ts ./
COPY src ./src
RUN npx prisma generate
RUN npm run build

# Keep only runtime dependencies and compiled JavaScript.
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma
# Prisma CLI v7 needs the schema and config to create tables with `prisma db push`.
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/prisma7.config.ts ./prisma7.config.ts
USER node
EXPOSE 3000
CMD ["node", "dist/src/main.js"]
