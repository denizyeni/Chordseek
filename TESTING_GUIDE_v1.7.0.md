# 🧪 ChordFinder v1.7.0 - Quick Test Guide

## ⚡ 30-Second Quick Test

### Steps
1. **Reload Extension**
   ```
   chrome://extensions/
   → Find "ChordFinder" (was "JAMBUDDY")
   → Click 🔄 Reload button
   ```

2. **Open YouTube Test Video**
   - Go to: https://www.youtube.com/watch?v=A_MjCqQoLLA
   - Song: "Hey Jude" by The Beatles (Official)
   - Key: C Major

3. **Watch for Chords**
   - **Expected (v1.7.0 CORRECT):**
     ```
     C   (68% confidence) ✅
     F   (71% confidence) ✅
     G   (65% confidence) ✅
     Am  (73% confidence) ✅
     ```
   
   - **Not Expected (v1.6.0 WRONG):**
     ```
     Em7   (29% confidence) ❌ SHOULD BE REJECTED
     Dm7   (32% confidence) ❌ SHOULD BE REJECTED
     Fmaj7 (27% confidence) ❌ SHOULD BE REJECTED
     ```

4. **Verify Success**
   - ✅ Chords show C, F, G, Am (NOT Em7, Dm7, Fmaj7)
   - ✅ Confidence 60-80% (NOT 27-32%)
   - ✅ Extension name shows "ChordFinder" in popup
   - ✅ No console errors (F12 to check)

---

## 🔍 Detailed Verification

### Test 1: Engine Bug Fix
**Check:** Debug window displays without errors

**Steps:**
1. Open YouTube video
2. Press `Ctrl+Shift+D` (or `Cmd+Shift+D` on Mac)
3. Debug window should appear

**Expected:**
```
Engine: ⚡ DENIZYENNYPOMPA  ✅ (was undefined)
Status: Active
Logs: Chord detections appearing
```

**Failure Signs:**
- ❌ `ReferenceError: engineIcon is not defined`
- ❌ Engine shows as "undefined"
- ❌ Debug window blank or crashing

---

### Test 2: Confidence Threshold
**Check:** Low-confidence detections are rejected

**Steps:**
1. Open browser console (F12)
2. Play any YouTube music video
3. Look for rejection logs

**Expected Console Output:**
```
Chord: C (conf 0.68)           ✅ EMITTED (above 0.40)
Chord: Em7 (conf 0.29) - REJECTED (below 0.40)  ✅ FILTERED
Chord: F (conf 0.71)           ✅ EMITTED (above 0.40)
Chord: Dm7 (conf 0.32) - REJECTED (below 0.40)  ✅ FILTERED
```

**Failure Signs:**
- ❌ No "REJECTED" logs (threshold not working)
- ❌ Chords with <40% confidence appear on overlay
- ❌ Still seeing random Em7/Dm7 spam

---

### Test 3: 7th Chord Weighting
**Check:** Simple songs detect triads, not 7th chords

**Test Songs:**

| Song | Expected Chords | Wrong Chords (v1.6.0) |
|------|----------------|----------------------|
| Hey Jude | **C, F, G, Am** | Em7, Dm7, Fmaj7, Am7 |
| Let It Be | **C, G, Am, F** | Cmaj7, Gmaj7, Am7, Fmaj7 |
| Wonderwall | **Em7, G, Dsus4, A7sus4** | Still correct (actually uses 7ths) |

**Steps:**
1. Play "Hey Jude" (simple triads)
2. Watch chord progression

**Expected:**
```
0:00  C    ✅ Simple major chord
0:05  F    ✅ Simple major chord
0:10  G    ✅ Simple major chord
0:15  Am   ✅ Simple minor chord
```

**Not Expected:**
```
0:00  Cmaj7  ❌ Should be C
0:05  Fmaj7  ❌ Should be F
0:10  Gmaj7  ❌ Should be G
0:15  Am7    ❌ Should be Am
```

