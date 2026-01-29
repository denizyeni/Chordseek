# Audio Engine Infrastructure

## Overview

JAMBUDDY now supports **three different chord detection engines** with seamless switching:

1. **Custom Engine** (default) - Zero dependencies, built-in Web Audio API
2. **Meyda** - Advanced feature extraction library
3. **Essentia.js** - Professional music information retrieval (WASM)

## Architecture

```
AudioEngineManager
├── Custom Engine (RealTimeChordEngine)
│   ├── Web Audio API (native)
│   ├── FFT Analysis (4096 size)
│   └── 24 Chord Templates (major/minor)
│
├── Meyda Integration
│   ├── CDN: unpkg.com/meyda@5.6.2
│   ├── Chroma extraction
│   ├── Spectral features (centroid, flatness, rolloff)
│   └── RMS energy detection
│
└── Essentia Integration
    ├── CDN: jsdelivr.net/npm/essentia.js@0.1.3
    ├── WASM module (~2MB)
    ├── HPCP (superior to chroma)
    └── Advanced spectral analysis
```

## Files Created

### 1. `meyda-integration.js` (474 lines)
- **Purpose**: Wrapper for Meyda.js audio feature extraction
- **Key Features**:
  - Automatic CDN loading from unpkg.com
  - Chroma-based chord detection
  - RMS energy thresholding
  - Spectral feature extraction
  - DevLogger integration with categories
  
- **API**:
  ```javascript
  const meyda = new MeydaIntegration(callback);
  await meyda.loadMeyda();           // Load from CDN
  await meyda.initialize(audioEl);   // Setup analyzer
  meyda.start();                     // Begin extraction
  meyda.stop();                      // Pause extraction
  meyda.getStats();                  // Performance metrics
  meyda.exportFeatures();            // Export data (JSON)
  meyda.cleanup();                   // Release resources
  ```

- **Callback Signature**:
  ```javascript
  callback(chordName, confidence, {
    chroma: [...],           // 12-bin normalized chroma
    rms: 0.045,             // Energy level
    spectralCentroid: 2341, // Brightness
    spectralFlatness: 0.23, // Noise vs tonal
    zcr: 0.12,              // Zero crossings
    processingTime: 3.2     // ms
  });
  ```

### 2. `essentia-integration.js` (421 lines)
- **Purpose**: Wrapper for Essentia.js WASM music analysis
- **Key Features**:
  - Async WASM loading (2MB bundle)
  - HPCP computation (Harmonic Pitch Class Profile)
  - Spectral peaks detection
  - Advanced MIR algorithms
  - Performance tracking
  
- **API**:
  ```javascript
  const essentia = new EssentiaIntegration(callback);
  await essentia.loadEssentia();      // Load WASM (~2MB)
  await essentia.initialize(audioEl); // Setup processor
  essentia.start();                   // Begin processing
  essentia.stop();                    // Pause processing
  essentia.getStats();                // Performance metrics
  essentia.exportData();              // Export data (JSON)
  essentia.cleanup();                 // Release resources
  ```

- **Callback Signature**:
  ```javascript
  callback(chordName, confidence, {
    hpcp: [...],          // 12-bin normalized HPCP
    peakCount: 24,        // Number of spectral peaks
    processingTime: 5.1   // ms
  });
  ```

### 3. `audio-engine-manager.js` (391 lines)
- **Purpose**: Unified interface for switching between engines
- **Key Features**:
  - Automatic fallback to custom engine
  - Performance comparison tracking
  - Engine availability detection
  - Graceful error handling
  
- **API**:
  ```javascript
  const manager = new AudioEngineManager(callback);
  
  // Switch engines
  await manager.switchEngine('custom', audioEl);
  await manager.switchEngine('meyda', audioEl);
  await manager.switchEngine('essentia', audioEl);
  
  // Get info
  manager.getCurrentEngineInfo();
  manager.getPerformanceComparison();
  
  // Test all
  await manager.testAllEngines(audioEl);
  
  // Cleanup
  manager.cleanup();
  ```

## DevLogger Integration

All three systems use comprehensive logging:

### Log Categories
- `MEYDA` - Meyda-specific events
- `ESSENTIA` - Essentia-specific events
- `AUDIO_ENGINE` - Engine manager events

### Log Levels
- `INFO` - Initialization, state changes
- `SUCCESS` - Successful operations
- `WARN` - Non-critical issues, fallbacks
- `ERROR` - Failures, exceptions

### Example Logs

```javascript
// Meyda loading
[MEYDA] INFO: Loading Meyda from CDN... { src: "https://unpkg.com/..." }
[MEYDA] SUCCESS: Meyda loaded successfully { version: "5.6.2", loadTimeMs: 342 }

// Essentia WASM
[ESSENTIA] INFO: Loading Essentia.js WASM (~2MB)...
[ESSENTIA] SUCCESS: Essentia.js WASM loaded { loadTimeMs: 1847, wasmReady: true }

// Engine switching
[AUDIO_ENGINE] INFO: Switching to meyda engine... { currentEngine: "custom" }
[AUDIO_ENGINE] SUCCESS: Switched to meyda engine { switchTimeMs: 456 }
```

