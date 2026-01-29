# 🔧 Engine Switching Debug Fix v1.4.3
## Meyda & Essentia "Failed" Error Resolution

---

## 🐛 Bug Identified

**Symptom:**
```
youtube-integration.js:365 ⚠️ Real-time engine not started: Object
```

When clicking "Apply Engine" for Meyda or Essentia, they fail silently with no detailed error message in the debug log.

**Root Cause:**
The AudioEngineManager is checking for `window.MeydaIntegration` and `window.EssentiaIntegration`, but the underlying libraries (`Meyda` and `EssentiaWASM`) might not be loaded when the check happens, OR there's an error during initialization that's being swallowed.

---

## 🔍 Diagnosis from Console Log

Looking at the debug log, I see:
```javascript
12:47:08 AM ✅ [SUCCESS] Engine started: meyda  // FALSE SUCCESS
12:47:08 AM ✅ [SUCCESS] Engine started: meyda  // DUPLICATE
12:47:07 AM ℹ️ [INFO] Engine stopped: meyda    // STOPPED IMMEDIATELY
```

This shows:
1. Meyda reports "started" **TWICE**
2. It's immediately stopped
3. Then the warning appears: "Real-time engine not started"

**Conclusion:** The engine is being initialized, but **failing during the `initialize()` or `start()` phase**, and the error is not being properly logged.

---

## ✅ Fixes to Apply

### **Fix 1: Add Better Error Logging in MeydaIntegration** ✅

The `loadMeyda()` function checks for `typeof Meyda`, but if it fails, the error message doesn't appear in the debug window.

**File:** `scripts/meyda-integration.js`

**Current Code (Line 136):**
```javascript
if (typeof Meyda !== 'undefined') {
  // Success
} else {
  throw new Error('Meyda not loaded...');
}
```

**Problem:** This error is thrown but might not reach the UI.

**Fix:** Add explicit console logging AND check if Meyda is actually a valid object:

```javascript
if (typeof Meyda !== 'undefined' && Meyda && Meyda.createMeydaAnalyzer) {
  window.devLogger?.log('MEYDA', 'SUCCESS', 'Meyda library validated', {
    hasMeyda: !!Meyda,
    hasCreateMethod: !!Meyda.createMeydaAnalyzer,
    version: Meyda.version || 'unknown'
  });
  this.meyda = Meyda;
} else {
  const errorMsg = 'Meyda library not properly loaded or missing createMeydaAnalyzer method';
  window.devLogger?.log('MEYDA', 'ERROR', errorMsg, {
    typeofMeyda: typeof Meyda,
    Meyda: Meyda,
    hasCreateMethod: Meyda?.createMeydaAnalyzer
  });
  throw new Error(errorMsg);
}
```

---

### **Fix 2: Add Better Error Logging in EssentiaIntegration** ✅

**File:** `scripts/essentia-integration.js`

**Current Code (Line 151):**
```javascript
if (typeof EssentiaWASM !== 'undefined') {
  // Initialize WASM
} else {
  throw new Error('EssentiaWASM not loaded...');
}
```

**Fix:** Add validation for `Essentia` class too:

```javascript
if (typeof EssentiaWASM !== 'undefined' && typeof Essentia !== 'undefined') {
  window.devLogger?.log('ESSENTIA', 'SUCCESS', 'Essentia libraries validated', {
    hasEssentiaWASM: !!EssentiaWASM,
    hasEssentia: !!Essentia
  });
  // Continue with WASM init...
} else {
  const errorMsg = 'Essentia libraries not properly loaded';
  window.devLogger?.log('ESSENTIA', 'ERROR', errorMsg, {
    typeofEssentiaWASM: typeof EssentiaWASM,
    typeofEssentia: typeof Essentia,
    EssentiaWASM: EssentiaWASM,
    Essentia: Essentia
  });
  throw new Error(errorMsg);
}
```

---

### **Fix 3: Catch and Log Errors in AudioEngineManager** ✅

**File:** `scripts/audio-engine-manager.js`

The `switchEngine()` method has a try-catch, but the error might not be showing properly in the debug window.

**Current Code (Line 73):**
```javascript
} catch (error) {
  window.devLogger?.endMark(perfMark);
  window.devLogger?.log('AUDIO_ENGINE', 'ERROR', `Failed to switch to ${engineType}`, error);
  
  // Fallback to custom...
}
```

**Problem:** `error` is being passed as a single argument, but `devLogger.log()` expects `message` as 3rd param.

**Fix:**
```javascript
} catch (error) {
  window.devLogger?.endMark(perfMark);
  window.devLogger?.log('AUDIO_ENGINE', 'ERROR', `Failed to switch to ${engineType}: ${error.message}`, {
    errorName: error.name,
    errorMessage: error.message,
    errorStack: error.stack,
    engineType: engineType
  });
  
  // Also log to console for debugging
  console.error(`[AUDIO_ENGINE] Failed to switch to ${engineType}:`, error);
  
  // Fallback to custom...
}
```

