// ============================================================================
// ChordFinder Multi-Source Chord Scraper
// ============================================================================
// This class scrapes guitar chords from chord websites:
// - E-Chords (e-chords.com) - Primary source (WORKING)
// - Ultimate Guitar - DISABLED (returns 404s, incompatible URL structure)
// - AZ Chords - DISABLED (incompatible structure)
//
// Strategy: Try direct tab URLs instead of searching
// - Faster (one request instead of two)
// - More reliable (search pages use JavaScript)
// - Works even if site layout changes
// ============================================================================

class MultiSourceScraper {
  constructor() {
    // List of chord sources to scrape from
    this.sources = [
      {
        name: 'E-Chords',
        enabled: true,
        // E-Chords uses simpler URL structure
        searchUrl: 'https://www.e-chords.com/chords/',
        parser: this.parseEChords.bind(this)
      },
      {
        name: 'Ultimate Guitar',
        enabled: false, // DISABLED - All URLs return 404, incompatible with current structure
        // URL patterns for Ultimate Guitar tabs
        searchUrl: 'https://www.ultimate-guitar.com/search.php?search_type=title&value=',
        directTabUrl: 'https://tabs.ultimate-guitar.com/tab/',
        parser: this.parseUltimateGuitar.bind(this)
      },
      {
        name: 'AZ Chords',
        enabled: false, // DISABLED - Site structure incompatible with direct URLs
        searchUrl: 'https://www.azchords.com/search.php?q=',
        parser: this.parseAZChords.bind(this)
      }
    ];
    
    // Enable detailed logging for debugging
    this.debugMode = true;
    
    // Timeout for each fetch request (10 seconds)
    this.timeout = 10000;
  }

  /**
   * Search all enabled sources for a song's chords
   * Tries each source sequentially until one succeeds
   * 
   * @param {string} title - Song title (e.g., "Creep")
   * @param {string} artist - Artist name (e.g., "Radiohead")
   * @returns {Promise<Object>} Best result from all sources
   *   Returns: {
   *     query: "Artist - Title",
   *     matches: [...],
   *     bestMatch: { url, title, artist, type, rating, score },
   *     source: "Ultimate Guitar" | "E-Chords" | "none"
   *   }
   */
  async searchAllSources(title, artist) {
    this.log('🔍 Searching all sources for:', `${artist} - ${title}`);
    
    const results = [];
    
    // Try each enabled source one by one
    for (const source of this.sources) {
      // Skip disabled sources
      if (!source.enabled) continue;
      
      try {
        this.log(`Trying ${source.name}...`);
        
        // Search this specific source
        const result = await this.searchSource(source, title, artist);
        
        // If we found a match, add it to results
        if (result && result.bestMatch) {
          results.push({
            source: source.name,
            ...result
          });
          this.log(`✅ ${source.name} found ${result.matches.length} matches`);
        } else {
          this.log(`❌ ${source.name} - no matches found`);
        }
      } catch (error) {
        this.log(`❌ ${source.name} error:`, error.message);
      }
    }
    
    // Sort results by match quality (highest score first)
    if (results.length > 0) {
      results.sort((a, b) => (b.bestMatch?.score || 0) - (a.bestMatch?.score || 0));
      this.log('🏆 Best overall result from:', results[0].source);
      return results[0];
    }
    
    // No sources found anything
    return {
      query: `${artist} - ${title}`,
      matches: [],
      bestMatch: null,
      source: 'none'
    };
  }

