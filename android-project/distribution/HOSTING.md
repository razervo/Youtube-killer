# Free Non-GitHub Distribution & Release Signing Guide

## 1. Generate Your Permanent Release Keystore (One Time)
Run this locally on your computer and store a secure backup (never commit `.jks` files to git):

```bash
keytool -genkeypair -v \
  -keystore tubebify-release.jks \
  -alias tubebify \
  -keyalg RSA -keysize 4096 -validity 10000
```

Encode the keystore to Base64 for GitHub Secrets:
- macOS: `base64 -i tubebify-release.jks | pbcopy`
- Linux: `base64 -w 0 tubebify-release.jks`
- Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("tubebify-release.jks"))`

## 2. Configure GitHub Repository Secrets & Variables
**Secrets** (Settings → Secrets and variables → Actions → Secrets):
- `RELEASE_KEYSTORE_BASE64` — Base64 output from step 1
- `RELEASE_STORE_PASSWORD` — Keystore password
- `RELEASE_KEY_ALIAS` — `tubebify` (or your alias)
- `RELEASE_KEY_PASSWORD` — Key password

**Optional Variables** (Settings → Secrets and variables → Actions → Variables):
- `APP_ID` — Defaults to `app.tubebify.media`
- `DISTRIBUTION_BASE_URL` — e.g. `https://tubebify.pages.dev`
- `UPDATE_MANIFEST_URL` — e.g. `https://tubebify.pages.dev/update.json`

## 3. Publish a Signed Release Bundle
Push a tag (`git tag v1.0.0 && git push origin v1.0.0`) or run the workflow manually in GitHub Actions. Download the `Tubebify-v1.0.0-release-portal` artifact containing:
- `index.html` (obsidian & champagne gold download portal)
- `update.json` (version metadata, ABI URLs, byte sizes, SHA-256 checksums)
- `SHA256SUMS.txt`
- `apks/Tubebify-v1.0.0-*.apk` (`arm64-v8a`, `armeabi-v7a`, `x86`, `x86_64`, `universal`)

## 4. Host Freely Without Google Play or GitHub
Upload the contents of the `release-portal` folder to any free static HTTPS host:
- **Cloudflare Pages** (recommended — free unlimited bandwidth)
- **Netlify Drop** (drag-and-drop folder upload)
- **Your own web server / object storage** behind HTTPS

Users install once from your URL and check for future signed updates directly inside **Tubebify → Settings → Check for App Updates**.
