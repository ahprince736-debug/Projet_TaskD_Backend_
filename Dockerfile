FROM node:24.22.0-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# URL factice, uniquement pour que `prisma generate` (postinstall) démarre
ENV DATABASE_URL="postgresql://taskd_app:taskd_appli@localhost:5433/taskd"
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:24.22.0-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./
EXPOSE 3001
CMD ["node", "dist/main"]