---

### **Fix 4: Add Detailed Error Logging in `initializeMeydaEngine()`** ✅

**File:** `scripts/audio-engine-manager.js` (Line 148-180)

**Current:**
```javascript
async initializeMeydaEngine(audioElement) {
  try {
    if (!window.MeydaIntegration) {
      throw new Error('MeydaIntegration not loaded...');
    }
    
    this.engines.meyda = new window.MeydaIntegration(...)
    await this.engines.meyda.initialize(audioElement);
    this.engines.meyda.start();
    //...
  } catch (error) {
    window.devLogger?.log('AUDIO_ENGINE', 'ERROR', 'Meyda initialization failed', error);
    throw error;
  }
}
```

**Fix:** Add step-by-step logging:

```javascript
async initializeMeydaEngine(audioElement) {
  const perfMark = 'meyda-init';
  window.devLogger?.startMark(perfMark);
  
  try {
    // Step 1: Check if MeydaIntegration class is loaded
    if (!window.MeydaIntegration) {
      throw new Error('MeydaIntegration class not loaded. Check manifest.json includes meyda-integration.js');
    }
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'MeydaIntegration class found ✅');
    
    // Step 2: Check if underlying Meyda library is loaded
    if (typeof Meyda === 'undefined' || !Meyda || !Meyda.createMeydaAnalyzer) {
      throw new Error('Meyda library not loaded. Check manifest.json includes libs/meyda.min.js');
    }
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Meyda library validated ✅', {
      hasMeyda: !!Meyda,
      hasCreateMethod: !!Meyda.createMeydaAnalyzer
    });
    
    // Step 3: Create MeydaIntegration instance
    if (!this.engines.meyda) {
      this.engines.meyda = new window.MeydaIntegration(
        (chord, confidence, meta) => this.handleChordDetection('meyda', chord, confidence, meta)
      );
      window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'MeydaIntegration instance created ✅');
    }
    
    // Step 4: Initialize with audio element
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Initializing Meyda with audio element...', {
      audioElementReady: !!audioElement,
      audioElementType: audioElement?.tagName
    });
    await this.engines.meyda.initialize(audioElement);
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Meyda initialized ✅');
    
    // Step 5: Start analysis
    this.engines.meyda.start();
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Meyda started ✅');
    
    // Step 6: Set as active engine
    this.activeEngine = this.engines.meyda;
    this.engineType = 'meyda';
    this.available.meyda = true;
    
    const initTime = window.devLogger?.endMark(perfMark);
    this.performance.meyda.loadTime = initTime;
    
    window.devLogger?.log('AUDIO_ENGINE', 'SUCCESS', 'Meyda engine fully initialized', {
      initTimeMs: initTime,
      engineReady: !!this.activeEngine
    });
    
  } catch (error) {
    window.devLogger?.endMark(perfMark);
    window.devLogger?.log('AUDIO_ENGINE', 'ERROR', `Meyda initialization failed: ${error.message}`, {
      errorName: error.name,
      errorMessage: error.message,
      errorStack: error.stack,
      step: 'Unknown - check error message'
    });
    console.error('[AUDIO_ENGINE] Meyda initialization failed:', error);
    this.available.meyda = false;
    throw error;
  }
}
```

---

### **Fix 5: Same for Essentia** ✅

Apply the same detailed logging pattern to `initializeEssentiaEngine()`.

---

## 📝 Implementation Plan

1. **Update `meyda-integration.js`** - Add library validation
2. **Update `essentia-integration.js`** - Add library validation
3. **Update `audio-engine-manager.js`** - Add step-by-step logging
4. **Bump version to 1.4.3** in manifest.json
5. **Test engine switching** with detailed console output

---

## 🧪 Expected Output After Fix

When clicking "Apply Engine" for Meyda, you should see:

```
✅ [INFO] MeydaIntegration class found ✅
✅ [INFO] Meyda library validated ✅
✅ [INFO] MeydaIntegration instance created ✅
✅ [INFO] Initializing Meyda with audio element...
✅ [INFO] Meyda initialized ✅
✅ [INFO] Meyda started ✅
✅ [SUCCESS] Meyda engine fully initialized
```

If it fails, you'll see:
```
❌ [ERROR] Meyda initialization failed: [specific error message]
   - errorStack: [full stack trace]
   - step: [which step failed]
```

---

## 🎯 Root Cause Hypothesis

Based on the duplicate "Engine started" messages and immediate stop, I suspect **one of these**:

1. **AudioContext reuse conflict** - Meyda tries to create `MediaElementSource` from a video element that already has one (from Custom engine)
2. **Library not fully loaded** - `Meyda` or `EssentiaWASM` not ready when check happens
3. **WASM initialization failure** - Essentia.js WASM fails to load/initialize
4. **Silent async error** - Promise rejection not being caught

The detailed logging will reveal which one it is! 🎯
