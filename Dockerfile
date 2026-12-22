FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json* bun.lock* ./
RUN npm install

COPY . .

RUN NODE_OPTIONS="--max-old-space-size=4096" npm run build

RUN chmod -R a+rwX /app/data

ENV NODE_ENV=production
ENV PORT=7860

EXPOSE 7860

CMD ["node", "server.ts"]
