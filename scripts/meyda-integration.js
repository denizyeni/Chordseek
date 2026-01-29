/**
 * MEYDA INTEGRATION
 * 
 * Advanced audio feature extraction using Meyda library
 * https://meyda.js.org/
 * 
 * Features available:
 * - Chroma (12-bin pitch class distribution)
 * - MFCC (Mel-Frequency Cepstral Coefficients)
 * - Spectral Centroid, Rolloff, Flatness
 * - ZCR (Zero Crossing Rate)
 * - RMS (Root Mean Square energy)
 */

class MeydaIntegration {
  constructor(callback) {
    this.callback = callback;
    this.meyda = null;
    this.analyzer = null;
    this.audioContext = null;
    this.sourceNode = null;
    this.isActive = false;
    this.features = [];
    this.chordTemplates = this.initializeChordTemplates();
    
    // Performance tracking
    this.stats = {
      featuresExtracted: 0,
      chordsDetected: 0,
      averageConfidence: 0,
      averageExtractionTime: 0,
      errors: 0
    };
    
    window.devLogger?.log('MEYDA', 'INFO', 'MeydaIntegration initialized', {
      callback: !!callback,
      templatesLoaded: Object.keys(this.chordTemplates).length
    });
  }
  
  /**
   * Initialize comprehensive chord templates (12 roots × 10 types = 120 chords)
   * Equal weights for all chord tones (default)
   * Includes: major, minor, sus2, sus4, 7, maj7, min7, dim, aug, 5
   */
  initializeChordTemplates() {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const templates = {};
    
    notes.forEach((note, root) => {
      // Major (root, major 3rd, perfect 5th) - Equal weights
      const major = new Array(12).fill(0);
      major[root] = 1.0;
      major[(root + 4) % 12] = 1.0;
      major[(root + 7) % 12] = 1.0;
      templates[note] = major;
      
      // Minor (root, minor 3rd, perfect 5th) - Equal weights
      const minor = new Array(12).fill(0);
      minor[root] = 1.0;
      minor[(root + 3) % 12] = 1.0;
      minor[(root + 7) % 12] = 1.0;
      templates[note + 'm'] = minor;
      
      // Sus2 (root, major 2nd, perfect 5th) - Equal weights
      const sus2 = new Array(12).fill(0);
      sus2[root] = 1.0;
      sus2[(root + 2) % 12] = 1.0;
      sus2[(root + 7) % 12] = 1.0;
      templates[note + 'sus2'] = sus2;
      
      // Sus4 (root, perfect 4th, perfect 5th) - Equal weights
      const sus4 = new Array(12).fill(0);
      sus4[root] = 1.0;
      sus4[(root + 5) % 12] = 1.0;
      sus4[(root + 7) % 12] = 1.0;
      templates[note + 'sus4'] = sus4;
      
      // Dominant 7th (root, major 3rd, perfect 5th, minor 7th) - Equal weights
      const dom7 = new Array(12).fill(0);
      dom7[root] = 1.0;
      dom7[(root + 4) % 12] = 1.0;
      dom7[(root + 7) % 12] = 1.0;
      dom7[(root + 10) % 12] = 1.0;
      templates[note + '7'] = dom7;
      
      // Major 7th (root, major 3rd, perfect 5th, major 7th) - Equal weights
      const maj7 = new Array(12).fill(0);
      maj7[root] = 1.0;
      maj7[(root + 4) % 12] = 1.0;
      maj7[(root + 7) % 12] = 1.0;
      maj7[(root + 11) % 12] = 1.0;
      templates[note + 'maj7'] = maj7;
      
      // Minor 7th (root, minor 3rd, perfect 5th, minor 7th) - Equal weights
      const min7 = new Array(12).fill(0);
      min7[root] = 1.0;
      min7[(root + 3) % 12] = 1.0;
      min7[(root + 7) % 12] = 1.0;
      min7[(root + 10) % 12] = 1.0;
      templates[note + 'm7'] = min7;
      
      // Diminished (root, minor 3rd, diminished 5th) - Equal weights
      const dim = new Array(12).fill(0);
      dim[root] = 1.0;
      dim[(root + 3) % 12] = 1.0;
      dim[(root + 6) % 12] = 1.0;
      templates[note + 'dim'] = dim;
      
      // Augmented (root, major 3rd, augmented 5th) - Equal weights
      const aug = new Array(12).fill(0);
      aug[root] = 1.0;
      aug[(root + 4) % 12] = 1.0;
      aug[(root + 8) % 12] = 1.0;
      templates[note + 'aug'] = aug;
      
      // Power chord / 5th (root, perfect 5th) - Equal weights
      const five = new Array(12).fill(0);
      five[root] = 1.0;
      five[(root + 7) % 12] = 1.0;
      templates[note + '5'] = five;
    });
    
    return templates;
  }
  
