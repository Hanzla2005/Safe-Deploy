FROM node:18-alpine
WORKDIR /app
COPY package.json .
COPY index.js .
EXPOSE 3001
ENV PORT=3001
HEALTHCHECK --interval=10s --timeout=3s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1
CMD ["node", "index.js"]
