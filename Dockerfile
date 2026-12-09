
# =====================================
# STAGE 1: BUILD REACT FRONTEND
# =====================================
FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm install

COPY frontend/ ./

ARG VITE_API_URL=/api
ARG VITE_SOCKET_URL=/

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SOCKET_URL=$VITE_SOCKET_URL

RUN npm run build


# =====================================
# STAGE 2: FINAL APPLICATION
# =====================================
FROM node:22-alpine

# Install required packages
RUN apk add --no-cache nginx supervisor

WORKDIR /app

# =====================================
# BACKEND SETUP
# =====================================
COPY backend/package*.json ./backend/

WORKDIR /app/backend

RUN npm install --omit=dev

WORKDIR /app

COPY backend/ ./backend/

# =====================================
# FRONTEND BUILD FILES
# =====================================
COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html

# =====================================
# NGINX CONFIGURATION
# =====================================
COPY nginx-render.conf /etc/nginx/http.d/default.conf

# =====================================
# SUPERVISOR CONFIGURATION
# =====================================
COPY supervisord.conf /etc/supervisord.conf

# Render port
EXPOSE 10000

# Start Backend + Nginx
CMD ["supervisord", "-c", "/etc/supervisord.conf"]
