const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');
const connect_mongodb = require('./mongodb/index')
const rateLimit = require('express-rate-limit');
const http = require('http');

require('dotenv').config()
if (process.env.NODE_ENV === 'production') {
  require('dotenv').config({ path: './envs/prod.env' });
} else {
  require('dotenv').config({ path: './envs/dev.env' });
}

const app = express(); // 创建express实例

// IP限流器，针对于所有路由
const limiter = rateLimit({
    windowMs: 60 * 1000, // 1 分钟
    max: 100, // 每个 IP 每分钟最多请求 100 次
    message: {
        status: 429,
        msg: '请求过于频繁，请稍后再试', // 自定义消息
    },
    headers: true, // 返回限流信息的 HTTP 头部
});



// 跨域配置（更新为包含api域名）
const allowedOrigins = [
  'http://127.0.0.1:5500',      // 本地测试
  'http://localhost:5173',          // 开发环境
  'https://www.moyunlianzhou.cn',   // 主站域名
  'https://moyunlianzhou.cn',   // 主站域名
  'https://api.moyunlianzhou.cn',   // API域名
];
// 完整CORS配置（包含方法、头部、凭证）
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], // 允许的HTTP方法
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'x-refresh-token',
    'X-Requested-With'
  ], // 允许的请求头部
  credentials: true, // 允许携带凭证（如cookie）
  exposedHeaders: ['x-refresh-token'], // 允许前端访问的响应头部
  maxAge: 86400 // 预检请求缓存时间（1天）
}));

// 中间件
app.use(logger('dev'));
app.use(express.json()); // 针对请求体的中间件
app.use(express.urlencoded({ extended: false })); // 针对请求体的中间件
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public'))); // 静态资源路径中间件
app.use('/uploads', express.static(path.join(__dirname, 'upload/photos'))); // 静态资源路径中间件-负责存储上传图片
app.use(limiter); // 将限流器应用于所有请求

// 引入路由
const indexRouter = require('./routes/index');
const userRouter = require('./routes/userRoute');
const photoRouter = require('./routes/photoRoute');
const albumRouter = require('./routes/albumRoute');
const articleRouter = require('./routes/articleRoute');

// 设置路由前缀
app.use('/api', indexRouter);
app.use('/api/user', userRouter);
app.use('/api/photo', photoRouter);
app.use('/api/album', albumRouter);
app.use('/api/article', articleRouter);
// 只对特定路由进行限流
// app.use('/api', limiter);

// 连接mongodb数据库
connect_mongodb()
// 处理 404 错误
app.use(function (req, res, next) {
    res.status(404).send('未找到该页面');
});


// 同时启动HTTP和HTTPS服务（可选，生产环境建议只开HTTPS）
let server = null
server = http.createServer(app);

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`Memos后端${process.env.PROTOCOL}服务运行在端口 ${PORT}`);
});


module.exports = app;
