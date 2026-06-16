# client/Dockerfile
FROM node:20-alpine AS build-engine
WORKDIR /app
ARG VITE_SIGNAL_SERVER_URL
ENV VITE_SIGNAL_SERVER_URL=$VITE_SIGNAL_SERVER_URL
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:stable-alpine
COPY --from=build-engine /app/dist /usr/share/nginx/html
COPY --from=build-engine /app/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]