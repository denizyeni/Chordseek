document.addEventListener('DOMContentLoaded', () => {
  const clientIdInput = document.getElementById('clientId');
  const clientSecretInput = document.getElementById('clientSecret');
  const saveBtn = document.getElementById('saveBtn');
  const statusDiv = document.getElementById('status');
  const spotifyLoginBtn = document.getElementById('spotifyLoginBtn');
  const loginStatusDiv = document.getElementById('loginStatus');
  const redirectUriElement = document.getElementById('redirectUri');
  const copyRedirectUriBtn = document.getElementById('copyRedirectUri');

  // Set the redirect URI with actual extension ID
  const extensionId = chrome.runtime.id;
  const redirectUri = `https://${extensionId}.chromiumapp.org/`;
  if (redirectUriElement) {
    redirectUriElement.textContent = redirectUri;
  }

  // Copy redirect URI to clipboard
  copyRedirectUriBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(redirectUri);
      copyRedirectUriBtn.textContent = '✅ Copied!';
      setTimeout(() => {
        copyRedirectUriBtn.textContent = '📋 Copy';
      }, 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  });

  // PKCE helper functions for OAuth
  function generateCodeVerifier() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return base64URLEncode(array);
  }

  async function generateCodeChallenge(verifier) {
    const encoder = new TextEncoder();
    const data = encoder.encode(verifier);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return base64URLEncode(new Uint8Array(hash));
  }

  function base64URLEncode(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  // Spotify OAuth Login (User-Friendly Method with PKCE)
  spotifyLoginBtn?.addEventListener('click', async () => {
    try {
      showLoginStatus('🔄 Checking configuration...', 'success');
      
      // Get Client ID from storage (user must have saved it first)
      const result = await chrome.storage.sync.get(['spotifyClientId']);
      
      if (!result.spotifyClientId) {
        showLoginStatus('❌ Please save your Client ID in the Advanced section first, then try again', 'error');
        // Scroll to advanced section
        document.querySelector('details')?.setAttribute('open', '');
        return;
      }

      const clientId = result.spotifyClientId;
      
      // Generate PKCE code verifier and challenge
      const codeVerifier = generateCodeVerifier();
      const codeChallenge = await generateCodeChallenge(codeVerifier);
      
      // Store code verifier for later use
      sessionStorage.setItem('spotify_code_verifier', codeVerifier);
      
      // Build auth URL with PKCE
      const authUrl = new URL('https://accounts.spotify.com/authorize');
      authUrl.searchParams.append('client_id', clientId);
      authUrl.searchParams.append('response_type', 'code');
      authUrl.searchParams.append('redirect_uri', redirectUri);
      authUrl.searchParams.append('code_challenge_method', 'S256');
      authUrl.searchParams.append('code_challenge', codeChallenge);
      authUrl.searchParams.append('scope', 'user-read-private user-read-email');

      showLoginStatus('🔄 Opening Spotify login window...', 'success');
      console.log('[OAUTH] Authorization URL:', authUrl.toString());
      console.log('[OAUTH] Redirect URI:', redirectUri);
      console.log('[OAUTH] Code verifier:', codeVerifier.substring(0, 10) + '...');

      // Use Chrome Identity API for OAuth
      chrome.identity.launchWebAuthFlow(
        {
          url: authUrl.toString(),
          interactive: true
        },
        async (responseUrl) => {
          console.log('[OAUTH] Response URL:', responseUrl);
          console.log('[OAUTH] Last error:', chrome.runtime.lastError);
          
          if (chrome.runtime.lastError) {
            const errorMsg = chrome.runtime.lastError.message;
            
            // Check if it's a redirect URI mismatch error
            if (errorMsg.includes('redirect_uri') || errorMsg.includes('Authorization page')) {
              showLoginStatus(
                `❌ Redirect URI not configured in Spotify app. ` +
                `Please add "${redirectUri}" to your Spotify app's Redirect URIs and try again.`,
                'error'
              );
              console.error('[OAUTH] Redirect URI mismatch. Expected:', redirectUri);
            } else {
              showLoginStatus(`❌ Login failed: ${errorMsg}`, 'error');
            }
            return;
          }

          if (!responseUrl) {
            showLoginStatus('❌ No response URL received from Spotify', 'error');
            return;
          }

          try {
            // Extract authorization code from redirect URL
            const url = new URL(responseUrl);
            const code = url.searchParams.get('code');
            const error = url.searchParams.get('error');

            if (error) {
              throw new Error(`Spotify error: ${error}`);
            }

            if (!code) {
              throw new Error('No authorization code in response');
            }

            console.log('[OAUTH] Authorization code received:', code.substring(0, 10) + '...');

            // Exchange code for access token
            showLoginStatus('🔄 Exchanging code for token...', 'success');
            
            const storedVerifier = sessionStorage.getItem('spotify_code_verifier');
            
            const tokenResponse = await fetch('https://accounts.spotify.com/api/token', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
              },
              body: new URLSearchParams({
                grant_type: 'authorization_code',
                code: code,
                redirect_uri: redirectUri,
                client_id: clientId,
                code_verifier: storedVerifier
              })
            });

            console.log('[OAUTH] Token response status:', tokenResponse.status);

            if (!tokenResponse.ok) {
              const errorData = await tokenResponse.json();
              console.error('[OAUTH] Token error:', errorData);
              throw new Error(errorData.error_description || errorData.error || 'Token exchange failed');
            }

            const tokenData = await tokenResponse.json();
            console.log('[OAUTH] Token received, expires in:', tokenData.expires_in, 'seconds');

            if (!tokenData.access_token) {
              console.error('[OAUTH] No access_token in response. Response:', tokenData);
              throw new Error('No access token in response');
            }

            // Save token and expiry
            const expiryTime = Date.now() + (tokenData.expires_in * 1000);
            await chrome.storage.sync.set({
              spotifyUserToken: tokenData.access_token,
              spotifyRefreshToken: tokenData.refresh_token || null,
              spotifyUserTokenExpiry: expiryTime,
              spotifyAuthMethod: 'oauth'
            });

            // Clear verifier
            sessionStorage.removeItem('spotify_code_verifier');

            showLoginStatus('✅ Successfully logged in to Spotify! Key detection enabled.', 'success');
            console.log('[OAUTH] Spotify OAuth login successful');
            
          } catch (error) {
            console.error('[OAUTH] Token exchange error:', error);
            showLoginStatus(`❌ Failed to get access token: ${error.message}`, 'error');
          }
        }
      );
    } catch (error) {
      showLoginStatus(`❌ Login error: ${error.message}`, 'error');
      console.error('[OAUTH] Spotify login failed:', error);
    }
  });

  // Load saved credentials on page load
  chrome.storage.sync.get(['spotifyClientId', 'spotifyClientSecret', 'spotifyAuthMethod'], (result) => {
    if (result.spotifyClientId) {
      clientIdInput.value = result.spotifyClientId;
    }
    if (result.spotifyClientSecret) {
      clientSecretInput.value = result.spotifyClientSecret;
    }
    
    // Show status if credentials exist
    if (result.spotifyAuthMethod === 'oauth') {
      showLoginStatus('✅ Logged in with Spotify OAuth', 'success');
    } else if (result.spotifyClientId && result.spotifyClientSecret) {
      showStatus('✅ Spotify credentials configured (Client Credentials)', 'success');
    }
  });

  // Save credentials when button clicked (Manual Method)
  saveBtn.addEventListener('click', async () => {
    const clientId = clientIdInput.value.trim();
    const clientSecret = clientSecretInput.value.trim();

    // Validation
    if (!clientId || !clientSecret) {
      showStatus('❌ Please enter both Client ID and Client Secret', 'error');
      return;
    }

    // Basic format validation
    if (clientId.length < 20) {
      showStatus('❌ Client ID seems too short. Please check and try again.', 'error');
      return;
    }

    if (clientSecret.length < 20) {
      showStatus('❌ Client Secret seems too short. Please check and try again.', 'error');
      return;
    }

    // Test credentials by attempting to get a token
    showStatus('🔄 Testing credentials...', 'success');
    
    try {
      const authString = btoa(`${clientId}:${clientSecret}`);
      
      const response = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${authString}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error_description || 'Invalid credentials');
      }

      const data = await response.json();
      
      // Credentials are valid, save them
      chrome.storage.sync.set({
        spotifyClientId: clientId,
        spotifyClientSecret: clientSecret,
        spotifyAuthMethod: 'client_credentials'
      }, () => {
        showStatus('✅ Credentials saved and verified! Spotify key detection is now enabled.', 'success');
        console.log('[OPTIONS] Spotify credentials saved successfully');
      });

    } catch (error) {
      showStatus(`❌ Failed to verify credentials: ${error.message}`, 'error');
      console.error('[OPTIONS] Credential verification failed:', error);
    }
  });

  // Show status message for manual credentials
  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.style.display = 'block';
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
      setTimeout(() => {
        statusDiv.style.display = 'none';
      }, 5000);
    }
  }

  // Show status message for OAuth login
  function showLoginStatus(message, type) {
    loginStatusDiv.textContent = message;
    loginStatusDiv.className = `status ${type}`;
    loginStatusDiv.style.display = 'block';
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
      setTimeout(() => {
        loginStatusDiv.style.display = 'none';
      }, 5000);
    }
  }

  // Enter key to save
  clientSecretInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      saveBtn.click();
    }
  });
});
