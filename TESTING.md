# JAMBUDDY Testing Guide

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `GITAR BUDDY` folder
5. The extension should load successfully with the orange guitar icon

## Testing the Extension

### Basic Functionality Test

1. **Go to YouTube**: Navigate to any music video (e.g., search for "Hotel California Eagles")
2. **Play the video**: The JAMBUDDY overlay should appear in the bottom-right corner
3. **Debug Console**: Press `Ctrl+Shift+D` to open the debug window

### Debug Console Features

The debug console shows:
- **Song Information**: Video title, artist, duration, video ID
- **Ultimate Guitar Match**: Best matching tab URL and details
- **Chord Progression**: List of detected chords with timing
- **Console Logs**: Real-time scraping and processing logs

### What to Expect

1. **Automatic Detection**: When a video loads, JAMBUDDY will:
   - Extract the song title and artist
   - Search Ultimate Guitar for matching tabs
   - Display the best match in the debug console
   - Show the matched tab URL (click to open)

2. **Chord Display**: The overlay will show:
   - Current chord name
   - Chord diagram placeholder
   - Progress indicator

3. **Scraper Behavior**:
   - Searches Ultimate Guitar with artist + title
   - Ranks results by match score and rating
   - Fetches the best matching tab content
   - Extracts chord progression with estimated timing

## Known Limitations

### CORS Issues
Ultimate Guitar may block direct requests from the extension due to CORS policies. If scraping fails:
- Check the debug console logs
- You'll see the matched tab URL - you can open it manually
- The extension falls back to mock chord data

### Timing Accuracy
- Chord timing is currently estimated (4 seconds per chord)
- Future updates will improve synchronization
- Manual adjustment may be needed for accurate playback

### Tab Quality
- Depends on Ultimate Guitar tab quality
- Prefers "chords" and "official" tabs
- Filters results by rating

## Troubleshooting

### Extension Not Loading
- Check console for errors: Right-click extension icon → Inspect popup
- Verify all files are present
- Reload the extension

### No Chords Appearing
- Check if the video is a music video (not a vlog, etc.)
- Open debug console (Ctrl+Shift+D) to see logs
- Check browser console (F12) for JavaScript errors

### Scraping Fails
- CORS errors are normal - Ultimate Guitar blocks cross-origin requests
- The extension shows the tab URL for manual access
- Future versions may use a proxy or different approach

## Debug Console Shortcuts

- `Ctrl+Shift+D`: Toggle debug window
- Drag the header to reposition
- Click 🗑️ to clear logs
- Click ➖ to minimize
- Click ✖️ to close

## Testing Different Songs

Try these test cases:
1. **Popular songs**: "Wonderwall Oasis", "Hotel California Eagles"
2. **Less common songs**: May have fewer or no tabs
3. **Non-music videos**: Should not trigger chord display

## Development Notes

### Mock Data Mode
If scraping fails, the extension uses mock chord data:
- C → Am → F → G progression
- 4 seconds per chord
- Useful for testing UI without scraping

### Future Improvements
- Implement proxy for CORS bypass
- Add audio analysis for timing
- Improve chord extraction algorithm
- Add more chord diagram support

## Reporting Issues

When reporting issues, include:
1. Song/video that caused the issue
2. Debug console logs
3. Browser console errors
4. Steps to reproduce