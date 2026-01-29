/**
 * Test script to check Chrome storage for Spotify credentials
 * Run this in the browser console on any page with the extension loaded
 */

console.log('🔍 Checking Spotify credentials in Chrome storage...\n');

chrome.storage.sync.get([
  'spotifyAuthMethod',
  'spotifyUserToken',
  'spotifyUserTokenExpiry',
  'spotifyRefreshToken',
  'spotifyClientId',
  'spotifyClientSecret'
], (result) => {
  console.log('📦 STORAGE CONTENTS:');
  console.log('='.repeat(50));
  
  console.log('Auth Method:', result.spotifyAuthMethod || '(not set)');
  console.log('');
  
  console.log('OAuth Credentials:');
  console.log('  User Token:', result.spotifyUserToken ? `${result.spotifyUserToken.substring(0, 20)}... (${result.spotifyUserToken.length} chars)` : '(not set)');
  console.log('  Token Expiry:', result.spotifyUserTokenExpiry ? new Date(result.spotifyUserTokenExpiry).toLocaleString() : '(not set)');
  console.log('  Is Expired?:', result.spotifyUserTokenExpiry ? (result.spotifyUserTokenExpiry < Date.now() ? '❌ YES' : '✅ NO') : 'N/A');
  console.log('  Refresh Token:', result.spotifyRefreshToken ? `${result.spotifyRefreshToken.substring(0, 20)}...` : '(not set)');
  console.log('');
  
  console.log('Client Credentials:');
  console.log('  Client ID:', result.spotifyClientId ? `${result.spotifyClientId.substring(0, 20)}...` : '(not set)');
  console.log('  Client Secret:', result.spotifyClientSecret ? `${result.spotifyClientSecret.substring(0, 10)}... (HIDDEN)` : '(not set)');
  console.log('');
  
  console.log('='.repeat(50));
  
  // Determine what will be used
  if (result.spotifyAuthMethod === 'oauth' && result.spotifyUserToken) {
    if (result.spotifyUserTokenExpiry > Date.now()) {
      console.log('✅ WILL USE: OAuth User Token');
    } else {
      console.log('⚠️ WILL USE: Nothing (OAuth token expired)');
    }
  } else if (result.spotifyClientId && result.spotifyClientSecret) {
    console.log('✅ WILL USE: Client Credentials Flow');
  } else {
    console.log('❌ WILL USE: Nothing (no credentials configured)');
  }
  
  console.log('\n💡 To fix:');
  if (result.spotifyAuthMethod === 'oauth' && result.spotifyUserTokenExpiry < Date.now()) {
    console.log('   - Your OAuth token expired. Re-login via extension settings.');
  } else if (!result.spotifyAuthMethod || result.spotifyAuthMethod === 'client_credentials') {
    console.log('   - Click "🎵 Login with Spotify" in extension settings.');
  }
});
