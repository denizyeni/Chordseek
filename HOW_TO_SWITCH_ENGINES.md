# 🎛️ How to Switch Audio Engines

JAMBUDDY now supports **3 chord detection engines**. Here's how to switch between them:

## 🎯 Quick Summary

| Engine | Pros | Cons | When to Use |
|--------|------|------|-------------|
| **Custom** | Zero dependencies, fast, reliable | Basic features only | Default, most users |
| **Meyda** | Advanced spectral features, ~45KB | Requires CDN load | Better accuracy |
| **Essentia** | Professional HPCP, key detection | 2MB WASM, slower load | Research/analysis |

---

## 🚀 Method 1: Edit Code (Permanent)

**Location**: `scripts/youtube-integration.js` (line 17)

Change this line:
```javascript
this.engineType = 'custom'; // Change this to switch engines!
```

### To use Custom (default):
```javascript
this.engineType = 'custom';
```

### To use Meyda:
```javascript
this.engineType = 'meyda';
```

### To use Essentia:
```javascript
this.engineType = 'essentia';
```

Then **reload the extension** in Chrome.

---

## 🧪 Method 2: Browser Console (Testing)

1. Open YouTube with JAMBUDDY enabled
2. Open Chrome DevTools (F12)
3. Paste this code:

### Switch to Meyda:
```javascript
(async () => {
  const yt = window.jambuddy?.youtubeIntegration;
  if (yt && yt.engineManager) {
    await yt.engineManager.switchEngine('meyda', document.querySelector('video'));
    console.log('✓ Switched to Meyda engine');
  }
})();
```

### Switch to Essentia:
```javascript
(async () => {
  const yt = window.jambuddy?.youtubeIntegration;
  if (yt && yt.engineManager) {
    await yt.engineManager.switchEngine('essentia', document.querySelector('video'));
    console.log('✓ Switched to Essentia engine');
  }
})();
```

### Switch back to Custom:
```javascript
(async () => {
  const yt = window.jambuddy?.youtubeIntegration;
  if (yt && yt.engineManager) {
    await yt.engineManager.switchEngine('custom', document.querySelector('video'));
    console.log('✓ Switched to Custom engine');
  }
})();
```

---

## 📊 Method 3: Compare All Engines

Run this in the console to test all 3 engines:

```javascript
(async () => {
  const yt = window.jambuddy?.youtubeIntegration;
  const video = document.querySelector('video');
  
  if (!yt?.engineManager) {
    console.error('Engine manager not available');
    return;
  }
  
  console.log('🧪 Testing all engines...\n');
  
  // Test each engine for 10 seconds
  const testDuration = 10000;
  
  for (const engine of ['custom', 'meyda', 'essentia']) {
    console.log(`\n--- Testing ${engine.toUpperCase()} ---`);
    
    try {
      await yt.engineManager.switchEngine(engine, video);
      console.log(`✓ ${engine} loaded successfully`);
      
      // Wait for test duration
      await new Promise(resolve => setTimeout(resolve, testDuration));
      
      // Show stats
      const stats = yt.engineManager.getCurrentEngineInfo();
      console.log(`${engine} stats:`, stats.performance);
      
    } catch (error) {
      console.error(`✗ ${engine} failed:`, error.message);
    }
  }
  
  // Show comparison
  console.log('\n--- Performance Comparison ---');
  console.table(yt.engineManager.getPerformanceComparison().engines);
})();
```

---

## 🔍 Check Current Engine

```javascript
const yt = window.jambuddy?.youtubeIntegration;
console.log('Current engine:', yt?.engineManager?.engineType || yt?.engineType);
console.log('Engine info:', yt?.engineManager?.getCurrentEngineInfo());
```

---

## 📈 View Performance Stats

```javascript
const yt = window.jambuddy?.youtubeIntegration;
if (yt?.engineManager) {
  const comparison = yt.engineManager.getPerformanceComparison();
  console.table(comparison.engines);
}
```

---

## 🎹 DevLogger Integration

All engines log to DevLogger with keyboard shortcuts:

- **`Ctrl+Shift+L`** - Show log summary
- **`Ctrl+Shift+X`** - Download logs as JSON

Look for these categories:
- `[AUDIO_ENGINE]` - Engine switching events
- `[MEYDA]` - Meyda-specific logs
- `[ESSENTIA]` - Essentia-specific logs

---

## 🔧 Troubleshooting

### Meyda won't load
```javascript
// Check if Meyda loaded
console.log('Meyda available:', !!window.Meyda);
console.log('MeydaIntegration available:', !!window.MeydaIntegration);

// Try manual load
const script = document.createElement('script');
script.src = 'https://unpkg.com/meyda@5.6.2/dist/web/meyda.min.js';
document.head.appendChild(script);
```

### Essentia won't load
```javascript
// Check if Essentia loaded
console.log('Essentia available:', !!window.Essentia);
console.log('EssentiaIntegration available:', !!window.EssentiaIntegration);

// Note: Essentia is ~2MB, wait up to 3 seconds for load
```

### Engine crashes
```javascript
// Export logs for debugging
const yt = window.jambuddy?.youtubeIntegration;
if (yt?.engineManager) {
  console.log('Engine stats:', yt.engineManager.getPerformanceComparison());
}

// Use DevLogger to download full logs
// Press: Ctrl+Shift+X
```

---

## 🎮 Future: Add UI Controls

Want to add a dropdown in the popup? Add this to `popup.html`:

```html
<div class="engine-selector">
  <label for="engine">Detection Engine:</label>
  <select id="engine">
    <option value="custom">Custom (Fast)</option>
    <option value="meyda">Meyda (Advanced)</option>
    <option value="essentia">Essentia (Pro)</option>
  </select>
</div>
```

And in `popup.js`:
```javascript
document.getElementById('engine').addEventListener('change', (e) => {
  chrome.storage.sync.set({ engine: e.target.value });
  
  // Send message to content script
  chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, {
      action: 'switchEngine',
      engine: e.target.value
    });
  });
});
```

---

## 📝 Notes

- **Default**: The extension uses `custom` engine by default (line 17 in youtube-integration.js)
- **Auto-fallback**: If Meyda/Essentia fail to load, it automatically falls back to custom
- **Performance**: Custom is fastest, Essentia is slowest but most accurate
- **Network**: Meyda and Essentia require internet (CDN loading)
- **License**: Essentia is AGPL-3.0 (check license for commercial use)

---

## 🎓 Example Output

When switching engines, you'll see:
```
[AUDIO_ENGINE] INFO: Switching to meyda engine... { currentEngine: "custom" }
[MEYDA] INFO: Loading Meyda from CDN... { src: "https://unpkg.com/..." }
[MEYDA] SUCCESS: Meyda loaded successfully { version: "5.6.2", loadTimeMs: 342 }
[AUDIO_ENGINE] SUCCESS: Switched to meyda engine { switchTimeMs: 456 }
✓ Using meyda engine for chord detection
```

And periodic detection logs:
```
[MEYDA] Detected: Am (87%)
[MEYDA] Detected: F (92%)
[MEYDA] Detected: C (95%)
```
