# ChordFinder - Spotify OAuth Setup Guide

**Issue:** "Authorization page could not be loaded" error when logging in

**Cause:** The Redirect URI is not configured in your Spotify app settings.

---

## 🔧 Quick Fix (5 minutes)

### Step 1: Find Your Extension ID

1. Go to `chrome://extensions/`
2. Find **ChordFinder**
3. Look under the extension name - you'll see an ID like: `mhcclkcijbhkjombpnopicidpikhodah`
4. **Copy this ID**

### Step 2: Configure Spotify App

1. Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Click on your ChordFinder app
3. Click **"Settings"** (or "Edit Settings")
4. Find **"Redirect URIs"** section
5. Click **"Add"** or **"Edit"**
6. Enter this EXACT URL (replace `YOUR_EXTENSION_ID` with the ID from Step 1):
   ```
   https://YOUR_EXTENSION_ID.chromiumapp.org/
   ```
   
   **Example:**
   ```
   https://mhcclkcijbhkjombpnopicidpikhodah.chromiumapp.org/
   ```

7. Click **"Save"**

### Step 3: Configure ChordFinder

1. Right-click ChordFinder icon → **Options**
2. In **"Advanced: Manual Credentials Entry"** section:
   - Paste your **Client ID** (from Spotify dashboard)
   - Click **"💾 Save Credentials"**
3. Now click **"🎵 Login with Spotify"**
4. Spotify login popup should open ✅
5. Login and authorize
6. Done! ✅

---

## 📋 Complete Redirect URI Format

The redirect URI MUST be in this exact format:

```
https://<EXTENSION_ID>.chromiumapp.org/
```

**Important:**
- ✅ Use `https://` (not `http://`)
- ✅ Use `.chromiumapp.org/` (not `.com` or anything else)
- ✅ Include the trailing slash `/`
- ✅ Replace `<EXTENSION_ID>` with your actual extension ID

---

## 🧪 Testing

**After setting redirect URI:**

1. Open ChordFinder options page
2. The redirect URI should be auto-filled at the top
3. Click the **📋 Copy** button to copy it
4. Verify it matches what you entered in Spotify
5. Click **"🎵 Login with Spotify"**
6. **Expected:** Spotify login page opens in popup
7. Login and authorize
8. **Expected:** Popup closes, success message shows

---

## ❌ Common Errors

### Error: "Authorization page could not be loaded"

**Cause:** Redirect URI not added to Spotify app

**Fix:** 
1. Check Spotify app settings
2. Verify redirect URI is added EXACTLY as shown
3. Make sure there are no typos
4. Click "Save" in Spotify dashboard

### Error: "Please save Client ID first"

**Cause:** Client ID not saved in ChordFinder

**Fix:**
1. Expand "Advanced: Manual Credentials Entry"
2. Paste your Client ID
3. Click "💾 Save Credentials"
4. Wait for success message
5. Try "🎵 Login with Spotify" again

### Error: Popup closes immediately

**Cause:** Invalid Client ID

**Fix:**
1. Go to Spotify dashboard
2. Copy Client ID again (make sure it's correct)
3. Paste in ChordFinder options
4. Save and retry

---

## 🎯 Alternative: Manual Credentials (No OAuth)

If OAuth is too complicated, you can use manual credentials instead:

### Steps:

1. Go to Spotify dashboard
2. Copy **Client ID** AND **Client Secret**
3. In ChordFinder options, expand "Advanced"
4. Paste **both** credentials
5. Click **"💾 Save Credentials"**
6. Done! (No OAuth login needed)

**Note:** This method uses "Client Credentials" flow instead of OAuth. Works just as well for key detection!

---

## 🔍 Debugging

### Check Console Logs:

1. Open ChordFinder options page
2. Press **F12** to open DevTools
3. Go to **Console** tab
4. Click **"🎵 Login with Spotify"**
5. Look for these logs:
   ```
   [OPTIONS] Auth URL: https://accounts.spotify.com/authorize?...
   [OPTIONS] Redirect URI: https://XXXXX.chromiumapp.org/
   [OPTIONS] Response URL: (should show after login)
   ```

6. If you see **"Redirect URI mismatch"** - double-check Spotify settings

### Verify Extension ID:

The extension ID in the options page should match your actual extension ID:

1. Options page shows: `https://mhcclkcijbhkjombpnopicidpikhodah.chromiumapp.org/`
2. Check `chrome://extensions/` - ID should be: `mhcclkcijbhkjombpnopicidpikhodah`
3. If they don't match, reload the extension

---

## ✅ Success Checklist

Before clicking "Login with Spotify", verify:

- [ ] Spotify app created at developer.spotify.com/dashboard
- [ ] Redirect URI added to Spotify app settings (format: `https://XXXXX.chromiumapp.org/`)
- [ ] Redirect URI in Spotify matches redirect URI shown in ChordFinder options
- [ ] Client ID copied from Spotify dashboard
- [ ] Client ID saved in ChordFinder options (success message shown)
- [ ] Extension ID in redirect URI matches actual extension ID

If all checked ✅, OAuth login should work!

---

## 🎵 What Happens After Login

1. **Popup opens** - Spotify authorization page
2. **You login** - Enter Spotify credentials
3. **You authorize** - Allow ChordFinder to access your account
4. **Popup closes** - Automatically after authorization
5. **Token saved** - Access token stored in Chrome storage
6. **Success message** - "✅ Successfully logged in to Spotify!"
7. **Ready to use** - Go to YouTube and play "Hey Jude"
8. **Key detected** - Debug window shows "🎹 F major (95% via 🎵 Spotify)"

---

## 📞 Still Need Help?

If you're still getting errors:

1. **Try Manual Credentials** - Simpler, no OAuth needed
2. **Check Console** - Look for error messages (F12 → Console)
3. **Verify IDs Match** - Extension ID in URI must match actual extension ID
4. **Clear Storage** - Remove old credentials and try fresh setup
5. **Reload Extension** - Disable/re-enable ChordFinder

---

**Last Updated:** October 3, 2025  
**Version:** 1.7.3  
**Error:** "Authorization page could not be loaded" - FIXED ✅
