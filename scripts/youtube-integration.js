// ChordFinder YouTube Integration
// Handles video detection, metadata extraction, and playback events
// Real-time chord detection using audio analysis

class YouTubeIntegration {
  constructor(chordDisplay, debugWindow = null) {
    this.chordDisplay = chordDisplay;
    this.debugWindow = debugWindow;
    this.currentVideo = null;
    this.videoData = null;
    this.isPlaying = false;
    this.isAd = false;
    this.adCheckInterval = null;
    // Real-time chord engine state
    this.realtimeEngine = null;
    this.engineManager = null;
    this.realtimeEnabled = true;
    // Engine selection: 'custom', 'meyda', or 'essentia'
    this.engineType = 'custom'; // Default fallback
    // Key detection
    this.keyAPI = new KeyDetectionAPI();
    this.currentKey = null;
    this.currentMode = null;
    
    // Load saved engine preference from storage
    this.loadEnginePreference().then(() => {
      this.init();
    });
  }
  
  /**
   * Load saved engine preference from chrome.storage
   */
  async loadEnginePreference() {
    try {
      const result = await chrome.storage.sync.get({ engine: 'custom' });
      this.engineType = result.engine || 'custom';
      console.log(`📂 Loaded engine preference: ${this.engineType}`);
    } catch (error) {
      console.warn('⚠️ Could not load engine preference, using default:', error);
      this.engineType = 'custom'; // Fallback to safe default
    }
  }
  
  init() {
    console.log('Initializing YouTube integration...');
    this.setupVideoListeners();
    this.startAdDetection();
    this.extractVideoMetadata();
  }
  
  /**
   * Check if current video is an ad
   */
  checkIfAd() {
    // Multiple indicators that an ad is playing
    // Check for visible ad elements and ad-specific classes
    const adIndicators = {
      'ad-showing': document.querySelector('.html5-video-player.ad-showing'),
      'ad-interrupting': document.querySelector('.html5-video-player.ad-interrupting'),
      'skip-button': document.querySelector('.ytp-ad-skip-button-container'),
      'ad-text': document.querySelector('.ytp-ad-text.ytp-ad-text-info'),
      'ad-player-overlay': document.querySelector('.ytp-ad-player-overlay-instream-info')
    };

    // Filter to only visible elements
    const activeIndicators = Object.entries(adIndicators)
      .filter(([key, element]) => {
        if (!element) return false;
        // Check if element is actually visible
        const style = window.getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
      })
      .map(([key, element]) => key);

    const wasAd = this.isAd;
    this.isAd = activeIndicators.length > 0;

    // Log ad state changes with details
    if (this.isAd !== wasAd) {
      if (this.isAd) {
        console.log('Ad detected - pausing chord display. Indicators:', activeIndicators);
        this.debugWindow?.addLog(`YouTube ad detected (${activeIndicators.join(', ')}), pausing chords`, 'warning');
        if (this.chordDisplay) {
          this.chordDisplay.hide();
        }
      } else {
        console.log('Ad finished - resuming chord display');
        this.debugWindow?.addLog('Ad finished, resuming chords', 'success');
        // Real-time detection will automatically resume when video plays
      }
    }

    return this.isAd;
  }

  /**
   * Start periodic ad detection
   */
  startAdDetection() {
    // Check for ads every 500ms
    this.adCheckInterval = setInterval(() => {
      this.checkIfAd();
    }, 500);
  }

  /**
   * Stop ad detection
   */
  stopAdDetection() {
    if (this.adCheckInterval) {
      clearInterval(this.adCheckInterval);
      this.adCheckInterval = null;
    }
  }
  
  setupVideoListeners() {
    this.currentVideo = document.querySelector('video');
    
    if (this.currentVideo) {
      console.log('Video element found, setting up listeners...');
      
      // Remove existing listeners to avoid duplicates
      this.removeVideoListeners();
      
      // Add event listeners
      this.currentVideo.addEventListener('play', this.onVideoPlay.bind(this));
      this.currentVideo.addEventListener('pause', this.onVideoPause.bind(this));
      this.currentVideo.addEventListener('timeupdate', this.onTimeUpdate.bind(this));
      this.currentVideo.addEventListener('ended', this.onVideoEnded.bind(this));
      this.currentVideo.addEventListener('seeked', this.onVideoSeeked.bind(this));
    } else {
      console.log('No video element found, retrying...');
      setTimeout(() => this.setupVideoListeners(), 2000);
    }
  }
  
