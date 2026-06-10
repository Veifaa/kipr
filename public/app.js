document.addEventListener('DOMContentLoaded', () => {
  const statusBadge = document.getElementById('connection-status');
  const searchForm = document.getElementById('search-form');
  const keywordInput = document.getElementById('keyword-input');
  
  const urlsSection = document.getElementById('urls-section');
  const urlList = document.getElementById('url-list');
  
  const progressSection = document.getElementById('progress-section');
  const progressBar = document.getElementById('progress-bar');
  const progressText = document.getElementById('progress-text');
  
  const contentViewerSection = document.getElementById('content-viewer-section');
  const contentFrame = document.getElementById('content-frame');
  const viewerTitle = document.getElementById('viewer-title');
  const closeViewerBtn = document.getElementById('close-viewer-btn');
  
  const offlineList = document.getElementById('offline-list');
  const toastContainer = document.getElementById('toast-container');

  let ws;
  const connectWebSocket = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      statusBadge.textContent = 'Connected';
      statusBadge.className = 'status-badge connected';
    };

    ws.onclose = () => {
      statusBadge.textContent = 'Disconnected - Retrying...';
      statusBadge.className = 'status-badge disconnected';
      setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = (error) => {
      console.error(error);
      showToast('WebSocket connection error', 'error');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleServerMessage(data);
      } catch (err) {
        console.error(err);
      }
    };
  };

  connectWebSocket();
  renderOfflineList();

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const keyword = keywordInput.value.trim();
    if (!keyword) return;

    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ action: 'search', keyword }));
      progressSection.classList.add('hidden');
      contentViewerSection.classList.add('hidden');
    } else {
      showToast('Not connected to server', 'error');
    }
  });

  closeViewerBtn.addEventListener('click', () => {
    contentViewerSection.classList.add('hidden');
    contentFrame.srcdoc = '';
  });

  function handleServerMessage(data) {
    switch (data.type) {
      case 'search_result':
        renderUrls(data.urls, data.keyword);
        break;
      case 'progress':
        updateProgress(data);
        break;
      case 'complete':
        handleDownloadComplete(data);
        break;
      case 'error':
        showToast(data.message, 'error');
        progressSection.classList.add('hidden');
        break;
      default:
        console.warn('Unknown message type:', data.type);
    }
  }

  function renderUrls(urls, keyword) {
    urlsSection.classList.remove('hidden');
    urlList.innerHTML = '';
    
    if (!urls || urls.length === 0) {
      urlList.innerHTML = `<li><p class="text-muted">No URLs found for keyword "${keyword}"</p></li>`;
      return;
    }

    urls.forEach((url) => {
      const li = document.createElement('li');
      li.className = 'url-item';
      
      const span = document.createElement('span');
      span.className = 'url-link';
      span.textContent = url;
      
      const btn = document.createElement('button');
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = 'Download';
      btn.onclick = () => startDownload(url);

      li.appendChild(span);
      li.appendChild(btn);
      urlList.appendChild(li);
    });
  }

  function startDownload(url) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ action: 'download', url }));
      
      urlsSection.classList.add('hidden');
      contentViewerSection.classList.add('hidden');
      progressSection.classList.remove('hidden');
      progressBar.style.width = '0%';
      progressText.textContent = `0 bytes / ?`;
    } else {
      showToast('Not connected to server', 'error');
    }
  }

  function updateProgress(data) {
    const { loaded, total } = data;
    let percentage = 0;
    
    if (total > 0) {
      percentage = Math.min((loaded / total) * 100, 100);
      progressText.textContent = `${formatBytes(loaded)} / ${formatBytes(total)} (${Math.round(percentage)}%)`;
    } else {
      progressText.textContent = `${formatBytes(loaded)} / Unknown total size`;
      percentage = Math.min((loaded / 1024 / 1024) * 10, 100);
    }
    
    progressBar.style.width = `${percentage}%`;
  }

  function handleDownloadComplete(data) {
    progressSection.classList.add('hidden');
    showToast('Download complete!', 'success');
    
    saveOffline(data.url, data.content, data.contentType);
    showContent(data.url, data.content);
  }

  function saveOffline(url, content, contentType) {
    try {
      const item = {
        url,
        content,
        contentType,
        timestamp: new Date().toISOString()
      };
      
      const key = `offline_${Date.now()}`;
      localStorage.setItem(key, JSON.stringify(item));
      renderOfflineList();
    } catch (e) {
      console.error(e);
      if (e.name === 'QuotaExceededError') {
        showToast('Storage limit exceeded! Cannot save offline.', 'error');
      } else {
        showToast('Failed to save offline.', 'error');
      }
    }
  }

  function renderOfflineList() {
    offlineList.innerHTML = '';
    const items = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith('offline_')) {
        try {
          const data = JSON.parse(localStorage.getItem(key));
          items.push({ key, ...data });
        } catch (e) {
          console.error(e);
        }
      }
    }
    
    items.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (items.length === 0) {
      offlineList.innerHTML = '<p style="color: var(--text-muted); font-size: 0.9rem;">No offline content saved yet.</p>';
      return;
    }

    items.forEach(item => {
      const div = document.createElement('div');
      div.className = 'offline-item';
      div.onclick = () => showContent(item.url, item.content);
      
      const title = document.createElement('div');
      title.className = 'offline-item-title';
      title.textContent = item.url;
      title.title = item.url;
      
      const date = document.createElement('div');
      date.className = 'offline-item-date';
      date.textContent = new Date(item.timestamp).toLocaleString();
      
      div.appendChild(title);
      div.appendChild(date);
      offlineList.appendChild(div);
    });
  }

  function showContent(url, content) {
    urlsSection.classList.add('hidden');
    progressSection.classList.add('hidden');
    contentViewerSection.classList.remove('hidden');
    
    viewerTitle.textContent = `Viewing: ${url}`;
    
    contentFrame.srcdoc = content;
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 5000);
  }

  function formatBytes(bytes, decimals = 2) {
    if (!+bytes) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
  }
});
