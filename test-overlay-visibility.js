// ============================================================================
// JAMBUDDY Overlay Visibility Test Script
// ============================================================================
// Paste this entire script into Chrome DevTools Console (F12 → Console tab)
// This will help diagnose why the overlay is not visible
// ============================================================================

console.log('🔍 Starting JAMBUDDY Overlay Visibility Test...\n');

// Step 1: Check if overlay exists in DOM
console.log('Step 1: Checking if overlay exists...');
const overlay = document.getElementById('jambuddy-overlay');

if (!overlay) {
  console.error('❌ OVERLAY DOES NOT EXIST IN DOM');
  console.log('   Possible reasons:');
  console.log('   - Extension not loaded');
  console.log('   - Content script failed to execute');
  console.log('   - JavaScript error preventing creation');
  console.log('\n   Action: Check extension is enabled and reload page');
} else {
  console.log('✅ Overlay exists in DOM\n');
  
  // Step 2: Check computed styles
  console.log('Step 2: Checking computed styles...');
  const styles = window.getComputedStyle(overlay);
  
  const styleReport = {
    position: styles.position,
    zIndex: styles.zIndex,
    top: styles.top,
    bottom: styles.bottom,
    left: styles.left,
    right: styles.right,
    opacity: styles.opacity,
    display: styles.display,
    visibility: styles.visibility,
    transform: styles.transform,
    width: styles.width,
    height: styles.height
  };
  
  console.table(styleReport);
  
  // Step 3: Check bounding box
  console.log('\nStep 3: Checking element position and size...');
  const rect = overlay.getBoundingClientRect();
  
  const positionReport = {
    'Top': rect.top + 'px',
    'Left': rect.left + 'px',
    'Bottom': rect.bottom + 'px',
    'Right': rect.right + 'px',
    'Width': rect.width + 'px',
    'Height': rect.height + 'px'
  };
  
  console.table(positionReport);
  
  // Step 4: Visibility checks
  console.log('\nStep 4: Running visibility checks...');
  
  const checks = {
    'Has width/height': rect.width > 0 && rect.height > 0,
    'Opacity > 0': parseFloat(styles.opacity) > 0,
    'Display not none': styles.display !== 'none',
    'Visibility not hidden': styles.visibility !== 'hidden',
    'In viewport (top)': rect.top >= 0 && rect.top < window.innerHeight,
    'In viewport (left)': rect.left >= 0 && rect.left < window.innerWidth,
    'Z-index high': parseInt(styles.zIndex) > 1000,
    'Position fixed/absolute': ['fixed', 'absolute'].includes(styles.position)
  };
  
  console.table(checks);
  
  // Step 5: Overall assessment
  console.log('\n📊 ASSESSMENT:');
  const allChecksPass = Object.values(checks).every(v => v === true);
  
  if (allChecksPass) {
    console.log('✅ All checks PASS - Overlay SHOULD be visible');
    console.log('   If you still cannot see it:');
    console.log('   1. Check if another element is covering it');
    console.log('   2. Try different YouTube page (some layouts differ)');
    console.log('   3. Disable other extensions temporarily');
  } else {
    console.log('⚠️ Some checks FAILED - Overlay may not be visible');
    const failedChecks = Object.entries(checks)
      .filter(([_, pass]) => !pass)
      .map(([check]) => check);
    console.log('   Failed checks:', failedChecks.join(', '));
  }
  
  // Step 6: Force maximum visibility
  console.log('\n🔧 Step 6: Applying FORCE VISIBILITY fix...');
  
  overlay.style.cssText = `
    position: fixed !important;
    z-index: 2147483647 !important;
    bottom: 100px !important;
    right: 30px !important;
    background: rgba(255, 107, 53, 0.98) !important;
    color: white !important;
    border-radius: 12px !important;
    padding: 30px !important;
    border: 5px solid #00ff88 !important;
    min-width: 200px !important;
    font-family: Arial, sans-serif !important;
    box-shadow: 0 10px 50px rgba(0, 255, 136, 0.6) !important;
    display: block !important;
    visibility: visible !important;
    opacity: 1 !important;
    transform: none !important;
    pointer-events: auto !important;
  `;
  
  // Update content to be obvious
  const chordName = overlay.querySelector('.jambuddy-chord-name');
  if (chordName) {
    chordName.style.cssText = `
      font-size: 48px !important;
      font-weight: bold !important;
      text-align: center !important;
      color: white !important;
      text-shadow: 3px 3px 6px rgba(0, 0, 0, 0.8) !important;
      margin-bottom: 15px !important;
    `;
    chordName.textContent = '🎸 TEST';
  }
  
  console.log('✅ Force visibility applied!');
  console.log('   Overlay now has:');
  console.log('   - ORANGE background (very visible)');
  console.log('   - GREEN border (glowing)');
  console.log('   - Maximum z-index');
  console.log('   - Bottom-right position');
  console.log('   - Large "🎸 TEST" text');
  console.log('\n👀 LOOK AT BOTTOM-RIGHT CORNER NOW!');
  console.log('   If you STILL cannot see it, please:');
  console.log('   1. Take a screenshot');
  console.log('   2. Check browser zoom level (should be 100%)');
  console.log('   3. Try fullscreen mode (F11)');
  
  // Step 7: Final verification
  setTimeout(() => {
    console.log('\n🔍 Final verification after 2 seconds...');
    const newRect = overlay.getBoundingClientRect();
    const newStyles = window.getComputedStyle(overlay);
    
    console.log('Position:', {
      top: newRect.top,
      left: newRect.left,
      width: newRect.width,
      height: newRect.height
    });
    console.log('Opacity:', newStyles.opacity);
    console.log('Z-index:', newStyles.zIndex);
    console.log('Display:', newStyles.display);
    
    if (newRect.width > 0 && newRect.height > 0 && newStyles.opacity > 0) {
      console.log('✅ ✅ ✅ OVERLAY IS DEFINITELY VISIBLE ✅ ✅ ✅');
      console.log('🎯 Check bottom-right corner of your screen!');
    } else {
      console.error('❌ ❌ ❌ OVERLAY STILL HAS ISSUES ❌ ❌ ❌');
      console.log('Please share this entire console output for debugging');
    }
  }, 2000);
}

console.log('\n' + '='.repeat(80));
console.log('Test complete! Check results above.');
console.log('='.repeat(80));