  removeVideoListeners() {
    if (this.currentVideo) {
      this.currentVideo.removeEventListener('play', this.onVideoPlay.bind(this));
      this.currentVideo.removeEventListener('pause', this.onVideoPause.bind(this));
      this.currentVideo.removeEventListener('timeupdate', this.onTimeUpdate.bind(this));
      this.currentVideo.removeEventListener('ended', this.onVideoEnded.bind(this));
      this.currentVideo.removeEventListener('seeked', this.onVideoSeeked.bind(this));
    }
  }
  
  extractVideoMetadata() {
    // Extract video title
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer yt-formatted-string');
    const title = titleElement ? titleElement.textContent.trim() : '';
    
    // Extract channel name (artist)
    const channelElement = document.querySelector('#upload-info #channel-name a');
    const channel = channelElement ? channelElement.textContent.trim() : '';
    
    // Parse title to separate artist and song (common format: "Artist - Song")
    let parsedArtist = channel;
    let parsedTitle = title;
    
    if (title.includes(' - ')) {
      const parts = title.split(' - ');
      if (parts.length >= 2) {
        parsedArtist = parts[0].trim();
        parsedTitle = parts.slice(1).join(' - ').trim();
      }
    }
    
    // Extract video duration
    const duration = this.currentVideo ? this.currentVideo.duration : 0;
    
    // Get video ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('v');
    
    this.videoData = {
      title: parsedTitle,
      artist: parsedArtist,
      channel,
      duration,
      videoId,
      url: window.location.href,
      originalTitle: title
    };
    
    console.log('Video metadata extracted:', this.videoData);
    
    // Update debug window
    if (this.debugWindow) {
      this.debugWindow.updateSongInfo(this.videoData);
    }
    
    // Fetch song key in background (non-blocking)
    this.fetchSongKey(parsedTitle, parsedArtist);
    
    // Real-time chord detection will start automatically when video plays
    this.debugWindow?.addLog('Ready for real-time chord detection', 'info');
  }
  
  /**
   * Fetch song key from API sources
   * @param {string} title - Song title
   * @param {string} artist - Artist name
   */
  async fetchSongKey(title, artist) {
    if (!title || !artist || artist === 'Unknown') {
      console.log('[KEY] Skipping key detection - insufficient metadata');
      return;
    }

    try {
      this.debugWindow?.addLog(`🔍 Detecting song key for "${title}" by ${artist}...`, 'info');
      
      const keyInfo = await this.keyAPI.fetchSongKey(title, artist);
      
      if (keyInfo && keyInfo.key) {
        this.currentKey = keyInfo.key;
        this.currentMode = keyInfo.mode || 'major';
        
        console.log(`🎵 Song key detected: ${this.currentKey} ${this.currentMode} (confidence: ${Math.round(keyInfo.confidence * 100)}%, source: ${keyInfo.source})`);
        
        // Update debug window with key info
        if (this.debugWindow) {
          this.debugWindow.addLog(
            `✅ Key: ${this.currentKey} ${this.currentMode} (${Math.round(keyInfo.confidence * 100)}% confident, from ${keyInfo.source})`,
            'success'
          );
          
          // Show diatonic chords
          const diatonicChords = this.keyAPI.getDiatonicChords(this.currentKey, this.currentMode);
          this.debugWindow.addLog(
            `📊 Expected chords: ${diatonicChords.join(', ')}`,
            'info'
          );
        }
        
        // Store in videoData
        if (this.videoData) {
          this.videoData.key = this.currentKey;
          this.videoData.mode = this.currentMode;
          this.videoData.keyConfidence = keyInfo.confidence;
          this.videoData.keySource = keyInfo.source;
        }
        
        // Notify chord detection engines about the key
        if (this.engineManager) {
          this.engineManager.setKey(this.currentKey, this.currentMode);
        }
        
        // Update debug window with key detection status
        if (this.debugWindow && this.debugWindow.updateKeyDetectionStatus) {
          this.debugWindow.updateKeyDetectionStatus(keyInfo);
        }
        
      } else {
        console.log('[KEY] No key information available from APIs');
        this.debugWindow?.addLog('⚠️ Key detection unavailable - using real-time analysis only', 'warning');
        
        // Update debug window to show failed key detection
        if (this.debugWindow && this.debugWindow.updateKeyDetectionStatus) {
          this.debugWindow.updateKeyDetectionStatus(null);
        }
      }
      
    } catch (error) {
      console.warn('[KEY] Key detection failed:', error);
      this.debugWindow?.addLog(`⚠️ Key detection error: ${error.message}`, 'warning');
      
      // Update debug window to show failed key detection
      if (this.debugWindow && this.debugWindow.updateKeyDetectionStatus) {
        this.debugWindow.updateKeyDetectionStatus(null);
      }
    }
  }
  
