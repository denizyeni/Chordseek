// ============================================================================
// ChordFinder Chord Display System
// ============================================================================
// This class manages the visual chord overlay that appears on YouTube videos.
// It handles:
// - Creating and positioning the overlay UI
// - Displaying chord names and diagrams
// - Synchronizing chords with video playback time
// - Animating chord changes
// ============================================================================

class ChordDisplay {
  /**
   * Initialize the chord display system
   * @param {Object} settings - User settings (position, size, etc.)
   */
  constructor(settings = {}) {
    try {
      // Store user settings (overlay position, size, etc.)
      this.settings = settings;
      
      // Array of chord objects with {name, time, duration}
      this.chordProgression = [];
      
      // Currently displayed chord index
      this.currentChordIndex = 0;
      
      // Current video playback time in seconds
      this.currentTime = 0;
      
      // Whether the overlay is currently visible
      this.isVisible = false;
      
      // User preference for overlay visibility (can be toggled)
      this.userWantsOverlay = true;
      
      // Load saved preference from storage
      this.loadOverlayPreference();
      
      // DOM element references
      this.overlay = null;              // Main overlay container
      this.chordNameElement = null;     // Displays chord name (e.g., "Cmaj7")
      this.chordDiagramElement = null;  // Displays chord diagram/fingering
      
      // Create and inject the overlay into the page
      this.createOverlay();
      
      // Setup keyboard shortcut for toggling overlay
      this.setupKeyboardShortcuts();
      
      console.log('✅ ChordDisplay constructor completed successfully');
    } catch (error) {
      console.error('❌ ChordDisplay constructor failed:', error);
      // Set all properties to null to prevent further errors
      this.overlay = null;
      this.chordNameElement = null;
      this.chordDiagramElement = null;
      this.progressElement = null;
      throw error; // Re-throw so caller can handle
    }
  }
  
