// ============================================================================
// JAMBUDDY Real-Time Chord Engine (MVP)
// ----------------------------------------------------------------------------
// Captures YouTube video audio, computes chroma vectors, matches against
// major/minor chord templates, applies smoothing, and emits chord updates.
// Focus: Low latency (<300ms), lightweight (no external libs), extensible.
// ============================================================================

class RealTimeChordEngine {
  /**
   * @param {Object} options configuration
   * @param {HTMLVideoElement} options.video video element to capture
   * @param {function({name:string,confidence:number,raw:{chroma:number[],rootIndex:number}})} options.onChord callback for chord updates
   * @param {object} options.debugWindow optional debug window for logs
   */
  constructor({ video, onChord, debugWindow = null, updateInterval = 100 } = {}) {
    this.video = video;
    this.onChord = onChord;
    this.debugWindow = debugWindow;
    this.updateInterval = updateInterval; // ms between analysis frames (default 100ms)

    this.audioCtx = null;
    this.mediaSource = null;
    this.analyser = null;
    this.fftSize = 4096; // Default FFT size for better frequency resolution
    this.freqData = null;
    this.binFrequency = 0;
    this.running = false;
    this.timer = null;

    // Smoothing / state
    this.lastChord = null;
    this.lastStableChord = null;
    this.lastChangeTime = 0;
    this.minHoldMs = 500; // Default smoothing time
    this.recentCandidates = []; // sliding window (confidence smoothing)
    this.maxRecent = 8; // Default window size

    // Multi-frame voting for temporal stability
    this.votingWindowSize = 5; // Look at last 5 frames (500ms)
    this.frameHistory = []; // Store last N frame detections

    // Precompute templates for 12 major + 12 minor triads
    this.chromaTemplates = this.buildChordTemplates();
  }

  log(msg, type = 'info') {
    if (this.debugWindow) this.debugWindow.addLog(`[REALTIME] ${msg}`, type);
    else console.log(`[REALTIME] ${msg}`);
  }

  buildChordTemplates() {
    // Comprehensive chord templates with note count tracking
    // NOTE: All templates use weight 1.0 for cosine similarity
    // Complexity penalties based on note count are applied POST-MATCH in matchChord()
    const templates = [];
    const noteNames = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
    
    for (let root = 0; root < 12; root++) {
      const note = noteNames[root];
      
      // 3-NOTE TRIADS (preferred - no penalty)
      
      // Major (root, major 3rd, perfect 5th)
      const major = new Array(12).fill(0);
      [0, 4, 7].forEach((off) => major[(root + off) % 12] = 1.0);
      templates.push({ name: note, quality: 'maj', noteCount: 3, vector: major });
      
      // Minor (root, minor 3rd, perfect 5th)
      const minor = new Array(12).fill(0);
      [0, 3, 7].forEach((off) => minor[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'm', quality: 'min', noteCount: 3, vector: minor });
      
      // Diminished (root, minor 3rd, diminished 5th)
      const dim = new Array(12).fill(0);
      [0, 3, 6].forEach((off) => dim[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'dim', quality: 'dim', noteCount: 3, vector: dim });
      
      // Augmented (root, major 3rd, augmented 5th)
      const aug = new Array(12).fill(0);
      [0, 4, 8].forEach((off) => aug[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'aug', quality: 'aug', noteCount: 3, vector: aug });
      
      // 4-NOTE CHORDS (all penalized to prefer triads)
      
      // Sus2 (root, major 2nd, perfect 5th)
      const sus2 = new Array(12).fill(0);
      [0, 2, 7].forEach((off) => sus2[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'sus2', quality: 'sus', noteCount: 4, vector: sus2 });
      
      // Sus4 (root, perfect 4th, perfect 5th)
      const sus4 = new Array(12).fill(0);
      [0, 5, 7].forEach((off) => sus4[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'sus4', quality: 'sus', noteCount: 4, vector: sus4 });
      
      // Dominant 7th (root, major 3rd, perfect 5th, minor 7th)
      const dom7 = new Array(12).fill(0);
      [0, 4, 7, 10].forEach((off) => dom7[(root + off) % 12] = 1.0);
      templates.push({ name: note + '7', quality: 'dom7', noteCount: 4, vector: dom7 });
      
      // Major 7th (root, major 3rd, perfect 5th, major 7th)
      const maj7 = new Array(12).fill(0);
      [0, 4, 7, 11].forEach((off) => maj7[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'maj7', quality: 'maj7', noteCount: 4, vector: maj7 });
      
      // Minor 7th (root, minor 3rd, perfect 5th, minor 7th)
      const min7 = new Array(12).fill(0);
      [0, 3, 7, 10].forEach((off) => min7[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'm7', quality: 'min7', noteCount: 4, vector: min7 });
      
      // Add6 (root, major 3rd, perfect 5th, major 6th)
      const add6 = new Array(12).fill(0);
      [0, 4, 7, 9].forEach((off) => add6[(root + off) % 12] = 1.0);
      templates.push({ name: note + '6', quality: 'add6', noteCount: 4, vector: add6 });
      
      // Minor 6th (root, minor 3rd, perfect 5th, major 6th)
      const m6 = new Array(12).fill(0);
      [0, 3, 7, 9].forEach((off) => m6[(root + off) % 12] = 1.0);
      templates.push({ name: note + 'm6', quality: 'min6', noteCount: 4, vector: m6 });
      
      // 2-NOTE CHORDS (power chords)
      
      // Power chord / 5th (root, perfect 5th)
      const five = new Array(12).fill(0);
      [0, 7].forEach((off) => five[(root + off) % 12] = 1.0);
      templates.push({ name: note + '5', quality: 'power', noteCount: 2, vector: five });
    }
    
    return templates;
  }

