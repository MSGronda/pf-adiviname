# This code is to make an image of the backend for ECR -> Fargate
FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

COPY src/database/schema.sql ./dist/database/schema.sql
# Npm run build only compiles ts to js, it doesn't pass the .sql file

CMD ["node", "dist/server.js"]