  /**
   * Create the chord overlay UI elements and add to page
   * This builds the HTML structure and injects it into the DOM
   */
  createOverlay() {
    console.log('🎸 Creating ChordFinder overlay...');
    
    // Ensure we're running in a valid context
    if (!document.body) {
      console.error('❌ document.body not available yet!');
      setTimeout(() => this.createOverlay(), 100);
      return;
    }
    
    // Remove ALL existing overlays to prevent duplicates (search for class too)
    document.querySelectorAll('#chordfinder-overlay, .chordfinder-overlay').forEach(overlay => {
      console.log('⚠️ Removing existing overlay:', overlay.id || overlay.className);
      overlay.remove();
    });
    
    // Create main overlay container
    // This is the box that holds everything
    this.overlay = document.createElement('div');
    this.overlay.id = 'chordfinder-overlay';
    this.overlay.className = 'chordfinder-overlay';
    
    // Drag state variables
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    
    // Force inline styles to ensure visibility - CRITICAL for display
    this.overlay.style.cssText = `
      position: fixed !important;
      z-index: 2147483647 !important;
      bottom: 100px !important;
      right: 30px !important;
      background: rgba(20, 20, 20, 0.98) !important;
      color: white !important;
      border-radius: 16px !important;
      padding: 24px !important;
      border: 3px solid #00ff88 !important;
      min-width: 200px !important;
      max-width: 300px !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif !important;
      box-shadow: 0 12px 48px rgba(0, 255, 136, 0.3), 0 0 80px rgba(0, 255, 136, 0.1) !important;
      display: block !important;
      visibility: visible !important;
      opacity: 1 !important;
      cursor: move !important;
      backdrop-filter: blur(10px) !important;
      pointer-events: auto !important;
    `;
    
    // Create chord name display element
    // Shows the chord name in large text (e.g., "G", "Dm7", "Cadd9")
    this.chordNameElement = document.createElement('div');
    this.chordNameElement.className = 'chordfinder-chord-name';
    this.chordNameElement.textContent = '♪ Listening...'; // Initial text
    this.chordNameElement.style.cssText = `
      font-size: 36px !important;
      font-weight: 700 !important;
      text-align: center !important;
      margin-bottom: 12px !important;
      color: #00ff88 !important;
      text-shadow: 0 0 20px rgba(0, 255, 136, 0.5) !important;
      letter-spacing: 1px !important;
    `;
    
    // Create confidence/status display
    this.chordDiagramElement = document.createElement('div');
    this.chordDiagramElement.className = 'chordfinder-status';
    this.chordDiagramElement.innerHTML = '<div style="text-align: center; color: #888; font-size: 12px;">Real-time Detection</div>';
    this.chordDiagramElement.style.cssText = `
      text-align: center !important;
      margin-bottom: 12px !important;
      color: #aaa !important;
      font-size: 14px !important;
    `;
    
    // Create progress/confidence indicator bar
    this.progressElement = document.createElement('div');
    this.progressElement.className = 'chordfinder-confidence';
    this.progressElement.style.cssText = `
      width: 50% !important;
      height: 6px !important;
      background: linear-gradient(90deg, #00ff88, #00cc88) !important;
      border-radius: 3px !important;
      transition: width 0.3s ease, background 0.3s ease !important;
      box-shadow: 0 0 10px rgba(0, 255, 136, 0.4) !important;
    `;
    
    // Assemble the overlay structure
    this.overlay.appendChild(this.chordNameElement);
    this.overlay.appendChild(this.chordDiagramElement);
    this.overlay.appendChild(this.progressElement);
    
    // Apply user's preferred position (top-left, bottom-right, etc.)
    this.applyPosition();
    
    // Inject overlay into page - CRITICAL
    document.body.appendChild(this.overlay);
    
    // Force reflow to ensure styles are applied
    void this.overlay.offsetHeight;
    
    // Make overlay draggable
    this.makeDraggable();
    
    // Verify injection
    const injected = document.getElementById('chordfinder-overlay');
    console.log('✅ Overlay injection status:', injected ? 'SUCCESS' : 'FAILED');
    console.log('   Element ID:', this.overlay.id);
    console.log('   In DOM:', document.body.contains(this.overlay));
    console.log('   Parent:', this.overlay.parentElement?.tagName);
    console.log('   Position:', window.getComputedStyle(this.overlay).position);
    console.log('   Z-Index:', window.getComputedStyle(this.overlay).zIndex);
    console.log('   Display:', window.getComputedStyle(this.overlay).display);
    console.log('   Visibility:', window.getComputedStyle(this.overlay).visibility);
    console.log('   Opacity:', window.getComputedStyle(this.overlay).opacity);
    
    // Make visible immediately
    this.show();
    
    console.log('✅ ChordFinder overlay created and forced visible');
  }
  
  /**
   * Apply positioning based on user settings
   * Positions overlay in corner: top-left, top-right, bottom-left, bottom-right
   */
  applyPosition() {
    // Get position from settings, default to bottom-right
    const position = this.settings.overlay_position || 'bottom-right';
    
    // Remove all existing position classes
    this.overlay.classList.remove('position-top-left', 'position-top-right', 
                                 'position-bottom-left', 'position-bottom-right');
    
    // Add the correct position class
    this.overlay.classList.add(`position-${position}`);
  }
  
