# 🎸 CHORD DETECTION IMPROVEMENTS
## Brainstorming Ideas & Implementation Plan

**Version:** 1.6.0  
**Date:** October 3, 2025  
**Goal:** Maximize chord detection accuracy using multiple strategies

---

## 🎯 Current State Analysis

### **What Works Well:**
✅ Three detection engines (Custom, Meyda, Essentia)  
✅ Real-time FFT-based chroma analysis  
✅ Equal weight templates (v1.5.0)  
✅ MediaElementSource reuse for engine switching  

### **What Needs Improvement:**
❌ No key context awareness  
❌ False positives on 7th chords  
❌ Confusion between similar chords (e.g., C vs Cmaj7)  
❌ No temporal consistency (flickering)  
❌ Limited to triads and 7th chords  
❌ No harmonic context from progression

---

## 💡 IMPROVEMENT IDEAS (Prioritized)

### **🥇 TIER 1: High Impact, Easy Implementation**

#### **1. Key-Aware Chord Filtering** ⭐⭐⭐⭐⭐
**Status:** ✅ IMPLEMENTED (key-aware-chord-filter.js)

**Concept:**
- Fetch song key from API (TheAudioDB, MusicBrainz, Spotify)
- Boost confidence for diatonic chords (in key)
- Penalize non-diatonic chords
- Use common progression patterns

**Implementation:**
```javascript
// Example: Song in C major
const diatonicChords = ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'];

// Boost diatonic by 30%, penalize non-diatonic by 30%
if (diatonicChords.includes(detectedChord)) {
  confidence *= 1.3;
} else {
  confidence *= 0.7;
}
```

**Expected Improvement:** +25-40% accuracy  
**Files:** `key-detection-api.js`, `key-aware-chord-filter.js`  
**Difficulty:** Medium (APIs + filtering logic)

---

#### **2. Temporal Smoothing with Hysteresis** ⭐⭐⭐⭐
**Status:** 🔄 PARTIALLY IMPLEMENTED (basic smoothing exists)

**Concept:**
- Current chord has "sticky" advantage
- Require higher confidence to change chords
- Prevent rapid flickering between similar chords

**Implementation:**
```javascript
class TemporalSmoother {
  constructor() {
    this.currentChord = null;
    this.holdTime = 500; // ms
    this.hysteresisBoost = 1.4; // 40% boost for current chord
  }
  
  smoothChord(candidates, currentTime) {
    if (!this.currentChord) {
      this.currentChord = candidates[0];
      return candidates[0];
    }
    
    // Boost current chord's confidence
    const boosted = candidates.map(c => {
      if (c.chord === this.currentChord.chord) {
        return { ...c, confidence: c.confidence * this.hysteresisBoost };
      }
      return c;
    });
    
    // Re-sort and pick winner
    boosted.sort((a, b) => b.confidence - a.confidence);
    
    // Only change if new chord is significantly better
    if (boosted[0].chord !== this.currentChord.chord) {
      const timeSinceChange = currentTime - this.lastChangeTime;
      if (timeSinceChange < this.holdTime) {
        return this.currentChord; // Too soon, keep current
      }
      this.lastChangeTime = currentTime;
    }
    
    this.currentChord = boosted[0];
    return boosted[0];
  }
}
```

**Expected Improvement:** +15-25% stability  
**Difficulty:** Easy

---

#### **3. Harmonic Series Analysis** ⭐⭐⭐⭐
**Status:** ❌ NOT IMPLEMENTED

**Concept:**
- Analyze overtones/harmonics, not just fundamentals
- Guitar strings produce rich harmonic series (f, 2f, 3f, 4f, ...)
- Use harmonic relationships to validate detected notes

