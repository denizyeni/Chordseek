// JAMBUDDY Ultimate Guitar Scraper
// Scrapes chord data from Ultimate Guitar tabs

class UltimateGuitarScraper {
  constructor() {
    this.baseSearchUrl = 'https://www.ultimate-guitar.com/search.php';
    this.debugMode = true;
  }

  /**
   * Search Ultimate Guitar for a song
   * @param {string} title - Song title
   * @param {string} artist - Artist name
   * @returns {Promise<Object>} Search results with matched tabs
   */
  async searchSong(title, artist) {
    try {
      const query = `${artist} ${title}`.trim();
      this.log('Searching for:', query);

      // Build search URL
      const searchUrl = `${this.baseSearchUrl}?search_type=title&value=${encodeURIComponent(query)}`;
      this.log('Search URL:', searchUrl);

      // Fetch using background script to bypass CORS
      const response = await this.fetchViaBackground(searchUrl);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch search results');
      }

      const html = response.html;
      
      // Parse search results
      const results = this.parseSearchResults(html, title, artist);
      this.log('Found results:', results);

      return results;
    } catch (error) {
      this.log('Error searching:', error);
      throw error;
    }
  }
  
  /**
   * Fetch URL via background script to bypass CORS
   * @param {string} url - URL to fetch
   * @returns {Promise<Object>} Response with HTML
   */
  async fetchViaBackground(url) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        type: 'FETCH_URL',
        url: url
      }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Parse search results HTML
   * @param {string} html - HTML content
   * @param {string} title - Original title for matching
   * @param {string} artist - Original artist for matching
   * @returns {Object} Parsed results
   */
  parseSearchResults(html, title, artist) {
    // Create a temporary DOM parser
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const results = {
      query: `${artist} - ${title}`,
      matches: [],
      bestMatch: null
    };

    // Find all search result items
    // Note: Ultimate Guitar's structure may change, this is a basic approach
    const items = doc.querySelectorAll('[class*="search"], [data-name], a[href*="/tab/"]');

    items.forEach((item, index) => {
      const link = item.href || item.querySelector('a')?.href;
      const itemText = item.textContent || item.innerText;

      if (link && link.includes('/tab/')) {
        // Extract song and artist from link or text
        const match = {
          url: link,
          title: this.extractTitle(itemText, link),
          artist: this.extractArtist(itemText, link),
          type: this.extractTabType(link, itemText),
          rating: this.extractRating(item),
          index: index
        };

        // Calculate match score
        match.score = this.calculateMatchScore(match, title, artist);
        
        results.matches.push(match);
      }
    });

    // Sort by score and get best match
    results.matches.sort((a, b) => b.score - a.score);
    results.bestMatch = results.matches[0] || null;

    return results;
  }

  /**
   * Fetch and parse tab content
   * @param {string} tabUrl - URL of the tab page
   * @returns {Promise<Object>} Parsed chord data
   */
  async fetchTabContent(tabUrl) {
    try {
      this.log('Fetching tab:', tabUrl);

      // Fetch using background script to bypass CORS
      const response = await this.fetchViaBackground(tabUrl);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch tab');
      }

      const html = response.html;
      const chordData = this.parseTabContent(html);
      
      this.log('Parsed chord data:', chordData);
      return chordData;
    } catch (error) {
      this.log('Error fetching tab:', error);
      throw error;
    }
  }

  /**
   * Parse tab content to extract chords
   * @param {string} html - Tab page HTML
   * @returns {Object} Chord progression and timing data
   */
  parseTabContent(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Look for chord data in common Ultimate Guitar structures
    const chordData = {
      chords: [],
      progression: [],
      hasTimings: false,
      raw: null
    };

    // Try to find the tab content container
    const tabContent = doc.querySelector('[class*="js-store"]') || 
                       doc.querySelector('pre') || 
                       doc.querySelector('[class*="tab-content"]');

    if (tabContent) {
      // Extract JSON data if available (Ultimate Guitar often embeds data)
      const scriptTags = doc.querySelectorAll('script');
      scriptTags.forEach(script => {
        const content = script.textContent;
        if (content.includes('data-content') || content.includes('store.page')) {
          try {
            // Try to extract JSON data
            const jsonMatch = content.match(/data-content="([^"]+)"/);
            if (jsonMatch) {
              chordData.raw = this.decodeHTMLEntities(jsonMatch[1]);
            }
          } catch (e) {
            this.log('Could not parse embedded data');
          }
        }
      });

      // Parse chords from text content
      if (chordData.raw) {
        chordData.progression = this.extractChordsFromText(chordData.raw);
      } else {
        chordData.progression = this.extractChordsFromText(tabContent.textContent);
      }
    }

    return chordData;
  }

  /**
   * Extract chord names from text content
   * @param {string} text - Tab text content
   * @returns {Array} Array of chord objects
   */
  extractChordsFromText(text) {
    const chords = [];
    const chordPattern = /\b([A-G][#b]?(?:m|maj|min|dim|aug|sus|add|[0-9])*)\b/g;
    const lines = text.split('\n');

    let timeOffset = 0;
    const estimatedDuration = 4; // Default 4 seconds per chord

    lines.forEach((line, lineIndex) => {
      // Skip lyrics lines (heuristic: chord lines are typically shorter and uppercase)
      if (line.length > 0 && line.length < 50 && /[A-G]/.test(line)) {
        const matches = line.matchAll(chordPattern);
        
        for (const match of matches) {
          const chord = match[1];
          // Filter out common false positives
          if (!this.isLikelyChord(chord)) continue;

          chords.push({
            name: chord,
            time: timeOffset,
            duration: estimatedDuration,
            position: match.index,
            line: lineIndex
          });

          timeOffset += estimatedDuration;
        }
      }
    });

    // Remove duplicates while preserving order
    const uniqueChords = [];
    const seen = new Set();

    chords.forEach(chord => {
      const key = `${chord.name}-${chord.time}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueChords.push(chord);
      }
    });

    return uniqueChords;
  }

  /**
   * Check if a string is likely a chord
   * @param {string} str - Potential chord string
   * @returns {boolean}
   */
  isLikelyChord(str) {
    // Filter out common words that match chord pattern
    const notChords = ['A', 'I', 'Am', 'Be', 'Do', 'Go', 'Em', 'D', 'E'];
    if (str.length === 1 || (str.length === 2 && notChords.includes(str))) {
      return false;
    }
    
    // Must start with A-G
    if (!/^[A-G]/.test(str)) return false;
    
    // Check for chord qualities
    const hasChordQuality = /m|maj|min|dim|aug|sus|add|[0-9]/.test(str);
    return str.length > 1 || hasChordQuality;
  }

  /**
   * Calculate match score between search result and query
   */
  calculateMatchScore(match, targetTitle, targetArtist) {
    let score = 0;

    // Normalize strings for comparison
    const normalize = (str) => str.toLowerCase().replace(/[^\w\s]/g, '').trim();
    
    const matchTitle = normalize(match.title);
    const matchArtist = normalize(match.artist);
    const normTitle = normalize(targetTitle);
    const normArtist = normalize(targetArtist);

    // Exact matches
    if (matchTitle === normTitle) score += 50;
    if (matchArtist === normArtist) score += 50;

    // Partial matches
    if (matchTitle.includes(normTitle) || normTitle.includes(matchTitle)) score += 25;
    if (matchArtist.includes(normArtist) || normArtist.includes(matchArtist)) score += 25;

    // Prefer official/chords over tabs
    if (match.type.includes('chord')) score += 10;
    if (match.type.includes('official')) score += 15;

    // Bonus for ratings
    score += match.rating * 2;

    return score;
  }

  // Helper methods for parsing
  extractTitle(text, url) {
    // Extract from URL pattern: /artist/song_tab.htm
    const urlMatch = url.match(/\/([^/]+)_(?:tab|chords)/);
    if (urlMatch) {
      return this.decodeSlug(urlMatch[1]);
    }
    return text.split('-')[0]?.trim() || 'Unknown';
  }

  extractArtist(text, url) {
    const urlMatch = url.match(/\/tabs\/([^/]+)\//);
    if (urlMatch) {
      return this.decodeSlug(urlMatch[1]);
    }
    return text.split('-')[1]?.trim() || 'Unknown';
  }

  extractTabType(link, text) {
    if (link.includes('_chords')) return 'chords';
    if (link.includes('_tab')) return 'tab';
    if (text.toLowerCase().includes('official')) return 'official';
    return 'unknown';
  }

  extractRating(element) {
    const ratingElement = element.querySelector('[class*="rating"]');
    if (ratingElement) {
      const ratingText = ratingElement.textContent;
      const rating = parseFloat(ratingText);
      return isNaN(rating) ? 0 : rating;
    }
    return 0;
  }

  decodeSlug(slug) {
    return slug.replace(/_/g, ' ').replace(/-/g, ' ');
  }

  decodeHTMLEntities(text) {
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  }

  log(...args) {
    if (this.debugMode) {
      console.log('[UG Scraper]', ...args);
      // Send to debug window if available
      this.sendToDebugWindow(args);
    }
  }

  sendToDebugWindow(data) {
    // Send message to debug window
    window.postMessage({
      type: 'JAMBUDDY_DEBUG',
      source: 'scraper',
      data: data
    }, '*');
  }
}

// Make available globally
window.UltimateGuitarScraper = UltimateGuitarScraper;