  /**
   * Extract artist from video title using common patterns
   * @param {string} title - Video title
   * @returns {string} Extracted artist name or 'Unknown'
   */
  extractArtistFromTitle(title) {
    // Common patterns:
    // "Artist - Song Title"
    // "Song Title by Artist"
    // "Artist: Song Title"
    // "Artist | Song Title"
    
    const patterns = [
      /^([^-]+)\s*-\s*(.+)$/,        // "Artist - Title"
      /^(.+?)\s+by\s+(.+)$/i,        // "Title by Artist" (return artist)
      /^([^:]+):\s*(.+)$/,           // "Artist: Title"
      /^([^|]+)\|\s*(.+)$/,          // "Artist | Title"
      /^(.+?)\s*\(([^)]+)\)$/        // "Title (Artist)"
    ];

    for (let i = 0; i < patterns.length; i++) {
      const match = title.match(patterns[i]);
      if (match) {
        // For "by Artist" pattern, return match[2], otherwise match[1]
        const artist = i === 1 ? match[2].trim() : match[1].trim();
        
        // Filter out common non-artist words
        const excludeWords = ['official', 'music', 'video', 'lyric', 'audio', 'hd', 'hq', 'live', 'acoustic'];
        const cleanArtist = artist.split(/[\s\-]+/)
          .filter(word => !excludeWords.includes(word.toLowerCase()))
          .join(' ')
          .trim();
        
        return cleanArtist || artist;
      }
    }

