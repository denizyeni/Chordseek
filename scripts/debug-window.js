// JAMBUDDY Debug Window
// Displays debugging information and scraper results

class DebugWindow {
  constructor() {
    this.isVisible = false;
    this.logs = [];
    this.maxLogs = 100;
    this.window = null;
    this.createDebugWindow();
    this.setupMessageListener();
  }

  createDebugWindow() {
    // Remove existing debug window
    const existing = document.getElementById('jambuddy-debug');
    if (existing) existing.remove();

    // Create debug window container
    this.window = document.createElement('div');
    this.window.id = 'jambuddy-debug';
    this.window.className = 'jambuddy-debug-window hidden';

    this.window.innerHTML = `
      <div class="debug-header">
        <div class="debug-title">
          🎸 JAMBUDDY Debug Console
        </div>
        <div class="debug-controls">
          <button id="debug-settings" class="debug-btn" title="Open Settings">⚙️</button>
          <button id="debug-copy" class="debug-btn" title="Copy all logs to clipboard">📋</button>
          <button id="debug-clear" class="debug-btn" title="Clear logs">🗑️</button>
          <button id="debug-minimize" class="debug-btn" title="Minimize">➖</button>
          <button id="debug-close" class="debug-btn" title="Close">✖️</button>
        </div>
      </div>
      <div class="debug-content">
        <div class="debug-section">
          <div class="debug-section-title">📝 Song Information</div>
          <div id="debug-song-info" class="debug-info">
            <div>No video detected</div>
          </div>
        </div>
        <div class="debug-section">
          <div class="debug-section-title">🔑 Key Detection Status</div>
          <div id="debug-key-status" class="debug-info">
            <div id="key-status-content" style="opacity: 0.6;">Checking Spotify credentials...</div>
            <button id="setup-spotify-btn" class="spotify-setup-btn" style="display: none;">
              🎵 Configure Spotify API
            </button>
          </div>
        </div>
        <div class="debug-section">
          <div class="debug-section-title">🎵 Real-Time Engine Status</div>
          <div id="debug-engine-status" class="debug-info">
            <div>Waiting for audio...</div>
          </div>
        </div>
        <div class="debug-section">
          <div class="debug-section-title">🎸 Current Chord Detection</div>
          <div id="debug-current-chord" class="debug-info">
            <div>No chords detected yet</div>
          </div>
        </div>
        <div class="debug-section">
          <div class="debug-section-title">📋 Console Logs</div>
          <div id="debug-logs" class="debug-logs">
            <div class="debug-log-item info">Debug window initialized</div>
          </div>
        </div>
      </div>
    `;

    // Add to page
    document.body.appendChild(this.window);

    // Setup event listeners
    this.setupEventListeners();

    // Check Spotify status on initialization
    this.checkSpotifyStatus();

    console.log('Debug window created');
  }

  setupEventListeners() {
    document.getElementById('debug-settings')?.addEventListener('click', () => {
      this.openSettings();
    });

    document.getElementById('debug-copy')?.addEventListener('click', () => {
      this.copyLogsToClipboard();
    });

    document.getElementById('debug-clear')?.addEventListener('click', () => {
      this.clearLogs();
    });

    document.getElementById('debug-minimize')?.addEventListener('click', () => {
      this.window.classList.toggle('minimized');
    });

    document.getElementById('debug-close')?.addEventListener('click', () => {
      this.hide();
    });

    document.getElementById('setup-spotify-btn')?.addEventListener('click', () => {
      this.openSettings();
    });

    // Make window draggable
    this.makeDraggable();
  }

  setupMessageListener() {
    window.addEventListener('message', (event) => {
      if (event.data.type === 'JAMBUDDY_DEBUG') {
        this.handleDebugMessage(event.data);
      }
    });
  }

  handleDebugMessage(message) {
    const { source, data } = message;
    
    if (Array.isArray(data)) {
      const logText = data.map(item => 
        typeof item === 'object' ? JSON.stringify(item, null, 2) : String(item)
      ).join(' ');
      
      this.addLog(logText, 'info', source);
    }
  }

