// 简单的本地服务器启动脚本
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const port = process.env.PORT || 8000;

// MIME 类型映射
const mimeTypes = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
    // 解析 URL
    const parsedUrl = url.parse(req.url);
    let pathname = parsedUrl.pathname;
    
    // 如果是根路径，返回 index.html
    if (pathname === '/') {
        pathname = '/index.html';
    }
    
    // 构建文件路径
    const filePath = path.join(__dirname, pathname);
    
    // 检查文件是否存在
    fs.access(filePath, fs.constants.F_OK, (err) => {
        if (err) {
            // 文件不存在，返回 404
            res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(`
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>404 - 页面未找到</title>
                    <style>
                        body { 
                            font-family: 'Microsoft YaHei', sans-serif; 
                            text-align: center; 
                            padding: 50px;
                            background: linear-gradient(135deg, #ffeef8 0%, #f8f4ff 100%);
                        }
                        .error-container {
                            max-width: 500px;
                            margin: 0 auto;
                            background: white;
                            padding: 40px;
                            border-radius: 20px;
                            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                        }
                        h1 { color: #e91e63; font-size: 4rem; margin: 0; }
                        p { color: #666; font-size: 1.2rem; }
                        a { color: #e91e63; text-decoration: none; }
                        a:hover { text-decoration: underline; }
                    </style>
                </head>
                <body>
                    <div class="error-container">
                        <h1>404</h1>
                        <p>抱歉，您访问的页面不存在</p>
                        <p><a href="/">返回首页</a></p>
                    </div>
                </body>
                </html>
            `);
            return;
        }
        
        // 读取文件
        fs.readFile(filePath, (err, data) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end('服务器内部错误');
                return;
            }
            
            // 获取文件扩展名
            const ext = path.extname(filePath);
            const contentType = mimeTypes[ext] || 'application/octet-stream';
            
            // 设置响应头
            res.writeHead(200, { 
                'Content-Type': contentType + (contentType.startsWith('text/') ? '; charset=utf-8' : '')
            });
            
            // 返回文件内容
            res.end(data);
        });
    });
});

server.listen(port, () => {
    console.log(`🌸 美丽时光美容院预约系统已启动`);
    console.log(`🚀 服务器运行在: http://localhost:${port}`);
    console.log(`📱 请在浏览器中打开上述地址访问系统`);
    console.log(`⭐ 按 Ctrl+C 停止服务器`);
});

// 优雅关闭
process.on('SIGINT', () => {
    console.log('\n👋 正在关闭服务器...');
    server.close(() => {
        console.log('✅ 服务器已关闭');
        process.exit(0);
    });
});