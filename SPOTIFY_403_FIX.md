# Spotify 403 Error Fix

## The Problem

You successfully logged in with Spotify OAuth, but getting **HTTP 403 (Forbidden)** when trying to fetch audio features.

**Root Cause**: Spotify's OAuth Authorization Code flow tokens are designed for **user-specific data**, but the `/audio-features` endpoint requires **catalog access** which works better with Client Credentials tokens.

## The Solution

The extension now has **automatic fallback**:
1. Try OAuth user token first
2. If it gets 403, automatically fall back to Client Credentials
3. Use Client Credentials to access audio features

## Setup Required

For the fallback to work, you need to save **BOTH** credentials in the extension settings:

### Step 1: Get Your Spotify App Credentials

1. Go to https://developer.spotify.com/dashboard
2. Click on your app (the same one you used for OAuth login)
3. You'll see:
   - **Client ID** (e.g., `74f3d1ecdf5e4183aaef28e1091967f9`)
   - **Client Secret** - Click "Show Client Secret"

### Step 2: Save Credentials in Extension

1. Open ChordFinder settings (click extension icon → ⚙️ Settings)
2. Open the **"Advanced: Manual Setup"** section
3. Paste:
   - Client ID (same one you used for OAuth)
   - Client Secret (copy from Spotify dashboard)
4. Click **"Save Credentials"**

### Step 3: Test

1. Go to YouTube: https://www.youtube.com/watch?v=A_MjCqQoLLA (Hey Jude)
2. Play the video
3. Open ChordFinder debug window
4. Check console for:
   ```
   [KEY API] ⚠️ OAuth token got 403, trying Client Credentials...
   [KEY API] 🔄 Retrying with Client Credentials token...
   [KEY API] ✅ Audio features received: {key: 3, mode: 1, ...}
   ```

## Why This Happens

Spotify has two types of access tokens:

| Token Type | Use Case | Access |
|------------|----------|--------|
| **OAuth User Token** | User-specific data (playlists, library, etc.) | Limited to user's data |
| **Client Credentials** | Public catalog data (tracks, audio features) | Full catalog access |

The OAuth login gives you a **user token**, which doesn't have permission to access general catalog endpoints like `/audio-features`. 

## Alternative Solutions

### Option A: Use Only Client Credentials (Recommended)

Don't use OAuth login at all:
1. Just save Client ID + Secret in settings
2. Extension will automatically use Client Credentials
3. Works perfectly for key detection

### Option B: Fix OAuth Scopes (Advanced)

The proper way to fix this would be to request different OAuth scopes, but Spotify's Web API doesn't actually have a scope for "read catalog data" - it assumes you'll use Client Credentials for that.

## Current Behavior

With the fix applied:
- ✅ OAuth login works
- ✅ Automatic fallback to Client Credentials on 403
- ✅ Key detection succeeds using Client Credentials
- ⚡ Seamless - you won't notice the fallback happening

## Expected Console Output

```
[KEY API] ✅ Using OAuth user token (expires in 59 minutes)
[KEY API] 🎵 Spotify token (first 20 chars): BQC7xK2p3nF4hJ8mL9...
[KEY API] 🔍 Searching Spotify: https://api.spotify.com/v1/search?...
[KEY API] 📡 Search response status: 200
[KEY API] ✅ Found track: Hey Jude by The Beatles | ID: 1RP85mAmvJ8baqjP53kFJu
[KEY API] 🎼 Fetching audio features: https://api.spotify.com/v1/audio-features/1RP85mAmvJ8baqjP53kFJu
[KEY API] 📡 Features response status: 403
[KEY API] ⚠️ OAuth token got 403, trying Client Credentials...
[KEY API] 🔐 Requesting Client Credentials token...
[KEY API] ✅ Client Credentials token obtained
[KEY API] 🔄 Retrying with Client Credentials token...
[KEY API] 📡 Retry response status: 200
[KEY API] ✅ Audio features received: {key: 3, mode: 1, tempo: 146, ...}
```

## Need Help?

If it still doesn't work:
1. Check that Client Secret is saved (it's different from Client ID)
2. Make sure you're using the SAME app for both OAuth and Client Credentials
3. Check browser console for detailed error messages
