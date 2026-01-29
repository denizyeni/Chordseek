# JAMBUDDY Testing Guide

## Installation Steps

### 1. Load Extension in Chrome

1. Open Chrome and navigate to: `chrome://extensions/`
2. Enable **Developer Mode** (toggle in top-right corner)
3. Click **"Load unpacked"**
4. Navigate to: `/Users/denizyeni/Desktop/deneme/yenyy/GITAR BUDDY`
5. Click **"Select"**

The extension should now appear in your extensions list.

### 2. Verify Installation

- Check that JAMBUDDY icon appears in extensions
- Look for any errors in the extension card
- If errors appear, click "Errors" to see details

## Testing Scenarios

### Test 1: Basic Chord Display (Verify Parser Improvements)

**Goal**: Verify improved chord extraction and timing distribution

**Steps**:
1. Go to YouTube: https://www.youtube.com/watch?v=XfR9iY5y94s
   (Radiohead - Creep - ~4 minutes long)
2. Press `Ctrl+Shift+D` to open debug window
3. Wait for chord fetching to complete
4. Check debug logs for:
   - ✅ "Distributing X chords across Y seconds" message
   - ✅ Average duration per chord (should be ~240s/chord_count, NOT 4s)
   - ✅ "Found X chord lines out of Y total lines" (should be fewer lines than before)

**Expected Results**:
- Chords distributed across ~240 seconds (video duration)
- Debug shows video duration being used
- Chord overlay displays and updates as video plays
- Fewer total chords extracted (better filtering removed lyrics)

**What Changed**:
- ❌ OLD: All chords 4 seconds apart (hardcoded)
- ✅ NEW: Chords distributed evenly across actual video duration

### Test 2: YouTube Ad Detection

**Goal**: Verify chords don't display during ads

**Steps**:
1. Find a YouTube video with pre-roll ads (or use AdBlock disable)
2. Start playing the video
3. Open debug window (`Ctrl+Shift+D`)
4. Watch for debug messages during ad

**Expected Results During Ad**:
- ✅ Debug log: "YouTube ad detected, pausing chords"
- ✅ Chord overlay is HIDDEN during ad
- ✅ No chord updates in overlay

**Expected Results After Ad**:
- ✅ Debug log: "Ad finished, resuming chords"
- ✅ Debug log: "Initializing chords after ad" (if not already initialized)
- ✅ Chord overlay appears and starts updating
- ✅ Chords sync with video playback

**What Changed**:
- ❌ OLD: Extension would break or show wrong chords during ads
- ✅ NEW: Detects ads and pauses chord display automatically

### Test 3: Chord Timing Accuracy

**Goal**: Verify chords change at appropriate intervals

**Steps**:
1. Load a song with known chord count (check debug window)
2. Note the video duration (e.g., 180 seconds)
3. Note the chord count (e.g., 30 chords)
4. Calculate expected interval: 180s / 30 = 6 seconds per chord
5. Watch the chord overlay as video plays
6. Verify chords change approximately every 6 seconds

**Expected Results**:
- ✅ Chords change at regular intervals
- ✅ Interval matches video_duration / chord_count
- ✅ Different songs have different intervals (not always 4s)

**Manual Calculation**:
```
Video Duration: [check YouTube player]
Chord Count: [check debug window "Total Chords: X"]
Expected Interval: duration / count
```

### Test 4: Debug Window URL

**Goal**: Verify debug window shows correct tab source URL

**Steps**:
1. Load any YouTube song
2. Open debug window (`Ctrl+Shift+D`)
3. Look at "UG Match" section
4. Click "Open Tab" link

**Expected Results**:
- ✅ Link opens to actual chord/tab page (e.g., e-chords.com/chords/...)
- ✅ NOT an artist page
- ✅ Page contains the actual chords

**What to Check**:
- URL should contain the song name
- Page should display chord content

### Test 5: Chord Line Filtering

**Goal**: Verify improved chord vs lyric detection

**Steps**:
1. Open debug window (`Ctrl+Shift+D`)
2. Load a song
3. Check debug logs for "Found X chord lines out of Y total lines"
4. Click "Open Tab" to see the source
5. Compare chord count in debug vs actual chords in tab

**Expected Results**:
- ✅ Fewer chord lines detected than total lines
- ✅ Section headers (Intro, Verse, Chorus) NOT counted as chords
- ✅ Lyric lines NOT counted as chords
- ✅ Only lines with high chord density counted

**What Changed**:
- ❌ OLD: 30% chord density threshold (too loose, caught lyrics)
- ✅ NEW: 50% chord density OR 80% with multiple chords (stricter filtering)

### Test 6: Autochord Infrastructure (Placeholder)

**Goal**: Verify autochord module loads without errors

**Steps**:
1. Open Chrome DevTools (F12)
2. Go to Console tab
3. Type: `window.AutochordIntegration`
4. Press Enter

**Expected Results**:
- ✅ Shows: `class AutochordIntegration { ... }`
- ✅ NOT: `undefined`
- ✅ No errors in console about autochord-integration.js

