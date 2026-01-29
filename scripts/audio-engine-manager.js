/**
 * AUDIO ENGINE MANAGER
 * 
 * Manages multiple chord detection engines and provides a unified interface
 * Supports switching between:
 * - DENIZYENNYPOMPA (RealTimeChordEngine) - default, zero dependencies
 * - Meyda - advanced feature extraction
 * - Essentia - music information retrieval
 */

class AudioEngineManager {
  constructor(callback) {
    this.callback = callback;
    this.activeEngine = null;
    this.engineType = 'custom'; // 'custom', 'meyda', or 'essentia'
    
    // Engine instances
    this.engines = {
      custom: null,
      meyda: null,
      essentia: null
    };
    
    // Engine availability
    this.available = {
      custom: true,  // Always available (built-in)
      meyda: false,  // Requires CDN load
      essentia: false // Requires WASM load
    };
    
    // Performance comparison
    this.performance = {
      custom: { loadTime: 0, avgProcessingTime: 0, detections: 0 },
      meyda: { loadTime: 0, avgProcessingTime: 0, detections: 0 },
      essentia: { loadTime: 0, avgProcessingTime: 0, detections: 0 }
    };
    
    // Key-aware chord filtering
    this.keyFilter = new KeyAwareChordFilter();
    this.currentKey = null;
    this.currentMode = null;
    
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'AudioEngineManager initialized', {
      defaultEngine: this.engineType,
      callback: !!callback
    });
  }
  
  /**
   * Set song key for key-aware filtering
   */
  setKey(key, mode = 'major') {
    this.currentKey = key;
    this.currentMode = mode;
    this.keyFilter.setKey(key, mode);
    
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', `Key set to ${key} ${mode}`, {
      diatonicChords: this.keyFilter.diatonicChords
    });
  }
  
  /**
   * Initialize and switch to specified engine
   */
  async switchEngine(engineType, audioElement) {
    const perfMark = `engine-switch-${engineType}`;
    window.devLogger?.startMark(perfMark);
    
    try {
      window.devLogger?.log('AUDIO_ENGINE', 'INFO', `Switching to ${engineType} engine...`, {
        currentEngine: this.engineType,
        targetEngine: engineType
      });
      
      // Stop current engine
      if (this.activeEngine) {
        await this.stopCurrentEngine();
      }
      
      // Initialize new engine
      switch (engineType) {
        case 'custom':
          await this.initializeCustomEngine(audioElement);
          break;
        case 'meyda':
          await this.initializeMeydaEngine(audioElement);
          break;
        case 'essentia':
          await this.initializeEssentiaEngine(audioElement);
          break;
        default:
          throw new Error(`Unknown engine type: ${engineType}`);
      }
      
      const switchTime = window.devLogger?.endMark(perfMark);
      
      window.devLogger?.log('AUDIO_ENGINE', 'SUCCESS', `Switched to ${engineType} engine`, {
        switchTimeMs: switchTime,
        engineReady: !!this.activeEngine
      });
      
      return this.activeEngine;
      
    } catch (error) {
      window.devLogger?.endMark(perfMark);
      window.devLogger?.log('AUDIO_ENGINE', 'ERROR', `Failed to switch to ${engineType}`, error);
      
      // Fallback to custom engine if switch failed
      if (engineType !== 'custom') {
        window.devLogger?.log('AUDIO_ENGINE', 'WARN', 'Falling back to custom engine');
        return this.switchEngine('custom', audioElement);
      }
      
      throw error;
    }
  }
  
  /**
   * Initialize DENIZYENNYPOMPA RealTimeChordEngine
   */
  async initializeCustomEngine(audioElement) {
    const perfMark = 'custom-init';
    window.devLogger?.startMark(perfMark);
    
    try {
      if (!this.engines.custom) {
        // Create custom engine with correct parameters
        this.engines.custom = new RealTimeChordEngine({
          video: audioElement,
          onChord: (data) => {
            // data = {name, confidence, raw: {chroma, rootIndex}}
            this.handleChordDetection('custom', data.name, data.confidence, data.raw);
          },
          debugWindow: null // AudioEngineManager doesn't have access to debugWindow
        });
        
        // Initialize the engine
        const initialized = await this.engines.custom.init();
        if (!initialized) {
          throw new Error('RealTimeChordEngine.init() returned false');
        }
      }
      
      // Start the engine
      this.engines.custom.start();
      
      this.activeEngine = this.engines.custom;
      this.engineType = 'custom';
      this.available.custom = true;
      
      const initTime = window.devLogger?.endMark(perfMark);
      this.performance.custom.loadTime = initTime;
      
      window.devLogger?.log('AUDIO_ENGINE', 'SUCCESS', 'Custom engine initialized', {
        initTimeMs: initTime
      });
      
    } catch (error) {
      window.devLogger?.endMark(perfMark);
      window.devLogger?.log('AUDIO_ENGINE', 'ERROR', 'Custom engine initialization failed', error);
      throw error;
    }
  }
  
  /**
   * Initialize Meyda engine
   */
  async initializeMeydaEngine(audioElement) {
    const perfMark = 'meyda-init';
    window.devLogger?.startMark(perfMark);
    
    try {
      if (!this.engines.meyda) {
        // Check if MeydaIntegration is loaded
        if (!window.MeydaIntegration) {
          throw new Error('MeydaIntegration not loaded. Add meyda-integration.js to manifest.json');
        }
        
        this.engines.meyda = new window.MeydaIntegration(
          (chord, confidence, meta) => this.handleChordDetection('meyda', chord, confidence, meta)
        );
      }
      
      await this.engines.meyda.initialize(audioElement);
      this.engines.meyda.start();
      
      this.activeEngine = this.engines.meyda;
      this.engineType = 'meyda';
      this.available.meyda = true;
      
      const initTime = window.devLogger?.endMark(perfMark);
      this.performance.meyda.loadTime = initTime;
      
      window.devLogger?.log('AUDIO_ENGINE', 'SUCCESS', 'Meyda engine initialized', {
        initTimeMs: initTime
      });
      
    } catch (error) {
      window.devLogger?.endMark(perfMark);
      window.devLogger?.log('AUDIO_ENGINE', 'ERROR', 'Meyda engine initialization failed', error);
      this.available.meyda = false;
      throw error;
    }
  }
  
  /**
   * Initialize Essentia engine
   */
  async initializeEssentiaEngine(audioElement) {
    const perfMark = 'essentia-init';
    window.devLogger?.startMark(perfMark);
    
    try {
      if (!this.engines.essentia) {
        // Check if EssentiaIntegration is loaded
        if (!window.EssentiaIntegration) {
          throw new Error('EssentiaIntegration not loaded. Add essentia-integration.js to manifest.json');
        }
        
        this.engines.essentia = new window.EssentiaIntegration(
          (chord, confidence, meta) => this.handleChordDetection('essentia', chord, confidence, meta)
        );
      }
      
      await this.engines.essentia.initialize(audioElement);
      this.engines.essentia.start();
      
      this.activeEngine = this.engines.essentia;
      this.engineType = 'essentia';
      this.available.essentia = true;
      
      const initTime = window.devLogger?.endMark(perfMark);
      this.performance.essentia.loadTime = initTime;
      
      window.devLogger?.log('AUDIO_ENGINE', 'SUCCESS', 'Essentia engine initialized', {
        initTimeMs: initTime,
        wasmReady: true
      });
      
    } catch (error) {
      window.devLogger?.endMark(perfMark);
      window.devLogger?.log('AUDIO_ENGINE', 'ERROR', 'Essentia engine initialization failed', error);
      this.available.essentia = false;
      throw error;
    }
  }
  
  /**
   * Handle chord detection from any engine
   */
  handleChordDetection(engineType, chord, confidence, meta) {
    // Update performance stats
    if (this.performance[engineType]) {
      this.performance[engineType].detections++;
      
      if (meta?.processingTime) {
        const count = this.performance[engineType].detections;
        const currentAvg = this.performance[engineType].avgProcessingTime;
        this.performance[engineType].avgProcessingTime = 
          (currentAvg * (count - 1) + meta.processingTime) / count;
      }
    }
    
    // Forward to main callback with engine metadata
    if (this.callback) {
      this.callback(chord, confidence, {
        ...meta,
        engine: engineType,
        enginePerformance: this.performance[engineType]
      });
    }
  }
  
  /**
   * Stop current engine
   */
  async stopCurrentEngine() {
    if (!this.activeEngine) return;
    
    try {
      window.devLogger?.log('AUDIO_ENGINE', 'INFO', `Stopping ${this.engineType} engine`);
      
      if (this.activeEngine.stop) {
        this.activeEngine.stop();
      }
      
      window.devLogger?.log('AUDIO_ENGINE', 'SUCCESS', `${this.engineType} engine stopped`);
      
    } catch (error) {
      window.devLogger?.log('AUDIO_ENGINE', 'ERROR', 'Failed to stop engine', error);
    }
    
    this.activeEngine = null;
  }
  
  /**
   * Get current engine info
   */
  getCurrentEngineInfo() {
    return {
      type: this.engineType,
      isActive: !!this.activeEngine,
      available: this.available,
      performance: this.performance[this.engineType],
      stats: this.activeEngine?.getStats?.() || null
    };
  }
  
  /**
   * Get performance comparison across all engines
   */
  getPerformanceComparison() {
    return {
      timestamp: new Date().toISOString(),
      currentEngine: this.engineType,
      engines: Object.keys(this.performance).map(type => ({
        type,
        available: this.available[type],
        ...this.performance[type]
      }))
    };
  }
  
  /**
   * Test all available engines
   */
  async testAllEngines(audioElement) {
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Testing all available engines...');
    
    const results = {
      custom: null,
      meyda: null,
      essentia: null
    };
    
    // Test custom (should always work)
    try {
      await this.switchEngine('custom', audioElement);
      results.custom = { success: true, loadTime: this.performance.custom.loadTime };
    } catch (error) {
      results.custom = { success: false, error: error.message };
    }
    
    // Test Meyda
    try {
      await this.switchEngine('meyda', audioElement);
      results.meyda = { success: true, loadTime: this.performance.meyda.loadTime };
    } catch (error) {
      results.meyda = { success: false, error: error.message };
    }
    
    // Test Essentia
    try {
      await this.switchEngine('essentia', audioElement);
      results.essentia = { success: true, loadTime: this.performance.essentia.loadTime };
    } catch (error) {
      results.essentia = { success: false, error: error.message };
    }
    
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Engine testing complete', results);
    
    return results;
  }
  
  /**
   * Cleanup all engines
   */
  cleanup() {
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Cleaning up all engines...');
    
    // Stop active engine
    this.stopCurrentEngine();
    
    // Cleanup each engine
    Object.entries(this.engines).forEach(([type, engine]) => {
      if (engine?.cleanup) {
        try {
          engine.cleanup();
          window.devLogger?.log('AUDIO_ENGINE', 'SUCCESS', `${type} engine cleaned up`);
        } catch (error) {
          window.devLogger?.log('AUDIO_ENGINE', 'ERROR', `Failed to cleanup ${type}`, error);
        }
      }
    });
    
    this.engines = { custom: null, meyda: null, essentia: null };
    this.activeEngine = null;
    
    window.devLogger?.log('AUDIO_ENGINE', 'INFO', 'Cleanup complete', {
      finalPerformance: this.performance
    });
  }
}

// Export for use in content script
window.AudioEngineManager = AudioEngineManager;