  async init() {
    if (!this.video) {
      this.log('No video element provided to real-time engine', 'warning');
      return false;
    }
    
    try {
      // CRITICAL FIX: Check if already initialized to prevent duplicate MediaElementSource
      if (this.audioCtx && this.mediaSource && this.analyser) {
        this.log('Real-time engine already initialized, reusing existing audio graph', 'info');
        return true;
      }
      
      // Check if this video element already has a source node attached
      // This can happen if a previous engine wasn't properly destroyed
      if (this.video.__jambuddyAudioSource) {
        this.log('Reusing existing MediaElementSource from video element', 'info');
        this.audioCtx = this.video.__jambuddyAudioContext;
        this.mediaSource = this.video.__jambuddyAudioSource;
      } else {
        // Create new audio context and source
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        this.mediaSource = this.audioCtx.createMediaElementSource(this.video);
        
        // Store references on video element to prevent duplicates
        this.video.__jambuddyAudioContext = this.audioCtx;
        this.video.__jambuddyAudioSource = this.mediaSource;
      }
      
      // Always create a new analyser (cheap to recreate)
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = this.fftSize;
      this.analyser.smoothingTimeConstant = 0.7; // reduce flicker
      this.freqData = new Float32Array(this.analyser.frequencyBinCount);
      this.binFrequency = this.audioCtx.sampleRate / this.analyser.fftSize; // Hz per bin

      // Disconnect any existing connections before reconnecting
      try {
        this.mediaSource.disconnect();
      } catch (e) {
        // Ignore if not connected
      }

      // Connect graph (no output modification)
      this.mediaSource.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      
      this.log('Real-time chord engine initialized', 'success');
      return true;
    } catch (e) {
      this.log('Failed to initialize audio graph: ' + e.message, 'error');
      return false;
    }
  }

  start() {
    if (this.running) return;
    if (!this.analyser) {
      this.log('Cannot start - analyser not ready', 'error');
      return;
    }
    this.running = true;
    this.lastChangeTime = performance.now();
    this.loop();
    this.log('Real-time analysis started');
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.log('Real-time analysis stopped');
  }

