# Base Node.js runtime image
ARG NODE_VERSION=22
FROM node:${NODE_VERSION}-alpine

# Run Express in production mode inside the container
ENV NODE_ENV=production

WORKDIR /usr/src/app

# Install production dependencies first for better layer caching
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev

# Copy remaining application source files
COPY --chown=node:node . .

# Drop root privileges before running the server
USER node

# Document the listening port
EXPOSE 5000

# Start the HTTP server entry point
CMD ["node", "server.js"]