  /**
   * Load Meyda library (already loaded from libs/meyda.min.js)
   */
  async loadMeyda() {
    const perfMark = 'meyda-load';
    window.devLogger?.startMark(perfMark);
    
    try {
      // Check if Meyda is loaded from bundled libs
      if (typeof Meyda !== 'undefined') {
        window.devLogger?.log('MEYDA', 'INFO', 'Meyda loaded from local files');
        this.meyda = Meyda;
        
        const loadTime = window.devLogger?.endMark(perfMark);
        
        window.devLogger?.log('MEYDA', 'SUCCESS', 'Meyda ready', {
          version: this.meyda?.version || 'unknown',
          loadTimeMs: loadTime,
          availableFeatures: this.meyda?.audioFeatures?.length || 0
        });
        
        return this.meyda;
      } else {
        throw new Error('Meyda not loaded - check manifest.json includes libs/meyda.min.js');
      }
    } catch (error) {
      const loadTime = window.devLogger?.endMark(perfMark);
      window.devLogger?.log('MEYDA', 'ERROR', 'Failed to load Meyda', {
        error: error.message,
        stack: error.stack,
        loadTimeMs: loadTime
      });
      this.stats.errors++;
      throw error;
    }
  }
  
  /**
   * Initialize Meyda analyzer with audio source
   */
  async initialize(audioElement) {
    try {
      window.devLogger?.log('MEYDA', 'INFO', 'Initializing Meyda analyzer...', {
        audioElementReady: !!audioElement,
        audioElementSrc: audioElement?.currentSrc
      });
      
      // Load library if needed
      if (!this.meyda) {
        await this.loadMeyda();
      }
      
      // Create audio context
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // CRITICAL FIX: Try to reuse existing MediaElementSource or create new one
      // A video/audio element can only have ONE MediaElementSource
      try {
        if (audioElement._jambuddyMediaSource && audioElement._jambuddyAudioContext) {
          // Reuse existing source from DENIZYENNYPOMPA engine
          this.sourceNode = audioElement._jambuddyMediaSource;
          this.audioContext = audioElement._jambuddyAudioContext;
          window.devLogger?.log('MEYDA', 'INFO', 'Reusing existing MediaElementSource from video element');
        } else {
          // Create new source
          this.sourceNode = this.audioContext.createMediaElementSource(audioElement);
          // Store for future reuse
          audioElement._jambuddyMediaSource = this.sourceNode;
          audioElement._jambuddyAudioContext = this.audioContext;
          window.devLogger?.log('MEYDA', 'INFO', 'Created new MediaElementSource for video element');
        }
      } catch (error) {
        if (error.name === 'InvalidStateError') {
          // MediaElementSource already exists, try to get it from the element
          throw new Error('MediaElementSource already exists for this audio element. Please stop other engines first.');
        }
        throw error;
      }
      
      // Connect to speakers (required for playback)
      this.sourceNode.connect(this.audioContext.destination);
      
      // Configure Meyda analyzer
      this.analyzer = this.meyda.createMeydaAnalyzer({
        audioContext: this.audioContext,
        source: this.sourceNode,
        bufferSize: 2048,
        featureExtractors: [
          'chroma',           // Primary feature for chord detection
          'rms',              // Energy level
          'spectralCentroid', // Brightness
          'spectralFlatness', // Noise vs tonal
          'zcr'               // Zero crossing rate
        ],
        callback: (features) => this.processFeatures(features)
      });
      
      window.devLogger?.log('MEYDA', 'SUCCESS', 'Meyda analyzer configured', {
        bufferSize: 2048,
        features: this.analyzer?.get()?.length || 0,
        audioContextState: this.audioContext.state
      });
      
      return true;
    } catch (error) {
      window.devLogger?.log('MEYDA', 'ERROR', 'Failed to initialize Meyda', error);
      this.stats.errors++;
      throw error;
    }
  }
  
  /**
   * Start feature extraction
   */
  start() {
    if (!this.analyzer) {
      window.devLogger?.log('MEYDA', 'WARN', 'Cannot start: analyzer not initialized');
      return;
    }
    
    try {
      this.analyzer.start();
      this.isActive = true;
      
      window.devLogger?.log('MEYDA', 'SUCCESS', 'Feature extraction started', {
        audioContextState: this.audioContext.state,
        isActive: this.isActive
      });
    } catch (error) {
      window.devLogger?.log('MEYDA', 'ERROR', 'Failed to start analyzer', error);
      this.stats.errors++;
    }
  }
  