  /**
   * Make the overlay draggable by mouse
   * Users can click and drag to reposition the chord display anywhere on screen
   */
  makeDraggable() {
    let currentX = null;
    let currentY = null;
    let initialX = null;
    let initialY = null;
    
    const dragStart = (e) => {
      // Ignore if clicking on interactive elements
      if (e.target.tagName === 'BUTTON' || e.target.tagName === 'A') {
        return;
      }
      
      this.isDragging = true;
      
      if (e.type === "touchstart") {
        initialX = e.touches[0].clientX;
        initialY = e.touches[0].clientY;
      } else {
        initialX = e.clientX;
        initialY = e.clientY;
      }
      
      // Get current position
      const rect = this.overlay.getBoundingClientRect();
      currentX = rect.left;
      currentY = rect.top;
      
      // Change cursor and visual feedback
      this.overlay.style.opacity = '0.7';
      this.overlay.style.cursor = 'grabbing';
    };
    
    const drag = (e) => {
      if (!this.isDragging) return;
      
      e.preventDefault();
      
      let clientX, clientY;
      
      if (e.type === "touchmove") {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = e.clientX;
        clientY = e.clientY;
      }
      
      // Calculate new position
      const deltaX = clientX - initialX;
      const deltaY = clientY - initialY;
      
      const newX = currentX + deltaX;
      const newY = currentY + deltaY;
      
      // Constrain to viewport
      const maxX = window.innerWidth - this.overlay.offsetWidth;
      const maxY = window.innerHeight - this.overlay.offsetHeight;
      
      const constrainedX = Math.max(0, Math.min(newX, maxX));
      const constrainedY = Math.max(0, Math.min(newY, maxY));
      
      // Update position using left/top instead of bottom/right
      this.overlay.style.left = `${constrainedX}px`;
      this.overlay.style.top = `${constrainedY}px`;
      this.overlay.style.bottom = 'auto';
      this.overlay.style.right = 'auto';
    };
    
    const dragEnd = () => {
      if (!this.isDragging) return;
      
      this.isDragging = false;
      this.overlay.style.opacity = '1';
      this.overlay.style.cursor = 'move';
      
      // Save position to settings
      const rect = this.overlay.getBoundingClientRect();
      this.settings.overlay_left = rect.left;
      this.settings.overlay_top = rect.top;
    };
    
    // Mouse events
    this.overlay.addEventListener('mousedown', dragStart);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', dragEnd);
    
    // Touch events for mobile
    this.overlay.addEventListener('touchstart', dragStart, { passive: false });
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('touchend', dragEnd);
  }
  
  /**
   * Load a new chord progression for display
   * @param {Array} chords - Array of chord objects: [{name: 'C', time: 0, duration: 4}, ...]
   */
  setChordProgression(chords) {
    // Store the chord progression
    this.chordProgression = chords || [];
    
    // Reset to first chord
    this.currentChordIndex = 0;
    
    console.log(`✅ Loaded ${this.chordProgression.length} chords:`, 
                this.chordProgression.map(c => c.name).join(', '));
    
    // Display first chord or show "no chords" message
    if (this.chordProgression.length > 0) {
      this.updateDisplay();
      this.show(); // Make sure overlay is visible
    } else {
      this.showMessage('No chords available');
    }
  }
  
  /**
   * Update current time and check if we need to change chords
   * Called frequently (every 100-500ms) during video playback
   * @param {number} currentTime - Current video time in seconds
   */
  updateTime(currentTime) {
    this.currentTime = currentTime;
    
    // Skip if no chords loaded
    if (this.chordProgression.length === 0) {
      return;
    }
    
    // Find which chord should be displayed at this time
    const newChordIndex = this.findChordIndexForTime(currentTime);
    
    // Only update if we've moved to a different chord
    if (newChordIndex !== this.currentChordIndex) {
      this.currentChordIndex = newChordIndex;
      console.log(`🎸 Chord changed at ${currentTime.toFixed(1)}s: ${this.chordProgression[newChordIndex].name} (index ${newChordIndex})`);
      this.updateDisplay(); // Show the new chord
    }
    
    // Update the progress bar within current chord
    this.updateProgress();
  }
  
  /**
   * Find which chord should be playing at a given time
   * Searches backwards through progression to find the most recent chord
   * @param {number} time - Time in seconds
   * @returns {number} Index of the chord that should be playing
   */
  findChordIndexForTime(time) {
    // Search backwards from end of progression
    // This finds the chord whose start time is <= current time
    for (let i = this.chordProgression.length - 1; i >= 0; i--) {
      if (time >= this.chordProgression[i].time) {
        return i; // Found it!
      }
    }
    
    // If before first chord, return first chord
    return 0;
  }
  
  /**
   * Update the display to show the current chord
   * Called when changing to a new chord
   */
  updateDisplay() {
    // Make sure we have a valid chord index
    if (this.currentChordIndex >= 0 && this.currentChordIndex < this.chordProgression.length) {
      const currentChord = this.chordProgression[this.currentChordIndex];
      this.displayChord(currentChord);
    }
  }
  
