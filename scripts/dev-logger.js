// ============================================================================
// JAMBUDDY Developer Debug Logger
// ============================================================================
// Enhanced logging system for developers to diagnose issues
// Separate from user-facing debug window
// ============================================================================

class DevLogger {
  constructor() {
    this.logs = [];
    this.maxLogs = 1000;
    this.enabled = true;
    this.sessionId = this.generateSessionId();
    this.startTime = Date.now();
    
    // Performance tracking
    this.performanceMarks = new Map();
    
    // Error tracking
    this.errors = [];
    this.warnings = [];
    
    console.log(`🔧 DevLogger initialized - Session: ${this.sessionId}`);
  }
  
  generateSessionId() {
    return `jambuddy-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Log a message with context
   * @param {string} category - Category (e.g., 'AUDIO', 'DOM', 'NETWORK')
   * @param {string} level - 'debug', 'info', 'warn', 'error'
   * @param {string} message - Log message
   * @param {object} data - Additional data
   */
  log(category, level, message, data = null) {
    if (!this.enabled) return;
    
    const timestamp = Date.now() - this.startTime;
    const logEntry = {
      timestamp,
      timeFormatted: this.formatTime(timestamp),
      category,
      level,
      message,
      data,
      stack: level === 'error' ? new Error().stack : null
    };
    
    this.logs.push(logEntry);
    
    // Keep only recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
    
    // Track errors and warnings
    if (level === 'error') {
      this.errors.push(logEntry);
    } else if (level === 'warn') {
      this.warnings.push(logEntry);
    }
    
    // Console output with formatting
    const emoji = this.getLevelEmoji(level);
    const style = this.getLevelStyle(level);
    
    if (data) {
      console.log(
        `%c[${category}] ${emoji} ${message}`,
        style,
        data
      );
    } else {
      console.log(`%c[${category}] ${emoji} ${message}`, style);
    }
  }
  
  getLevelEmoji(level) {
    const emojis = {
      debug: '🔍',
      info: 'ℹ️',
      warn: '⚠️',
      error: '❌',
      success: '✅'
    };
    return emojis[level] || 'ℹ️';
  }
  
  getLevelStyle(level) {
    const styles = {
      debug: 'color: #888; font-weight: normal',
      info: 'color: #00aaff; font-weight: bold',
      warn: 'color: #ffaa00; font-weight: bold',
      error: 'color: #ff3333; font-weight: bold; font-size: 14px',
      success: 'color: #00ff88; font-weight: bold'
    };
    return styles[level] || styles.info;
  }
  
  formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    const milliseconds = ms % 1000;
    return `${seconds}.${milliseconds.toString().padStart(3, '0')}s`;
  }
  
  /**
   * Start performance measurement
   */
  startMark(name) {
    this.performanceMarks.set(name, performance.now());
    this.log('PERFORMANCE', 'debug', `Started: ${name}`);
  }
  
  /**
   * End performance measurement
   */
  endMark(name) {
    const startTime = this.performanceMarks.get(name);
    if (startTime) {
      const duration = performance.now() - startTime;
      this.performanceMarks.delete(name);
      this.log('PERFORMANCE', 'info', `${name} took ${duration.toFixed(2)}ms`);
      return duration;
    }
    return null;
  }
  
  /**
   * Log DOM state
   */
  logDOMState(element, label = 'Element') {
    if (!element) {
      this.log('DOM', 'warn', `${label} is null or undefined`);
      return;
    }
    
    const state = {
      id: element.id,
      class: element.className,
      tag: element.tagName,
      inDOM: document.body.contains(element),
      parent: element.parentElement?.tagName,
      children: element.children.length,
      computed: {
        display: window.getComputedStyle(element).display,
        visibility: window.getComputedStyle(element).visibility,
        opacity: window.getComputedStyle(element).opacity,
        position: window.getComputedStyle(element).position,
        zIndex: window.getComputedStyle(element).zIndex
      },
      bounds: element.getBoundingClientRect()
    };
    
    this.log('DOM', 'info', `${label} state`, state);
  }
  
  /**
   * Log audio context state
   */
  logAudioState(audioContext, label = 'AudioContext') {
    if (!audioContext) {
      this.log('AUDIO', 'warn', `${label} is null`);
      return;
    }
    
    const state = {
      state: audioContext.state,
      sampleRate: audioContext.sampleRate,
      currentTime: audioContext.currentTime,
      baseLatency: audioContext.baseLatency,
      outputLatency: audioContext.outputLatency
    };
    
    this.log('AUDIO', 'info', `${label} state`, state);
  }
  
  /**
   * Log network request
   */
  logNetwork(url, method, status, duration) {
    this.log('NETWORK', status >= 400 ? 'error' : 'info', 
      `${method} ${url} - ${status}`,
      { duration: `${duration}ms` }
    );
  }
  
  /**
   * Export logs as JSON
   */
  exportLogs() {
    const exportData = {
      sessionId: this.sessionId,
      startTime: new Date(this.startTime).toISOString(),
      duration: Date.now() - this.startTime,
      logs: this.logs,
      errors: this.errors,
      warnings: this.warnings,
      summary: {
        totalLogs: this.logs.length,
        errorCount: this.errors.length,
        warningCount: this.warnings.length
      }
    };
    
    return JSON.stringify(exportData, null, 2);
  }
  
  /**
   * Download logs as file
   */
  downloadLogs() {
    const data = this.exportLogs();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jambuddy-debug-${this.sessionId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    this.log('SYSTEM', 'success', 'Logs downloaded');
  }
  
  /**
   * Print summary to console
   */
  printSummary() {
    console.log('%c=== JAMBUDDY Debug Summary ===', 'color: #00ff88; font-size: 16px; font-weight: bold');
    console.log(`Session ID: ${this.sessionId}`);
    console.log(`Duration: ${this.formatTime(Date.now() - this.startTime)}`);
    console.log(`Total Logs: ${this.logs.length}`);
    console.log(`Errors: ${this.errors.length}`);
    console.log(`Warnings: ${this.warnings.length}`);
    
    if (this.errors.length > 0) {
      console.log('%cRecent Errors:', 'color: #ff3333; font-weight: bold');
      this.errors.slice(-5).forEach(err => {
        console.log(`  ${err.timeFormatted} - ${err.message}`, err.data);
      });
    }
    
    if (this.warnings.length > 0) {
      console.log('%cRecent Warnings:', 'color: #ffaa00; font-weight: bold');
      this.warnings.slice(-5).forEach(warn => {
        console.log(`  ${warn.timeFormatted} - ${warn.message}`, warn.data);
      });
    }
    
    console.log('%c==============================', 'color: #00ff88; font-size: 16px; font-weight: bold');
  }
  
  /**
   * Clear all logs
   */
  clear() {
    this.logs = [];
    this.errors = [];
    this.warnings = [];
    this.log('SYSTEM', 'info', 'Logs cleared');
  }
}

// Make available globally
window.DevLogger = DevLogger;

// Auto-create instance
if (!window.jambuddyDevLogger) {
  window.jambuddyDevLogger = new DevLogger();
  
  // Add keyboard shortcut for summary (Ctrl+Shift+L)
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'L') {
      window.jambuddyDevLogger.printSummary();
    }
    // Ctrl+Shift+X to download logs
    if (e.ctrlKey && e.shiftKey && e.key === 'X') {
      window.jambuddyDevLogger.downloadLogs();
    }
  });
  
  console.log('%c🔧 DevLogger ready - Press Ctrl+Shift+L for summary, Ctrl+Shift+X to download logs', 
    'color: #00ff88; font-weight: bold');
}