**Implementation:**
```javascript
function analyzeHarmonics(fftData, fundamentalFreq) {
  const harmonics = [1, 2, 3, 4, 5, 6, 8]; // Common strong harmonics
  let harmonicStrength = 0;
  
  harmonics.forEach(h => {
    const harmonicFreq = fundamentalFreq * h;
    const binIndex = freqToBin(harmonicFreq);
    harmonicStrength += fftData[binIndex];
  });
  
  return harmonicStrength / harmonics.length;
}

// Use to validate notes
const expectedHarmonics = analyzeHarmonics(fft, 440); // A4
if (expectedHarmonics > threshold) {
  confidence *= 1.2; // Boost if harmonics match
}
```

**Expected Improvement:** +10-20% accuracy  
**Difficulty:** Medium

---

#### **4. Bass Note Detection & Slash Chords** ⭐⭐⭐⭐
**Status:** ❌ NOT IMPLEMENTED

**Concept:**
- Separately detect lowest note (bass)
- Display slash chords (e.g., `C/E`, `G/B`)
- Improves inversion detection

**Implementation:**
```javascript
function detectBassNote(chroma, fftData) {
  // Focus on low frequencies (60-250 Hz)
  const bassRange = fftData.slice(
    freqToBin(60), 
    freqToBin(250)
  );
  
  // Find dominant bass note
  const bassChroma = computeChromaFromRange(bassRange);
  const bassNote = findPeakNote(bassChroma);
  
  return bassNote;
}

// Combine with chord detection
const chord = detectChord(chroma); // 'C'
const bass = detectBassNote(chroma, fft); // 'E'

if (bass !== chord) {
  return `${chord}/${bass}`; // "C/E"
}
```

**Expected Improvement:** +15-25% for inversions  
**Difficulty:** Medium

---

#### **5. Multi-Frame Voting** ⭐⭐⭐⭐
**Status:** 🔄 PARTIALLY IMPLEMENTED (recent history exists)

**Concept:**
- Don't trust single frame
- Vote across last N frames (e.g., 5-10 frames)
- Majority wins or weighted average

**Implementation:**
```javascript
class MultiFrameVoter {
  constructor(windowSize = 8) {
    this.window = [];
    this.windowSize = windowSize;
  }
  
  vote(candidates) {
    this.window.push(candidates);
    if (this.window.length > this.windowSize) {
      this.window.shift();
    }
    
    // Count votes for each chord
    const votes = new Map();
    this.window.forEach(frameCandidates => {
      const topChord = frameCandidates[0].chord;
      votes.set(topChord, (votes.get(topChord) || 0) + 1);
    });
    
    // Find winner
    let maxVotes = 0;
    let winner = null;
    votes.forEach((count, chord) => {
      if (count > maxVotes) {
        maxVotes = count;
        winner = chord;
      }
    });
    
    return winner;
  }
}
```

**Expected Improvement:** +20-30% stability  
**Difficulty:** Easy

---

### **🥈 TIER 2: Medium Impact, Moderate Difficulty**

#### **6. Adaptive Frequency Weighting** ⭐⭐⭐
**Status:** ❌ NOT IMPLEMENTED (v1.5.0 removed all weighting)

**Concept:**
- NOT fixed weights (failed in v1.4.2)
- Instead: **adaptive** based on signal characteristics
- Boost frequencies with high SNR (signal-to-noise ratio)

**Implementation:**
```javascript
function adaptiveWeighting(fftData) {
  const noise = estimateNoiseFloor(fftData);
  
  return fftData.map((magnitude, i) => {
    const snr = magnitude / noise;
    
    if (snr > 10) {
      return magnitude * 1.5; // High SNR = boost
    } else if (snr < 3) {
      return magnitude * 0.5; // Low SNR = suppress
    }
    return magnitude;
  });
}

function estimateNoiseFloor(fftData) {
  // Use lower 20th percentile as noise estimate
  const sorted = [...fftData].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length * 0.2)];
}
```

**Expected Improvement:** +10-15% accuracy  
**Difficulty:** Medium

---

#### **7. Pitch Tracking (YIN Algorithm)** ⭐⭐⭐
**Status:** ❌ NOT IMPLEMENTED

