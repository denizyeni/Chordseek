/**
 * Key-Aware Chord Filter Module
 * Uses detected song key to improve chord detection accuracy
 * 
 * Features:
 * - Boosts confidence for diatonic chords
 * - Penalizes unlikely non-diatonic chords
 * - Provides chord function analysis (I, IV, V, etc.)
 * - Suggests likely chord progressions based on key
 * 
 * @version 1.0.0
 */

(function() {
  'use strict';

  const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // Common chord progression patterns (Roman numerals)
  const COMMON_PROGRESSIONS = {
    major: [
      ['I', 'V', 'vi', 'IV'],          // Pop progression (C-G-Am-F)
      ['I', 'IV', 'V', 'I'],           // Basic progression
      ['I', 'vi', 'IV', 'V'],          // '50s progression
      ['I', 'V', 'IV', 'V'],           // Rock progression
      ['ii', 'V', 'I'],                // Jazz turnaround
      ['I', 'IV', 'I', 'V'],           // Blues progression
      ['vi', 'IV', 'I', 'V'],          // Sensitive progression
    ],
    minor: [
      ['i', 'VI', 'III', 'VII'],       // Pop minor progression
      ['i', 'iv', 'v', 'i'],           // Basic minor progression
      ['i', 'VII', 'VI', 'VII'],       // Rock minor progression
      ['i', 'III', 'VII', 'iv'],       // Alternative minor
      ['ii°', 'v', 'i'],               // Minor turnaround
    ]
  };

  // Borrowed chords (common non-diatonic chords)
  const BORROWED_CHORDS = {
    major: [
      'iv',     // Minor iv (very common)
      'II',     // Secondary dominant
      'bVII',   // Mixolydian bVII
      'bVI',    // Modal interchange
      'bIII',   // Modal interchange
    ],
    minor: [
      'IV',     // Major IV (common in minor)
      'V',      // Major V (harmonic minor)
      'III',    // Relative major
      'VII',    // Major VII
    ]
  };

  class KeyAwareChordFilter {
    constructor() {
      this.currentKey = null;
      this.currentMode = 'major';
      this.diatonicChords = [];
      this.chordFunctions = new Map();
      this.progressionHistory = [];
      this.maxHistoryLength = 8;
      
      // Filter weights
      this.diatonicBoost = 1.3;        // 30% boost for diatonic chords
      this.nonDiatonicPenalty = 0.7;   // 30% penalty for non-diatonic
      this.borrowedChordBoost = 1.1;   // 10% boost for common borrowed chords
      this.progressionBoost = 1.2;     // 20% boost if fits common progression
      
      console.log('🎯 KeyAwareChordFilter initialized');
    }

    /**
     * Set the current song key and mode
     * @param {string} key - Root note (e.g., 'C')
     * @param {string} mode - 'major' or 'minor'
     */
    setKey(key, mode = 'major') {
      if (!key || !NOTES.includes(key)) {
        console.warn('[KEY FILTER] Invalid key:', key);
        return;
      }

      this.currentKey = key;
      this.currentMode = mode;
      this.diatonicChords = this.calculateDiatonicChords(key, mode);
      this.buildChordFunctionMap();
      this.progressionHistory = [];

      console.log(`🎵 Key filter set to: ${key} ${mode}`);
      console.log(`📊 Diatonic chords: ${this.diatonicChords.join(', ')}`);
    }

    /**
     * Calculate diatonic chords for a key
     * @param {string} key - Root note
     * @param {string} mode - 'major' or 'minor'
     * @returns {Array<string>} Chord names
     */
    calculateDiatonicChords(key, mode) {
      const rootIndex = NOTES.indexOf(key);
      
      if (mode === 'major') {
        // Major scale: I, ii, iii, IV, V, vi, vii°
        const intervals = [0, 2, 4, 5, 7, 9, 11];
        const qualities = ['', 'm', 'm', '', '', 'm', 'dim'];
        
        return intervals.map((interval, i) => {
          const noteIndex = (rootIndex + interval) % 12;
          return NOTES[noteIndex] + qualities[i];
        });
      } else {
        // Natural minor: i, ii°, III, iv, v, VI, VII
        const intervals = [0, 2, 3, 5, 7, 8, 10];
        const qualities = ['m', 'dim', '', 'm', 'm', '', ''];
        
        return intervals.map((interval, i) => {
          const noteIndex = (rootIndex + interval) % 12;
          return NOTES[noteIndex] + qualities[i];
        });
      }
    }

    /**
     * Build map of chord names to their Roman numeral functions
     */
    buildChordFunctionMap() {
      this.chordFunctions.clear();
      
      const romanNumerals = this.currentMode === 'major'
        ? ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
        : ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];
      
      this.diatonicChords.forEach((chord, index) => {
        this.chordFunctions.set(chord, romanNumerals[index]);
      });
    }

    /**
     * Filter and adjust chord detection candidates based on key
     * @param {Array<Object>} candidates - Array of {chord, confidence} objects
     * @returns {Array<Object>} Filtered and re-weighted candidates
     */
    filterCandidates(candidates) {
      if (!this.currentKey || !candidates || candidates.length === 0) {
        return candidates; // No key set, return unfiltered
      }

      return candidates.map(candidate => {
        const adjustedCandidate = { ...candidate };
        let confidenceMultiplier = 1.0;
        const reasons = [];

        // Check if chord is diatonic
        const isDiatonic = this.isDiatonic(candidate.chord);
        
        if (isDiatonic) {
          confidenceMultiplier *= this.diatonicBoost;
          reasons.push('diatonic');
        } else {
          // Check if it's a common borrowed chord
          const isBorrowed = this.isBorrowedChord(candidate.chord);
          
          if (isBorrowed) {
            confidenceMultiplier *= this.borrowedChordBoost;
            reasons.push('borrowed');
          } else {
            confidenceMultiplier *= this.nonDiatonicPenalty;
            reasons.push('non-diatonic');
          }
        }

        // Check if chord fits common progression pattern
        if (this.fitsCommonProgression(candidate.chord)) {
          confidenceMultiplier *= this.progressionBoost;
          reasons.push('progression');
        }

        // Apply multiplier
        adjustedCandidate.confidence *= confidenceMultiplier;
        adjustedCandidate.keyFiltered = true;
        adjustedCandidate.filterReasons = reasons;
        adjustedCandidate.originalConfidence = candidate.confidence;

        return adjustedCandidate;
      }).sort((a, b) => b.confidence - a.confidence); // Re-sort by adjusted confidence
    }

    /**
     * Check if a chord is diatonic to the current key
     * @param {string} chord - Chord name (e.g., 'Dm', 'G7')
     * @returns {boolean}
     */
    isDiatonic(chord) {
      if (!chord) return false;
      
      // Extract root note and quality
      const root = this.extractRoot(chord);
      const quality = this.extractQuality(chord);
      
      // Check if root+quality matches any diatonic chord
      return this.diatonicChords.some(diatonicChord => {
        const diatonicRoot = this.extractRoot(diatonicChord);
        const diatonicQuality = this.extractQuality(diatonicChord);
        
        return root === diatonicRoot && quality === diatonicQuality;
      });
    }

    /**
     * Check if a chord is a common borrowed chord
     * @param {string} chord - Chord name
     * @returns {boolean}
     */
    isBorrowedChord(chord) {
      const romanNumeral = this.chordToRomanNumeral(chord);
      if (!romanNumeral) return false;
      
      const borrowedList = BORROWED_CHORDS[this.currentMode] || [];
      return borrowedList.includes(romanNumeral);
    }

    /**
     * Check if chord fits a common progression pattern
     * @param {string} chord - Chord name
     * @returns {boolean}
     */
    fitsCommonProgression(chord) {
      if (this.progressionHistory.length < 2) return false;
      
      const romanNumeral = this.chordToRomanNumeral(chord);
      if (!romanNumeral) return false;
      
      // Get last 3 chords including this one
      const recentChords = [
        ...this.progressionHistory.slice(-2).map(c => this.chordToRomanNumeral(c)),
        romanNumeral
      ];
      
      // Check against common progressions
      const progressions = COMMON_PROGRESSIONS[this.currentMode] || [];
      
      return progressions.some(progression => {
        // Check if recent chords match any subsequence in this progression
        for (let i = 0; i <= progression.length - recentChords.length; i++) {
          const slice = progression.slice(i, i + recentChords.length);
          if (JSON.stringify(slice) === JSON.stringify(recentChords)) {
            return true;
          }
        }
        return false;
      });
    }

    /**
     * Convert chord name to Roman numeral based on current key
     * @param {string} chord - Chord name
     * @returns {string|null} Roman numeral or null
     */
    chordToRomanNumeral(chord) {
      if (!chord) return null;
      
      const root = this.extractRoot(chord);
      const quality = this.extractQuality(chord);
      const fullChord = root + quality;
      
      return this.chordFunctions.get(fullChord) || null;
    }

    /**
     * Extract root note from chord name
     * @param {string} chord - e.g., 'Dm7', 'G#', 'Bbmaj7'
     * @returns {string} Root note (e.g., 'D', 'G#', 'A#')
     */
    extractRoot(chord) {
      if (!chord) return '';
      
      const match = chord.match(/^([A-G][#b]?)/);
      if (!match) return '';
      
      // Convert flat to sharp
      const note = match[1];
      const flatToSharp = {
        'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#'
      };
      
      return flatToSharp[note] || note;
    }

    /**
     * Extract quality from chord name
     * @param {string} chord - e.g., 'Dm7', 'G', 'Bbmaj7'
     * @returns {string} Quality (e.g., 'm', '', 'dim', '7')
     */
    extractQuality(chord) {
      if (!chord) return '';
      
      const root = chord.match(/^([A-G][#b]?)/);
      if (!root) return '';
      
      // Remove root, keep the rest
      let quality = chord.slice(root[1].length);
      
      // Normalize common variations
      quality = quality
        .replace(/major/i, '')
        .replace(/min(?!or)/i, 'm')
        .replace(/diminished/i, 'dim')
        .replace(/augmented/i, 'aug');
      
      return quality;
    }

    /**
     * Add chord to progression history
     * @param {string} chord - Chord name
     */
    addToHistory(chord) {
      if (!chord) return;
      
      this.progressionHistory.push(chord);
      
      // Maintain max history length
      if (this.progressionHistory.length > this.maxHistoryLength) {
        this.progressionHistory.shift();
      }
    }

    /**
     * Get chord function (Roman numeral) for a chord
     * @param {string} chord - Chord name
     * @returns {string|null} Roman numeral or null
     */
    getChordFunction(chord) {
      return this.chordToRomanNumeral(chord);
    }

    /**
     * Get suggested next chords based on current progression
     * @param {number} count - Number of suggestions
     * @returns {Array<string>} Suggested chord names
     */
    getSuggestedNextChords(count = 3) {
      if (!this.currentKey || this.progressionHistory.length === 0) {
        return [];
      }

      const lastChord = this.progressionHistory[this.progressionHistory.length - 1];
      const lastFunction = this.chordToRomanNumeral(lastChord);
      
      if (!lastFunction) return [];

      const suggestions = new Set();
      const progressions = COMMON_PROGRESSIONS[this.currentMode] || [];

      // Find progressions containing the last chord
      progressions.forEach(progression => {
        const index = progression.indexOf(lastFunction);
        if (index !== -1 && index < progression.length - 1) {
          // Add next chord in progression
          const nextFunction = progression[index + 1];
          const nextChord = this.romanNumeralToChord(nextFunction);
          if (nextChord) {
            suggestions.add(nextChord);
          }
        }
      });

      return Array.from(suggestions).slice(0, count);
    }

    /**
     * Convert Roman numeral to chord name
     * @param {string} romanNumeral - e.g., 'IV', 'vi', 'vii°'
     * @returns {string|null} Chord name
     */
    romanNumeralToChord(romanNumeral) {
      for (const [chord, numeral] of this.chordFunctions.entries()) {
        if (numeral === romanNumeral) {
          return chord;
        }
      }
      return null;
    }

    /**
     * Clear progression history
     */
    clearHistory() {
      this.progressionHistory = [];
      console.log('[KEY FILTER] History cleared');
    }

    /**
     * Get current filter statistics
     * @returns {Object}
     */
    getStats() {
      return {
        key: this.currentKey,
        mode: this.currentMode,
        diatonicChords: this.diatonicChords,
        historyLength: this.progressionHistory.length,
        recentProgression: this.progressionHistory.slice(-4)
      };
    }
  }

  // Export to window for global access
  window.KeyAwareChordFilter = KeyAwareChordFilter;

  console.log('✅ KeyAwareChordFilter module loaded');

})();