  /**
   * Display a specific chord in the overlay
   * Updates chord name and diagram with animation
   * @param {Object} chord - Chord object with {name, time, duration}
   */
  displayChord(chord) {
    // Safety checks
    if (!chord) {
      console.warn('⚠️ Cannot display chord - chord is null');
      return;
    }
    
    if (!this.overlay || !this.chordNameElement) {
      console.warn('⚠️ Cannot display chord - overlay not initialized');
      return;
    }
    
    console.log(`🎸 Displaying chord: ${chord.name} at time ${this.currentTime.toFixed(1)}s (index: ${this.currentChordIndex})`);
    
    // Update chord name text (e.g., "Cmaj7", "G", "Dm")
    this.chordNameElement.textContent = chord.name;
    
    // Force DOM reflow to ensure visual update
    void this.chordNameElement.offsetHeight;
    
    // Update chord diagram visual (currently placeholder)
    this.chordDiagramElement.innerHTML = this.generateChordDiagram(chord.name);
    
    // Add chord-change class for visual feedback
    // (removed animation that was causing conflicts)
    this.overlay.classList.add('chord-change');
    setTimeout(() => {
      if (this.overlay) { // Check still exists after timeout
        this.overlay.classList.remove('chord-change');
      }
    }, 300); // Animation lasts 300ms
    
    console.log(`✅ Chord displayed successfully: ${chord.name}`);
  }
  
  /**
   * Generate chord diagram HTML
   * Currently shows placeholder - TODO: Generate real SVG guitar diagrams
   * @param {string} chordName - Name of chord (e.g., "C", "Dm7")
   * @returns {string} HTML for chord diagram
   */
  generateChordDiagram(chordName) {
    // Placeholder visualization of guitar fretboard
    // Future: Generate actual SVG with finger positions
    return `
      <div class="chord-placeholder">
        <div class="fretboard">
          <div class="fret"></div>
          <div class="fret"></div>
          <div class="fret"></div>
          <div class="fret"></div>
        </div>
        <div class="chord-fingers">
          🎸 ${chordName}
        </div>
      </div>
    `;
  }
  
  /**
   * Update the progress bar showing position within current chord
   * The bar fills from 0-100% during the chord's duration
   */
  updateProgress() {
    // Skip if no chords
    if (this.chordProgression.length === 0) return;
    
    const currentChord = this.chordProgression[this.currentChordIndex];
    if (!currentChord) return;
    
    // Calculate progress through this chord
    const chordStartTime = currentChord.time;
    const chordDuration = currentChord.duration || 4; // Default 4 seconds
    const progressInChord = (this.currentTime - chordStartTime) / chordDuration;
    
    // Convert to percentage (0-100%), clamped to valid range
    const progressPercent = Math.min(100, Math.max(0, progressInChord * 100));
    
    // Update progress bar width
    this.progressElement.style.width = `${progressPercent}%`;
  }
  
  /**
   * Show the overlay with fade-in animation
   * Forces visibility using multiple methods
   */
  show() {
    if (!this.overlay) {
      console.error('❌ Cannot show overlay - overlay element is null!');
      return;
    }
    
    this.isVisible = true;
    
    // Add visible class
    this.overlay.classList.add('visible');
    
    // Force visibility with inline styles (overrides any CSS)
    this.overlay.style.opacity = '1';
    this.overlay.style.display = 'block';
    this.overlay.style.visibility = 'visible';
    this.overlay.style.transform = 'translateY(0)';
    
    // Verify it's in the DOM
    if (!document.body.contains(this.overlay)) {
      console.warn('⚠️ Overlay not in DOM, re-adding...');
      document.body.appendChild(this.overlay);
    }
    
    console.log('✅ Chord overlay now visible');
    console.log('   Classes:', this.overlay.className);
    console.log('   Inline opacity:', this.overlay.style.opacity);
    console.log('   Computed opacity:', window.getComputedStyle(this.overlay).opacity);
    console.log('   In DOM:', document.body.contains(this.overlay));
  }
  
  /**
   * Hide the overlay with fade-out animation
   */
  hide() {
    this.isVisible = false;
    this.overlay.classList.remove('visible');
    console.log('⏸️ Chord overlay hidden');
  }
  
