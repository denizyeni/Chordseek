## JAMBUDDY Version History (Reset)

The versioning has been reset to track the **Real-Time Chord Engine** era separately. Previous history archived in `LEGACY_VERSION_HISTORY.md`.

---

### 0.0.1 - Real-Time Engine MVP (October 2, 2025)
Initial baseline of real-time chord estimation:

**Features**
- Real-time audio capture from YouTube video element
- FFT (AnalyserNode) → Chroma aggregation (12 pitch classes)
- Major/minor triad template cosine similarity matching
- Sliding window smoothing (last 8 frames) + stability hold (600ms)
- Confidence visualization via progress bar color & width
- Pulse animation on accepted chord change
- Automatic lifecycle (play→start, pause/ended→stop, seek→flush buffer)

**Files Added**
- `scripts/realtime-chord-engine.js`

**Files Modified**
- `scripts/youtube-integration.js` (engine integration)
- `scripts/chord-display.js` (displayRealTimeChord API)
- `styles/overlay.css` (pulse animation)

**Known Limitations**
- Only major/minor triads (no 7ths, sus, add9)
- No key detection / transition modeling yet
- Vocal-only or percussive sections may cause low-confidence drift
- Does not currently fuse scraped progression with prediction

**Planned Enhancements**
- Add key bias + simple Markov smoothing
- Add 7th / sus / power chord templates
- Integrate tab-based expected sequence weighting
- Optional Essentia.js HPCP upgrade for improved robustness
- User toggle: Real-time vs Tab Mode

---

Next version: 0.0.2 (target – key detection + extended chord templates)
