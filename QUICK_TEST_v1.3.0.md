# QUICK TEST GUIDE - v1.3.0
## Verify All Three Engines Work

## 🚀 Quick Start

1. **Reload Extension**
   - Go to `chrome://extensions`
   - Find "JAMBUDDY"
   - Click the reload icon 🔄

2. **Open YouTube Video**
   - Go to https://www.youtube.com/watch?v=N4bFqW_eu2I
   - Play the video

3. **Open Console**
   - Press `F12`
   - Click "Console" tab

---

## ✅ Test 1: Custom Engine (Default)

**Expected:**
```
✅ Meyda loaded from local files
✅ Essentia.js loaded from local files
📊 Using AudioEngineManager...
✓ Using custom engine for chord detection
Engine: ⚡ CUSTOM
```

**Verify:**
- [ ] Chord overlay appears
- [ ] Shows chord names (Am, F, C, etc.)
- [ ] No CDN errors
- [ ] Debug window (Ctrl+Shift+D) shows "⚡ CUSTOM"

---

## ✅ Test 2: Switch to Meyda

**Steps:**
1. Click JAMBUDDY icon (puzzle piece)
2. Select "🎵 Meyda" radio button
3. Click "Apply Engine"

**Expected Console:**
```
🔄 Switching engine from custom to meyda...
Meyda loaded from local files
✅ Switched to meyda engine successfully
```

**Verify:**
- [ ] No errors
- [ ] Chords still displaying
- [ ] Debug window shows "🎵 MEYDA"
- [ ] Network tab: no requests to unpkg.com or cdn.jsdelivr.net

---

## ✅ Test 3: Switch to Essentia

**Steps:**
1. Click JAMBUDDY icon
2. Select "🔬 Essentia.js" radio button
3. Click "Apply Engine"

**Expected Console:**
```
🔄 Switching engine from meyda to essentia...
Essentia WASM module already loaded from local files
Initializing Essentia with local WASM
✅ Switched to essentia engine successfully
```

**Verify:**
- [ ] No errors
- [ ] Chords still displaying
- [ ] Debug window shows "🔬 ESSENTIA"
- [ ] Network tab: WASM loaded from `chrome-extension://[id]/libs/essentia-wasm.web.wasm`
- [ ] NO requests to cdn.jsdelivr.net

---

## ✅ Test 4: Offline Mode

**Steps:**
1. Disconnect from internet (turn off Wi-Fi)
2. Reload extension
3. Navigate to a YouTube video (from cache/history)
4. Try switching engines

**Expected:**
- [ ] All three engines still work
- [ ] No network errors
- [ ] Libraries load from local files
- [ ] Chord detection works normally

---

## ✅ Test 5: Settings Persistence

**Steps:**
1. Switch to Meyda
2. Close popup
3. Reload page
4. Open popup again

**Expected:**
- [ ] "🎵 Meyda" is still selected
- [ ] Debug window shows "🎵 MEYDA"
- [ ] Meyda engine automatically loads

---

## ❌ Common Issues

### Issue: "Meyda not loaded - check manifest.json"
**Solution:** 
- Reload extension completely
- Check `libs/meyda.min.js` exists
- Verify manifest includes `"libs/meyda.min.js"` in content_scripts

### Issue: "EssentiaWASM not loaded"
**Solution:**
- Reload extension
- Check all Essentia files exist in `libs/`
- Verify manifest includes Essentia files in content_scripts

### Issue: WASM fails to load
**Solution:**
- Check `web_accessible_resources` includes `"libs/*.wasm"`
- Verify `essentia-wasm.web.wasm` exists
- Check console for specific WASM error

### Issue: Still seeing CDN requests
**Solution:**
- Hard reload extension (remove and re-add)
- Clear browser cache
- Check Network tab filter is set to "All"

---

## 📊 Performance Check

Open Debug Window (Ctrl+Shift+D):

### Custom Engine
```
Engine: ⚡ CUSTOM
Status: ▶️ Running
Sample Rate: 44100 Hz
Buffer Size: 4096
```

### Meyda Engine
```
Engine: 🎵 MEYDA
Status: ▶️ Running
Sample Rate: 44100 Hz
Features: Chroma, RMS, Spectral
```

### Essentia Engine
```
Engine: 🔬 ESSENTIA
Status: ▶️ Running
WASM: Loaded
HPCP: Active
```

---

## 🎯 Success Criteria

- ✅ All 3 engines load without errors
- ✅ All 3 engines can be switched between
- ✅ No CDN requests in Network tab
- ✅ Works offline
- ✅ Settings persist
- ✅ Chords display correctly
- ✅ Debug window shows correct engine

---

## 📝 Report Issues

If you encounter problems:

1. **Check console** - Copy exact error message
2. **Check Network tab** - Screenshot any failed requests
3. **Check files** - Run `ls -lh libs/` and verify all files exist
4. **Version check** - Ensure manifest shows "1.3.0"

---

## 🎉 Expected Result

**You should be able to:**
- ✅ Use any of the three engines
- ✅ Switch between them seamlessly
- ✅ Work completely offline
- ✅ See accurate chord detection
- ✅ Have zero external dependencies

**Total self-contained extension with all features working!** 🎸
