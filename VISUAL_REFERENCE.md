# 🎸 JAMBUDDY - Quick Reference

## What You'll See

### 1. Overlay Position (Bottom-Right)
```
YouTube Video Playing
┌────────────────────────────────────┐
│                                    │
│         Video Content              │
│                                    │
│                                    │
│                  ┌─────────────┐   │
│                  │  Cmaj7      │◄──┼─ Chord overlay
│                  │  🎸 Cmaj7   │   │
│                  │ ▓▓▓▓▓░░░░░░ │   │
│                  └─────────────┘   │
└────────────────────────────────────┘
```

### 2. Overlay States

#### Initial State (Just Loaded)
```
┌─────────────┐
│  JAMBUDDY   │ ← Shows extension loaded
│             │
│             │
│ ░░░░░░░░░░░│
└─────────────┘
```

#### Chord Loaded
```
┌─────────────┐
│    G        │ ← Current chord name
│  🎸 G       │ ← Chord diagram (placeholder)
│ ▓▓▓▓▓░░░░░░│ ← Progress through chord
└─────────────┘
```

#### Chord Change Animation
```
┌─────────────┐
│    C        │ ← Briefly glows green
│  🎸 C       │    as chord changes
│ ▓░░░░░░░░░░│ ← Progress resets
└─────────────┘
```

### 3. Debug Console (Ctrl+Shift+D)
```
┌──────────────────────────────────────┐
│ JAMBUDDY Debug Console          [×]  │
├──────────────────────────────────────┤
│ Song Information                     │
│   Title: Creep                       │
│   Artist: Radiohead                  │
│   Video: dQw4w9WgXcQ                │
├──────────────────────────────────────┤
│ Ultimate Guitar Match                │
│   ✓ tabs.ultimate-guitar.com/...   │
├──────────────────────────────────────┤
│ Chord Progression (15 chords)       │
│   G, B7, C, Cm, G, B7, C, Cm...     │
├──────────────────────────────────────┤
│ Console Logs                         │
│   ✅ Overlay created and visible    │
│   ✅ Loaded 15 chords               │
│   🎸 Now playing: G                 │
│   🎸 Now playing: B7                │
│   🎸 Now playing: C                 │
└──────────────────────────────────────┘
```

## Color Guide

### Overlay Colors
- **Border**: Orange (#ff6b35) - Normal state
- **Border (on change)**: Green (#00ff88) - Chord change animation
- **Border (paused)**: Yellow (#ffa500) - Video paused
- **Background**: Dark semi-transparent (rgba(0,0,0,0.9))
- **Text**: White for chord name
- **Progress bar**: Orange gradient

### Console Colors
```
✅ Green  = Success
❌ Red    = Error
⚠️ Yellow = Warning
ℹ️ Blue   = Info
🎸 Orange = Chord event
```

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| **Ctrl+Shift+D** | Toggle debug console |
| **Space** | Play/Pause (YouTube default) |
| **←** | Seek backward (YouTube default) |
| **→** | Seek forward (YouTube default) |

## Common Displays

### Success
```
┌─────────────┐
│    Am7      │
│  🎸 Am7     │
│ ▓▓▓▓▓▓▓░░░░│
└─────────────┘
```

### Loading
```
┌─────────────┐
│  Loading... │
│             │
│ ░░░░░░░░░░░│
└─────────────┘
```

### No Chords Found
```
┌─────────────────────┐
│ No chords available │
│                     │
│ ░░░░░░░░░░░░░░░░░░ │
└─────────────────────┘
```

### Error
```
┌─────────────┐
│  ⚠️ Error   │
│  Try again  │
│ ░░░░░░░░░░░│
└─────────────┘
```

## Expected Behavior

### When Video Starts
1. Overlay appears in bottom-right
2. Shows "JAMBUDDY" initially
3. Fetches chords (2-5 seconds)
4. First chord appears
5. Progress bar starts filling

### During Playback
1. Chord changes every 2-8 seconds
2. Brief green glow on change
3. Progress bar resets and fills
4. Smooth transitions

### When Paused
1. Overlay stays visible
2. Border turns yellow
3. Progress bar freezes
4. Current chord remains displayed

### When Video Ends
1. Overlay fades out
2. Debug console stays open
3. Can replay to see chords again

## Troubleshooting Visual Issues

### Overlay Not Visible
**Check:**
- [ ] Element exists: `document.getElementById('jambuddy-overlay')`
- [ ] Has class "visible": `overlay.classList.contains('visible')`
- [ ] Z-index is high: Should be 10000
- [ ] Not behind YouTube player

**Fix:**
```javascript
// In console:
const overlay = document.getElementById('jambuddy-overlay');
overlay.classList.add('visible');
overlay.style.opacity = '1';
```

### Overlay in Wrong Position
**Check settings:**
- Default: bottom-right
- Can be: top-left, top-right, bottom-left, bottom-right

**Change position:**
```javascript
// In console:
const overlay = document.getElementById('jambuddy-overlay');
overlay.className = 'jambuddy-overlay visible position-top-left';
```

### Chords Not Changing
**Check:**
- Video is playing (not paused)
- Debug console shows "🎸 Now playing:" logs
- Multiple chords in progression

**Possible causes:**
- Only one chord found
- Video time not updating
- updateTime() not being called

### Progress Bar Not Moving
**Check:**
- Chord has duration > 0
- updateProgress() being called
- CSS for .jambuddy-progress is loaded

---

## Quick Test

1. Load YouTube video: "Radiohead - Creep"
2. See overlay appear (bottom-right)
3. Press Ctrl+Shift+D (debug console)
4. Watch for chord changes: G → B7 → C → Cm
5. Progress bar should fill and reset with each chord

**Success criteria:**
- ✅ Overlay visible
- ✅ Shows "JAMBUDDY" initially
- ✅ Chords appear after 2-5 seconds
- ✅ Chords change during playback
- ✅ Progress bar animates
- ✅ Debug console shows logs

---

**Last Updated:** October 2, 2025  
**Status:** Display fixed and documented