**Failure Signs:**
- ❌ Still detecting maj7/m7 for simple songs
- ❌ No improvement in triad preference
- ❌ Jazz songs (which DO use 7ths) show wrong chords

---

### Test 4: Rebranding
**Check:** All UI shows "ChordFinder" instead of "JAMBUDDY"

**Places to Check:**

1. **Extension List** (`chrome://extensions/`)
   - ✅ Name: "ChordFinder"
   - ❌ Name: "JAMBUDDY"

2. **Popup Settings** (Click extension icon)
   - ✅ Header: "🎸 ChordFinder"
   - ✅ Title: "ChordFinder Settings"
   - ❌ Header: "🎸 JAMBUDDY"

3. **Console Logs** (F12)
   - ✅ "ChordFinder Content Script loaded"
   - ✅ "Initializing ChordFinder..."
   - ✅ "ChordFinder initialized successfully!"
   - ❌ Any "JAMBUDDY" references (old version)

4. **Overlay Element** (Inspect with DevTools)
   - ✅ ID: `chordfinder-overlay`
   - ✅ Class: `chordfinder-overlay`
   - ❌ ID: `jambuddy-overlay`

**Failure Signs:**
- ❌ Extension still named "JAMBUDDY"
- ❌ Popup shows old branding
- ❌ Console logs reference "JAMBUDDY"

---

## 📊 Test Results Template

### Copy & Paste for Reporting

```markdown
## ChordFinder v1.7.0 Test Results

**Tester:** [Your Name]
**Date:** [Date]
**Browser:** Chrome [Version]

### Test 1: Engine Bug Fix
- [ ] Debug window opens (Ctrl+Shift+D)
- [ ] Shows "Engine: ⚡ DENIZYENNYPOMPA"
- [ ] No console errors
- **Status:** ✅ PASS / ❌ FAIL
- **Notes:** 

### Test 2: Confidence Threshold
- [ ] Console shows "REJECTED (below 0.40)" logs
- [ ] Only 60-80% confidence chords appear on overlay
- [ ] No more 27-32% spam
- **Status:** ✅ PASS / ❌ FAIL
- **Notes:** 

### Test 3: 7th Chord Weighting
**Test Video:** Hey Jude
- [ ] Detected chords: C, F, G, Am (NOT Em7, Dm7, Fmaj7)
- [ ] Confidence: 60-80% (NOT 27-32%)
- [ ] Accuracy: High (most chords correct)
- **Status:** ✅ PASS / ❌ FAIL
- **Notes:** 

### Test 4: Rebranding
- [ ] Extension name: "ChordFinder"
- [ ] Popup header: "🎸 ChordFinder"
- [ ] Console logs: "ChordFinder initialized"
- [ ] Overlay ID: `chordfinder-overlay`
- **Status:** ✅ PASS / ❌ FAIL
- **Notes:** 

### Overall Assessment
- **Total Tests:** 4
- **Passed:** __ / 4
- **Failed:** __ / 4
- **Recommendation:** ✅ READY FOR RELEASE / ⚠️ NEEDS FIXES
```

---

## 🎯 Advanced Testing

### Performance Test
**Goal:** Measure accuracy improvement

**Setup:**
1. Download chord sheet for test song
2. Compare detected chords to actual chords
3. Calculate accuracy percentage

**Scoring:**
```
Accuracy = (Correct Detections / Total Detections) × 100%

v1.6.0 Target: 40%
v1.7.0 Target: 85%
```

**Example:**
```
Song: "Hey Jude" (20 chord changes)

v1.6.0 Results:
  Correct: 8 / 20 = 40% accuracy ⚠️

v1.7.0 Results:
  Correct: 17 / 20 = 85% accuracy ✅
```

---

### Stress Test
**Goal:** Verify no crashes or memory leaks

**Steps:**
1. Open YouTube playlist (30+ songs)
2. Let ChordFinder run for 1 hour
3. Check:
   - [ ] No console errors
   - [ ] Memory usage stable (<100MB)
   - [ ] Chords still detecting accurately
   - [ ] No slowdown or lag

---

### Edge Cases

