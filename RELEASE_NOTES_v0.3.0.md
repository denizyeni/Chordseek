# JAMBUDDY v0.3.0 Release Notes

## 🎸 What's Fixed

### Critical Playback Issues ✅
**Problem**: Chords weren't updating during video playback
- Display stuck on first chord
- Required manual seeking to update
- Rapid chord flashing at start then freeze

**Solution**: 
- Fixed state synchronization in `onTimeUpdate()`
- Video playback state now auto-detected (no dependency on 'play' event)
- Reduced excessive logging causing performance issues
- Chords update smoothly during playback, autoplay, and seeking

### New Feature: Draggable Overlay 🎯
Users can now **click and drag** the chord display to reposition it anywhere on screen!
- Mouse support for desktop
- Touch support for mobile
- Visual feedback during dragging
- Position constrained to screen boundaries
- Cursor changes to indicate draggable state

## 📋 How to Test

1. **Reload the extension**:
   - Go to `chrome://extensions/`
   - Find JAMBUDDY
   - Click reload button (🔄)

2. **Test on YouTube**:
   - Open any YouTube music video (try "Creep - Radiohead")
   - Chords should display and update automatically during playback
   - Click and drag the chord overlay to move it
   - Seek in the video - chords should update immediately

3. **What should work**:
   - ✅ Chords update during normal playback
   - ✅ Chords update during autoplay
   - ✅ Chords update when seeking
   - ✅ No rapid flashing
   - ✅ Clean console (only chord changes logged)
   - ✅ Overlay draggable anywhere on screen

## 🔍 What's in the Console

**Clean output - only chord changes:**
```
🎸 Chord changed at 0.0s: G (index 0)
🎸 Chord changed at 7.6s: B (index 1)
🎸 Chord changed at 15.3s: Cm (index 2)
🎬 Video playing detected via timeupdate, syncing state
```

**Old spammy output (FIXED):**
```
⏱️ Time: 0.1s, Current Index: 0, New Index: 0
⏱️ Time: 0.3s, Current Index: 0, New Index: 0
⏱️ Time: 0.6s, Current Index: 0, New Index: 0
... (hundreds of lines)
```

## ⚠️ Known Limitations

### Chord Timing Algorithm
The current timing system distributes chords **evenly** across the video duration:
- For a 237-second video with 31 chords = 7.6 seconds per chord
- This is a **simplistic approach** that doesn't match actual music structure
- Chords won't align perfectly with the song

**Example**:
- Song might have: `G` for 8 beats, `Am` for 4 beats, `F` for 16 beats
- Current system shows: `G` for 7.6s, `Am` for 7.6s, `F` for 7.6s (all equal)

**Future Enhancement Needed**:
- Parse actual timing markers from tabs when available
- Use smarter distribution based on song structure (verse/chorus detection)
- Allow manual timing adjustments
- Machine learning-based timing prediction

This is documented as a known issue and will be addressed in a future version.

## 📝 Files Changed

- `scripts/youtube-integration.js` - Fixed time update mechanism, added state sync
- `scripts/chord-display.js` - Reduced logging, added drag functionality  
- `VERSION.md` - Created version tracking (NEW)
- `DEBUGGING_LOG.md` - Added Issue #7 documentation

## 🎯 Version History

- **v0.3.0** (Oct 2, 2025) - Fixed chord updates, added draggable overlay
- **v0.2.0** (Oct 2, 2025) - Fixed ad detection, added copy log button
- **v0.1.0** (Oct 1, 2025) - Removed UG, fixed overlay updates, fixed popup
- **v0.0.1** - Initial development

---

**Full details in**:
- `VERSION.md` - Version history
- `DEBUGGING_LOG.md` - Technical debugging documentation (Issue #7)
