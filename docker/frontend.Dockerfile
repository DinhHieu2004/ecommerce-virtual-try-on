FROM node:22-alpine AS build

ARG APP
ARG VITE_API_GATEWAY=http://localhost:8888/api/v1
ARG VITE_CHAT_WS_URL=ws://localhost:8085/chat/ws
WORKDIR /app

COPY web_app/${APP}/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY web_app/${APP}/ ./
ENV VITE_API_GATEWAY=${VITE_API_GATEWAY}
ENV VITE_CHAT_WS_URL=${VITE_CHAT_WS_URL}
RUN npm run build

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
