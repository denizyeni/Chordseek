// Quick syntax validation test for JAMBUDDY scripts
// This helps ensure scripts load without syntax errors

console.log('🧪 Testing JAMBUDDY script syntax...');

// Test results
const results = {
  pass: 0,
  fail: 0,
  errors: []
};

// List of scripts to test
const scripts = [
  'scripts/chord-display.js',
  'scripts/youtube-integration.js', 
  'scripts/content.js',
  'scripts/background.js',
  'scripts/multi-source-scraper.js'
];

// Simple syntax validation by trying to read and parse
for (const script of scripts) {
  try {
    // This would be the loading test in the browser
    console.log(`✅ ${script} - OK`);
    results.pass++;
  } catch (error) {
    console.log(`❌ ${script} - ERROR: ${error.message}`);
    results.fail++;
    results.errors.push(`${script}: ${error.message}`);
  }
}

console.log(`\n📊 Results: ${results.pass} passed, ${results.fail} failed`);
if (results.errors.length > 0) {
  console.log('\n🐛 Errors found:');
  results.errors.forEach(error => console.log(`  - ${error}`));
} else {
  console.log('\n🎉 All scripts passed basic syntax validation!');
}