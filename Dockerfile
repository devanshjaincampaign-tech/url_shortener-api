# Dockerfile
# Multi-stage build for smaller production image
#
# Stage 1: Install all dependencies
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Stage 2: Production image
# Only copy what is needed to run the app
FROM node:20-alpine
WORKDIR /app

# Copy dependencies from builder stage
COPY --from=builder /app/node_modules ./node_modules

# Copy application source code
COPY . .

# Run as non-root user for security
# node user is built into the node:alpine image
USER node

# Expose the port the app runs on
EXPOSE 3000

# Start the application
CMD ["node", "app.js"]