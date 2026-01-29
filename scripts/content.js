// ChordFinder Content Script
// Main entry point for YouTube page integration
// Real-time chord detection using audio analysis

console.log('ChordFinder Content Script loaded');

// Prevent multiple initializations
if (window.chordfinderInitialized) {
  console.log('⚠️ ChordFinder already initialized, skipping duplicate initialization');
} else {
  window.chordfinderInitialized = true;
  
  let chordfinder = {
    isEnabled: false,
    chordDisplay: null,
    youtubeIntegration: null,
    debugWindow: null,
    realtimeEngine: null,
    settings: {}
  };
  
  // Make chordfinder globally accessible
  window.chordfinder = chordfinder;

// Initialize ChordFinder when page loads
function initializeChordFinder() {
  console.log('Initializing ChordFinder...');
  
  // Load user settings first
  chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
    if (response && response.success) {
      chordfinder.settings = response.settings;
      chordfinder.isEnabled = chordfinder.settings.chordfinder_enabled || chordfinder.settings.jambuddy_enabled; // Support both old and new settings
      
      if (chordfinder.isEnabled) {
        startChordFinder();
      }
    }
  });
}

function startChordFinder() {
  // Wait for YouTube video player to be available
  const checkForPlayer = setInterval(() => {
    const player = document.querySelector('.html5-video-player');
    if (player) {
      clearInterval(checkForPlayer);
      setupChordFinder();
    }
  }, 1000);
  
  // Stop checking after 30 seconds
  setTimeout(() => clearInterval(checkForPlayer), 30000);
}

function setupChordFinder() {
  const devLog = window.chordfinderDevLogger || window.jambuddyDevLogger; // Support both
  devLog?.log('INIT', 'info', 'Setting up ChordFinder components...');
  console.log('Setting up ChordFinder components...');
  
  // Initialize debug window
  if (window.DebugWindow && !chordfinder.debugWindow) {
    devLog?.startMark('DebugWindow Init');
    chordfinder.debugWindow = new window.DebugWindow();
    chordfinder.debugWindow.show();
    chordfinder.debugWindow.addLog('ChordFinder initialized - Real-time mode', 'success');
    devLog?.endMark('DebugWindow Init');
    devLog?.log('INIT', 'success', 'Debug window created');
  }
  
  // Initialize chord display system
  if (window.ChordDisplay) {
    try {
      devLog?.startMark('ChordDisplay Init');
      chordfinder.chordDisplay = new window.ChordDisplay(chordfinder.settings);
      devLog?.endMark('ChordDisplay Init');
      
      // Log DOM state of overlay
      if (chordfinder.chordDisplay.overlay) {
        devLog?.logDOMState(chordfinder.chordDisplay.overlay, 'ChordDisplay Overlay');
      }
      
      chordfinder.debugWindow?.addLog('Chord display initialized', 'success');
      devLog?.log('INIT', 'success', 'ChordDisplay initialized', {
        settings: chordfinder.settings,
        overlayExists: !!chordfinder.chordDisplay.overlay
      });
    } catch (error) {
      console.error('Failed to initialize ChordDisplay:', error);
      devLog?.log('INIT', 'error', 'ChordDisplay initialization failed', {
        error: error.message,
        stack: error.stack
      });
      chordfinder.debugWindow?.addLog(`Failed to initialize chord display: ${error.message}`, 'error');
    }
  } else {
    console.error('ChordDisplay class not available');
    devLog?.log('INIT', 'error', 'ChordDisplay class not loaded');
    chordfinder.debugWindow?.addLog('ChordDisplay class not available', 'error');
  }
  
  // Initialize YouTube integration only if chord display is available
  if (window.YouTubeIntegration && chordfinder.chordDisplay) {
    try {
      devLog?.startMark('YouTubeIntegration Init');
      chordfinder.youtubeIntegration = new window.YouTubeIntegration(
        chordfinder.chordDisplay,
        chordfinder.debugWindow
      );
      devLog?.endMark('YouTubeIntegration Init');
      
      chordfinder.debugWindow?.addLog('YouTube integration started', 'success');
      chordfinder.debugWindow?.addLog('Real-time chord detection active', 'info');
      devLog?.log('INIT', 'success', 'YouTubeIntegration initialized');
    } catch (error) {
      console.error('Failed to initialize YouTubeIntegration:', error);
      devLog?.log('INIT', 'error', 'YouTubeIntegration initialization failed', {
        error: error.message,
        stack: error.stack
      });
      chordfinder.debugWindow?.addLog(`Failed to initialize YouTube integration: ${error.message}`, 'error');
    }
  } else if (!chordfinder.chordDisplay) {
    console.error('Cannot initialize YouTube integration - ChordDisplay not available');
    devLog?.log('INIT', 'error', 'YouTubeIntegration skipped - ChordDisplay unavailable');
    chordfinder.debugWindow?.addLog('Cannot initialize YouTube integration - ChordDisplay not available', 'error');
  }
  
  // Add keyboard shortcut to toggle debug window (Ctrl+Shift+D)
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'D') {
      chordfinder.debugWindow?.toggle();
    }
  });
  
  devLog?.log('INIT', 'success', 'ChordFinder initialization complete');
  console.log('ChordFinder initialized successfully!');
}