## Performance Tracking

Each engine tracks:
- **Load Time**: Initial library/WASM load duration
- **Avg Processing Time**: Per-frame analysis time
- **Detections**: Total chords detected
- **Errors**: Failed operations count

Example output:
```javascript
{
  custom: {
    loadTime: 23,
    avgProcessingTime: 2.1,
    detections: 1547,
    errors: 0
  },
  meyda: {
    loadTime: 342,
    avgProcessingTime: 3.4,
    detections: 892,
    errors: 1
  },
  essentia: {
    loadTime: 1847,
    avgProcessingTime: 5.2,
    detections: 634,
    errors: 0
  }
}
```

## How to Use

### Option 1: Use Default (Custom Engine)
No changes needed. Current code already uses custom engine.

### Option 2: Switch to Meyda
```javascript
// In youtube-integration.js or content.js
const engineManager = new AudioEngineManager((chord, conf, meta) => {
  chordDisplay.displayRealTimeChord(chord, conf);
  console.log('Engine:', meta.engine, 'Processing:', meta.processingTime + 'ms');
});

await engineManager.switchEngine('meyda', audioElement);
```

### Option 3: Switch to Essentia
```javascript
await engineManager.switchEngine('essentia', audioElement);
```

### Option 4: Let User Choose
Add to popup.js for user selection:
```javascript
chrome.storage.sync.get(['engine'], (data) => {
  const engine = data.engine || 'custom';
  engineManager.switchEngine(engine, audioElement);
});
```

## Testing

### Access DevLogger
- **Keyboard Shortcuts**:
  - `Ctrl+Shift+L` - Show log summary
  - `Ctrl+Shift+X` - Download logs as JSON

### Test Engine Switching
```javascript
// In browser console on YouTube
const manager = window.audioEngineManager; // exposed globally

// Test all engines
const results = await manager.testAllEngines(document.querySelector('video'));
console.table(results);

// Compare performance
console.table(manager.getPerformanceComparison());
```

## CDN Dependencies

### Meyda
- **URL**: https://unpkg.com/meyda@5.6.2/dist/web/meyda.min.js
- **Size**: ~45KB
- **Load Time**: ~200-500ms (typical)

### Essentia.js
- **URL**: https://cdn.jsdelivr.net/npm/essentia.js@0.1.3/dist/essentia-wasm.web.js
- **Size**: ~2MB (WASM included)
- **Load Time**: ~1-3s (typical)

## Fallback Strategy

The system automatically falls back to custom engine if:
1. CDN loading fails (network issue)
2. Library initialization fails
3. WASM module fails to load
4. Engine crashes during operation

Example:
```javascript
try {
  await manager.switchEngine('essentia', audioEl);
} catch (error) {
  // Automatically falls back to 'custom'
  console.log('Using custom engine as fallback');
}
```

## Next Steps

### Immediate
1. ✅ Infrastructure created (meyda-integration.js, essentia-integration.js)
2. ✅ Manager created (audio-engine-manager.js)
3. ✅ Manifest updated with new scripts
4. ✅ DevLogger integration complete

### Upcoming
1. Add UI controls in popup for engine selection
2. Add engine performance dashboard
3. Implement A/B testing for accuracy comparison
4. Add advanced features:
   - Key detection (Essentia)
   - Beat tracking (Essentia)
   - 7th chords, sus, aug, dim (all engines)

### Configuration Ideas

Add to `popup.html`:
```html
<select id="engine-select">
  <option value="custom">Custom (Fast, Zero Dependencies)</option>
  <option value="meyda">Meyda (Advanced Features)</option>
  <option value="essentia">Essentia (Professional MIR)</option>
</select>
```

## Troubleshooting

### Meyda not loading
- Check browser console for CDN errors
- Verify network connection
- Try alternate CDN: `https://cdn.jsdelivr.net/npm/meyda@5.6.2/dist/web/meyda.min.js`

### Essentia not loading
- WASM requires HTTPS (won't work on `file://`)
- Check SharedArrayBuffer support (Chrome 92+)
- Large file - wait for full download (check Network tab)

### Engine crashes
- Check DevLogger for detailed error traces
- Export logs: `Ctrl+Shift+X`
- File issue with error logs attached

## Performance Recommendations

| Use Case | Recommended Engine | Reason |
|----------|-------------------|--------|
| Default users | Custom | Zero dependencies, fast, reliable |
| Advanced features | Meyda | Spectral analysis, ~45KB |
| Professional | Essentia | HPCP, key detection, 2MB |
| Low bandwidth | Custom | No external loading |
| Research/Analysis | Essentia | Export-quality features |

## License Notes

- **Custom Engine**: MIT (our code)
- **Meyda**: MIT License
- **Essentia.js**: AGPL-3.0 (commercial use requires license)

⚠️ **Important**: If distributing commercially with Essentia, review AGPL-3.0 requirements.
