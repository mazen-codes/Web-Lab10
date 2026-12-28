# Stage 1: compile static React bundle
FROM node:22-alpine AS builder

WORKDIR /workspace

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_URL=http://localhost:5000
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Stage 2: serve built assets with nginx
FROM nginx:1.27-alpine

ENV PORT=80
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /workspace/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
