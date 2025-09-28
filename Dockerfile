FROM node:18-alpine

WORKDIR /app

# install deps (use package-lock if present)
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps || npm install --no-audit --prefer-offline

COPY . .

EXPOSE 3000
CMD ["npm", "start"]
