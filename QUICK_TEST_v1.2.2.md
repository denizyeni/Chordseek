# QUICK TEST GUIDE v1.2.2

## 🔧 How to Test the Fixes

### Step 1: Reload Extension
1. Open `chrome://extensions`
2. Find "JAMBUDDY"
3. Click the **reload icon** (circular arrow)
4. Check for errors - should load without issues

---

### Step 2: Test Single Overlay
1. Go to any YouTube video (e.g., https://www.youtube.com/watch?v=N4bFqW_eu2I)
2. **Count overlays** - should see **exactly 1** chord overlay (bottom-right)
3. Play the video
4. Overlay should show chord names (e.g., "Am", "E", "F") **NOT "♪ Listening..."**

**✅ PASS:** 1 overlay showing actual chords
**❌ FAIL:** Multiple overlays, or stuck on "Listening"

---

### Step 3: Test Overlay Persistence
1. While on a YouTube video with overlay visible
2. Click a **different video** in the sidebar
3. Wait for new video to load
4. **Count overlays** - still should be **exactly 1**
5. Overlay should update with new video's chords

**✅ PASS:** Same overlay instance, updated content
**❌ FAIL:** Duplicate overlays appear

---

### Step 4: Test Engine Initialization
1. Open Chrome DevTools (F12)
2. Go to **Console** tab
3. Refresh YouTube page
4. Look for:
   - `✓ Using custom engine for chord detection`
   - `✅ RealTimeChordEngine initialized`
5. Should **NOT** see:
   - `TypeError: this.engines.custom.initialize is not a function`
   - `Failed to initialize custom engine`

**✅ PASS:** Engine initializes without errors
**❌ FAIL:** Errors in console

---

### Step 5: Test Engine Switching
1. Click the JAMBUDDY extension icon (top-right)
2. Current selection should show **⚡ Custom** selected
3. Try switching:
   - Click **🎵 Meyda** radio button
   - Click **Apply Engine** button
   - Should see: "✅ Switched to meyda" message
4. Close popup, reopen
5. **🎵 Meyda** should still be selected

**Note:** Meyda/Essentia will fail due to CDN blocking (expected). Should fall back to Custom.

**✅ PASS:** Selection persists, attempts to switch
**❌ FAIL:** Selection resets, or no feedback

---

### Step 6: Test Debug Window
1. On YouTube, press **Ctrl+Shift+D** to open debug window
2. Look at "REAL-TIME ENGINE STATUS" section
3. Check "Engine:" line
4. Should show: `Engine: ⚡ CUSTOM`
5. Try switching engine in popup
6. Debug window should update to show new engine type

**✅ PASS:** Debug window shows correct engine
**❌ FAIL:** Shows wrong engine or doesn't update

---

## 📋 Expected Console Output (Success)

```
JAMBUDDY Content Script loaded
Initializing JAMBUDDY...
Setting up JAMBUDDY components...
🎸 Creating JAMBUDDY overlay...
✅ Overlay injection status: SUCCESS
✅ JAMBUDDY overlay created and forced visible
Initializing YouTube integration...
📂 Loaded engine preference: custom
Video element found, setting up listeners...
🎬 Video playing detected via timeupdate, syncing state
Video started playing
✅ Chord overlay now visible
🎵 Attempting to start real-time engine...
📊 Using AudioEngineManager...
✓ Using custom engine for chord detection
🎵 Chord detected: Am 0.45
🎵 Chord detected: E 0.48
```

---

## ❌ Common Errors (Should NOT See)

### Error 1: Engine Initialization
```
❌ Failed to initialize custom engine: TypeError: this.engines.custom.initialize is not a function
```
**Status:** FIXED in v1.2.2

### Error 2: Overlay Null
```
❌ Cannot show overlay - overlay element is null!
```
**Status:** FIXED in v1.2.2 (singleton pattern)

### Error 3: CSP Violation
```
Refused to load the script 'https://cdn.jsdelivr.net/...' because it violates CSP
```
**Status:** EXPECTED (Essentia/Meyda blocked, will fall back to Custom)

---

## 🎯 Success Criteria

All of the following must be true:

- [ ] Extension loads without manifest errors
- [ ] Exactly 1 overlay on screen
- [ ] Overlay shows chord names (not "Listening")
- [ ] Overlay persists across video navigation
- [ ] No `initialize is not a function` errors
- [ ] Engine selection persists in popup
- [ ] Debug window shows correct engine type
- [ ] Chords update in real-time with music

**If all checked:** ✅ v1.2.2 working perfectly!

**If any unchecked:** ❌ Review error logs and report issue

---

## 🐛 If Something's Still Broken

1. **Hard Refresh:**
   - Remove extension completely
   - Re-add from folder
   - Test again

2. **Check Console:**
   - Open DevTools (F12)
   - Look for specific error messages
   - Note line numbers and error types

3. **Check Debug Window:**
   - Press Ctrl+Shift+D
   - Look at "CONSOLE LOGS" section
   - Check for error/warning messages

4. **Report Issue:**
   - Copy console logs
   - Copy debug window content
   - Describe what you did step-by-step
   - Note which test step failed
