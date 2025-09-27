# 构建阶段
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .

# 运行阶段
FROM node:18-alpine
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app .

# 暴露后端端口（与 server.js 中监听的端口一致）
EXPOSE 3000

# 启动服务
CMD ["node", "src/server.js"]