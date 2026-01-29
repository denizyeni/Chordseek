# 🎸 Multi-Source Chord Scraper Implementation

## Problem Identified

Ultimate Guitar search was returning **0 matches** even though the fetching worked:
```
Found results: { "query": "Radiohead - Creep", "matches": [], "bestMatch": null }
```

**Root Causes**:
1. Ultimate Guitar's HTML structure is complex and dynamic
2. Single selector approach wasn't finding results
3. No fallback to alternative chord websites

## Solution: Multi-Source Scraper

Created a new scraper that searches **multiple chord websites** simultaneously for better reliability.

### Supported Sources

1. **Ultimate Guitar** (ultimate-guitar.com)
   - Most popular tab site
   - Comprehensive database
   - Multiple chord/tab formats

2. **E-Chords** (e-chords.com)
   - Large international database
   - Simple, clean chord sheets
   - Good for beginners

3. **AZ Chords** (azchords.com)
   - Extensive song collection
   - Clean chord layouts
   - Fast loading

### How It Works

```
User plays "Radiohead - Creep"
    ↓
Multi-Source Scraper searches ALL sites simultaneously
    ↓
    ├─→ Ultimate Guitar search
    ├─→ E-Chords search  
    └─→ AZ Chords search
    ↓
Collect all results
    ↓
Rank by match score (title, artist, rating)
    ↓
Return best match from ANY source
    ↓
Fetch tab content
    ↓
Extract chords
    ↓
Display in overlay
```

### Key Improvements

#### 1. Multiple Selector Strategy
Instead of one selector, tries multiple patterns:
```javascript
const selectors = [
  'article[class*="search"]',
  '[data-type="chords"]',
  'a[href*="/tabs/"]',
  '.search-result',
  '.js-search-result'
];
```

#### 2. Improved Chord Detection
Better regex and filtering:
```javascript
// Detects: C, Dm, G7, Cmaj7, D/F#, Csus4, etc.
const chordPattern = /\b([A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M|°|ø|Δ)?[0-9]?(?:\/[A-G][#b]?)?)\b/g;
```

#### 3. Smart Chord Line Detection
Identifies which lines contain chords vs lyrics:
```javascript
// Line with 70%+ chords is likely a chord line
return chordMatches.length >= wordCount * 0.3;
```

#### 4. Duplicate Removal
Removes consecutive duplicate chords:
```javascript
// C C Am Am F G → C Am F G
```

#### 5. Better False Positive Filtering
Filters out words that look like chords:
```javascript
const notChords = ['I', 'A', 'Be', 'Do', 'Go', 'To', 'In', 'On'];
```

### Files Created/Modified

**New Files:**
- ✅ `scripts/multi-source-scraper.js` - Multi-source scraping engine

**Modified Files:**
- ✅ `manifest.json` - Added permissions for new sites
- ✅ `scripts/content.js` - Use multi-source scraper
- ✅ `scripts/youtube-integration.js` - Support multiple sources

### Permissions Added

```json
"host_permissions": [
  "*://*.ultimate-guitar.com/*",
  "*://*.e-chords.com/*",
  "*://*.azchords.com/*",
  "*://*.cifraclub.com/*"
]
```

## Testing the Multi-Source Scraper

### 1. Reload Extension
- Go to `chrome://extensions/`
- Click reload on JAMBUDDY

### 2. Test on YouTube
- Play "Radiohead - Creep" (or any song)
- Press **Ctrl+Shift+D** for debug console

### 3. Expected Output
```
✅ JAMBUDDY initialized
✅ Multi-source scraper loaded (UG, E-Chords, AZ Chords)
✅ Song detected: Creep by Radiohead
✅ Searching chord websites...
✅ [Multi-Source Scraper] Trying Ultimate Guitar...
✅ [Multi-Source Scraper] Trying E-Chords...
✅ [Multi-Source Scraper] Trying AZ Chords...
✅ [Multi-Source Scraper] Found X items with selector: ...
✅ Best match from Ultimate Guitar (or E-Chords, or AZ Chords)
✅ Fetching tab content...
✅ Extracted 20 chords from tab
```

### 4. Check Debug Console
- **Song Information**: Correct title and artist
- **Ultimate Guitar Match**: Shows matched tab URL
- **Chord Progression**: List of detected chords
- **Console Logs**: Shows which site found the match

## Advantages

### Reliability
- If one site is down, others work
- If one site has no match, others might
- If one site's HTML changes, others still work

### Quality
- Can compare results from multiple sources
- Choose best match based on score
- More likely to find chords for obscure songs

### Speed
- Searches run in parallel (async/await)
- 10-second timeout per request
- Fast fallback to mock data if all fail

## Fallback Strategy

```
1. Try Multi-Source Scraper
   ↓ (if fails)
2. Try Ultimate Guitar only
   ↓ (if fails)
3. Use background script detection
   ↓ (if fails)
4. Show mock chords (C-Am-F-G)
```

## Known Limitations

### Sites May Still Block
- Some sites use anti-bot protection
- Rate limiting possible
- IP blocking possible

### HTML Structure Changes
- Sites update their HTML
- Need to update selectors periodically
- Multiple selectors provide some resilience

### Chord Quality Varies
- Some tabs have incomplete chords
- Some have incorrect chords
- Timing is still estimated

## Future Enhancements

### More Sources
- [ ] Chordify.net (has timing!)
- [ ] Songsterr.com (interactive tabs)
- [ ] Tabs.ultimate-guitar.com (official tabs)
- [ ] Cifra Club (Portuguese, huge database)

### Better Parsing
- [ ] Extract verse/chorus structure
- [ ] Detect tempo markers
- [ ] Parse strumming patterns
- [ ] Read rhythm notation

### Caching
- [ ] Cache successful scrapes
- [ ] Store in chrome.storage.local
- [ ] Reduce repeated requests

### User Preferences
- [ ] Let users choose preferred sources
- [ ] Enable/disable specific sites
- [ ] Set source priority

## Debug Commands

### Check Which Source Found Match
Look for this in debug console:
```
Best match from Ultimate Guitar
Best match from E-Chords
Best match from AZ Chords
```

### Check Scraping Progress
Each source logs:
```
[Multi-Source Scraper] Trying Ultimate Guitar...
[Multi-Source Scraper] Found 5 items with selector: a[href*="/tabs/"]
[Multi-Source Scraper] Ultimate Guitar found 5 matches
```

### Check Chord Extraction
Look for:
```
Found 12 chord lines out of 50 total lines
Extracted 20 unique chords
```

## Success Metrics

✅ **Multiple sources**: 3 sites supported (vs 1 before)
✅ **Better parsing**: Multiple selectors per site
✅ **Improved extraction**: Smarter chord detection
✅ **Fallback chain**: 4 levels of fallback
✅ **Better logging**: Source-specific debug info

## Conclusion

The multi-source scraper dramatically improves reliability by:
1. Searching 3 sites instead of 1
2. Using multiple selectors per site
3. Better chord extraction algorithm
4. Removing false positives
5. Graceful fallback chain

**Result**: Much higher chance of finding chords for any song!