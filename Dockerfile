FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY public/ public/
COPY src/ src/
RUN npm run build

FROM nginx:1.28-alpine
ENV BACKEND_UPSTREAM=http://host.docker.internal:18080
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/build/ /usr/share/nginx/html/
