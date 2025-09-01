# This code is to make an image of the backend for ECR -> Fargate
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

CMD ["node", "dist/index.js"]