  /**
   * Search a specific chord source
   * Routes to appropriate search method based on source type
   * 
   * @param {Object} source - Source configuration object
   * @param {string} title - Song title
   * @param {string} artist - Artist name
   * @returns {Promise<Object>} Search results from this source
   */
  async searchSource(source, title, artist) {
    const query = `${artist} ${title}`.trim();
    
    // Try direct tab URL construction for Ultimate Guitar
    // This is faster and more reliable than scraping search pages
    if (source.name === 'Ultimate Guitar') {
      return await this.searchUltimateGuitarDirect(title, artist);
    }
    
    // For E-Chords, construct direct chord page URL
    if (source.name === 'E-Chords') {
      return await this.searchEChordsDirect(title, artist);
    }
    
    // Default search URL approach (fallback for other sources)
    const searchUrl = source.searchUrl + encodeURIComponent(query);
    
    this.log(`Search URL (${source.name}):`, searchUrl);
    
    try {
      const response = await this.fetchViaBackground(searchUrl);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch');
      }
      
      return source.parser(response.html, title, artist);
    } catch (error) {
      this.log(`Error fetching from ${source.name}:`, error);
      throw error;
    }
  }
  
  /**
   * Try to directly construct Ultimate Guitar tab URLs
   * Instead of scraping search pages, we build URLs from artist/title
   * 
   * Ultimate Guitar URL pattern:
   *   tabs.ultimate-guitar.com/tab/artist-slug/song-slug-chords-1
   * 
   * Example:
   *   "Radiohead" + "Creep" → tabs.ultimate-guitar.com/tab/radiohead/creep-chords-1
   * 
   * @param {string} title - Song title
   * @param {string} artist - Artist name
   * @returns {Promise<Object>} Result with bestMatch if found
   */
  async searchUltimateGuitarDirect(title, artist) {
    // Convert to URL-friendly slugs (lowercase, replace spaces/special chars with hyphens)
    // "The Beatles" → "the-beatles"
    // "Smells Like Teen Spirit" → "smells-like-teen-spirit"
    const artistSlug = artist.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const titleSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    
    this.log(`🔗 Trying direct UG URL for: ${artistSlug}/${titleSlug}`);
    
    // Try multiple common URL patterns
    // Different versions/styles of the same tab
    const patterns = [
      `https://tabs.ultimate-guitar.com/tab/${artistSlug}/${titleSlug}-chords-1`,  // Most common
      `https://tabs.ultimate-guitar.com/tab/${artistSlug}/${titleSlug}-chords`,    // No version number
      `https://www.ultimate-guitar.com/tab/${artistSlug}/${titleSlug}_chords`,     // Old format
      `https://tabs.ultimate-guitar.com/tab/${artistSlug}/${titleSlug}-chords-2`   // Alternate version
    ];
    
    // Try each pattern until we find one that works
    for (const url of patterns) {
      try {
        this.log(`  Trying: ${url}`);
        const response = await this.fetchViaBackground(url);
        
        // Check if we got valid content (not a 404 error page)
        if (response.success && response.html.length > 1000) {
          // Found it! This URL has chord content
          this.log(`  ✅ Found valid tab at: ${url}`);
          
          return {
            query: `${artist} - ${title}`,
            matches: [{
              url: url,
              title: title,
              artist: artist,
              type: 'chords',
              rating: 5,
              score: 100
            }],
            bestMatch: {
              url: url,
              title: title,
              artist: artist,
              type: 'chords',
              rating: 5,
              score: 100
            }
          };
        }
      } catch (error) {
        this.log(`  ❌ URL not found: ${url}`);
        continue; // Try next pattern
      }
    }
    
    // None of the URLs worked - tab doesn't exist
    return {
      query: `${artist} - ${title}`,
      matches: [],
      bestMatch: null
    };
  }
  
  /**
   * Try to directly construct E-Chords URLs
   */
  async searchEChordsDirect(title, artist) {
    // E-Chords URL format: /chords/artist/song-title
    const artistSlug = artist.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const titleSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    
    const url = `https://www.e-chords.com/chords/${artistSlug}/${titleSlug}`;
    
    this.log(`Trying direct E-Chords URL: ${url}`);
    
    try {
      const response = await this.fetchViaBackground(url);
      
      if (response.success && response.html.length > 1000) {
        this.log(`✓ Found valid chords at: ${url}`);
        return {
          query: `${artist} - ${title}`,
          matches: [{
            url: url,
            title: title,
            artist: artist,
            type: 'chords',
            rating: 5,
            score: 100
          }],
          bestMatch: {
            url: url,
            title: title,
            artist: artist,
            type: 'chords',
            rating: 5,
            score: 100
          }
        };
      }
    } catch (error) {
      this.log(`E-Chords URL not found: ${url}`);
    }
    
    return {
      query: `${artist} - ${title}`,
      matches: [],
      bestMatch: null
    };
  }

  /**
   * Parse Ultimate Guitar results
   */
  parseUltimateGuitar(html, title, artist) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    const results = {
      query: `${artist} - ${title}`,
      matches: [],
      bestMatch: null
    };

    // Try multiple selectors for Ultimate Guitar's dynamic structure
    const selectors = [
      'article[class*="search"]',
      '[data-type="chords"]',
      '[data-type="Tab"]',
      'a[href*="/tabs/"]',
      '.search-result',
      '.js-search-result'
    ];

    let items = [];
    for (const selector of selectors) {
      items = doc.querySelectorAll(selector);
      if (items.length > 0) {
        this.log(`Found ${items.length} items with selector: ${selector}`);
        break;
      }
    }

    // If still no results, try finding any links with /tabs/ in href
    if (items.length === 0) {
      const allLinks = doc.querySelectorAll('a[href*="/tabs/"]');
      this.log(`Found ${allLinks.length} tab links`);
      items = allLinks;
    }

    items.forEach((item, index) => {
      const link = item.href || item.querySelector('a')?.href;
      
      if (link && (link.includes('/tabs/') || link.includes('_tab') || link.includes('_chords'))) {
        const match = {
          url: link.startsWith('http') ? link : 'https://www.ultimate-guitar.com' + link,
          title: this.extractTextContent(item, title),
          artist: artist,
          type: link.includes('chords') ? 'chords' : 'tab',
          rating: this.extractRating(item),
          index: index
        };

        match.score = this.calculateMatchScore(match, title, artist);
        results.matches.push(match);
      }
    });

    results.matches.sort((a, b) => b.score - a.score);
    results.bestMatch = results.matches[0] || null;

    return results;
  }

  /**
   * Parse E-Chords results
   */
  parseEChords(html, title, artist) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    const results = {
      query: `${artist} - ${title}`,
      matches: [],
      bestMatch: null
    };

    // E-Chords specific selectors
    const items = doc.querySelectorAll('.mus, .blc, a[href*="/chords/"]');
    this.log(`E-Chords found ${items.length} items`);

    items.forEach((item, index) => {
      const link = item.href || item.querySelector('a')?.href;
      
      if (link && link.includes('/chords/')) {
        const match = {
          url: link.startsWith('http') ? link : 'https://www.e-chords.com' + link,
          title: this.extractTextContent(item, title),
          artist: artist,
          type: 'chords',
          rating: 4, // E-Chords doesn't show ratings
          index: index
        };

        match.score = this.calculateMatchScore(match, title, artist);
        results.matches.push(match);
      }
    });

    results.matches.sort((a, b) => b.score - a.score);
    results.bestMatch = results.matches[0] || null;

    return results;
  }

  /**
   * Parse AZ Chords results
   */
  parseAZChords(html, title, artist) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    const results = {
      query: `${artist} - ${title}`,
      matches: [],
      bestMatch: null
    };

    const items = doc.querySelectorAll('a[href*="/chords/"]');
    this.log(`AZ Chords found ${items.length} items`);

    items.forEach((item, index) => {
      const link = item.href;
      
      if (link) {
        const match = {
          url: link.startsWith('http') ? link : 'https://www.azchords.com' + link,
          title: this.extractTextContent(item, title),
          artist: artist,
          type: 'chords',
          rating: 4,
          index: index
        };

        match.score = this.calculateMatchScore(match, title, artist);
        results.matches.push(match);
      }
    });

    results.matches.sort((a, b) => b.score - a.score);
    results.bestMatch = results.matches[0] || null;

    return results;
  }

  /**
   * Fetch and parse tab content from any source
   */
  async fetchTabContent(tabUrl, videoDuration = null) {
    try {
      this.log('Fetching tab:', tabUrl);
      if (videoDuration) {
        this.log(`Video duration: ${videoDuration.toFixed(0)}s`);
      }

      const response = await this.fetchViaBackground(tabUrl);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to fetch tab');
      }

      const chordData = this.parseTabContent(response.html, videoDuration);
      this.log('Parsed chord data:', chordData);
      
      return chordData;
    } catch (error) {
      this.log('Error fetching tab:', error);
      throw error;
    }
  }

  /**
   * Parse tab content - works for most chord sites
   */
  parseTabContent(html, videoDuration = null) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const chordData = {
      chords: [],
      progression: [],
      hasTimings: false,
      raw: null
    };

    // Try to find chord content in various structures
    const selectors = [
      'pre',
      '.js-tab-content',
      '[class*="tab-content"]',
      '[class*="chord"]',
      '.mus',
      '#core'
    ];

    let content = null;
    for (const selector of selectors) {
      content = doc.querySelector(selector);
      if (content) {
        this.log(`Found content with selector: ${selector}`);
        break;
      }
    }

    if (content) {
      chordData.raw = content.textContent;
      chordData.progression = this.extractChordsFromText(chordData.raw, videoDuration);
    }

    return chordData;
  }

  /**
   * Extract chords from text - improved version
   */
  extractChordsFromText(text, videoDuration = null) {
    const chords = [];
    const chordPattern = /\b([A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M|°|ø|Δ)?[0-9]?(?:\/[A-G][#b]?)?)\b/g;
    const timingPattern = /\[(\d+):(\d+)\]|(\d+):(\d+)/g; // Matches [0:15] or 0:15
    const lines = text.split('\n');

    // Try to extract timing markers from text
    const timingMarkers = [];
    lines.forEach((line, index) => {
      const timingMatch = line.match(timingPattern);
      if (timingMatch) {
        timingMatch.forEach(timing => {
          const match = /\[?(\d+):(\d+)\]?/.exec(timing);
          if (match) {
            const minutes = parseInt(match[1]);
            const seconds = parseInt(match[2]);
            timingMarkers.push({
              line: index,
              time: minutes * 60 + seconds
            });
          }
        });
      }
    });

    this.log(`Found ${timingMarkers.length} timing markers in tab`);

    // Filter for chord lines with improved detection
    const chordLines = lines.filter(line => {
      // Skip empty lines
      if (!line.trim()) return false;
      
      // Skip timing markers
      if (timingPattern.test(line)) return false;
      
      // Skip common tab metadata
      if (/^(intro|verse|chorus|bridge|outro|solo|pre-chorus|interlude|refrain)/i.test(line)) return false;
      
      const chordMatches = line.match(chordPattern) || [];
      const words = line.split(/\s+/).filter(w => w.trim().length > 0);
      
      // Skip if no chords found
      if (chordMatches.length === 0) return false;
      
      // Calculate chord density
      const chordCount = chordMatches.length;
      const totalWords = words.length;
      const chordDensity = chordCount / Math.max(totalWords, 1);
      
      // Line is likely a chord line if:
      // 1. Very high chord density (>80% of words are chords)
      // 2. Has multiple chords and few other words (>50% density and >2 chords)
      // 3. Only contains chords and whitespace
      const onlyChords = words.every(w => chordPattern.test(w) || /^[|\[\]\-\s]+$/.test(w));
      
      return onlyChords || chordDensity > 0.5 || (chordDensity > 0.8 && chordCount >= 2);
    });

    this.log(`Found ${chordLines.length} chord lines out of ${lines.length} total lines`);

    // Extract chords from filtered lines
    let chordIndex = 0;
    chordLines.forEach((line, lineIndex) => {
      const matches = [...line.matchAll(chordPattern)];
      
      matches.forEach(match => {
        const chord = match[1];
        
        if (this.isLikelyChord(chord)) {
          chords.push({
            name: chord,
            index: chordIndex++,
            position: match.index,
            line: lineIndex
          });
        }
      });
    });

    // Remove consecutive duplicates
    const uniqueChords = [];
    let lastChord = null;

    chords.forEach(chord => {
      if (chord.name !== lastChord) {
        uniqueChords.push(chord);
        lastChord = chord.name;
      }
    });

    this.log(`Extracted ${uniqueChords.length} unique chords before timing assignment`);

    // Assign timing to chords
    const timedChords = this.assignChordTiming(uniqueChords, timingMarkers, videoDuration);
    
    return timedChords;
  }

  /**
   * Assign timing to extracted chords
   */
  assignChordTiming(chords, timingMarkers, videoDuration) {
    if (chords.length === 0) return [];

    // If we have timing markers, use them
    if (timingMarkers.length > 0) {
      this.log('Using timing markers from tab');
      // TODO: Implement timing marker-based assignment
      // For now, fall through to duration-based distribution
    }

    // Calculate duration per chord
    // Use video duration if available, otherwise estimate
    const totalDuration = videoDuration || (chords.length * 3); // 3 seconds per chord as fallback
    const averageDuration = totalDuration / chords.length;

    this.log(`Distributing ${chords.length} chords across ${totalDuration.toFixed(0)} seconds (avg ${averageDuration.toFixed(1)}s per chord)`);

    // Assign evenly distributed timing
    return chords.map((chord, index) => ({
      name: chord.name,
      time: index * averageDuration,
      duration: averageDuration
    }));
  }

  /**
   * Check if string is likely a chord
   */
  isLikelyChord(str) {
    // Filter out common false positives
    const notChords = ['I', 'A', 'Be', 'Do', 'Go', 'To', 'In', 'On', 'At', 'By', 'Or'];
    if (notChords.includes(str)) return false;
    
    // Must start with A-G
    if (!/^[A-G]/.test(str)) return false;
    
    // Single letters without modifiers are suspicious (except B and D)
    if (str.length === 1 && !['B', 'D', 'E', 'F', 'G'].includes(str)) return false;
    
    return true;
  }

  /**
   * Calculate match score
   */
  calculateMatchScore(match, targetTitle, targetArtist) {
    let score = 0;

    const normalize = (str) => str.toLowerCase().replace(/[^\w\s]/g, '').trim();
    
    const matchTitle = normalize(match.title);
    const matchArtist = normalize(match.artist);
    const normTitle = normalize(targetTitle);
    const normArtist = normalize(targetArtist);

    if (matchTitle === normTitle) score += 50;
    if (matchArtist === normArtist) score += 50;
    
    if (matchTitle.includes(normTitle) || normTitle.includes(matchTitle)) score += 25;
    if (matchArtist.includes(normArtist) || normArtist.includes(matchArtist)) score += 25;

    if (match.type.includes('chord')) score += 10;
    score += match.rating * 2;

    return score;
  }

  /**
   * Extract text content from element
   */
  extractTextContent(element, fallback) {
    const text = element.textContent || element.innerText || '';
    return text.trim() || fallback || 'Unknown';
  }

  /**
   * Extract rating from element
   */
  extractRating(element) {
    const ratingText = element.querySelector('[class*="rating"]')?.textContent || '0';
    const rating = parseFloat(ratingText);
    return isNaN(rating) ? 0 : Math.min(5, rating);
  }

  /**
   * Fetch via background script
   */
  async fetchViaBackground(url) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Request timeout'));
      }, this.timeout);

      chrome.runtime.sendMessage({
        type: 'FETCH_URL',
        url: url
      }, (response) => {
        clearTimeout(timer);
        
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(response);
        }
      });
    });
  }

  log(...args) {
    if (this.debugMode) {
      console.log('[Multi-Source Scraper]', ...args);
      window.postMessage({
        type: 'JAMBUDDY_DEBUG',
        source: 'scraper',
        data: args
      }, '*');
    }
  }
}

// Make available globally
window.MultiSourceScraper = MultiSourceScraper;