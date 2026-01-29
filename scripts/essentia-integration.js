/**
 * ESSENTIA.JS INTEGRATION
 * 
 * Advanced music information retrieval using Essentia WASM
 * https://essentia.upf.edu/essentia.js/
 * 
 * Features available:
 * - HPCP (Harmonic Pitch Class Profile) - superior to chroma
 * - Key detection (major/minor scales)
 * - Pitch detection (melody extraction)
 * - Beat tracking and rhythm analysis
 * - Advanced spectral features
 * 
 * NOTE: Essentia.js is ~2MB, loads asynchronously
 */

class EssentiaIntegration {
  constructor(callback) {
    this.callback = callback;
    this.essentia = null;
    this.essentiaAnalysis = null;
    this.audioContext = null;
    this.sourceNode = null;
    this.analyserNode = null;
    this.scriptProcessor = null;
    this.isActive = false;
    this.audioBuffer = [];
    this.chordTemplates = this.initializeChordTemplates();
    
    // Essentia configuration
    this.config = {
      frameSize: 2048,
      hopSize: 1024,
      sampleRate: 44100,
      hpcpSize: 12,
      hpcpMinFreq: 40,
      hpcpMaxFreq: 5000
    };
    
    // Performance tracking
    this.stats = {
      framesProcessed: 0,
      chordsDetected: 0,
      averageConfidence: 0,
      averageProcessingTime: 0,
      errors: 0,
      wasmLoadTime: 0
    };
    
    window.devLogger?.log('ESSENTIA', 'INFO', 'EssentiaIntegration initialized', {
      callback: !!callback,
      config: this.config,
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
      // Major triad (root, major 3rd, perfect 5th) - Equal weights
      const major = new Array(12).fill(0);
      major[root] = 1.0;
      major[(root + 4) % 12] = 1.0;  // Major 3rd
      major[(root + 7) % 12] = 1.0;  // Perfect 5th
      templates[note] = major;
      
      // Minor triad (root, minor 3rd, perfect 5th) - Equal weights
      const minor = new Array(12).fill(0);
      minor[root] = 1.0;
      minor[(root + 3) % 12] = 1.0;  // Minor 3rd
      minor[(root + 7) % 12] = 1.0;  // Perfect 5th
      templates[note + 'm'] = minor;
      
      // Suspended 2nd (root, major 2nd, perfect 5th) - Equal weights
      const sus2 = new Array(12).fill(0);
      sus2[root] = 1.0;
      sus2[(root + 2) % 12] = 1.0;   // Major 2nd
      sus2[(root + 7) % 12] = 1.0;   // Perfect 5th
      templates[note + 'sus2'] = sus2;
      
      // Suspended 4th (root, perfect 4th, perfect 5th) - Equal weights
      const sus4 = new Array(12).fill(0);
      sus4[root] = 1.0;
      sus4[(root + 5) % 12] = 1.0;   // Perfect 4th
      sus4[(root + 7) % 12] = 1.0;   // Perfect 5th
      templates[note + 'sus4'] = sus4;
      
      // Dominant 7th (root, major 3rd, perfect 5th, minor 7th) - Equal weights
      const dom7 = new Array(12).fill(0);
      dom7[root] = 1.0;
      dom7[(root + 4) % 12] = 1.0;   // Major 3rd
      dom7[(root + 7) % 12] = 1.0;   // Perfect 5th
      dom7[(root + 10) % 12] = 1.0;  // Minor 7th
      templates[note + '7'] = dom7;
      
      // Major 7th (root, major 3rd, perfect 5th, major 7th) - Equal weights
      const maj7 = new Array(12).fill(0);
      maj7[root] = 1.0;
      maj7[(root + 4) % 12] = 1.0;   // Major 3rd
      maj7[(root + 7) % 12] = 1.0;   // Perfect 5th
      maj7[(root + 11) % 12] = 1.0;  // Major 7th
      templates[note + 'maj7'] = maj7;
      
      // Minor 7th (root, minor 3rd, perfect 5th, minor 7th) - Equal weights
      const min7 = new Array(12).fill(0);
      min7[root] = 1.0;
      min7[(root + 3) % 12] = 1.0;   // Minor 3rd
      min7[(root + 7) % 12] = 1.0;   // Perfect 5th
      min7[(root + 10) % 12] = 1.0;  // Minor 7th
      templates[note + 'm7'] = min7;
      
      // Diminished (root, minor 3rd, diminished 5th) - Equal weights
      const dim = new Array(12).fill(0);
      dim[root] = 1.0;
      dim[(root + 3) % 12] = 1.0;    // Minor 3rd
      dim[(root + 6) % 12] = 1.0;    // Diminished 5th
      templates[note + 'dim'] = dim;
      
      // Augmented (root, major 3rd, augmented 5th) - Equal weights
      const aug = new Array(12).fill(0);
      aug[root] = 1.0;
      aug[(root + 4) % 12] = 1.0;    // Major 3rd
      aug[(root + 8) % 12] = 1.0;    // Augmented 5th
      templates[note + 'aug'] = aug;
      
      // Power chord / 5th (root, perfect 5th only) - Equal weights
      const five = new Array(12).fill(0);
      five[root] = 1.0;
      five[(root + 7) % 12] = 1.0;   // Perfect 5th only
      templates[note + '5'] = five;
    });
    
    return templates;
  }
  
