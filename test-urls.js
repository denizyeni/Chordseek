// Quick test to verify Ultimate Guitar URL patterns
// Run this in the Chrome DevTools console on any page

async function testUGUrls() {
  const testSongs = [
    { artist: 'Radiohead', title: 'Creep' },
    { artist: 'Oasis', title: 'Wonderwall' },
    { artist: 'The Beatles', title: 'Let It Be' }
  ];
  
  console.log('🎸 Testing Ultimate Guitar URL Patterns\n');
  
  for (const song of testSongs) {
    const artistSlug = song.artist.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const titleSlug = song.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    
    const urls = [
      `https://tabs.ultimate-guitar.com/tab/${artistSlug}/${titleSlug}-chords-1`,
      `https://tabs.ultimate-guitar.com/tab/${artistSlug}/${titleSlug}-chords`,
      `https://www.ultimate-guitar.com/tab/${artistSlug}/${titleSlug}_chords`
    ];
    
    console.log(`\n📝 ${song.artist} - ${song.title}`);
    console.log(`   Slugs: ${artistSlug}/${titleSlug}`);
    
    for (const url of urls) {
      try {
        const response = await fetch(url, { method: 'HEAD' });
        if (response.ok) {
          console.log(`   ✅ FOUND: ${url}`);
          break;
        } else {
          console.log(`   ❌ ${response.status}: ${url}`);
        }
      } catch (error) {
        console.log(`   ❌ ERROR: ${url}`);
      }
    }
  }
  
  console.log('\n✨ Test complete!');
}

// Run test
testUGUrls();