  /**
   * Display a text message instead of chords
   * Used for "No chords available", "Loading...", etc.
   * @param {string} message - Message to display
   */
  showMessage(message) {
    // Safety check - ensure overlay exists
    if (!this.overlay || !this.chordNameElement) {
      console.warn('⚠️ Cannot show message - overlay not initialized');
      return;
    }
    
    this.chordNameElement.textContent = message;
    this.chordDiagramElement.innerHTML = '';
    this.progressElement.style.width = '0%';
    this.show(); // Make sure overlay is visible
  }
  
  /**
   * Display an error message
   * @param {string} error - Error message to display
   */
  showError(error) {
    // Safety check - ensure overlay exists
    if (!this.overlay || !this.chordNameElement) {
      console.warn('⚠️ Cannot show error - overlay not initialized');
      return;
    }
    
    this.chordNameElement.textContent = '⚠️ Error';
    this.chordDiagramElement.innerHTML = `<div class="error-message">${error}</div>`;
    this.progressElement.style.width = '0%';
    this.show();
  }
  
  /**
   * Called when video starts playing
   * Shows the overlay
   */
  onPlaybackStart() {
    this.show();
  }
  
  /**
   * Called when video is paused
   * Keeps overlay visible but adds "paused" styling
   */
  onPlaybackPause() {
    // Safety check
    if (!this.overlay) {
      console.warn('⚠️ Cannot update pause state - overlay not initialized');
      return;
    }
    
    // Keep visible but indicate paused state
    this.overlay.classList.add('paused');
  }
  
  /**
   * Called when video ends
   * Hides the overlay
   */
  onPlaybackEnd() {
    // Safety check
    if (!this.overlay) {
      return;
    }
    
    this.hide();
    this.overlay.classList.remove('paused');
  }
  
  /**
   * Clean up and remove overlay from page
   * Called when extension is disabled or page unloads
   */
  /**
   * Display chord from real-time engine (no progression timing)
   * @param {string} name chord label
   * @param {number} confidence 0..1 confidence score
   */
  displayRealTimeChord(name, confidence = 0) {
    if (!this.overlay || !this.chordNameElement) return;
    
    const confPct = Math.round(confidence * 100);
    
    // Only display chords with confidence >= 0.30 (30%)
    const CONFIDENCE_THRESHOLD = 0.30;
    
    // Don't show anything if user toggled overlay off
    if (!this.userWantsOverlay) {
      this.hide();
      return;
    }
    
    if (confidence < CONFIDENCE_THRESHOLD) {
      // Show listening state but keep overlay visible
      this.show();
      this.chordNameElement.textContent = '♪ Listening...';
      this.chordNameElement.style.color = '#888';
      
      if (this.chordDiagramElement) {
        this.chordDiagramElement.innerHTML = `<div style="text-align: center; color: #666; font-size: 12px;">Analyzing audio...</div>`;
      }
      
      if (this.progressElement) {
        this.progressElement.style.width = '30%';
        this.progressElement.style.background = '#333';
        this.progressElement.style.boxShadow = 'none';
      }
      return;
    }
    
    // CRITICAL: Make sure overlay is visible when displaying chords
    this.show();
    
    // Calculate color based on confidence (red → yellow → green)
    const color = this.getConfidenceColor(confidence);
    
    // Update chord name with dynamic color and larger size
    this.chordNameElement.textContent = name;
    this.chordNameElement.style.color = color;
    this.chordNameElement.style.fontSize = '42px';
    this.chordNameElement.style.fontWeight = 'bold';
    this.chordNameElement.style.textShadow = `0 0 20px ${color}80`;
    
    // Update status/confidence text
    if (this.chordDiagramElement) {
      let status = '';
      let emoji = '';
      
      if (confidence >= 0.90) {
        emoji = '⭐';
        status = `${emoji} ${confPct}% Excellent`;
      } else if (confidence >= 0.75) {
        emoji = '✓';
        status = `${emoji} ${confPct}% Confident`;
      } else if (confidence >= 0.60) {
        emoji = '~';
        status = `${emoji} ${confPct}% Good`;
      } else {
        emoji = '?';
        status = `${emoji} ${confPct}% Likely`;
      }
      
      this.chordDiagramElement.innerHTML = `<div style="text-align: center; color: ${color}; font-size: 14px; font-weight: 600; text-shadow: 0 0 10px ${color}40;">${status}</div>`;
    }
    
    // Use progress bar to visualize confidence with gradient color
    if (this.progressElement) {
      const width = Math.min(100, Math.max(10, confPct));
      this.progressElement.style.width = width + '%';
      
      // Dynamic gradient based on confidence
      const gradient = this.getConfidenceGradient(confidence);
      this.progressElement.style.background = gradient;
      this.progressElement.style.boxShadow = `0 0 15px ${color}80, inset 0 1px 3px rgba(255,255,255,0.3)`;
      this.progressElement.style.transition = 'all 0.3s ease-out';
    }
    
    // Add a subtle pulse animation on chord change
    this.overlay.classList.remove('realtime-pulse');
    void this.overlay.offsetWidth; // Force reflow
    this.overlay.classList.add('realtime-pulse');
    setTimeout(() => {
      if (this.overlay) {
        this.overlay.classList.remove('realtime-pulse');
      }
    }, 300);
  }
  