  destroy() {
    this.stop();
    try {
      // Only disconnect the analyser, keep mediaSource connected for reuse
      if (this.analyser) {
        this.analyser.disconnect();
        this.analyser = null;
      }
      
      // DO NOT disconnect mediaSource or close audioCtx
      // They are stored on the video element and will be reused
      // Only clear our local references
      this.freqData = null;
      
      this.log('Real-time engine destroyed (audio graph kept for reuse)');
    } catch (e) {
      this.log('Error during destroy: ' + e.message, 'warning');
    }
  }

  loop() {
    if (!this.running) return;
    this.analyser.getFloatFrequencyData(this.freqData);
    const chroma = this.computeChroma(this.freqData);
    const result = this.matchChord(chroma);
    this.processResult(result, chroma);
    this.timer = setTimeout(()=>this.loop(), this.updateInterval);
  }

  computeChroma(freqData) {
    // Initialize chroma bins
    const chroma = new Array(12).fill(0);
    
    // Equal frequency treatment - no bass boost (default)
    const minFreq = 60;    // ~B1 (low guitar E = 82Hz)
    const maxFreq = 5000;  // Upper partials
    
    for (let bin = 0; bin < freqData.length; bin++) {
      const magnitude = freqData[bin]; // in dB (negative values)
      if (magnitude === -Infinity) continue;
      
      let linear = Math.pow(10, magnitude / 20); // convert dB → linear
      const freq = bin * this.binFrequency;
      
      if (freq < minFreq || freq > maxFreq) continue;
      
      // No frequency weighting - equal treatment for all frequencies
      
      const noteNumber = 12 * (Math.log2(freq / 440)) + 69; // MIDI note
      const pc = ((Math.round(noteNumber) % 12) + 12) % 12;
      chroma[pc] += linear;
    }
    
    // Normalize
    const sum = chroma.reduce((a,b)=>a+b,0) || 1;
    for (let i=0;i<12;i++) chroma[i] /= sum;
    return chroma;
  }

  matchChord(chroma) {
    let best = null;
    
    // Note-count based complexity penalties (simpler = better!)
    // Prefer 3-note triads over 4-note extended chords
    const NOTE_COUNT_PENALTIES = {
      2: 0.90,  // Power chords (C5) - 10% penalty (too simple, ambiguous)
      3: 1.0,   // Triads (C, Cm, Cdim, Caug) - NO PENALTY ✅ PREFERRED!
      4: 0.75,  // ALL 4-note chords - 25% penalty (sus2, sus4, 7, maj7, min7, 6, m6)
      5: 0.60,  // Future: 5-note extended chords - 40% penalty
    };
    
    for (const tpl of this.chromaTemplates) {
      // Cosine similarity calculation
      let dot = 0, tplNorm = 0, chrNorm = 0;
      for (let i=0;i<12;i++) {
        dot += tpl.vector[i] * chroma[i];
        tplNorm += tpl.vector[i]*tpl.vector[i];
        chrNorm += chroma[i]*chroma[i];
      }
      let rawScore = dot / (Math.sqrt(tplNorm) * Math.sqrt(chrNorm) + 1e-9);
      
      // Apply note-count penalty (ALL 4-note chords penalized equally!)
      const penalty = NOTE_COUNT_PENALTIES[tpl.noteCount] || 1.0;
      const score = rawScore * penalty;
      
      if (!best || score > best.score) {
        best = { 
          name: tpl.name, 
          score, 
          rawScore, 
          quality: tpl.quality,
          noteCount: tpl.noteCount 
        };
      }
    }
    return { chord: best.name, confidence: best.score };
  }