**Concept:**
- YIN algorithm = industry standard for pitch detection
- More accurate than simple FFT peak finding
- Better for polyphonic guitar

**Implementation:**
```javascript
// Simplified YIN
function yin(audioBuffer, sampleRate) {
  const threshold = 0.15;
  const bufferSize = audioBuffer.length;
  
  // Step 1: Difference function
  const diff = new Float32Array(bufferSize / 2);
  for (let tau = 0; tau < bufferSize / 2; tau++) {
    let sum = 0;
    for (let i = 0; i < bufferSize / 2; i++) {
      const delta = audioBuffer[i] - audioBuffer[i + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }
  
  // Step 2: Cumulative mean normalized difference
  const cmndf = new Float32Array(bufferSize / 2);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau < bufferSize / 2; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = diff[tau] / (runningSum / tau);
  }
  
  // Step 3: Absolute threshold
  for (let tau = 2; tau < bufferSize / 2; tau++) {
    if (cmndf[tau] < threshold) {
      // Found pitch period
      const period = tau / sampleRate;
      return 1 / period; // Frequency in Hz
    }
  }
  
  return null; // No pitch detected
}
```

**Expected Improvement:** +15-25% pitch accuracy  
**Difficulty:** Hard  
**Library:** Can use existing YIN implementations

---

#### **8. Machine Learning Classification** ⭐⭐⭐⭐⭐
**Status:** ❌ NOT IMPLEMENTED

**Concept:**
- Train neural network on labeled chord audio
- Use chroma vector as input features
- Output: chord probabilities

**Implementation:**
```javascript
// Using TensorFlow.js
class ChordClassifierML {
  async loadModel() {
    this.model = await tf.loadLayersModel('chord_model.json');
  }
  
  async predictChord(chroma) {
    const input = tf.tensor2d([chroma], [1, 12]);
    const output = await this.model.predict(input);
    const probabilities = await output.data();
    
    // probabilities = [0.8 for C, 0.1 for Cm, 0.05 for G, ...]
    return this.decodeProbabilities(probabilities);
  }
}
```

**Expected Improvement:** +30-50% accuracy (HUGE)  
**Difficulty:** Very Hard (requires training data + ML expertise)  
**Future Goal:** v2.0 feature

---

#### **9. Onset Detection** ⭐⭐⭐
**Status:** ❌ NOT IMPLEMENTED

**Concept:**
- Detect when new chord starts (attack/onset)
- Only update chord on onset, not continuous
- Reduces false changes mid-chord

**Implementation:**
```javascript
function detectOnset(currentEnergy, previousEnergy, threshold = 1.5) {
  const energyRatio = currentEnergy / previousEnergy;
  return energyRatio > threshold; // Sudden energy increase = onset
}

// In detection loop
const energy = computeEnergy(fftData);
if (detectOnset(energy, this.previousEnergy)) {
  // Onset detected, update chord
  this.updateChord(candidates);
} else {
  // No onset, keep current chord
  this.keepCurrentChord();
}
this.previousEnergy = energy;
```

**Expected Improvement:** +15-20% stability  
**Difficulty:** Medium

---

#### **10. User Feedback Loop** ⭐⭐⭐⭐
**Status:** ❌ NOT IMPLEMENTED

**Concept:**
- Let users correct wrong chords
- Store corrections in local database
- Learn from corrections over time

**Implementation:**
```javascript
class ChordFeedback {
  constructor() {
    this.corrections = new Map(); // timestamp -> {detected, corrected}
  }
  
  addCorrection(timestamp, detected, corrected) {
    this.corrections.set(timestamp, { detected, corrected });
    
    // Analyze patterns
    if (this.corrections.size > 100) {
      this.analyzeCommonErrors();
    }
  }
  
  analyzeCommonErrors() {
    // Find most common misdetections
    const errors = new Map();
    this.corrections.forEach(({detected, corrected}) => {
      const key = `${detected}->${corrected}`;
      errors.set(key, (errors.get(key) || 0) + 1);
    });
    
    // Adjust detection weights based on errors
    console.log('Common errors:', errors);
  }
}
```

