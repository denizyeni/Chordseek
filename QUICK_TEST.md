# 🎸 JAMBUDDY Quick Test Reference

## Installation (One-time Setup)

1. **Chrome Extensions**: `chrome://extensions/`
2. **Enable Developer Mode** (top-right toggle)
3. **Load unpacked** → Select folder: `/Users/denizyeni/Desktop/deneme/yenyy/GITAR BUDDY`
4. ✅ Extension loaded!

## Quick Test (5 Minutes)

### 1. Open YouTube Video
🔗 Try: https://www.youtube.com/watch?v=XfR9iY5y94s (Radiohead - Creep)

### 2. Open Debug Window
⌨️ **Press: `Ctrl+Shift+D`** (or `Cmd+Shift+D` on Mac)

### 3. What to Look For

#### ✅ Parser Improvements (Task 1)
**Look for in debug window:**
```
[Info] Video duration: 238s
[Info] Distributing 34 chords across 238 seconds (avg 7.0s per chord)
```
❌ OLD: Would say 4s for every chord
✅ NEW: Uses actual video duration

#### ✅ Ad Detection (Task 3)
**Play a video with ads, look for:**
```
[Warning] YouTube ad detected, pausing chords
[Success] Ad finished, resuming chords
```
- Chord overlay should **hide during ads**
- Chord overlay should **reappear after ads**

#### ✅ Debug URL (Task 2)
**In debug window, click "Open Tab" link:**
- Should open the actual chord/tab page
- NOT an artist page
- Page should show chords

#### ✅ Better Filtering (Task 1)
**Compare these numbers:**
```
[Info] Found 45 chord lines out of 320 total lines
```
- Chord lines should be much less than total lines
- Means it's filtering out lyrics and section headers

## Expected Behavior

### ✅ Chords Should:
- Appear when video plays
- Change at regular intervals (based on video length)
- Hide during ads
- Show different intervals for different songs

### ❌ Chords Should NOT:
- Always change every 4 seconds
- Display during YouTube ads
- Show lyrics mixed with chords
- Show section headers (Intro, Verse, etc.) as chords

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+D` | Toggle debug window |
| `F12` | Open Chrome DevTools |
| `Shift+Esc` | Chrome Task Manager |

## Common Issues

### "No chords appear"
1. Check debug window for errors (red messages)
2. Verify video is playing (not paused at start)
3. Some songs may not have tabs available

### "Still seeing 4 seconds between chords"
1. Reload extension: `chrome://extensions/` → Click reload icon
2. Hard refresh YouTube page: `Ctrl+Shift+R`
3. Check debug for "Video duration: 0s" (means not loaded yet)

### "Extension doesn't load"
1. Check for errors at `chrome://extensions/`
2. Click "Errors" button on extension card
3. Run `./validate.sh` from terminal

## Reload After Code Changes

**Always do this after making changes:**
1. Go to `chrome://extensions/`
2. Find JAMBUDDY
3. Click **reload icon** (circular arrow)
4. Refresh YouTube tab (`F5`)

## Test Videos Recommendations

- **Short song** (~2 min): Test timing on short videos
- **Long song** (~5 min): Verify timing scales properly
- **Popular song**: Better chance of finding chords
- **Video with ads**: Test ad detection (disable ad blocker)

## What Changed - Quick Summary

| Feature | Before | After |
|---------|--------|-------|
| **Timing** | All chords 4s apart (hardcoded) | Distributed across video duration |
| **Filtering** | 30% chord density (caught lyrics) | 50% chord density (stricter) |
| **Ads** | Extension broke during ads | Detects and pauses during ads |
| **Debug URL** | Already correct | Already correct ✓ |
| **Autochord** | Not prepared | Infrastructure ready |

## Report Results

After testing, note:
- ✅ What works well
- ❌ What still has issues
- 🤔 Anything unexpected

See full testing guide: `TESTING_GUIDE.md`

---
**Need Help?** Check `TESTING_GUIDE.md` for detailed instructions
**Made Changes?** Run `./validate.sh` before reloading
