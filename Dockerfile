FROM node:18-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci --only=production

COPY dist ./dist

EXPOSE 9000
CMD ["node", "dist/app.js"]
