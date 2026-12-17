const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };
const root = path.join(__dirname, 'dist');
function start(port = 4173) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const type = types[path.extname(file)];
    if (!type || !/^[\w./-]+$/.test(file) || file.includes('..')) return res.writeHead(404).end();
    fs.readFile(path.join(root, file), (err, data) => {
      if (err) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(data);
    });
  }).listen(port, '127.0.0.1');
}
if (require.main === module) {
  start().on('listening', () => console.log('Open http://127.0.0.1:4173'));
}
module.exports = start;
