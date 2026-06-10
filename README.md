# Offline Web Scraper Hub

A full-stack web application designed to fetch content from predefined URLs by keywords and save it for offline viewing. The application uses WebSockets to seamlessly stream download progress to the client and stores the result locally.

## Features
- **Real-time Download Progress:** Uses WebSockets and chunked HTTP streams to track and push download size/progress from the server to the client.
- **Offline Reading:** Saves fetched content locally using the browser's `LocalStorage` for viewing even when disconnected.
- **Premium UI:** Dark-mode design with smooth CSS animations, glassmorphic elements, and user-friendly toast notifications.
- **Background Fetching:** The backend acts as a proxy, fetching the required URL and streaming it to the client, effectively bypassing normal CORS restrictions on the client.

## Requirements
- Node.js (v14 or newer recommended)

## Installation & Setup (Local)

1. **Clone/Download the Repository**
2. **Install Dependencies:**
   Open a terminal in the project directory and run:
   ```bash
   npm install
   ```
3. **Start the Server:**
   ```bash
   node server.js
   ```
4. **Open the Application:**
   Navigate to `http://localhost:3000` in your web browser.

## Available Keywords
For testing purposes, the server is configured with the following mock keywords:
- `news` (Returns example.com and JSON placeholder posts)
- `tech` (Returns HackerNews and JSON placeholder users)
- `test` (Returns various httpbin endpoints)

## Deployment Instructions

To make the application publicly accessible, you can easily deploy it to platforms like [Render](https://render.com) or [Heroku](https://heroku.com).

### Deploying to Render
1. Create a free account on [Render](https://render.com).
2. Push your project to a GitHub or GitLab repository.
3. On Render, create a new **Web Service**.
4. Connect your repository.
5. Set the **Build Command** to: `npm install`
6. Set the **Start Command** to: `node server.js`
7. Render will automatically expose the port and provide a public URL (e.g., `https://your-app-name.onrender.com`).

### Note on WebSocket Deployments
Most modern PAAS platforms (like Render or Heroku) natively support WebSockets over HTTPS/WSS without additional configuration. The client code is built to automatically detect the protocol (`ws://` or `wss://`) based on how it's served.

## Architecture Highlights
- **Backend:** `Express.js` to serve static files, paired with `ws` (WebSocket) for asynchronous, bidirectional communication. Uses `axios` with `responseType: stream` to read and proxy chunks from the destination URL.
- **Frontend:** Vanilla JavaScript (no build step) for a lightweight footprint, combined with CSS variables and modern layout techniques (Flexbox, Grid) for a responsive design.
