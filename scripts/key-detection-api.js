/**
 * Key Detection API Module
 * Fetches musical key information from multiple sources with fallback support
 * 
 * Supported APIs:
 * 1. TheAudioDB - Free, community-curated, 1000 req/day
 * 2. MusicBrainz + AcousticBrainz - Free, unlimited (rate limited), ML-based
 * 3. Spotify Web API - Best accuracy (95%+), requires OAuth
 * 
 * @version 1.0.0
 */

(function() {
  'use strict';

  const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  
  // Flat to sharp conversion
  const FLAT_TO_SHARP = {
    'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#'
  };

  // Circle of Fifths for key validation
  const CIRCLE_OF_FIFTHS = {
    major: ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'F', 'A#', 'D#', 'G#'],
    minor: ['A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#', 'D', 'G', 'C', 'F']
  };

  class KeyDetectionAPI {
    constructor() {
      this.cache = new Map(); // Cache song keys to avoid duplicate API calls
      this.sources = ['spotify', 'theaudiodb']; // Try Spotify first (95% accuracy), fallback to TheAudioDB
      this.requestCount = 0;
      this.maxCacheSize = 100;
      this.retryDelay = 1000; // ms between retries
      this.spotifyToken = null;
      this.spotifyTokenExpiry = 0;
      
      console.log('🎵 KeyDetectionAPI initialized with Spotify support');
    }

    /**
     * Clean song title by removing remaster notes, video tags, etc.
     * This improves API matching for YouTube titles like "Hey Jude (Remastered 2015)"
     * @param {string} title - Original title
     * @returns {string} Cleaned title
     */
    cleanTitle(title) {
      if (!title) return '';
      
      return title
        // Remove parentheses with remaster/remix/live/version/official/video/audio tags
        .replace(/\s*\(.*?(Remaster|Remix|Live|Version|Edit|Official|Video|Audio|HD|HQ|4K|Lyric).*?\)/gi, '')
        // Remove square brackets with same tags
        .replace(/\s*\[.*?(Remaster|Remix|Live|Version|Edit|Official|Video|Audio|HD|HQ|4K|Lyric).*?\]/gi, '')
        // Remove suffix like "- 2015 Paisley Park Remaster" (year + any words + remaster)
        .replace(/\s*[-–—]\s*\d{4}.*?(Remaster(?:ed)?|Remix|Version|Edit).*$/gi, '')
        // Remove standalone remaster suffixes like "- Remastered"
        .replace(/\s*[-–—]\s*(Remaster(?:ed)?|Remix|Version|Edit)\s*$/gi, '')
        // Clean up extra whitespace
        .replace(/\s+/g, ' ')
        .trim();
    }

    /**
     * Main method to fetch song key with fallback strategy
     * @param {string} title - Song title
     * @param {string} artist - Artist name
     * @returns {Promise<Object|null>} Key information or null if all sources fail
     */
    async fetchSongKey(title, artist) {
      if (!title || !artist) {
        console.warn('[KEY API] Missing title or artist');
        return null;
      }

      // Clean title for better API matching
      const cleanedTitle = this.cleanTitle(title);
      const cacheKey = this.generateCacheKey(cleanedTitle, artist);
      
      // Check cache first
      if (this.cache.has(cacheKey)) {
        console.log('[KEY API] ✅ Using cached result for:', cleanedTitle);
        return this.cache.get(cacheKey);
      }

      console.log(`[KEY API] 🔍 Searching for key: "${cleanedTitle}" by "${artist}"`);
      if (cleanedTitle !== title) {
        console.log(`[KEY API] 📝 Cleaned title: "${title}" → "${cleanedTitle}"`);
      }

      // Try all sources in order until one succeeds
      for (const source of this.sources) {
        try {
          console.log(`[KEY API] Trying ${source}...`);
          const result = await this.fetchFromSource(source, cleanedTitle, artist);
          
          if (result && result.key) {
            this.cacheResult(cacheKey, result);
            console.log(`[KEY API] ✅ Success from ${source}:`, result);
            return result;
          }
        } catch (error) {
          console.warn(`[KEY API] ⚠️ ${source} failed:`, error.message);
          
          // Special handling for Spotify 403 - Development Mode restriction
          if (source === 'spotify' && error.message.includes('403')) {
            console.error(`
╔═══════════════════════════════════════════════════════════════╗
║  🚫 SPOTIFY DEVELOPMENT MODE RESTRICTION                       ║
╠═══════════════════════════════════════════════════════════════╣
║  The /audio-features endpoint is restricted in Development    ║
║  Mode. To unlock Spotify key detection:                      ║
║                                                               ║
║  1. Go to: https://developer.spotify.com/dashboard           ║
║  2. Click on your app                                        ║
║  3. Request "Extended Quota Mode"                            ║
║  4. Wait for approval (1-5 days)                             ║
║                                                               ║
║  Meanwhile, falling back to TheAudioDB (lower accuracy)...   ║
╚═══════════════════════════════════════════════════════════════╝
            `);
          }
          
          continue; // Try next source
        }
      }

      console.warn('[KEY API] ❌ All sources failed, key detection unavailable');
      console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  ℹ️  KEY DETECTION UNAVAILABLE                                 ║
╠═══════════════════════════════════════════════════════════════╣
║  • Spotify: Blocked in Development Mode (needs quota)         ║
║  • TheAudioDB: No key data for this track                     ║
║                                                               ║
║  Solution: Request Spotify Extended Quota Mode                ║
║  → https://developer.spotify.com/dashboard                    ║
╚═══════════════════════════════════════════════════════════════╝
      `);
      return null;
    }

    /**
     * Route to specific API source
     * @param {string} source - API source name
     * @param {string} title - Song title
     * @param {string} artist - Artist name
     * @returns {Promise<Object>}
     */
    async fetchFromSource(source, title, artist) {
      this.requestCount++;
      
      switch (source) {
        case 'theaudiodb':
          return await this.fetchFromAudioDB(title, artist);
        case 'musicbrainz':
          return await this.fetchFromMusicBrainz(title, artist);
        case 'spotify':
          return await this.fetchFromSpotify(title, artist);
        default:
          throw new Error(`Unknown source: ${source}`);
      }
    }

    /**
     * TheAudioDB API - Free, community-curated database
     * @param {string} title
     * @param {string} artist
     * @returns {Promise<Object>}
     */
    async fetchFromAudioDB(title, artist) {
      const apiKey = '2'; // Public test key (523532 for premium features)
      const url = `https://www.theaudiodb.com/api/v1/json/${apiKey}/searchtrack.php?s=${encodeURIComponent(artist)}&t=${encodeURIComponent(title)}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`AudioDB HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.track || data.track.length === 0) {
        throw new Error('No results from AudioDB');
      }

      const track = data.track[0];
      
      // Strict validation: throw error if no key data (allows fallback to next source)
      if (!track.strKey || track.strKey.trim() === '') {
        throw new Error('No key data in AudioDB response');
      }
      
      return {
        key: this.normalizeKey(track.strKey),
        mode: this.guessMode(track.strGenre, track.strMood),
        confidence: 0.6, // strKey is guaranteed to exist here
        tempo: parseInt(track.intBPM) || null,
        genre: track.strGenre,
        mood: track.strMood,
        source: 'theaudiodb',
        raw: track
      };
    }

    /**
     * Spotify Web API - Best accuracy (95%+), supports OAuth and Client Credentials
     * @param {string} title
     * @param {string} artist
     * @returns {Promise<Object>}
     */
    async fetchFromSpotify(title, artist) {
      // Try OAuth token first, fall back to Client Credentials if it fails
      let token = await this.getSpotifyAccessToken();
      
      if (!token) {
        throw new Error('Spotify credentials not configured');
      }

      console.log('[KEY API] 🎵 Spotify token (first 20 chars):', token.substring(0, 20) + '...');

      // Step 1: Search for track
      const searchQuery = `track:${encodeURIComponent(title)} artist:${encodeURIComponent(artist)}`;
      const searchUrl = `https://api.spotify.com/v1/search?q=${searchQuery}&type=track&limit=1`;
      
      console.log('[KEY API] 🔍 Searching Spotify:', searchUrl);
      
      const searchResponse = await fetch(searchUrl, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      console.log('[KEY API] 📡 Search response status:', searchResponse.status);

      if (!searchResponse.ok) {
        const errorText = await searchResponse.text();
        console.error('[KEY API] ❌ Search error response:', errorText);
        throw new Error(`Spotify search HTTP ${searchResponse.status}`);
      }

      const searchData = await searchResponse.json();
      
      if (!searchData.tracks || searchData.tracks.items.length === 0) {
        throw new Error('No results from Spotify');
      }

      const track = searchData.tracks.items[0];
      const trackId = track.id;
      
      console.log('[KEY API] ✅ Found track:', track.name, 'by', track.artists[0].name, '| ID:', trackId);

      // Step 2: Get audio features (includes key, mode, tempo, etc.)
      const featuresUrl = `https://api.spotify.com/v1/audio-features/${trackId}`;
      
      console.log('[KEY API] 🎼 Fetching audio features:', featuresUrl);
      
      let featuresResponse = await fetch(featuresUrl, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      });

      console.log('[KEY API] 📡 Features response status:', featuresResponse.status);

      // If OAuth token gives 403, try Client Credentials
      if (featuresResponse.status === 403) {
        console.warn('[KEY API] ⚠️ OAuth token got 403, trying Client Credentials...');
        
        // Force get Client Credentials token
        const ccToken = await this.getClientCredentialsToken();
        if (ccToken) {
          console.log('[KEY API] 🔄 Retrying with Client Credentials token...');
          featuresResponse = await fetch(featuresUrl, {
            headers: {
              'Authorization': `Bearer ${ccToken}`,
              'Accept': 'application/json'
            }
          });
          console.log('[KEY API] 📡 Retry response status:', featuresResponse.status);
        }
      }

      if (!featuresResponse.ok) {
        const errorText = await featuresResponse.text();
        console.error('[KEY API] ❌ Features error response:', errorText);
        throw new Error(`Spotify features HTTP ${featuresResponse.status}`);
      }

      const features = await featuresResponse.json();
      console.log('[KEY API] ✅ Audio features received:', features);

      // Validate key data exists
      if (features.key === -1 || features.key === null) {
        throw new Error('No key data in Spotify response');
      }

      return {
        key: this.spotifyKeyToNote(features.key),
        mode: features.mode === 1 ? 'major' : 'minor',
        confidence: 0.95, // Spotify has excellent accuracy
        tempo: Math.round(features.tempo),
        energy: features.energy,
        valence: features.valence,
        danceability: features.danceability,
        acousticness: features.acousticness,
        instrumentalness: features.instrumentalness,
        source: 'spotify',
        raw: features
      };
    }

    /**
     * Get Spotify access token - supports both OAuth and Client Credentials
     * Tokens are cached and refreshed automatically
     * @returns {Promise<string|null>}
     */
    async getSpotifyAccessToken() {
      // Check if cached token is still valid (with 5 min buffer)
      const now = Date.now();
      if (this.spotifyToken && this.spotifyTokenExpiry > now + 300000) {
        return this.spotifyToken;
      }

      try {
        // Get all credentials from Chrome storage
        const storageData = await new Promise((resolve) => {
          chrome.storage.sync.get([
            'spotifyAuthMethod',
            'spotifyUserToken', 
            'spotifyUserTokenExpiry',
            'spotifyRefreshToken',
            'spotifyClientId', 
            'spotifyClientSecret'
          ], resolve);
        });

        console.log('[KEY API] 🔍 Storage data:', {
          authMethod: storageData.spotifyAuthMethod,
          hasUserToken: !!storageData.spotifyUserToken,
          tokenExpiry: storageData.spotifyUserTokenExpiry,
          hasClientId: !!storageData.spotifyClientId,
          hasClientSecret: !!storageData.spotifyClientSecret
        });

        const authMethod = storageData.spotifyAuthMethod || 'client_credentials';

        // PRIORITY 1: OAuth User Token (from "Login with Spotify")
        if (authMethod === 'oauth' && storageData.spotifyUserToken) {
          // Check if OAuth token is still valid (with 5 min buffer)
          if (storageData.spotifyUserTokenExpiry > now + 300000) {
            const minutesLeft = Math.floor((storageData.spotifyUserTokenExpiry - now) / 1000 / 60);
            console.log(`[KEY API] ✅ Using OAuth user token (expires in ${minutesLeft} minutes)`);
            this.spotifyToken = storageData.spotifyUserToken;
            this.spotifyTokenExpiry = storageData.spotifyUserTokenExpiry;
            return this.spotifyToken;
          } else {
            console.log('[KEY API] ⚠️ OAuth token expired at', new Date(storageData.spotifyUserTokenExpiry));
            // TODO: Implement refresh token flow
            throw new Error('OAuth token expired - please re-login in settings');
          }
        }

        // PRIORITY 2: Client Credentials Flow (manual setup)
        if (storageData.spotifyClientId && storageData.spotifyClientSecret) {
          console.log('[KEY API] Using Client Credentials flow...');

          // Request token using client credentials flow
          const authString = btoa(`${storageData.spotifyClientId}:${storageData.spotifyClientSecret}`);
          
          const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${authString}`,
              'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: 'grant_type=client_credentials'
          });

          if (!response.ok) {
            throw new Error(`Spotify auth HTTP ${response.status}`);
          }

          const data = await response.json();
          
          // Cache token
          this.spotifyToken = data.access_token;
          this.spotifyTokenExpiry = now + (data.expires_in * 1000);
          
          console.log('[KEY API] ✅ Client Credentials token obtained (expires in', data.expires_in, 'seconds)');
          return this.spotifyToken;
        }

        // No valid credentials found
        console.log('[KEY API] ⚠️ No Spotify credentials configured');
        console.log('[KEY API] ⚠️ Auth method:', authMethod, '| Has token:', !!storageData.spotifyUserToken, '| Has clientId:', !!storageData.spotifyClientId);
        throw new Error('Spotify credentials not configured');

      } catch (error) {
        console.warn('[KEY API] Failed to get Spotify token:', error.message);
        throw error;
      }
    }

    /**
     * Get Client Credentials token (for catalog data like audio features)
     * This bypasses OAuth and gets a fresh token using client ID + secret
     * @returns {Promise<string|null>}
     */
    async getClientCredentialsToken() {
      try {
        const storageData = await new Promise((resolve) => {
          chrome.storage.sync.get(['spotifyClientId', 'spotifyClientSecret'], resolve);
        });

        if (!storageData.spotifyClientId || !storageData.spotifyClientSecret) {
          console.warn('[KEY API] Client credentials not available for fallback');
          return null;
        }

        console.log('[KEY API] 🔐 Requesting Client Credentials token...');

        const authString = btoa(`${storageData.spotifyClientId}:${storageData.spotifyClientSecret}`);
        
        const response = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${authString}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: 'grant_type=client_credentials'
        });

        if (!response.ok) {
          console.error('[KEY API] Client Credentials request failed:', response.status);
          return null;
        }

        const data = await response.json();
        console.log('[KEY API] ✅ Client Credentials token obtained');
        return data.access_token;

      } catch (error) {
        console.error('[KEY API] Error getting Client Credentials token:', error);
        return null;
      }
    }

    /**
     * Get Spotify API credentials from Chrome storage
     * @returns {Promise<{clientId: string, clientSecret: string}>}
     */
    async getSpotifyCredentials() {
      return new Promise((resolve) => {
        chrome.storage.sync.get(['spotifyClientId', 'spotifyClientSecret'], (result) => {
          resolve({
            clientId: result.spotifyClientId || '',
            clientSecret: result.spotifyClientSecret || ''
          });
        });
      });
    }

    /**
     * Convert Spotify pitch class (0-11) to note name
     * @param {number} key - Spotify key (0=C, 1=C#, 2=D, etc.)
     * @returns {string}
     */
    spotifyKeyToNote(key) {
      if (key === -1 || key < 0 || key > 11) {
        return 'C'; // Fallback
      }
      return NOTES[key];
    }

    /**
     * MusicBrainz + AcousticBrainz - Free, ML-based analysis
     * ⚠️ DEPRECATED: AcousticBrainz shut down in 2022, database is frozen and incomplete
     * This method is kept for reference but not used in sources array
     * @param {string} title
     * @param {string} artist
     * @returns {Promise<Object>}
     */
    async fetchFromMusicBrainz(title, artist) {
      // Step 1: Search MusicBrainz for recording ID
      const searchUrl = `https://musicbrainz.org/ws/2/recording/?query=artist:"${encodeURIComponent(artist)}" AND recording:"${encodeURIComponent(title)}"&fmt=json&limit=1`;
      
      const searchResponse = await fetch(searchUrl, {
        headers: {
          'User-Agent': 'JAMBUDDY/1.5.0 (https://github.com/jambuddy; Chrome Extension)',
          'Accept': 'application/json'
        }
      });

      if (!searchResponse.ok) {
        throw new Error(`MusicBrainz HTTP ${searchResponse.status}`);
      }

      const searchData = await searchResponse.json();
      
      if (!searchData.recordings || searchData.recordings.length === 0) {
        throw new Error('No results from MusicBrainz');
      }

      const mbid = searchData.recordings[0].id;
      console.log(`[KEY API] Found MusicBrainz ID: ${mbid}`);

      // Step 2: Get audio features from AcousticBrainz
      const abUrl = `https://acousticbrainz.org/api/v1/${mbid}/low-level`;
      
      const abResponse = await fetch(abUrl, {
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!abResponse.ok) {
        throw new Error(`AcousticBrainz HTTP ${abResponse.status}`);
      }

      const abData = await abResponse.json();

      const keyData = abData.tonal?.key_key;
      const scaleData = abData.tonal?.key_scale;
      const keyStrength = abData.tonal?.key_strength || 0;

      if (!keyData) {
        throw new Error('No key data in AcousticBrainz');
      }

      return {
        key: this.normalizeKey(keyData),
        mode: scaleData === 'major' ? 'major' : 'minor',
        confidence: Math.min(0.85, keyStrength), // Cap at 85%
        tempo: abData.rhythm?.bpm || null,
        source: 'musicbrainz',
        raw: abData
      };
    }

    /**
     * Convert Spotify pitch class (0-11) to note name
     * @param {number} key - Spotify key (0-11, -1 = no key detected)
     * @returns {string}
     */
    spotifyKeyToNote(key) {
      if (key === -1 || key < 0 || key > 11) {
        return 'C'; // Default fallback
      }
      return NOTES[key];
    }

    /**
     * Normalize key notation (convert flats to sharps)
     * @param {string} key
     * @returns {string}
     */
    normalizeKey(key) {
      if (!key || typeof key !== 'string') return 'C';
      
      key = key.trim().toUpperCase();
      
      // Extract just the note name (remove "major", "minor", etc.)
      const match = key.match(/^([A-G][#b]?)/);
      if (!match) return 'C';
      
      const note = match[1];
      
      // Convert flat to sharp
      return FLAT_TO_SHARP[note] || note;
    }

    /**
     * Guess mode from genre/mood if not provided
     * @param {string} genre
     * @param {string} mood
     * @returns {string} 'major' or 'minor'
     */
    guessMode(genre, mood) {
      const minorIndicators = ['dark', 'sad', 'melanchol', 'sorrow', 'tragic', 'minor', 'blues', 'goth'];
      const majorIndicators = ['happy', 'bright', 'upbeat', 'joy', 'major', 'dance', 'pop'];
      
      const text = `${genre} ${mood}`.toLowerCase();
      
      for (const indicator of minorIndicators) {
        if (text.includes(indicator)) return 'minor';
      }
      
      for (const indicator of majorIndicators) {
        if (text.includes(indicator)) return 'major';
      }
      
      return 'major'; // Default to major
    }

    /**
     * Generate cache key from title and artist
     * @param {string} title
     * @param {string} artist
     * @returns {string}
     */
    generateCacheKey(title, artist) {
      // Normalize: lowercase, remove special chars, trim whitespace
      const normalize = (str) => str.toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      
      return `${normalize(artist)}:${normalize(title)}`;
    }

    /**
     * Cache result with size management
     * @param {string} cacheKey
     * @param {Object} result
     */
    cacheResult(cacheKey, result) {
      // Manage cache size (FIFO eviction)
      if (this.cache.size >= this.maxCacheSize) {
        const firstKey = this.cache.keys().next().value;
        this.cache.delete(firstKey);
      }
      
      this.cache.set(cacheKey, result);
      console.log(`[KEY API] Cached result (${this.cache.size}/${this.maxCacheSize})`);
    }

    /**
     * Validate if key is musically valid
     * @param {string} key
     * @param {string} mode
     * @returns {boolean}
     */
    isValidKey(key, mode = 'major') {
      if (!NOTES.includes(key)) return false;
      if (!['major', 'minor'].includes(mode)) return false;
      return true;
    }

    /**
     * Get diatonic chords for a given key
     * Useful for chord detection filtering
     * @param {string} key - Root note (e.g., 'C')
     * @param {string} mode - 'major' or 'minor'
     * @returns {Array<string>} Array of chord names
     */
    getDiatonicChords(key, mode = 'major') {
      if (!this.isValidKey(key, mode)) return [];
      
      const rootIndex = NOTES.indexOf(key);
      
      if (mode === 'major') {
        // Major scale intervals: W-W-H-W-W-W-H (2-2-1-2-2-2-1 semitones)
        const intervals = [0, 2, 4, 5, 7, 9, 11]; // I, ii, iii, IV, V, vi, vii°
        const qualities = ['', 'm', 'm', '', '', 'm', 'dim'];
        
        return intervals.map((interval, i) => {
          const noteIndex = (rootIndex + interval) % 12;
          return NOTES[noteIndex] + qualities[i];
        });
      } else {
        // Natural minor scale intervals: W-H-W-W-H-W-W (2-1-2-2-1-2-2 semitones)
        const intervals = [0, 2, 3, 5, 7, 8, 10]; // i, ii°, III, iv, v, VI, VII
        const qualities = ['m', 'dim', '', 'm', 'm', '', ''];
        
        return intervals.map((interval, i) => {
          const noteIndex = (rootIndex + interval) % 12;
          return NOTES[noteIndex] + qualities[i];
        });
      }
    }

    /**
     * Get chord function in a key (I, IV, V, etc.)
     * @param {string} chord - Chord name (e.g., 'Dm')
     * @param {string} key - Key root
     * @param {string} mode - 'major' or 'minor'
     * @returns {string|null} Roman numeral or null
     */
    getChordFunction(chord, key, mode = 'major') {
      const diatonicChords = this.getDiatonicChords(key, mode);
      const index = diatonicChords.indexOf(chord);
      
      if (index === -1) return null; // Non-diatonic chord
      
      const romanNumerals = mode === 'major'
        ? ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
        : ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];
      
      return romanNumerals[index];
    }

    /**
     * Clear cache
     */
    clearCache() {
      this.cache.clear();
      console.log('[KEY API] Cache cleared');
    }

    /**
     * Get cache statistics
     * @returns {Object}
     */
    getStats() {
      return {
        cacheSize: this.cache.size,
        maxCacheSize: this.maxCacheSize,
        requestCount: this.requestCount,
        sources: this.sources
      };
    }
  }

  // Export to window for global access
  window.KeyDetectionAPI = KeyDetectionAPI;

  console.log('✅ KeyDetectionAPI module loaded');

})();