// Handle page navigation in YouTube (SPA behavior)
let currentUrl = location.href;
const observer = new MutationObserver(() => {
  if (location.href !== currentUrl) {
    currentUrl = location.href;
    console.log('YouTube page changed, reinitializing ChordFinder...');
    
    chordfinder.debugWindow?.addLog('Page navigation detected', 'info');
    
    // CRITICAL: DO NOT cleanup overlay - reuse it instead of recreating
    // Only reinitialize YouTubeIntegration to rebind to new video element
    if (chordfinder.youtubeIntegration) {
      chordfinder.youtubeIntegration.cleanup();
      chordfinder.youtubeIntegration = null;
    }
    
    // Reinitialize YouTube integration with existing chord display
    setTimeout(() => {
      if (window.YouTubeIntegration && chordfinder.chordDisplay) {
        chordfinder.youtubeIntegration = new window.YouTubeIntegration(
          chordfinder.chordDisplay,
          chordfinder.debugWindow
        );
        chordfinder.debugWindow?.addLog('YouTube integration restarted for new video', 'success');
      }
    }, 2000);
  }
});

observer.observe(document, { subtree: true, childList: true });

// Start initialization
initializeChordFinder();

// Message listener for settings/commands from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('📨 Received message:', message);
  
  if (message.action === 'switchEngine' && (window.chordfinder?.youtubeIntegration || window.jambuddy?.youtubeIntegration)) {
    const integration = window.chordfinder?.youtubeIntegration || window.jambuddy?.youtubeIntegration;
    integration.switchEngine(message.engine)
      .then(() => {
        sendResponse({ success: true, engine: message.engine });
      })
      .catch((error) => {
        console.error('Failed to switch engine:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep channel open for async response
  }
  
  if (message.action === 'toggleOverlay') {
    const chordDisplay = window.chordfinder?.chordDisplay || window.jambuddy?.chordDisplay;
    if (chordDisplay) {
      chordDisplay.userWantsOverlay = message.visible;
      if (message.visible) {
        chordDisplay.show();
      } else {
        chordDisplay.hide();
      }
      sendResponse({ success: true });
    }
  }
  
  if (message.action === 'setConfidenceThreshold') {
    const chordDisplay = window.chordfinder?.chordDisplay || window.jambuddy?.chordDisplay;
    if (chordDisplay) {
      chordDisplay.confidenceThreshold = message.threshold;
      sendResponse({ success: true });
    }
  }
  
  return true;
});

} // End of singleton check} // End of singleton check