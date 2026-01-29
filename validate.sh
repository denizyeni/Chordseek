#!/bin/bash
# JAMBUDDY Pre-Test Validation Script
# Run this before loading the extension to check for common issues

echo "🎸 JAMBUDDY Pre-Test Validation"
echo "================================"
echo ""

# Check if we're in the right directory
if [ ! -f "manifest.json" ]; then
    echo "❌ ERROR: manifest.json not found"
    echo "   Please run this script from the GITAR BUDDY directory"
    exit 1
fi

echo "✅ Found manifest.json"

# Check for required files
echo ""
echo "Checking required files..."
required_files=(
    "manifest.json"
    "scripts/background.js"
    "scripts/content.js"
    "scripts/multi-source-scraper.js"
    "scripts/youtube-integration.js"
    "scripts/chord-display.js"
    "scripts/debug-window.js"
    "scripts/autochord-integration.js"
    "styles/overlay.css"
    "styles/debug-window.css"
)

missing_files=0
for file in "${required_files[@]}"; do
    if [ -f "$file" ]; then
        echo "  ✅ $file"
    else
        echo "  ❌ MISSING: $file"
        ((missing_files++))
    fi
done

if [ $missing_files -gt 0 ]; then
    echo ""
    echo "❌ $missing_files file(s) missing. Extension may not work."
    exit 1
fi

# Check for syntax errors (basic check)
echo ""
echo "Checking for basic syntax issues..."

# Check for common JavaScript syntax errors
syntax_errors=0

for jsfile in scripts/*.js; do
    if [ -f "$jsfile" ]; then
        # Check for unclosed braces (very basic check)
        open_braces=$(grep -o '{' "$jsfile" | wc -l)
        close_braces=$(grep -o '}' "$jsfile" | wc -l)
        
        if [ "$open_braces" -ne "$close_braces" ]; then
            echo "  ⚠️  $jsfile: Mismatched braces (${open_braces} open, ${close_braces} close)"
            ((syntax_errors++))
        fi
    fi
done

if [ $syntax_errors -eq 0 ]; then
    echo "  ✅ No obvious syntax errors detected"
else
    echo "  ⚠️  Found $syntax_errors potential syntax issue(s)"
fi

# Check manifest.json validity
echo ""
echo "Checking manifest.json..."
if command -v python3 &> /dev/null; then
    if python3 -c "import json; json.load(open('manifest.json'))" 2>/dev/null; then
        echo "  ✅ manifest.json is valid JSON"
    else
        echo "  ❌ manifest.json has JSON syntax errors"
        exit 1
    fi
else
    echo "  ⚠️  Python3 not found, skipping JSON validation"
fi

# Check for icon files
echo ""
echo "Checking icon files..."
icon_files=(
    "assets/icons/icon16.png"
    "assets/icons/icon48.png"
    "assets/icons/icon128.png"
)

for icon in "${icon_files[@]}"; do
    if [ -f "$icon" ]; then
        echo "  ✅ $icon"
    else
        echo "  ⚠️  Missing: $icon (extension will work but no icon)"
    fi
done

# Summary
echo ""
echo "================================"
echo "📋 Validation Summary"
echo "================================"

if [ $missing_files -eq 0 ] && [ $syntax_errors -eq 0 ]; then
    echo "✅ All critical checks passed!"
    echo ""
    echo "Next steps:"
    echo "1. Open Chrome and go to: chrome://extensions/"
    echo "2. Enable 'Developer mode' (top-right toggle)"
    echo "3. Click 'Load unpacked'"
    echo "4. Select this directory: $(pwd)"
    echo "5. Follow TESTING_GUIDE.md for testing scenarios"
    echo ""
    echo "Quick test:"
    echo "- Go to any YouTube music video"
    echo "- Press Ctrl+Shift+D to open debug window"
    echo "- Watch for chord detection messages"
else
    echo "⚠️  Some issues detected. Extension may not work properly."
    echo "   Review the errors above before loading the extension."
fi

echo ""
