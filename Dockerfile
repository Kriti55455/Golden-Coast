# Golden Coast - static site served by nginx
FROM nginx:1.27-alpine

# Custom server config (adds /health endpoint, gzip, caching)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Site files (assets/ folder is copied too if present)
COPY index.html puzzle.html style.css puzzle.css script.js puzzle.js /usr/share/nginx/html/
COPY assets/ /usr/share/nginx/html/assets/

EXPOSE 80

# Container-level health check (used by Docker and visible in `docker ps`)
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