  processResult(result, chroma) {
    // Multi-frame voting: Add current detection to history
    this.frameHistory.push({
      chord: result.chord,
      confidence: result.confidence,
      timestamp: performance.now()
    });
    
    // Keep only last N frames
    if (this.frameHistory.length > this.votingWindowSize) {
      this.frameHistory.shift();
    }
    
    // Vote across recent frames for most consistent chord
    const votedResult = this.multiFrameVote();
    
    // If we don't have enough frames yet, use single frame result
    if (!votedResult) {
      // Fallback to old smoothing logic
      this.recentCandidates.push(result);
      if (this.recentCandidates.length > this.maxRecent) this.recentCandidates.shift();
      
      const aggregated = {};
      this.recentCandidates.forEach(r => {
        aggregated[r.chord] = (aggregated[r.chord] || 0) + r.confidence;
      });
      let bestChord = null, bestVal = -1;
      Object.entries(aggregated).forEach(([ch,v]) => { if (v > bestVal) { bestVal = v; bestChord = ch; } });
      
      const now = performance.now();
      if (this.lastStableChord !== bestChord) {
        if (!this.lastStableChord || (now - this.lastChangeTime) > this.minHoldMs) {
          this.lastStableChord = bestChord;
          this.lastChangeTime = now;
          const avgConf = (bestVal / this.recentCandidates.length) || 0;
          this.emitChord(bestChord, avgConf, chroma);
        }
      }
      return;
    }
    
    // Use voted result
    const now = performance.now();
    if (this.lastStableChord !== votedResult.chord) {
      // Only change if new chord has strong vote support
      if (!this.lastStableChord || votedResult.voteCount >= Math.ceil(this.votingWindowSize * 0.6)) {
        this.lastStableChord = votedResult.chord;
        this.lastChangeTime = now;
        this.emitChord(votedResult.chord, votedResult.confidence, chroma);
      }
    }
  }

  multiFrameVote() {
    // Need at least 3 frames to vote
    if (this.frameHistory.length < 3) return null;
    
    // Count votes for each chord
    const votes = {};
    let totalConfidence = 0;
    
    this.frameHistory.forEach(frame => {
      if (!votes[frame.chord]) {
        votes[frame.chord] = {
          count: 0,
          totalConfidence: 0,
          frames: []
        };
      }
      votes[frame.chord].count++;
      votes[frame.chord].totalConfidence += frame.confidence;
      votes[frame.chord].frames.push(frame);
      totalConfidence += frame.confidence;
    });
    
    // Find chord with most votes
    let winner = null;
    let maxScore = -1;
    
    for (const [chord, data] of Object.entries(votes)) {
      // Score = vote count (primary) + average confidence (tiebreaker)
      const avgConfidence = data.totalConfidence / data.count;
      const voteRatio = data.count / this.frameHistory.length;
      const score = (voteRatio * 10) + (avgConfidence * 0.5); // Weight votes heavily over confidence
      
      if (score > maxScore) {
        maxScore = score;
        winner = {
          chord,
          confidence: avgConfidence,
          voteCount: data.count,
          voteRatio,
          frames: data.frames
        };
      }
    }
    
    return winner;
  }

  emitChord(name, confidence, chroma) {
    // ACCURACY FIX: Reject low-confidence detections (below 40%)
    // User logs showed 27-29% detections were false positives
    const MIN_CONFIDENCE = 0.40;
    if (confidence < MIN_CONFIDENCE) {
      this.log(`Chord: ${name} (conf ${confidence.toFixed(2)}) - REJECTED (below ${MIN_CONFIDENCE})`, 'debug');
      return; // Don't emit low-confidence chords
    }
    
    this.lastChord = name;
    if (this.onChord) {
      this.onChord({
        name,
        confidence: Number(confidence.toFixed(3)),
        raw: { chroma: [...chroma] }
      });
    }
    this.log(`Chord: ${name} (conf ${confidence.toFixed(2)})`);
  }
}

// Expose globally for integration
window.RealTimeChordEngine = RealTimeChordEngine;