    return 'Unknown';
  }
  
  // Removed: requestChordData method - we now use only real-time detection
  // No longer fetching from external chord websites
  
  onVideoPlay() {
    console.log('Video started playing');
    
    // Don't show chords if ad is playing
    if (this.checkIfAd()) {
      console.log('Ad is playing, not showing chords');
      return;
    }
    
    this.isPlaying = true;
    if (this.chordDisplay) {
      this.chordDisplay.show();
      this.chordDisplay.onPlaybackStart();
    }

    // Start real-time engine if enabled
    if (this.realtimeEnabled && this.currentVideo) {
      console.log('🎵 Attempting to start real-time engine...', {
        realtimeEnabled: this.realtimeEnabled,
        currentVideo: !!this.currentVideo,
        AudioEngineManager: !!window.AudioEngineManager,
        RealTimeChordEngine: !!window.RealTimeChordEngine
      });
      
      // Use AudioEngineManager for flexible engine switching
      if (!this.engineManager && window.AudioEngineManager) {
        console.log('📊 Using AudioEngineManager...');
        this.engineManager = new window.AudioEngineManager((chord, confidence, meta) => {
          if (chord && this.chordDisplay) {
            // Display predicted chord with confidence overlay
            if (typeof this.chordDisplay.displayRealTimeChord === 'function') {
              this.chordDisplay.displayRealTimeChord(chord, confidence);
            } else {
              this.chordDisplay.displayChord({ name: chord, time: 0, duration: 0 });
            }
            
            // Update debug window with current chord
            if (this.debugWindow && this.debugWindow.updateCurrentChord) {
              this.debugWindow.updateCurrentChord({
                name: chord,
                confidence: confidence,
                chroma: meta?.chroma
              });
            }
            
            // Log engine info periodically
            if (meta?.engine && Math.random() < 0.05) { // 5% of the time
              console.log(`[${meta.engine.toUpperCase()}] Detected: ${chord} (${(confidence * 100).toFixed(0)}%)`);
            }
          }
        });
        
        // Switch to desired engine
        this.engineManager.switchEngine(this.engineType, this.currentVideo)
          .then(() => {
            console.log(`✓ Using ${this.engineType} engine for chord detection`);
            
            // Update debug window with running engine
            if (this.debugWindow && this.debugWindow.updateEngineStatus) {
              this.debugWindow.updateEngineStatus({
                running: true,
                engineType: this.engineType,
                audioContext: 'running',
                sampleRate: 44100,
                bufferSize: 2048,
                confidenceThreshold: '0.30'
              });
            }
          })
          .catch(error => {
            console.error(`Failed to initialize ${this.engineType} engine:`, error);
            
            // Update debug window with error state
            if (this.debugWindow && this.debugWindow.updateEngineStatus) {
              this.debugWindow.updateEngineStatus({
                running: false,
                engineType: this.engineType,
                audioContext: 'failed',
                sampleRate: 0,
                bufferSize: 0,
                confidenceThreshold: '0.40'
              });
            }
          });
      }
      
      // Fallback to old RealTimeChordEngine if AudioEngineManager not available
      else if (!this.realtimeEngine && window.RealTimeChordEngine) {
        console.log('🎸 Using RealTimeChordEngine (fallback)...');
        this.realtimeEngine = new window.RealTimeChordEngine({
          video: this.currentVideo,
          debugWindow: this.debugWindow,
          onChord: (data) => {
            console.log('🎵 Chord detected:', data.name, data.confidence.toFixed(2));
            if (data && data.name && this.chordDisplay) {
              if (typeof this.chordDisplay.displayRealTimeChord === 'function') {
                this.chordDisplay.displayRealTimeChord(data.name, data.confidence);
              } else {
                this.chordDisplay.displayChord({ name: data.name, time: 0, duration: 0 });
              }
              
              // Update debug window with current chord
              if (this.debugWindow && this.debugWindow.updateCurrentChord) {
                this.debugWindow.updateCurrentChord({
                  name: data.name,
                  confidence: data.confidence,
                  chroma: data.raw?.chroma
                });
              }
            }
          }
        });
        console.log('⚙️ Initializing RealTimeChordEngine...');
        this.realtimeEngine.init().then(ok => {
          console.log('✓ RealTimeChordEngine initialized:', ok);
          
          // Update debug window with engine status
          if (this.debugWindow && this.debugWindow.updateEngineStatus) {
            this.debugWindow.updateEngineStatus({
              running: false,
              engineType: 'custom',
              audioContext: this.realtimeEngine.audioCtx?.state || 'initializing',
              sampleRate: this.realtimeEngine.audioCtx?.sampleRate,
              bufferSize: this.realtimeEngine.fftSize,
              confidenceThreshold: '0.40'
            });
          }
          
          if (ok && this.isPlaying) {
            this.realtimeEngine.start();
            console.log('▶️ RealTimeChordEngine started');
            
            // Update status to running
            if (this.debugWindow && this.debugWindow.updateEngineStatus) {
              this.debugWindow.updateEngineStatus({
                running: true,
                engineType: 'custom',
                audioContext: this.realtimeEngine.audioCtx?.state,
                sampleRate: this.realtimeEngine.audioCtx?.sampleRate,
                bufferSize: this.realtimeEngine.fftSize,
                confidenceThreshold: '0.40'
              });
            }
          }
        }).catch(error => {
          console.error('❌ RealTimeChordEngine initialization failed:', error);
        });
      } else if (this.realtimeEngine) {
        console.log('🔄 Restarting existing RealTimeChordEngine...');
        
        // CRITICAL FIX: Ensure engine is initialized before starting
        if (!this.realtimeEngine.analyser) {
          console.log('⚠️ Engine not initialized, re-initializing...');
          this.realtimeEngine.init().then(ok => {
            if (ok && this.isPlaying) {
              this.realtimeEngine.start();
              console.log('▶️ RealTimeChordEngine re-initialized and started');
            }
          }).catch(error => {
            console.error('❌ RealTimeChordEngine re-initialization failed:', error);
          });
        } else {
          // Engine already initialized, just start it
          this.realtimeEngine.start();
        }
      } else {
        console.warn('⚠️ No engine available - neither AudioEngineManager nor RealTimeChordEngine found');
      }
    } else {
      console.log('⚠️ Real-time engine not started:', {
        realtimeEnabled: this.realtimeEnabled,
        currentVideo: !!this.currentVideo
      });
    }
  }
  
  onVideoPause() {
    console.log('Video paused');
    this.isPlaying = false;
    
    // Don't hide if it's just an ad pause
    if (!this.isAd && this.chordDisplay) {
      this.chordDisplay.onPlaybackPause();
    }
    
    // Pause real-time analysis
    if (this.engineManager?.activeEngine) {
      this.engineManager.activeEngine.stop?.();
    } else if (this.realtimeEngine) {
      this.realtimeEngine.stop();
    }
  }
  
  onVideoEnded() {
    console.log('Video ended');
    this.isPlaying = false;
    if (this.chordDisplay) {
      this.chordDisplay.hide();
      this.chordDisplay.onPlaybackEnd();
    }
    
    // Stop real-time analysis
    if (this.engineManager?.activeEngine) {
      this.engineManager.activeEngine.stop?.();
    } else if (this.realtimeEngine) {
      this.realtimeEngine.stop();
    }
  }
  
  onTimeUpdate() {
    // Don't update chords during ads
    if (this.isAd) {
      return;
    }
    
    if (this.currentVideo) {
      const currentTime = this.currentVideo.currentTime;
      
      // Sync isPlaying state with actual video state
      // If video is playing but we haven't started the engine, trigger onVideoPlay
      if (!this.currentVideo.paused && !this.isPlaying) {
        this.isPlaying = true;
        console.log('🎬 Video playing detected via timeupdate, syncing state');
        // Trigger engine initialization since 'play' event didn't fire
        this.onVideoPlay();
      }
      
      if (this.chordDisplay) {
        this.chordDisplay.updateTime(currentTime);
      }
    }
  }
  
  onVideoSeeked() {
    // Don't update chords during ads
    if (this.isAd) {
      return;
    }
    
    if (this.currentVideo) {
      const currentTime = this.currentVideo.currentTime;
      console.log('Video seeked to:', currentTime);
      if (this.chordDisplay) {
        this.chordDisplay.updateTime(currentTime);
      }
      // Flush smoothing buffer after seek if realtime active
      if (this.engineManager?.activeEngine?.recentCandidates) {
        this.engineManager.activeEngine.recentCandidates = [];
        this.debugWindow?.addLog('[REALTIME] Seek flush smoothing window', 'info');
      } else if (this.realtimeEngine) {
        this.realtimeEngine.recentCandidates = [];
        this.debugWindow?.addLog('[REALTIME] Seek flush smoothing window', 'info');
      }
    }
  }
  
  cleanup() {
    this.removeVideoListeners();
    this.stopAdDetection();
    this.currentVideo = null;
    this.videoData = null;
    this.isPlaying = false;
    
    // Cleanup engine manager
    if (this.engineManager) {
      this.engineManager.cleanup();
      this.engineManager = null;
    }
    
    // Cleanup fallback engine
    if (this.realtimeEngine) {
      this.realtimeEngine.destroy();
      this.realtimeEngine = null;
    }
  }
  
  /**
   * Switch to a different audio engine
   * @param {string} newEngineType - 'custom', 'meyda', or 'essentia'
   */
  async switchEngine(newEngineType) {
    console.log(`🔄 Switching engine from ${this.engineType} to ${newEngineType}...`);
    
    const wasPlaying = this.isPlaying;
    
    // Stop current engine
    if (this.engineManager) {
      this.engineManager.cleanup();
      this.engineManager = null;
    } else if (this.realtimeEngine) {
      this.realtimeEngine.destroy();
      this.realtimeEngine = null;
    }
    
    // Update engine type
    this.engineType = newEngineType;
    
    // Save to chrome.storage for persistence
    try {
      await chrome.storage.sync.set({ engine: newEngineType });
      console.log(`💾 Saved engine preference: ${newEngineType}`);
    } catch (error) {
      console.warn('⚠️ Could not save engine preference:', error);
    }
    
    // Update debug window to reflect new engine
    if (this.debugWindow && this.debugWindow.updateEngineStatus) {
      this.debugWindow.updateEngineStatus({
        running: false,
        engineType: newEngineType,
        audioContext: 'initializing',
        sampleRate: 44100,
        bufferSize: 2048,
        confidenceThreshold: '0.30'
      });
    }
    
    // Restart engine if video was playing
    if (wasPlaying && this.currentVideo) {
      this.isPlaying = false; // Reset flag
      await this.onVideoPlay();
      console.log(`✅ Switched to ${newEngineType} engine successfully`);
      
      // Update debug window with running state
      if (this.debugWindow && this.debugWindow.updateEngineStatus) {
        this.debugWindow.updateEngineStatus({
          running: true,
          engineType: newEngineType,
          audioContext: 'running',
          sampleRate: 44100,
          bufferSize: 2048,
          confidenceThreshold: '0.30'
        });
      }
    } else {
      console.log(`✅ Engine type set to ${newEngineType} (will start on next play)`);
    }
  }
  
  /**
   * Cleanup method for page navigation
   * Stops engines and removes event listeners but preserves overlay
   */
  cleanup() {
    console.log('🧹 Cleaning up YouTubeIntegration...');
    
    // Stop ad detection
    this.stopAdDetection();
    
    // Stop and cleanup engines
    if (this.engineManager) {
      this.engineManager.cleanup();
      this.engineManager = null;
    }
    
    if (this.realtimeEngine) {
      this.realtimeEngine.destroy();
      this.realtimeEngine = null;
    }
    
    // Remove video event listeners
    if (this.currentVideo) {
      // Note: We don't remove listeners here as they'll be garbage collected
      // and the video element itself is being replaced by YouTube
      this.currentVideo = null;
    }
    
    console.log('✅ YouTubeIntegration cleanup complete');
  }
}

// Make available globally
window.YouTubeIntegration = YouTubeIntegration;