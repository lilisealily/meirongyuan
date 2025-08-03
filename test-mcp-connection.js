const { spawn } = require('child_process');

// 测试MCP服务器连接
const mcpServer = spawn('node', ['C:\\Users\\1\\AppData\\Roaming\\npm\\node_modules\\@cloudbase\\cloudbase-mcp\\dist\\index.js'], {
  stdio: ['pipe', 'pipe', 'pipe'],
  cwd: process.cwd()
});

// 发送MCP初始化消息
const initMessage = {
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: {
      name: "test-client",
      version: "1.0.0"
    }
  }
};

console.log('发送初始化消息到MCP服务器...');
mcpServer.stdin.write(JSON.stringify(initMessage) + '\n');

mcpServer.stdout.on('data', (data) => {
  console.log('MCP服务器响应:', data.toString());
});

mcpServer.stderr.on('data', (data) => {
  console.log('MCP服务器错误:', data.toString());
});

mcpServer.on('close', (code) => {
  console.log(`MCP服务器进程退出，代码: ${code}`);
});

// 5秒后关闭测试
setTimeout(() => {
  mcpServer.kill();
  process.exit(0);
}, 5000);