  updateSongInfo(info) {
    const container = document.getElementById('debug-song-info');
    if (container) {
      container.innerHTML = `
        <div><strong>Title:</strong> ${info.title || 'N/A'}</div>
        <div><strong>Artist:</strong> ${info.artist || info.channel || 'N/A'}</div>
        <div><strong>Duration:</strong> ${this.formatTime(info.duration)}</div>
        <div><strong>Video ID:</strong> ${info.videoId || 'N/A'}</div>
        <div><strong>URL:</strong> <a href="${info.url}" target="_blank" style="color: #ff6b35;">Open</a></div>
      `;
    }
    this.addLog(`Song detected: ${info.title} by ${info.artist || info.channel}`, 'success');
  }

  updateEngineStatus(status) {
    const container = document.getElementById('debug-engine-status');
    if (container) {
      const statusColor = status.running ? '#00ff88' : '#ff6b35';
      const engineType = status.engineType || 'custom';
      const engineIcons = {
        'custom': '⚡ DENIZYENNYPOMPA',
        'meyda': '🎵 Meyda',
        'essentia': '🔬 Essentia.js'
      };
      const engineIcon = engineIcons[engineType] || '⚡ DENIZYENNYPOMPA';
      
      container.innerHTML = `
        <div><strong>Engine:</strong> ${engineIcon}</div>
        <div><strong>Status:</strong> <span style="color: ${statusColor}">${status.running ? '▶️ Running' : '⏸️ Stopped'}</span></div>
        <div><strong>Audio Context:</strong> ${status.audioContext || 'Not initialized'}</div>
        <div><strong>Sample Rate:</strong> ${status.sampleRate ? status.sampleRate + ' Hz' : 'N/A'}</div>
        <div><strong>Buffer Size:</strong> ${status.bufferSize || 'N/A'}</div>
        <div><strong>Confidence Threshold:</strong> ${status.confidenceThreshold || '0.40'} (40%)</div>
      `;
    }
    this.addLog(`Engine ${status.running ? 'started' : 'stopped'}: ${status.engineType || 'custom'}`, status.running ? 'success' : 'info');
  }

  updateCurrentChord(chordData) {
    const container = document.getElementById('debug-current-chord');
    if (container && chordData) {
      const confPct = Math.round(chordData.confidence * 100);
      const confColor = confPct >= 80 ? '#00ff88' : confPct >= 60 ? '#ffcc00' : '#ff6b35';
      const confEmoji = confPct >= 80 ? '⭐' : confPct >= 60 ? '✓' : '~';
      
      container.innerHTML = `
        <div style="font-size: 32px; font-weight: bold; color: ${confColor}; margin-bottom: 8px;">
          ${chordData.name || 'N/A'} ${confEmoji}
        </div>
        <div><strong>Confidence:</strong> <span style="color: ${confColor}">${confPct}%</span></div>
        <div><strong>Timestamp:</strong> ${new Date().toLocaleTimeString()}</div>
        ${chordData.chroma ? `<div><strong>Chroma Vector:</strong> [${chordData.chroma.slice(0, 4).map(v => v.toFixed(2)).join(', ')}...]</div>` : ''}
        ${chordData.rms ? `<div><strong>RMS Energy:</strong> ${chordData.rms.toFixed(3)}</div>` : ''}
      `;
    } else {
      container.innerHTML = '<div style="opacity: 0.6;">♪ Listening...</div>';
    }
  }

  // Deprecated - kept for backwards compatibility
  updateUGMatch(matchData) {
    // No longer used - replaced by updateEngineStatus
  }

  // Deprecated - kept for backwards compatibility  
  updateChords(chords) {
    // No longer used - replaced by updateCurrentChord
  }

  addLog(message, type = 'info', source = '') {
    const timestamp = new Date().toLocaleTimeString();
    const log = {
      message,
      type,
      source,
      timestamp
    };

    this.logs.unshift(log);
    
    // Limit log size
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }

