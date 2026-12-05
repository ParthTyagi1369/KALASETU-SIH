# KALASETU API. Node 22+ runs the TypeScript sources directly (native type
# stripping) and `node:sqlite` is built in, so there is no build step and no
# native module to compile.
FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev || npm install --omit=dev

COPY . .

# The database and uploaded photos must outlive the container.
VOLUME ["/app/data", "/app/uploads"]

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "--disable-warning=ExperimentalWarning", "src/index.ts"]