  /**
   * Get color for confidence level (red → yellow → green gradient)
   * @param {number} confidence 0..1
   * @returns {string} CSS color
   */
  getConfidenceColor(confidence) {
    // Clamp to 0.40 - 1.00 range for display
    const normalized = Math.max(0, Math.min(1, (confidence - 0.40) / 0.60));
    
    if (normalized < 0.5) {
      // Red → Yellow (low to medium confidence)
      const r = 255;
      const g = Math.round(255 * (normalized * 2));
      const b = 0;
      return `rgb(${r}, ${g}, ${b})`;
    } else {
      // Yellow → Green (medium to high confidence)
      const r = Math.round(255 * (1 - (normalized - 0.5) * 2));
      const g = 255;
      const b = 0;
      return `rgb(${r}, ${g}, ${b})`;
    }
  }
  
  /**
   * Get gradient for confidence level
   * @param {number} confidence 0..1
   * @returns {string} CSS gradient
   */
  getConfidenceGradient(confidence) {
    const color1 = this.getConfidenceColor(confidence);
    const color2 = this.getConfidenceColor(Math.min(1, confidence + 0.1));
    return `linear-gradient(90deg, ${color1}, ${color2})`;
  }

  /**
   * Load user's overlay visibility preference from storage
   */
  loadOverlayPreference() {
    try {
      chrome.storage.sync.get(['overlayVisible'], (result) => {
        if (result.overlayVisible !== undefined) {
          this.userWantsOverlay = result.overlayVisible;
          console.log(`📂 Loaded overlay preference: ${this.userWantsOverlay}`);
        }
      });
    } catch (error) {
      console.warn('⚠️ Could not load overlay preference:', error);
    }
  }

  /**
   * Setup keyboard shortcuts for overlay control
   * Ctrl+Shift+H: Toggle overlay visibility
   */
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl+Shift+H to toggle overlay
      if (e.ctrlKey && e.shiftKey && e.key === 'H') {
        e.preventDefault();
        this.toggleOverlay();
      }
    });
    console.log('⌨️ Keyboard shortcuts enabled: Ctrl+Shift+H to toggle overlay');
  }

  /**
   * Toggle overlay visibility and save preference
   */
  toggleOverlay() {
    this.userWantsOverlay = !this.userWantsOverlay;
    
    if (this.userWantsOverlay) {
      this.show();
      console.log('👁️ Overlay visibility: ON (user toggled)');
    } else {
      this.hide();
      console.log('🙈 Overlay visibility: OFF (user toggled)');
    }
    
    // Save preference to chrome storage
    try {
      chrome.storage.sync.set({ overlayVisible: this.userWantsOverlay }, () => {
        console.log(`💾 Saved overlay preference: ${this.userWantsOverlay}`);
      });
    } catch (error) {
      console.warn('⚠️ Could not save overlay preference:', error);
    }
  }

  /**
   * Clean up and remove overlay from page
   * Called when extension is disabled or page unloads
   */
  cleanup() {
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.parentNode.removeChild(this.overlay);
    }
    this.overlay = null;
    this.chordNameElement = null;
    this.chordDiagramElement = null;
  }
}

// Make available globally
window.ChordDisplay = ChordDisplay;