    // Update UI
    this.renderLogs();
  }

  renderLogs() {
    const logsContainer = document.getElementById('debug-logs');
    if (logsContainer) {
      const logsHtml = this.logs.map(log => `
        <div class="debug-log-item ${log.type}">
          <span class="log-time">${log.timestamp}</span>
          ${log.source ? `<span class="log-source">[${log.source}]</span>` : ''}
          <span class="log-message">${log.message}</span>
        </div>
      `).join('');

      logsContainer.innerHTML = logsHtml || '<div class="debug-log-item info">No logs</div>';
    }
  }

  clearLogs() {
    this.logs = [];
    this.renderLogs();
    this.addLog('Logs cleared', 'info');
  }

  async copyLogsToClipboard() {
    try {
      // Get song info
      const songInfo = document.getElementById('debug-song-info')?.textContent.trim() || 'No song info';
      
      // Get engine status
      const engineStatus = document.getElementById('debug-engine-status')?.textContent.trim() || 'No engine status';
      
      // Get current chord
      const currentChord = document.getElementById('debug-current-chord')?.textContent.trim() || 'No current chord';
      
      // Format logs
      const formattedLogs = this.logs.map(log => {
        const typeIcon = {
          'info': 'ℹ️',
          'success': '✅',
          'warning': '⚠️',
          'error': '❌',
          'scraper': '🔍'
        }[log.type] || '•';
        
        return `${log.timestamp} ${typeIcon} [${log.type.toUpperCase()}] ${log.message}`;
      }).join('\n');
      
      // Build complete log text
      const logText = `
🎸 JAMBUDDY Debug Log
Generated: ${new Date().toLocaleString()}
==========================================

📝 SONG INFORMATION
${songInfo}

� REAL-TIME ENGINE STATUS
${engineStatus}

� CURRENT CHORD DETECTION
${currentChord}

📋 CONSOLE LOGS
==========================================
${formattedLogs}

==========================================
End of Debug Log
`.trim();

      // Copy to clipboard
      await navigator.clipboard.writeText(logText);
      
      // Show success feedback
      const copyBtn = document.getElementById('debug-copy');
      const originalText = copyBtn.textContent;
      copyBtn.textContent = '✅';
      copyBtn.style.backgroundColor = '#28a745';
      
      setTimeout(() => {
        copyBtn.textContent = originalText;
        copyBtn.style.backgroundColor = '';
      }, 2000);
      
      this.addLog('Logs copied to clipboard', 'success');
      console.log('Debug logs copied to clipboard');
      
    } catch (error) {
      console.error('Failed to copy logs:', error);
      this.addLog('Failed to copy logs: ' + error.message, 'error');
      
      // Fallback: show text in console
      console.log('=== JAMBUDDY DEBUG LOG ===');
      this.logs.forEach(log => console.log(`[${log.type}] ${log.timestamp} - ${log.message}`));
    }
  }

  show() {
    this.isVisible = true;
    this.window.classList.remove('hidden');
    this.addLog('Debug window opened', 'info');
  }

  hide() {
    this.isVisible = false;
    this.window.classList.add('hidden');
  }

  toggle() {
    if (this.isVisible) {
      this.hide();
    } else {
      this.show();
    }
  }

  makeDraggable() {
    const header = this.window.querySelector('.debug-header');
    let isDragging = false;
    let currentX;
    let currentY;
    let initialX;
    let initialY;

    header.addEventListener('mousedown', (e) => {
      if (e.target.classList.contains('debug-btn')) return;
      
      isDragging = true;
      initialX = e.clientX - (this.window.offsetLeft || 0);
      initialY = e.clientY - (this.window.offsetTop || 0);
      
      header.style.cursor = 'grabbing';
    });

    document.addEventListener('mousemove', (e) => {
      if (isDragging) {
        e.preventDefault();
        currentX = e.clientX - initialX;
        currentY = e.clientY - initialY;

        this.window.style.left = currentX + 'px';
        this.window.style.top = currentY + 'px';
        this.window.style.right = 'auto';
        this.window.style.bottom = 'auto';
      }
    });

    document.addEventListener('mouseup', () => {
      isDragging = false;
      header.style.cursor = 'move';
    });
  }

  openSettings() {
    try {
      // Method 1: Try sending message to background script
      chrome.runtime.sendMessage({ 
        type: 'OPEN_OPTIONS_PAGE' 
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.log('[DEBUG] Message failed, trying direct method:', chrome.runtime.lastError);
          this.openSettingsDirect();
        } else {
          this.addLog('Opening ChordFinder settings...', 'info');
        }
      });
    } catch (error) {
      console.error('[DEBUG] Failed to send message:', error);
      this.openSettingsDirect();
    }
  }

  openSettingsDirect() {
    try {
      // Method 2: Direct new tab approach (bypasses ad-blockers)
      const optionsUrl = chrome.runtime.getURL('options.html');
      chrome.tabs.create({ url: optionsUrl }, (tab) => {
        if (chrome.runtime.lastError) {
          console.error('[DEBUG] Failed to create tab:', chrome.runtime.lastError);
          // Method 3: Last resort - window.open
          window.open(optionsUrl, '_blank');
        }
      });
      this.addLog('Opening ChordFinder settings in new tab...', 'info');
    } catch (error) {
      console.error('[DEBUG] All methods failed:', error);
      this.addLog('⚠️ Failed to open settings. Please right-click the extension icon and select "Options"', 'warning');
    }
  }

  async checkSpotifyStatus() {
    try {
      // Check if Spotify credentials are configured
      const result = await chrome.storage.sync.get(['spotifyClientId', 'spotifyClientSecret']);
      const hasCredentials = result.spotifyClientId && result.spotifyClientSecret;
      
      const statusContent = document.getElementById('key-status-content');
      const setupButton = document.getElementById('setup-spotify-btn');
      
      if (hasCredentials) {
        statusContent.innerHTML = `
          <div style="color: #00ff88;">
            ✅ Spotify API configured
            <div style="font-size: 11px; opacity: 0.7; margin-top: 4px;">
              Using professional-grade key detection (95% accuracy)
            </div>
          </div>
        `;
        setupButton.style.display = 'none';
        this.addLog('Spotify API credentials found - enhanced key detection enabled', 'success');
      } else {
        statusContent.innerHTML = `
          <div style="color: #ffcc00;">
            ⚠️ Spotify API not configured
            <div style="font-size: 11px; opacity: 0.7; margin-top: 4px;">
              Configure for 95% accurate key detection
            </div>
          </div>
        `;
        setupButton.style.display = 'block';
        this.addLog('Spotify credentials not found - using fallback key detection', 'warning');
      }
    } catch (error) {
      console.error('[DEBUG] Failed to check Spotify status:', error);
    }
  }

  updateKeyDetectionStatus(keyData) {
    const statusContent = document.getElementById('key-status-content');
    const setupButton = document.getElementById('setup-spotify-btn');
    
    if (statusContent) {
      if (keyData && keyData.key) {
        // Key successfully detected
        const source = keyData.source || 'real-time';
        const sourceIcons = {
          'spotify': '🎵 Spotify',
          'theaudiodb': '� TheAudioDB',
          'real-time': '⚡ Real-time Analysis'
        };
        const sourceIcon = sourceIcons[source] || '⚡ Real-time';
        const confidence = Math.round((keyData.confidence || 0.6) * 100);
        const confColor = confidence >= 90 ? '#00ff88' : confidence >= 70 ? '#ffcc00' : '#ff6b35';
        
        // Show detected key with details
        statusContent.innerHTML = `
          <div style="color: ${confColor}; margin-bottom: 8px;">
            <div style="font-size: 18px; font-weight: bold;">
              🎹 ${keyData.key} ${keyData.mode || 'major'}
            </div>
            <div style="font-size: 11px; opacity: 0.7; margin-top: 4px;">
              Confidence: ${confidence}% • Source: ${sourceIcon}
            </div>
          </div>
          ${keyData.tempo ? `<div style="font-size: 11px; opacity: 0.6;">🎼 Tempo: ${keyData.tempo} BPM</div>` : ''}
          ${keyData.energy !== undefined ? `<div style="font-size: 11px; opacity: 0.6;">⚡ Energy: ${Math.round(keyData.energy * 100)}%</div>` : ''}
        `;
        
        // Hide setup button if key was detected
        if (setupButton) {
          setupButton.style.display = 'none';
        }
        
        this.addLog(`✅ Key detected: ${keyData.key} ${keyData.mode || 'major'} (${confidence}% from ${source})`, 'success');
        
      } else {
        // Key detection failed
        statusContent.innerHTML = `
          <div style="color: #ff6b35;">
            ❌ Key detection failed
            <div style="font-size: 11px; opacity: 0.7; margin-top: 4px;">
              All sources unavailable - using real-time analysis only
            </div>
          </div>
        `;
        
        // Show setup button to encourage Spotify configuration
        if (setupButton) {
          setupButton.style.display = 'block';
        }
        
        this.addLog('⚠️ Key detection unavailable - using real-time chord detection only', 'warning');
      }
    }
  }

  formatTime(seconds) {
    if (!seconds) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
}

// Make available globally
window.DebugWindow = DebugWindow;