**Expected Improvement:** +10-20% (personalized)  
**Difficulty:** Medium

---

### **🥉 TIER 3: Lower Priority / Long-term**

#### **11. Stereo Channel Separation** ⭐⭐
**Concept:** Analyze left/right channels separately (guitar often panned)

#### **12. Tuning Detection** ⭐⭐
**Concept:** Detect alternate tunings (Drop D, DADGAD, etc.)

#### **13. Genre-Specific Models** ⭐⭐⭐
**Concept:** Different chord detection models for rock, jazz, classical

#### **14. Capo Detection** ⭐⭐
**Concept:** Detect if capo is used and adjust chord names

#### **15. Chord Diagram Fingerboard Visualization** ⭐⭐⭐⭐
**Concept:** Show exact fret positions, not just chord name

---

## 📊 IMPLEMENTATION PRIORITY

### **Phase 1: Quick Wins (1-2 weeks)**
1. ✅ Key-aware filtering (DONE)
2. ⬜ Temporal smoothing with hysteresis
3. ⬜ Multi-frame voting
4. ⬜ Bass note detection

### **Phase 2: Medium Effort (1 month)**
5. ⬜ Harmonic series analysis
6. ⬜ Adaptive frequency weighting
7. ⬜ Onset detection
8. ⬜ User feedback loop

### **Phase 3: Advanced (2-3 months)**
9. ⬜ YIN pitch tracking
10. ⬜ Machine learning classification (v2.0)

---

## 🎛️ OPTIMAL SETTINGS MATRIX

Based on testing and research, here are recommended settings:

| Parameter | Acoustic Guitar | Electric Guitar | Bass | Piano |
|-----------|----------------|----------------|------|-------|
| **FFT Size** | 4096 | 4096 | 8192 | 4096 |
| **Update Rate** | 100ms | 75ms | 150ms | 100ms |
| **Smoothing** | 500ms | 400ms | 600ms | 350ms |
| **Min Confidence** | 40% | 35% | 45% | 30% |
| **Bass Boost** | None | None | 1.5× | None |
| **Harmonic Focus** | 1-4 | 1-6 | 1-3 | 1-8 |

**Instrument Auto-Detection:**
```javascript
function detectInstrument(fftData, chroma) {
  const bassEnergy = computeEnergy(fftData.slice(0, 100)); // Low freq
  const trebleEnergy = computeEnergy(fftData.slice(500, 1000)); // High freq
  const ratio = bassEnergy / trebleEnergy;
  
  if (ratio > 3) return 'bass';
  if (ratio < 0.5) return 'acoustic-guitar';
  return 'electric-guitar';
}
```

---

## 🧪 TESTING STRATEGY

### **Test Songs (Difficulty Levels):**

