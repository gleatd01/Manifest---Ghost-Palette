# Stage 1: Build the Svelte Frontend
FROM node:18-alpine AS build
WORKDIR /app

# 1. Place the ARG and ENV at the top of the stage so Vite has access to it immediately
ARG GITHUB_REF_NAME=local-dev
ENV GITHUB_REF_NAME=$GITHUB_REF_NAME

# 2. Run your dependency setup and copies
COPY package*.json ./
COPY taorpg/package*.json ./taorpg/
COPY woodsman/package*.json ./woodsman/
COPY typing/package*.json ./typing/
COPY python/package*.json ./python/
RUN npm install && npm --prefix taorpg install && npm --prefix woodsman install && npm --prefix typing install && npm --prefix python install
COPY . .

# 3. Compile the frontend with the variables baked in
RUN npm run build 

# Stage 2: Run the Production Server
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production 
COPY backend ./backend
COPY piano ./piano
COPY pianoteacher ./pianoteacher
COPY --from=build /app/frontend/dist ./frontend/dist
COPY --from=build /app/dev/dist ./dev/dist
COPY --from=build /app/taorpg/dist ./taorpg/dist
COPY --from=build /app/woodsman/dist ./woodsman/dist
COPY --from=build /app/typing/dist ./typing/dist
COPY --from=build /app/python/dist ./python/dist

EXPOSE 3000
CMD ["node", "backend/server.js"]