  /**
   * Load Essentia.js WASM from local files
   */
  async loadEssentia() {
    const perfMark = 'essentia-load';
    window.devLogger?.startMark(perfMark);
    
    try {
      // Check if EssentiaWASM is already loaded from bundled libs
      if (typeof EssentiaWASM !== 'undefined') {
        window.devLogger?.log('ESSENTIA', 'INFO', 'Essentia WASM module already loaded from local files');
        
        // Get the WASM file URL from extension
        const wasmUrl = chrome.runtime.getURL('libs/essentia-wasm.web.wasm');
        
        window.devLogger?.log('ESSENTIA', 'INFO', 'Initializing Essentia with local WASM', {
          wasmUrl: wasmUrl
        });
        
        // Initialize WASM with local file
        const EssentiaWASMModule = await EssentiaWASM({
          locateFile: (path) => {
            // Use local WASM file instead of CDN
            if (path.endsWith('.wasm')) {
              return wasmUrl;
            }
            return path;
          }
        });
        
        // Create Essentia instance
        this.essentia = new Essentia(EssentiaWASMModule);
        
        const loadTime = window.devLogger?.endMark(perfMark);
        this.stats.wasmLoadTime = loadTime;
        
        window.devLogger?.log('ESSENTIA', 'SUCCESS', 'Essentia.js loaded from local files', {
          loadTimeMs: loadTime,
          version: this.essentia?.version || 'unknown',
          wasmReady: !!this.essentia
        });
        
        return this.essentia;
      } else {
        throw new Error('EssentiaWASM not loaded - check manifest.json includes libs/essentia-wasm.web.js');
      }
      
    } catch (error) {
      const loadTime = window.devLogger?.endMark(perfMark);
      window.devLogger?.log('ESSENTIA', 'ERROR', 'Failed to load Essentia.js', {
        error: error.message,
        stack: error.stack,
        loadTimeMs: loadTime
      });
      this.stats.errors++;
      throw error;
    }
  }
  