**Easy (Simple Chords, Clear Separation):**
- "Let It Be" - The Beatles (C, G, Am, F)
- "Knockin' on Heaven's Door" - Bob Dylan (G, D, Am, C)
- "Horse With No Name" - America (Em, D/F#)

**Medium (7th Chords, Faster Changes):**
- "Wonderwall" - Oasis (Em7, G, Dsus4, A7sus4)
- "Under the Bridge" - RHCP (E, B, C#m, A)
- "Hey Joe" - Jimi Hendrix (C, G, D, A, E)

**Hard (Complex Chords, Jazz, Fast Changes):**
- "Giant Steps" - John Coltrane (rapid key changes)
- "Nothing Else Matters" - Metallica (Em, D, C, G - fast)
- "Blackbird" - The Beatles (fingerpicking, inversions)

### **Metrics to Track:**
- **Accuracy:** % of correctly detected chords
- **Stability:** Avg time between chord flickers
- **Latency:** Time from chord change to detection
- **False Positives:** % of incorrect 7th chord detections
- **Precision:** TP / (TP + FP)
- **Recall:** TP / (TP + FN)

---

## 💻 CODE ARCHITECTURE

### **Proposed Module Structure:**

```
scripts/
├── key-detection-api.js          ✅ DONE
├── key-aware-chord-filter.js     ✅ DONE
├── temporal-smoother.js          ⬜ TODO
├── harmonic-analyzer.js          ⬜ TODO
├── bass-note-detector.js         ⬜ TODO
├── multi-frame-voter.js          ⬜ TODO
├── onset-detector.js             ⬜ TODO
├── adaptive-weighting.js         ⬜ TODO
├── chord-ml-classifier.js        ⬜ FUTURE
└── user-feedback.js              ⬜ TODO
```

### **Integration Flow:**

```
Raw Audio
   ↓
FFT Analysis (realtime-chord-engine.js)
   ↓
Chroma Vector [12 notes]
   ↓
Harmonic Analysis (harmonic-analyzer.js) ← OPTIONAL
   ↓
Template Matching → Candidate Chords [C: 0.85, Cmaj7: 0.78, ...]
   ↓
Key-Aware Filter (key-aware-chord-filter.js) ← BOOST/PENALIZE
   ↓
Multi-Frame Voting (multi-frame-voter.js) ← STABILITY
   ↓
Temporal Smoothing (temporal-smoother.js) ← HYSTERESIS
   ↓
Onset Detection (onset-detector.js) ← OPTIONAL
   ↓
Final Chord Decision
   ↓
Display + User Feedback (user-feedback.js) ← LEARNING
```

---

## 📈 EXPECTED RESULTS

### **Current Accuracy (v1.5.0):**
- Simple triads: ~70-80%
- 7th chords: ~50-60%
- Stability: Moderate flickering
- Overall: **65-75% accuracy**

### **After Phase 1 Improvements:**
- Simple triads: ~85-92%
- 7th chords: ~70-80%
- Stability: Minimal flickering
- Overall: **80-88% accuracy** ⬆️ +15-20%

### **After Phase 2 Improvements:**
- Simple triads: ~90-95%
- 7th chords: ~80-88%
- Stability: Very stable
- Overall: **88-92% accuracy** ⬆️ +23-27%

### **After Phase 3 (ML):**
- Simple triads: ~95-98%
- 7th chords: ~90-95%
- Stability: Rock solid
- Overall: **93-97% accuracy** ⬆️ +28-32% 🎯

---

## 🚀 QUICK START: Implementing Next Feature

### **Next Up: Temporal Smoother with Hysteresis**

**1. Create `temporal-smoother.js`:**
```javascript
class TemporalSmoother {
  constructor(options = {}) {
    this.holdTime = options.holdTime || 500; // ms
    this.hysteresisBoost = options.hysteresisBoost || 1.4;
    this.currentChord = null;
    this.lastChangeTime = 0;
  }
  
  smooth(candidates, currentTime) {
    // Implementation from TIER 1, Idea #2
    // ... (see above)
  }
}
```

**2. Add to `manifest.json`:**
```json
"scripts/temporal-smoother.js",
```

**3. Integrate in `realtime-chord-engine.js`:**
```javascript
this.smoother = new TemporalSmoother();

detectChord() {
  const candidates = this.getCandidates();
  const smoothed = this.smoother.smooth(candidates, Date.now());
  return smoothed;
}
```

**4. Test and measure improvement!**

---

## 📝 CONCLUSION

**Key Takeaways:**
1. ✅ **Key awareness** is the #1 easiest high-impact improvement
2. 🎯 **Temporal smoothing** prevents flickering (easy win)
3. 🔬 **Harmonic analysis** improves accuracy significantly
4. 🤖 **Machine learning** is ultimate goal for v2.0
5. 📊 **User feedback** enables continuous improvement

**Next Steps:**
1. Implement Phase 1 features (temporal smoother, multi-frame voter)
2. Test extensively with diverse songs
3. Gather user feedback
4. Iterate and optimize

**The future is bright for JAMBUDDY! 🎸✨**
