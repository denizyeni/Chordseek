# JAMBUDDY Quick Debugging Guide

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+D` | Toggle user debug window |
| `Ctrl+Shift+L` | Print dev logger summary to console |
| `Ctrl+Shift+X` | Download debug logs as JSON file |

## Console Commands

### Check if Extension Loaded
```javascript
// Should return true if all components loaded
!!window.ChordDisplay && !!window.YouTubeIntegration && !!window.DevLogger
```

### Check Overlay Status
```javascript
// Get overlay element
const overlay = document.getElementById('jambuddy-overlay');

// Check if exists and visible
console.log('Overlay exists:', !!overlay);
console.log('In DOM:', document.body.contains(overlay));
console.log('Visible:', overlay && window.getComputedStyle(overlay).visibility);
console.log('Display:', overlay && window.getComputedStyle(overlay).display);
console.log('Z-Index:', overlay && window.getComputedStyle(overlay).zIndex);
```

### Force Show Overlay
```javascript
// If overlay exists but not visible
const overlay = document.getElementById('jambuddy-overlay');
if (overlay) {
  overlay.style.display = 'block';
  overlay.style.visibility = 'visible';
  overlay.style.opacity = '1';
  console.log('Overlay forced visible');
}
```

### Check ChordDisplay Instance
```javascript
// Access through content script
console.log('ChordDisplay:', jambuddy?.chordDisplay);
console.log('Overlay element:', jambuddy?.chordDisplay?.overlay);
```

### Get Dev Logger Summary
```javascript
jambuddyDevLogger.printSummary();
```

### Export All Logs
```javascript
// Get logs as JSON string
const logs = jambuddyDevLogger.exportLogs();
console.log(logs);

// Or download as file
jambuddyDevLogger.downloadLogs();
```

### Clear Dev Logs
```javascript
jambuddyDevLogger.clear();
```

### Manual Logging
```javascript
const devLog = jambuddyDevLogger;

// Log with category
devLog.log('TEST', 'info', 'Testing message', {data: 'value'});

// Measure performance
devLog.startMark('MyOperation');
// ... do something ...
devLog.endMark('MyOperation'); // Logs duration

// Log DOM state
devLog.logDOMState(document.getElementById('jambuddy-overlay'), 'Overlay');

// Log audio state
devLog.logAudioState(audioContext, 'Main Context');
```

## Common Issues

### ❌ Overlay Not Visible

**Check:**
```javascript
// 1. Does overlay exist?
const overlay = document.getElementById('jambuddy-overlay');
console.log('Exists:', !!overlay);

// 2. Is it in the DOM?
console.log('In DOM:', overlay && document.body.contains(overlay));

// 3. Check computed styles
if (overlay) {
  const styles = window.getComputedStyle(overlay);
  console.log({
    display: styles.display,
    visibility: styles.visibility,
    opacity: styles.opacity,
    zIndex: styles.zIndex,
    position: styles.position
  });
}

// 4. Check bounds
console.log('Bounds:', overlay?.getBoundingClientRect());
```

**Fix:**
```javascript
// Force recreation
if (jambuddy?.chordDisplay) {
  jambuddy.chordDisplay.cleanup();
  jambuddy.chordDisplay.createOverlay();
}
```

### ❌ ChordDisplay is Null

**Check:**
```javascript
console.log('jambuddy object:', jambuddy);
console.log('ChordDisplay class:', window.ChordDisplay);
console.log('ChordDisplay instance:', jambuddy?.chordDisplay);
```

**Fix:**
```javascript
// Reinitialize
if (window.ChordDisplay && !jambuddy.chordDisplay) {
  try {
    jambuddy.chordDisplay = new window.ChordDisplay(jambuddy.settings || {});
    console.log('ChordDisplay reinitialized');
  } catch (error) {
    console.error('Failed to reinitialize:', error);
  }
}
```

### ❌ Real-Time Detection Not Working

**Check:**
```javascript
// 1. Check YouTube integration
console.log('YouTubeIntegration:', jambuddy?.youtubeIntegration);

// 2. Check real-time engine
console.log('RealtimeEngine:', jambuddy?.youtubeIntegration?.realtimeEngine);
console.log('Realtime enabled:', jambuddy?.youtubeIntegration?.realtimeEnabled);

// 3. Check video element
const video = document.querySelector('video');
console.log('Video element:', video);
console.log('Video playing:', video && !video.paused);
```

### ❌ Extension Not Loading

**Check:**
```javascript
// 1. Check for errors in background
chrome.runtime.sendMessage({type: 'PING'}, response => {
  console.log('Background script:', response ? 'OK' : 'ERROR');
});