  /**
   * Stop feature extraction
   */
  stop() {
    if (this.analyzer) {
      this.analyzer.stop();
      this.isActive = false;
      
      window.devLogger?.log('MEYDA', 'INFO', 'Feature extraction stopped', {
        stats: this.stats
      });
    }
  }
  
  /**
   * Process extracted features and detect chord
   */
  processFeatures(features) {
    const perfMark = `meyda-process-${Date.now()}`;
    window.devLogger?.startMark(perfMark);
    
    try {
      this.stats.featuresExtracted++;
      this.features.push({
        timestamp: Date.now(),
        ...features
      });
      
      // Keep only last 100 feature sets
      if (this.features.length > 100) {
        this.features.shift();
      }
      
      // Validate chroma data
      if (!features.chroma || !Array.isArray(features.chroma) || features.chroma.length !== 12) {
        window.devLogger?.log('MEYDA', 'WARN', 'Invalid chroma data', features);
        return;
      }
      
      // Check if signal is strong enough (RMS threshold)
      const rmsThreshold = 0.01; // Minimum energy level
      if (features.rms < rmsThreshold) {
        // Too quiet, don't attempt chord detection
        return;
      }
      
      // Normalize chroma vector
      const maxChroma = Math.max(...features.chroma);
      if (maxChroma === 0) return; // Avoid division by zero
      
      const normalizedChroma = features.chroma.map(val => val / maxChroma);
      
      // Match against chord templates
      const { chord, confidence } = this.matchChord(normalizedChroma);
      
      const processingTime = window.devLogger?.endMark(perfMark);
      
      // Update stats
      this.stats.chordsDetected++;
      this.stats.averageConfidence = 
        (this.stats.averageConfidence * (this.stats.chordsDetected - 1) + confidence) / 
        this.stats.chordsDetected;
      this.stats.averageExtractionTime = 
        (this.stats.averageExtractionTime * (this.stats.chordsDetected - 1) + processingTime) / 
        this.stats.chordsDetected;
      
      // Emit chord detection
      if (this.callback) {
        this.callback(chord, confidence, {
          chroma: normalizedChroma,
          rms: features.rms,
          spectralCentroid: features.spectralCentroid,
          spectralFlatness: features.spectralFlatness,
          zcr: features.zcr,
          processingTime
        });
      }
      
      // Log periodically (every 50 detections)
      if (this.stats.chordsDetected % 50 === 0) {
        window.devLogger?.log('MEYDA', 'INFO', 'Detection stats update', {
          stats: this.stats,
          lastChord: chord,
          lastConfidence: confidence.toFixed(2)
        });
      }
      
    } catch (error) {
      window.devLogger?.log('MEYDA', 'ERROR', 'Feature processing error', error);
      this.stats.errors++;
    }
  }
  
  /**
   * Match chroma vector against chord templates using cosine similarity
   */
  matchChord(chroma) {
    let bestChord = 'N/A';
    let bestConfidence = 0;
    
    for (const [chordName, template] of Object.entries(this.chordTemplates)) {
      const similarity = this.cosineSimilarity(chroma, template);
      
      if (similarity > bestConfidence) {
        bestConfidence = similarity;
        bestChord = chordName;
      }
    }
    
    return {
      chord: bestChord,
      confidence: bestConfidence
    };
  }
  
  /**
   * Calculate cosine similarity between two vectors
   */
  cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] * vecA[i];
      normB += vecB[i] * vecB[i];
    }
    
    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    return denominator === 0 ? 0 : dotProduct / denominator;
  }
  
  /**
   * Get current statistics
   */
  getStats() {
    return {
      ...this.stats,
      isActive: this.isActive,
      featuresInBuffer: this.features.length,
      audioContextState: this.audioContext?.state
    };
  }
  
  /**
   * Export feature history for analysis
   */
  exportFeatures() {
    const exportData = {
      timestamp: new Date().toISOString(),
      stats: this.getStats(),
      features: this.features
    };
    
    window.devLogger?.log('MEYDA', 'INFO', 'Exporting feature data', {
      featureCount: this.features.length,
      stats: this.stats
    });
    
    return exportData;
  }
  
  /**
   * Cleanup resources
   */
  cleanup() {
    this.stop();
    
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    
    this.analyzer = null;
    this.features = [];
    
    window.devLogger?.log('MEYDA', 'INFO', 'Cleanup complete', {
      finalStats: this.stats
    });
  }
}

// Export for use in content script
window.MeydaIntegration = MeydaIntegration;
