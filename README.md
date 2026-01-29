# JAMBUDDY - Real-Time Guitar Chord Detection

**Version:** 1.2.0  
**Status:** ✅ Fully Functional  
**Chrome Extension** for YouTube videos

---

## 🎸 What is JAMBUDDY?

JAMBUDDY displays **real-time guitar chords** overlaid on YouTube music videos using advanced audio analysis. No more pausing to look up chords - see them live as the song plays!

---

## ✨ Features

### Multi-Engine Audio Analysis
Choose from 3 different chord detection engines:
- ⚡ **Custom** - Fast & lightweight (5KB, 24 chords)
- 🎵 **Meyda** - Balanced performance (45KB, 50+ chords)
- 🔬 **Essentia.js** - Professional accuracy (2MB, 100+ chords) ⭐ Default

### Real-Time Display
- Confidence-based color gradient (red → yellow → green)
- Large, bold chord names with glow effects
- Progress bar with confidence percentage
- Modern glass morphism design

### User Controls
- **Ctrl+Shift+H** - Toggle overlay visibility
- **Ctrl+Shift+D** - Open debug window
- Settings persist across sessions
- Engine switching without reload

---

## 🚀 Quick Start

### Installation
1. Download or clone this repository
2. Open Chrome: `chrome://extensions/`
3. Enable "Developer mode" (top-right)
4. Click "Load unpacked"
5. Select the `GITAR BUDDY` folder
6. Done! 🎉

### Usage
1. Open any YouTube music video
2. Press play ▶️
3. Chords appear in bottom-right corner
4. Click extension icon to change settings

---

## 📊 Engine Comparison

| Engine | Load Time | Accuracy | Chords | Best For |
|--------|-----------|----------|--------|----------|
| Custom | <100ms | ⭐⭐ | 24 | Fast jamming |
| Meyda | ~500ms | ⭐⭐⭐⭐ | 50+ | Balanced |
| Essentia.js | ~2s | ⭐⭐⭐⭐⭐ | 100+ | Learning |

---

## 📚 Documentation

### Main Documentation
👉 **[COMPLETE_DEVELOPMENT_LOG.md](./COMPLETE_DEVELOPMENT_LOG.md)** - Everything you need to know

### Version-Specific
- [Release Notes v1.2.0](./RELEASE_NOTES_v1.2.0.md) - Latest changes
- [Release Notes v1.1.0](./RELEASE_NOTES_v1.1.0.md) - Previous version

### Guides
- [Testing Guide](./TESTING_GUIDE.md) - How to test the extension
- [Quick Start](./QUICK_START.md) - Fast setup guide

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| **Ctrl+Shift+H** | Toggle overlay visibility |
| **Ctrl+Shift+D** | Open debug window |
| **Ctrl+Shift+L** | DevLogger summary |
| **Ctrl+Shift+X** | Download logs |

---

## 🐛 Troubleshooting

### Chords Not Showing
1. Make sure video is playing (not paused)
2. Check if overlay is hidden (press Ctrl+Shift+H)
3. Open debug window to see engine status
4. Try switching to Custom engine (faster)

### Low Accuracy
1. Switch to Essentia.js engine (best accuracy)
2. Ensure good audio quality video
3. Check confidence threshold (default 40%)

---

## 📝 Version History

- **v1.2.0** (Oct 2, 2025) - Multi-engine support, display bug fix ⭐ Current
- **v1.1.0** - UI modernization, keyboard shortcuts
- **v1.0.0** - Initial real-time detection

---

## 🙏 Acknowledgments

- **Essentia.js** - MTG UPF Barcelona
- **Meyda** - Audio feature library
- **Web Audio API** - Browser audio processing

---

**Made with ❤️ and 🎸**

*For complete development history, bug fixes, and technical details, see [COMPLETE_DEVELOPMENT_LOG.md](./COMPLETE_DEVELOPMENT_LOG.md)*
