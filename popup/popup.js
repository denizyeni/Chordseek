// ChordFinder Popup Script v1.6.0
// Handles settings UI and multi-engine switching

document.addEventListener('DOMContentLoaded', async () => {
  // Load saved settings from Chrome storage
  const settings = await chrome.storage.sync.get({
    engine: 'custom', // v1.2.1: Default to Custom engine (reliable)
    chordfinder_enabled: true, // New setting name
    jambuddy_enabled: true, // Fallback for backward compatibility
    overlay_position: 'bottom-right',
    chord_size: 'medium',
    auto_detect: true
  });

  // Set engine selection radio button
  const engineRadio = document.querySelector(`input[name="engine"][value="${settings.engine}"]`);
  if (engineRadio) engineRadio.checked = true;

  // Set other settings
  const enableExtension = document.getElementById('enable-extension');
  const overlayPosition = document.getElementById('overlay-position');
  const chordSize = document.getElementById('chord-size');
  const autoDetect = document.getElementById('auto-detect');
  const saveButton = document.getElementById('save-settings');
  const applyEngineBtn = document.getElementById('apply-engine');
  
  // Support both new and old setting names for backward compatibility
  const isEnabled = settings.chordfinder_enabled ?? settings.jambuddy_enabled;
  if (enableExtension) enableExtension.checked = isEnabled;
  if (overlayPosition) overlayPosition.value = settings.overlay_position;
  if (chordSize) chordSize.value = settings.chord_size;
  if (autoDetect) autoDetect.checked = settings.auto_detect;

  // Engine selection handler
  if (applyEngineBtn) {
    applyEngineBtn.addEventListener('click', async () => {
      const selectedEngine = document.querySelector('input[name="engine"]:checked')?.value;
      if (!selectedEngine) return;

      // Save to storage
      await chrome.storage.sync.set({ engine: selectedEngine });

      // Send to active YouTube tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab && tab.url?.includes('youtube.com')) {
        chrome.tabs.sendMessage(tab.id, {
          action: 'switchEngine',
          engine: selectedEngine
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('Error switching engine:', chrome.runtime.lastError);
            showFeedback(applyEngineBtn, '❌ Failed', '#ff4444');
          } else {
            console.log('Engine switched:', response);
            showFeedback(applyEngineBtn, '✅ Applied!', '#00ff88');
          }
        });
      } else {
        showFeedback(applyEngineBtn, 'ℹ️ Open YouTube', '#ffa500');
      }
    });
  }

  // Save general settings button
  if (saveButton) {
    saveButton.addEventListener('click', async () => {
      const newSettings = {
        chordfinder_enabled: enableExtension?.checked ?? true,
        jambuddy_enabled: enableExtension?.checked ?? true, // Keep for backward compatibility
        overlay_position: overlayPosition?.value ?? 'bottom-right',
        chord_size: chordSize?.value ?? 'medium',
        auto_detect: autoDetect?.checked ?? true
      };

      await chrome.storage.sync.set(newSettings);
      showFeedback(saveButton, '✅ Saved!', '#00ff88');
    });
  }

  // Keyboard shortcut: Ctrl/Cmd + Enter to save
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && saveButton) {
      saveButton.click();
    }
  });

  // Helper function to show temporary feedback
  function showFeedback(button, text, color) {
    const originalText = button.textContent;
    const originalBg = button.style.background;
    
    button.textContent = text;
    button.style.background = color;
    
    setTimeout(() => {
      button.textContent = originalText;
      button.style.background = originalBg;
    }, 2000);
  }
});
