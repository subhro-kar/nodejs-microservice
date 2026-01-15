FROM node:18-alpine

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src

EXPOSE 9000
CMD ["node", "src/app.js"]
