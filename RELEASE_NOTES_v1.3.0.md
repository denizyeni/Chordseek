# 🎸 JAMBUDDY v1.3.0 - Release Notes

## Major Update: Local Library Bundling

All three audio engines now work **completely offline** with zero external dependencies!

---

## ✨ New Features

### **Three Fully Functional Engines**

#### ⚡ **Custom Engine** (Default)
- Lightweight & fast
- 24 chords (major/minor)
- Zero dependencies
- Perfect for quick detection

#### 🎵 **Meyda Engine**
- Advanced audio features
- 50+ chords
- Balanced performance
- Good for complex music

#### 🔬 **Essentia.js Engine**
- Maximum accuracy
- 100+ chords
- HPCP-based detection
- Best for professional use

---

## 🚀 How to Use

### **1. Install/Reload**
```
chrome://extensions → JAMBUDDY → Reload 🔄
```

### **2. Open YouTube**
Navigate to any music video

### **3. See Chords**
Chord overlay appears automatically

### **4. Switch Engines**
- Click extension icon
- Select your preferred engine
- Click "Apply Engine"

### **5. Keyboard Shortcuts**
- `Ctrl+Shift+H` - Toggle overlay
- `Ctrl+Shift+D` - Toggle debug window

---

## 📦 What's Bundled

### **Libraries (2.5MB total)**
- Meyda v5.6.0 (16KB)
- Essentia.js v0.1.3 (2.5MB including WASM)

### **Location**
```
libs/
├── meyda.min.js
├── essentia.js-core.js
├── essentia-wasm.web.js
└── essentia-wasm.web.wasm
```

---

## ✅ Benefits

- ✅ **Works offline** - No internet needed after install
- ✅ **Privacy** - No external requests
- ✅ **Reliability** - No CDN downtime
- ✅ **Security** - No CSP violations
- ✅ **Speed** - Local files load faster
- ✅ **Universal** - Works behind firewalls

---

## 🐛 Bug Fixes (from v1.2.2)

- Fixed multiple overlay instances
- Fixed engine initialization errors
- Fixed engine switching persistence
- Fixed debug window accuracy
- Removed CSP violations

---

## 📊 Version History

| Version | Changes |
|---------|---------|
| **1.3.0** | ✨ Bundled Meyda & Essentia locally |
| **1.2.2** | 🐛 Critical bug fixes (overlay, engines) |
| **1.2.1** | 🔧 Changed default to Custom engine |
| **1.2.0** | ✨ Added engine switcher UI |
| **1.1.0** | 🐛 Fixed invisible chord text |
| **1.0.0** | 🎉 Initial release |

---

## 🎯 System Requirements

- Chrome/Edge browser (Manifest V3 support)
- ~3MB disk space
- No internet connection required

---

## 🔍 Troubleshooting

### Engine won't load?
1. Reload extension completely
2. Check console for errors (F12)
3. Verify `libs/` folder exists with all files

### Still seeing CDN errors?
1. Clear browser cache
2. Remove and reinstall extension
3. Check manifest version is 1.3.0

### Chords not appearing?
1. Make sure video is playing
2. Try switching engines
3. Check debug window (Ctrl+Shift+D)

---

## 📚 Documentation

- **LOCAL_BUNDLING_v1.3.0.md** - Technical details
- **QUICK_TEST_v1.3.0.md** - Testing guide
- **COMPLETE_SUMMARY_v1.3.0.md** - Full summary

---

## 🎉 Ready!

**Your extension now has:**
- Three working engines
- Complete offline support
- Zero external dependencies
- Professional chord detection

**Reload and enjoy!** 🎸
