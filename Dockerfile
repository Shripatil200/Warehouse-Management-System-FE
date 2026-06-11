# ─── Stage 1: Build ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package descriptors first to leverage Docker layer caching
COPY package.json package-lock.json ./

# Install dependencies (frozen lockfile)
RUN npm ci

# Copy the rest of the application files
COPY . .

# Build the production static bundle (outputs to /app/dist)
RUN npm run build

# ─── Stage 2: Run ─────────────────────────────────────────────────────────────
FROM nginx:1.25-alpine

# Remove default nginx static assets and config
RUN rm -rf /usr/share/nginx/html/*
RUN rm -rf /etc/nginx/conf.d/default.conf

# Copy production assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
