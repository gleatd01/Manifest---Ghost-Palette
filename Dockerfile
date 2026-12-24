# Stage 1: Build Manifest + pull and build all private game repositories
FROM node:18-alpine AS build
WORKDIR /app

RUN apk add --no-cache git

# Build arguments (Coolify Build Variables)
ARG GITHUB_REF_NAME=local-dev
ENV GITHUB_REF_NAME=$GITHUB_REF_NAME
ARG GAMES_GITHUB_TOKEN=""
ARG GAMES_CACHE_BUST=""

# 1. Install Manifest root dependencies (cached unless root package*.json changes)
COPY package*.json ./
RUN npm install

# 2. Copy Manifest host source (frontend, dev, backend, scripts, games.config.json)
COPY . .

# 3. Pull each game from its private GitHub repo, install dependencies, and compile all apps
RUN echo "Syncing private game repos (${GAMES_CACHE_BUST})" \
 && DOCKER_BUILD=1 GAMES_GITHUB_TOKEN="$GAMES_GITHUB_TOKEN" node scripts/fetch-games.mjs \
 && npm --prefix taorpg install \
 && npm --prefix woodsman install \
 && npm --prefix typing install \
 && npm --prefix python install \
 && npm run build

# Stage 2: Run the Production Server (zero git credentials or devDependencies)
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY backend ./backend
COPY --from=build /app/piano ./piano
COPY --from=build /app/pianoteacher ./pianoteacher
COPY --from=build /app/frontend/dist ./frontend/dist
COPY --from=build /app/dev/dist ./dev/dist
COPY --from=build /app/taorpg/dist ./taorpg/dist
COPY --from=build /app/woodsman/dist ./woodsman/dist
COPY --from=build /app/typing/dist ./typing/dist
COPY --from=build /app/python/dist ./python/dist

EXPOSE 3000
CMD ["node", "backend/server.js"]