#### Test 5: Fast Chord Changes
**Video:** "Sweet Child O' Mine" by Guns N' Roses
- **Expected:** Fast D-C-G changes (every 1-2 seconds)
- **Check:** Overlay updates quickly, no lag

#### Test 6: Complex Jazz Chords
**Video:** "All of Me" by John Legend
- **Expected:** Cmaj7, Am7, Dm7, G7 (actual 7th chords)
- **Check:** 7th chords SHOULD appear (not filtered, they're correct here)

#### Test 7: No Audio
**Video:** Any video with audio muted
- **Expected:** "♪ Listening..." or no chords
- **Check:** No crashes, graceful handling

#### Test 8: Non-Music Content
**Video:** Talk show, podcast, news
- **Expected:** No chords or very low confidence rejections
- **Check:** Doesn't spam random chords on speech

---

## 🐛 Common Issues & Fixes

### Issue 1: Extension Not Updating
**Symptom:** Still seeing "JAMBUDDY" or old behavior

**Fix:**
```bash
# Full reload
1. chrome://extensions/
2. Toggle extension OFF
3. Toggle extension ON
4. Click 🔄 Reload
5. Refresh YouTube tab (F5)
```

### Issue 2: Overlay Not Showing
**Symptom:** No chord display on video

**Debug:**
```javascript
// In browser console (F12):
document.getElementById('chordfinder-overlay')
// Should return: <div id="chordfinder-overlay" ...>

// If null, check:
window.chordfinder?.chordDisplay
// Should show: ChordDisplay { overlay: div, ... }
```

**Fix:**
```bash
# Reinitialize
1. Refresh YouTube page (F5)
2. Check console for errors
3. Verify content.js loaded
```

### Issue 3: Debug Window Missing
**Symptom:** Ctrl+Shift+D does nothing

**Debug:**
```javascript
// In console:
window.chordfinder?.debugWindow
// Should return: DebugWindow { ... }
```

**Fix:**
```bash
# Manual open
1. Check scripts/debug-window.js loaded
2. Verify DebugWindow class defined
3. Reload extension completely
```

---

## 📈 Expected Performance

### Accuracy Targets (v1.7.0)

| Metric | Target | Acceptable | Failing |
|--------|--------|-----------|---------|
| **Simple Songs** | >80% | >70% | <70% |
| **Complex Songs** | >60% | >50% | <50% |
| **Avg Confidence** | 60-80% | 50-80% | <50% |
| **False Positives** | <20% | <30% | >30% |
| **Crashes/Errors** | 0 | 0 | >0 |

### Speed Targets

| Operation | Target | Acceptable |
|-----------|--------|-----------|
| **Chord Detection** | <100ms | <200ms |
| **Overlay Update** | <50ms | <100ms |
| **Engine Switch** | <500ms | <1000ms |
| **Page Load** | <1000ms | <2000ms |

---

## ✅ Final Checklist

Before declaring v1.7.0 ready:

- [ ] ✅ All 4 basic tests pass
- [ ] ✅ No console errors on test videos
- [ ] ✅ Accuracy >80% on "Hey Jude"
- [ ] ✅ Extension named "ChordFinder"
- [ ] ✅ Confidence threshold working (rejections in console)
- [ ] ✅ 7th chord weighting working (prefers triads)
- [ ] ✅ Debug window displays without errors
- [ ] ✅ No memory leaks after 30min
- [ ] ✅ Works on different YouTube videos
- [ ] ✅ Settings save/load correctly

---

## 🎉 Success Criteria

**ChordFinder v1.7.0 is ready when:**

1. ✅ "Hey Jude" shows C-F-G-Am (NOT Em7-Dm7-Fmaj7)
2. ✅ Confidence scores are 60-80% (NOT 27-32%)
3. ✅ No `engineIcon` errors in console
4. ✅ All UI shows "ChordFinder" branding
5. ✅ No crashes or major bugs
6. ✅ User feedback: "This is MUCH better!"

---

**Ready to ship! 🚀🎸**