  /**
   * Initialize Essentia analyzer with audio source
   */
  async initialize(audioElement) {
    try {
      window.devLogger?.log('ESSENTIA', 'INFO', 'Initializing Essentia analyzer...', {
        audioElementReady: !!audioElement,
        audioElementSrc: audioElement?.currentSrc
      });
      
      // Load library if needed
      if (!this.essentia) {
        await this.loadEssentia();
      }
      
      // Create audio context
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)({
        sampleRate: this.config.sampleRate
      });
      
      // CRITICAL FIX: Try to reuse existing MediaElementSource or create new one
      // A video/audio element can only have ONE MediaElementSource
      try {
        if (audioElement._jambuddyMediaSource && audioElement._jambuddyAudioContext) {
          // Reuse existing source from DENIZYENNYPOMPA engine
          this.sourceNode = audioElement._jambuddyMediaSource;
          this.audioContext = audioElement._jambuddyAudioContext;
          window.devLogger?.log('ESSENTIA', 'INFO', 'Reusing existing MediaElementSource from video element');
        } else {
          // Create new source
          this.sourceNode = this.audioContext.createMediaElementSource(audioElement);
          // Store for future reuse
          audioElement._jambuddyMediaSource = this.sourceNode;
          audioElement._jambuddyAudioContext = this.audioContext;
          window.devLogger?.log('ESSENTIA', 'INFO', 'Created new MediaElementSource for video element');
        }
      } catch (error) {
        if (error.name === 'InvalidStateError') {
          // MediaElementSource already exists
          throw new Error('MediaElementSource already exists for this audio element. Please stop other engines first.');
        }
        throw error;
      }
      
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = this.config.frameSize;
      
      // Connect audio graph: source -> analyser -> destination
      this.sourceNode.connect(this.analyserNode);
      this.analyserNode.connect(this.audioContext.destination);
      
      // Create script processor for manual audio extraction
      this.scriptProcessor = this.audioContext.createScriptProcessor(
        this.config.frameSize,
        1, // mono input
        1  // mono output
      );
      
      this.scriptProcessor.onaudioprocess = (event) => {
        this.processAudioFrame(event.inputBuffer);
      };
      
      this.analyserNode.connect(this.scriptProcessor);
      this.scriptProcessor.connect(this.audioContext.destination);
      
      window.devLogger?.log('ESSENTIA', 'SUCCESS', 'Essentia analyzer configured', {
        sampleRate: this.audioContext.sampleRate,
        frameSize: this.config.frameSize,
        hopSize: this.config.hopSize,
        audioContextState: this.audioContext.state
      });
      
      return true;
      
    } catch (error) {
      window.devLogger?.log('ESSENTIA', 'ERROR', 'Failed to initialize Essentia', error);
      this.stats.errors++;
      throw error;
    }
  }
  
  /**
   * Start feature extraction
   */
  start() {
    if (!this.scriptProcessor || !this.essentia) {
      window.devLogger?.log('ESSENTIA', 'WARN', 'Cannot start: not properly initialized');
      return;
    }
    
    try {
      this.isActive = true;
      
      window.devLogger?.log('ESSENTIA', 'SUCCESS', 'Feature extraction started', {
        audioContextState: this.audioContext.state,
        isActive: this.isActive
      });
      
    } catch (error) {
      window.devLogger?.log('ESSENTIA', 'ERROR', 'Failed to start analyzer', error);
      this.stats.errors++;
    }
  }
  
  /**
   * Stop feature extraction
   */
  stop() {
    this.isActive = false;
    
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
    }
    
    window.devLogger?.log('ESSENTIA', 'INFO', 'Feature extraction stopped', {
      stats: this.stats
    });
  }
  
  /**
   * Process audio frame and extract HPCP
   */
  processAudioFrame(audioBuffer) {
    if (!this.isActive) return;
    
    const perfMark = `essentia-process-${Date.now()}`;
    window.devLogger?.startMark(perfMark);
    
    try {
      this.stats.framesProcessed++;
      
      // Extract audio data (channel 0 = mono or left channel)
      const audioData = audioBuffer.getChannelData(0);
      
      // Convert to Float32Array for Essentia
      const signal = new Float32Array(audioData);
      
      // Compute spectrum
      const spectrum = this.essentia.Spectrum(signal, {
        size: this.config.frameSize
      });
      
      // Compute spectral peaks
      const peaks = this.essentia.SpectralPeaks(spectrum.spectrum, {
        sampleRate: this.config.sampleRate,
        minFrequency: this.config.hpcpMinFreq,
        maxFrequency: this.config.hpcpMaxFreq
      });
      
      // Compute HPCP (Harmonic Pitch Class Profile)
      const hpcp = this.essentia.HPCP(peaks.frequencies, peaks.magnitudes, {
        size: this.config.hpcpSize,
        minFrequency: this.config.hpcpMinFreq,
        maxFrequency: this.config.hpcpMaxFreq
      });
      
      // Validate HPCP
      if (!hpcp || !hpcp.hpcp || hpcp.hpcp.length !== 12) {
        window.devLogger?.log('ESSENTIA', 'WARN', 'Invalid HPCP data', hpcp);
        return;
      }
      
      // Normalize HPCP
      const maxHpcp = Math.max(...hpcp.hpcp);
      if (maxHpcp === 0) return;
      
      const normalizedHpcp = hpcp.hpcp.map(val => val / maxHpcp);
      
      // Match chord
      const { chord, confidence } = this.matchChord(normalizedHpcp);
      
      const processingTime = window.devLogger?.endMark(perfMark);
      
      // Update stats
      this.stats.chordsDetected++;
      this.stats.averageConfidence = 
        (this.stats.averageConfidence * (this.stats.chordsDetected - 1) + confidence) / 
        this.stats.chordsDetected;
      this.stats.averageProcessingTime = 
        (this.stats.averageProcessingTime * (this.stats.chordsDetected - 1) + processingTime) / 
        this.stats.chordsDetected;
      
      // Emit chord detection
      if (this.callback) {
        this.callback(chord, confidence, {
          hpcp: normalizedHpcp,
          peakCount: peaks.frequencies.length,
          processingTime
        });
      }
      
      // Log periodically (every 100 frames)
      if (this.stats.framesProcessed % 100 === 0) {
        window.devLogger?.log('ESSENTIA', 'INFO', 'Processing stats update', {
          stats: this.stats,
          lastChord: chord,
          lastConfidence: confidence.toFixed(2)
        });
      }
      
    } catch (error) {
      window.devLogger?.log('ESSENTIA', 'ERROR', 'Frame processing error', error);
      this.stats.errors++;
    }
  }
  
  /**
   * Match HPCP vector against chord templates
   */
  matchChord(hpcp) {
    let bestChord = 'N/A';
    let bestConfidence = 0;
    
    for (const [chordName, template] of Object.entries(this.chordTemplates)) {
      const similarity = this.cosineSimilarity(hpcp, template);
      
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
   * Calculate cosine similarity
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
      audioContextState: this.audioContext?.state
    };
  }
  
  /**
   * Export processing data
   */
  exportData() {
    const exportData = {
      timestamp: new Date().toISOString(),
      config: this.config,
      stats: this.getStats()
    };
    
    window.devLogger?.log('ESSENTIA', 'INFO', 'Exporting data', {
      stats: this.stats
    });
    
    return exportData;
  }
  
  /**
   * Cleanup resources
   */
  cleanup() {
    this.stop();
    
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }
    
    if (this.analyserNode) {
      this.analyserNode.disconnect();
      this.analyserNode = null;
    }
    
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    
    this.audioBuffer = [];
    
    window.devLogger?.log('ESSENTIA', 'INFO', 'Cleanup complete', {
      finalStats: this.stats
    });
  }
}

// Export for use in content script
window.EssentiaIntegration = EssentiaIntegration;
