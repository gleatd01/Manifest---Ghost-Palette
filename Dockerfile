# Stage 1: Build Manifest + all assembled game frontends (self-contained — zero tokens needed in Coolify)
FROM node:18-alpine AS build
WORKDIR /app

# 1. Place ARG/ENV at top so Vite has access immediately
ARG GITHUB_REF_NAME=20261225-1437
ENV GITHUB_REF_NAME=$GITHUB_REF_NAME

# 2. Install dependencies for Manifest + all Vite apps & games
COPY package*.json ./
COPY planner/package*.json ./planner/
COPY taorpg/package*.json ./taorpg/
COPY woodsman/package*.json ./woodsman/
COPY typing/package*.json ./typing/
COPY python/package*.json ./python/
COPY cosmos/package*.json ./cosmos/
COPY history/package*.json ./history/
COPY math/package*.json ./math/
RUN npm install \
 && npm --prefix planner install \
 && npm --prefix taorpg install \
 && npm --prefix woodsman install \
 && npm --prefix typing install \
 && npm --prefix python install \
 && npm --prefix cosmos install \
 && npm --prefix history install \
 && npm --prefix math install

# 3. Copy assembled source and compile everything
COPY . .
RUN npm run build

# Stage 2: Production Runtime Server
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY backend ./backend
COPY bible ./bible
COPY CHANGELOG.md ./CHANGELOG.md
COPY planner/CHANGELOG.md ./planner/CHANGELOG.md
COPY taorpg/CHANGELOG.md ./taorpg/CHANGELOG.md
COPY woodsman/CHANGELOG.md ./woodsman/CHANGELOG.md
COPY typing/CHANGELOG.md ./typing/CHANGELOG.md
COPY python/CHANGELOG.md ./python/CHANGELOG.md
COPY cosmos/CHANGELOG.md ./cosmos/CHANGELOG.md
COPY history/CHANGELOG.md ./history/CHANGELOG.md
COPY math/CHANGELOG.md ./math/CHANGELOG.md
COPY piano ./piano
COPY pianoteacher ./pianoteacher
COPY --from=build /app/frontend/dist ./frontend/dist
COPY --from=build /app/dev/dist ./dev/dist
COPY --from=build /app/planner/dist ./planner/dist
COPY --from=build /app/taorpg/dist ./taorpg/dist
COPY --from=build /app/woodsman/dist ./woodsman/dist
COPY --from=build /app/typing/dist ./typing/dist
COPY --from=build /app/python/dist ./python/dist
COPY --from=build /app/cosmos/dist ./cosmos/dist
COPY --from=build /app/history/dist ./history/dist
COPY --from=build /app/math/dist ./math/dist

EXPOSE 3000
CMD ["node", "backend/server.js"]
