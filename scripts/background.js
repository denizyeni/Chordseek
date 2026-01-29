// JAMBUDDY Background Service Worker
// Handles extension lifecycle and message passing

console.log('JAMBUDDY Background Service Worker started');

// Extension installation handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('JAMBUDDY extension installed');
  
  // Initialize default settings
  chrome.storage.sync.set({
    'jambuddy_enabled': true,
    'overlay_position': 'bottom-right',
    'chord_size': 'medium',
    'auto_detect': true
  });
});

// Message handler for content script communication
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('Background received message:', request);
  
  switch (request.type) {
    case 'OPEN_OPTIONS_PAGE':
      // Open options page in new tab (bypasses ad-blocker blocking)
      chrome.tabs.create({ 
        url: chrome.runtime.getURL('options.html')
      }, (tab) => {
        if (chrome.runtime.lastError) {
          console.error('[BACKGROUND] Failed to open options:', chrome.runtime.lastError);
          sendResponse({ success: false, error: chrome.runtime.lastError.message });
        } else {
          console.log('[BACKGROUND] Options page opened in tab:', tab.id);
          sendResponse({ success: true, tabId: tab.id });
        }
      });
      return true; // Will respond asynchronously
      
    case 'DETECT_CHORDS':
      // TODO: Implement chord detection algorithm
      detectChords(request.songInfo)
        .then(chords => sendResponse({ success: true, chords }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true; // Will respond asynchronously
      
    case 'FETCH_URL':
      // Fetch URL from background to bypass CORS
      fetchUrl(request.url)
        .then(html => sendResponse({ success: true, html }))
        .catch(error => sendResponse({ success: false, error: error.message }));
      return true;
      
    case 'GET_SETTINGS':
      chrome.storage.sync.get(null, (settings) => {
        sendResponse({ success: true, settings });
      });
      return true;
      
    case 'UPDATE_SETTINGS':
      chrome.storage.sync.set(request.settings, () => {
        sendResponse({ success: true });
      });
      return true;
      
    default:
      sendResponse({ success: false, error: 'Unknown message type' });
  }
});

// Fetch URL function to bypass CORS
async function fetchUrl(url) {
  console.log('Fetching URL:', url);
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Referer': 'https://www.google.com/'
      },
      redirect: 'follow'
    });
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unable to read response');
      console.error(`HTTP ${response.status} ${response.statusText} for ${url}`);
      console.error('Response preview:', errorText.substring(0, 500));
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const html = await response.text();
    console.log(`Successfully fetched ${html.length} bytes from ${url}`);
    return html;
  } catch (error) {
    console.error('Fetch error for', url, ':', error);
    throw error;
  }
}

// Chord detection using Ultimate Guitar scraper
async function detectChords(songInfo) {
  console.log('Detecting chords for:', songInfo);
  
  try {
    // Extract title and artist
    const title = songInfo.title || '';
    const artist = songInfo.artist || '';
    
    if (!title) {
      throw new Error('No song title provided');
    }

    console.log(`Searching Ultimate Guitar for: ${artist} - ${title}`);
    
    // For now, return mock data
    // TODO: Implement actual Ultimate Guitar scraping in content script
    // (Note: Direct fetching from background worker may face CORS issues)
    
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([
          { name: 'C', time: 0, duration: 4 },
          { name: 'Am', time: 4, duration: 4 },
          { name: 'F', time: 8, duration: 4 },
          { name: 'G', time: 12, duration: 4 }
        ]);
      }, 500);
    });
  } catch (error) {
    console.error('Chord detection error:', error);
    throw error;
  }
}