**What Changed**:
- ✅ NEW: Autochord infrastructure ready for future real-time detection
- Currently in placeholder mode (does nothing but is ready)

## Common Issues & Debugging

### Issue: No chords appear

**Check**:
1. Open debug window (`Ctrl+Shift+D`)
2. Look for error messages in red
3. Check console (F12) for errors
4. Verify video is playing (not paused at 0:00)

**Possible Causes**:
- No matching tabs found (debug will show "No matches found")
- Tab parsing failed (check error logs)
- Video is an ad (check for "ad detected" message)

### Issue: Chord overlay is invisible

**Check**:
1. Open Chrome DevTools (F12)
2. Go to Elements tab
3. Search for `id="jambuddy-chord-overlay"`
4. Check if element exists
5. Check computed styles for `display` and `opacity`

**Should be**:
- `display: flex` (or block)
- `opacity: 1`
- `visibility: visible`

### Issue: All chords still 4 seconds apart

**Check**:
1. Open debug window
2. Look for "Distributing X chords across Y seconds" message
3. Check if it says "avg X.Xs per chord"
4. Verify video duration is being detected

**If still 4 seconds**:
- Video duration might be 0 (not loaded yet)
- Check console for errors in extractChordsFromText
- Verify changes were saved and extension reloaded

### Issue: Ads still break extension

**Check**:
1. Open debug window during ad
2. Look for "YouTube ad detected" message
3. If not appearing, check console for errors in checkIfAd()

**Debug**:
- Open Chrome DevTools during ad
- Check Elements tab for ad indicators:
  - `.video-ads.ytp-ad-module`
  - `.ytp-ad-skip-button`
  - `.html5-video-player.ad-showing`

## Reload Extension After Changes

**Important**: After making any code changes:

1. Go to `chrome://extensions/`
2. Find JAMBUDDY
3. Click the **reload icon** (circular arrow)
4. Refresh any open YouTube tabs

## Debug Console Commands

Open Chrome DevTools Console (F12) on YouTube page:

```javascript
// Check if scripts loaded
window.MultiSourceScraper
window.YouTubeIntegration
window.AutochordIntegration
window.ChordDisplay

// Check current video integration
// (After scripts initialize)

// Force open debug window
window.postMessage({ type: 'TOGGLE_DEBUG' }, '*');
```

## Expected Debug Window Messages

When everything works correctly, you should see:

```
[Info] Searching chord websites...
[Success] Best match from E-Chords
[Info] Fetching tab content...
[Info] Video duration: 240s
[Info] Found 45 chord lines out of 320 total lines
[Info] Distributing 34 chords across 240 seconds (avg 7.1s per chord)
[Success] Extracted 34 chords from tab
[Success] Loaded 34 chords
```

During ads:
```
[Warning] YouTube ad detected, pausing chords
[Success] Ad finished, resuming chords
```

## Performance Monitoring

### Check CPU Usage

1. Open Chrome Task Manager (Shift+Esc)
2. Find "Extension: JAMBUDDY"
3. Monitor CPU and Memory

**Expected**:
- CPU: <5% while idle
- CPU: <10% during playback
- Memory: <50MB

### Check Ad Detection Overhead

Ad detection runs every 500ms (2 checks/second).

**Expected Impact**: Negligible (<1% CPU)

If high CPU usage:
- Check console for error loops
- Verify `stopAdDetection()` is called on cleanup

## Test Results Template

Use this template to record your findings:

```markdown
## Test Results - [Date]

### Test 1: Basic Chord Display
- [ ] Chords appear
- [ ] Timing uses video duration (not 4s)
- [ ] Debug shows distribution message
- Notes: _______

### Test 2: Ad Detection
- [ ] Chords hidden during ad
- [ ] Debug logs ad detection
- [ ] Chords resume after ad
- Notes: _______

### Test 3: Timing Accuracy
- Video: _____ (duration: ___s)
- Chord count: _____
- Expected interval: _____s
- Actual interval: _____s
- [ ] PASS / [ ] FAIL
- Notes: _______

### Test 4: Debug URL
- [ ] Opens correct tab source
- [ ] Not artist page
- Notes: _______

### Test 5: Filtering
- Total lines in tab: _____
- Chord lines detected: _____
- [ ] Reasonable ratio
- Notes: _______

### Test 6: Autochord Infrastructure
- [ ] Module loads without errors
- [ ] window.AutochordIntegration exists
- Notes: _______

### Overall Status
- [ ] Ready for production
- [ ] Needs more work
- Critical issues: _______
```

## Next Steps After Testing

Based on test results:

1. **If all tests pass**: 
   - Mark Task 4 as "needs reproduction" or "works correctly"
   - Consider investigating Ultimate Guitar 404s
   - Plan Autochord.js actual implementation

2. **If chord update bug reproduced**:
   - Document exact steps to reproduce
   - Check if it's related to specific videos
   - Add logging to chord-display.js updateTime()

3. **If parser still has issues**:
   - Collect examples of problematic tabs
   - Adjust chord density thresholds
   - Add more filtering rules

4. **If ad detection fails**:
   - Document which ad types fail
   - Add more ad indicators
   - Consider MutationObserver approach
