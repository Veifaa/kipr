const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const axios = require('axios');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

const keywordDatabase = {
  'news': [
    'https://example.com',
    'https://jsonplaceholder.typicode.com/posts/1',
    'https://jsonplaceholder.typicode.com/posts/2'
  ],
  'tech': [
    'https://news.ycombinator.com',
    'https://jsonplaceholder.typicode.com/users'
  ],
  'test': [
    'https://httpbin.org/html',
    'https://httpbin.org/xml',
    'https://httpbin.org/json'
  ]
};

wss.on('connection', (ws) => {
  console.log('Client connected');

  ws.on('message', async (message) => {
    let data;
    try {
      data = JSON.parse(message);
    } catch (e) {
      return ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
    }

    if (data.action === 'search') {
      const keyword = data.keyword?.toLowerCase().trim();
      const urls = keywordDatabase[keyword] || [];
      ws.send(JSON.stringify({ type: 'search_result', urls, keyword }));
    } 
    else if (data.action === 'download') {
      const targetUrl = data.url;
      if (!targetUrl) {
        return ws.send(JSON.stringify({ type: 'error', message: 'No URL provided' }));
      }

      console.log(`Starting download for: ${targetUrl}`);
      try {
        const response = await axios({
          method: 'GET',
          url: targetUrl,
          responseType: 'stream',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36'
          }
        });

        const totalLength = parseInt(response.headers['content-length'], 10) || 0;
        let downloadedLength = 0;
        let chunks = [];

        response.data.on('data', (chunk) => {
          downloadedLength += chunk.length;
          chunks.push(chunk);
          
          ws.send(JSON.stringify({
            type: 'progress',
            url: targetUrl,
            loaded: downloadedLength,
            total: totalLength
          }));
        });

        response.data.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const contentString = buffer.toString('utf-8');
          
          ws.send(JSON.stringify({
            type: 'complete',
            url: targetUrl,
            content: contentString,
            contentType: response.headers['content-type'] || 'text/plain'
          }));
        });

        response.data.on('error', (err) => {
          ws.send(JSON.stringify({ type: 'error', message: `Stream error: ${err.message}` }));
        });

      } catch (error) {
        console.error(`Download error: ${error.message}`);
        ws.send(JSON.stringify({ type: 'error', message: `Failed to download: ${error.message}` }));
      }
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected');
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