// 2. Check content scripts loaded
console.log('Scripts loaded:', {
  DevLogger: !!window.DevLogger,
  ChordDisplay: !!window.ChordDisplay,
  YouTubeIntegration: !!window.YouTubeIntegration,
  RealTimeChordEngine: !!window.RealTimeChordEngine
});

// 3. Check for loading errors
jambuddyDevLogger.printSummary();
```

## Debug Checklist

When reporting issues, collect this information:

```javascript
// Run this in console and copy output:
const debugInfo = {
  // Extension status
  extensionLoaded: !!jambuddy,
  scriptsLoaded: {
    DevLogger: !!window.DevLogger,
    ChordDisplay: !!window.ChordDisplay,
    YouTubeIntegration: !!window.YouTubeIntegration,
    RealTimeChordEngine: !!window.RealTimeChordEngine
  },
  
  // Component status
  components: {
    chordDisplay: !!jambuddy?.chordDisplay,
    youtubeIntegration: !!jambuddy?.youtubeIntegration,
    debugWindow: !!jambuddy?.debugWindow
  },
  
  // Overlay status
  overlay: {
    exists: !!document.getElementById('jambuddy-overlay'),
    inDOM: document.body.contains(document.getElementById('jambuddy-overlay')),
    styles: (() => {
      const el = document.getElementById('jambuddy-overlay');
      if (!el) return null;
      const s = window.getComputedStyle(el);
      return {
        display: s.display,
        visibility: s.visibility,
        opacity: s.opacity,
        zIndex: s.zIndex,
        position: s.position
      };
    })()
  },
  
  // Video status
  video: {
    exists: !!document.querySelector('video'),
    playing: (() => {
      const v = document.querySelector('video');
      return v ? !v.paused : null;
    })()
  },
  
  // Errors
  errors: jambuddyDevLogger?.errors.length || 0,
  warnings: jambuddyDevLogger?.warnings.length || 0
};

console.log(JSON.stringify(debugInfo, null, 2));

// Also export full logs
jambuddyDevLogger?.downloadLogs();
```

## Performance Monitoring

```javascript
// Check performance
jambuddyDevLogger.logs.filter(l => l.category === 'PERFORMANCE').forEach(log => {
  console.log(`${log.message}: ${log.timeFormatted}`);
});

// Get average times
const perfLogs = jambuddyDevLogger.logs.filter(l => l.category === 'PERFORMANCE');
const times = {};
perfLogs.forEach(log => {
  const match = log.message.match(/(.*) took ([\d.]+)ms/);
  if (match) {
    const [, name, time] = match;
    if (!times[name]) times[name] = [];
    times[name].push(parseFloat(time));
  }
});

Object.entries(times).forEach(([name, values]) => {
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  console.log(`${name}: ${avg.toFixed(2)}ms avg (${values.length} samples)`);
});
```

## Quick Fixes

### Force Overlay Visible
```javascript
const overlay = document.getElementById('jambuddy-overlay');
if (overlay) {
  overlay.style.cssText = `
    position: fixed !important;
    z-index: 2147483647 !important;
    bottom: 100px !important;
    right: 30px !important;
    display: block !important;
    visibility: visible !important;
    opacity: 1 !important;
    background: rgba(20, 20, 20, 0.98) !important;
    color: white !important;
    border: 3px solid #00ff88 !important;
    padding: 24px !important;
    border-radius: 16px !important;
  `;
  console.log('✅ Overlay forced visible');
}
```

### Restart Extension
```javascript
// Reload page
location.reload();

// Or manually reinitialize
if (window.initializeJambuddy) {
  initializeJambuddy();
}
```

### Test Chord Display
```javascript
// Manually show a chord
if (jambuddy?.chordDisplay?.displayRealTimeChord) {
  jambuddy.chordDisplay.displayRealTimeChord('Cmaj7', 0.85);
  console.log('Test chord displayed');
}
```

## Log Interpretation

### Log Categories
- `INIT` - Initialization events
- `DOM` - DOM manipulation and state
- `AUDIO` - Audio processing
- `NETWORK` - Network requests
- `PERFORMANCE` - Performance measurements
- `SYSTEM` - System events (clear logs, exports, etc.)

### Log Levels
- `debug` - Verbose debugging info
- `info` - Normal information
- `warn` - Warnings (non-critical)
- `error` - Errors (critical)
- `success` - Successful operations

### Reading Timestamps
- Format: `{seconds}.{milliseconds}s`
- Example: `5.234s` = 5 seconds, 234 milliseconds after page load
