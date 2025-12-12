# 📱 FitQuest - Build Mobile App Guide

## 🚀 Build Your App (3 Methods)

### Method 1: Quick APK Build (Easiest - 10 minutes)

**For Android APK (Install on any Android phone):**

```bash
cd mobile

# Install EAS CLI globally
npm install -g eas-cli

# Login to Expo (create free account at expo.dev)
eas login

# Configure project
eas build:configure

# Build APK
eas build --platform android --profile preview

# Wait 5-10 minutes for build to complete
# Download APK from the link provided
# Install on Android phone
```

**Result:** You'll get a `.apk` file you can install on any Android device!

---

### Method 2: Local Build (No Expo Account Needed)

**For Android APK (Local build):**

```bash
cd mobile

# Install dependencies
npm install

# Generate Android project
npx expo prebuild --platform android

# Build APK locally
cd android
./gradlew assembleRelease

# APK location:
# android/app/build/outputs/apk/release/app-release.apk
```

**For iOS (Mac only):**

```bash
cd mobile

# Generate iOS project
npx expo prebuild --platform ios

# Open in Xcode
open ios/FitQuest.xcworkspace

# In Xcode:
# 1. Select "Any iOS Device"
# 2. Product → Archive
# 3. Distribute App → Ad Hoc
# 4. Export IPA
```

---

### Method 3: Expo Go (Instant Testing - No Build)

**Test immediately without building:**

```bash
cd mobile
npm start

# On your phone:
# 1. Install "Expo Go" from App Store/Play Store
# 2. Scan QR code from terminal
# 3. App runs instantly!
```

**Note:** This is for testing only, not a standalone app.

---

## 📦 Recommended: EAS Build (Method 1)

### Step-by-Step Instructions

#### 1. Install EAS CLI
```bash
npm install -g eas-cli
```

#### 2. Login to Expo
```bash
eas login
# Create account at expo.dev if you don't have one (FREE)
```

#### 3. Configure Project
```bash
cd mobile
eas build:configure
```

This creates `eas.json` (already created for you!)

#### 4. Build Android APK
```bash
eas build --platform android --profile preview
```

**What happens:**
- ✅ Code uploaded to Expo servers
- ✅ APK built in the cloud (5-10 min)
- ✅ Download link provided
- ✅ Install on any Android device

#### 5. Build iOS App (Mac required for App Store)
```bash
eas build --platform ios --profile production
```

**For iOS:**
- ✅ Builds IPA file
- ✅ Can submit to App Store
- ✅ Or distribute via TestFlight

---

## 🎯 Quick Commands Reference

### Android APK (Installable)
```bash
# Cloud build (recommended)
eas build -p android --profile preview

# Local build
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

### iOS IPA (Mac only)
```bash
# Cloud build
eas build -p ios --profile production

# Local build
npx expo prebuild -p ios
open ios/FitQuest.xcworkspace
```

### Both Platforms
```bash
eas build --platform all --profile preview
```

---

## 📱 Install on Your Phone

### Android:
1. Download APK from EAS build link
2. Open APK file on phone
3. Allow "Install from unknown sources"
4. Install app
5. Open FitQuest!

### iOS:
1. Download IPA from EAS build
2. Use TestFlight for distribution
3. Or use Xcode for direct install
4. Open FitQuest!

---

## 🔧 Build Configuration

### App Details (app.json)
```json
{
  "name": "FitQuest",
  "slug": "fitquest",
  "version": "1.0.0",
  "bundleIdentifier": "com.fitquest.app",
  "package": "com.fitquest.app"
}
```

### Build Profiles (eas.json)
- **preview**: APK for testing
- **production**: App Store/Play Store ready

---

## 🎨 App Assets Needed

Create these files in `mobile/assets/`:

1. **icon.png** (1024x1024) - App icon
2. **splash.png** (1284x2778) - Splash screen
3. **adaptive-icon.png** (1024x1024) - Android adaptive icon
4. **favicon.png** (48x48) - Web favicon

**Quick tip:** Use https://www.appicon.co/ to generate all sizes!

---

## ✅ Pre-Build Checklist

Before building:
- [ ] Update version in app.json
- [ ] Add app icons (icon.png, splash.png)
- [ ] Configure API URL in api.ts
- [ ] Test app with `npm start`
- [ ] Verify all features work
- [ ] Check permissions are configured

---

## 🚀 Production Build Steps

### For Google Play Store:

```bash
# 1. Build production APK
eas build -p android --profile production

# 2. Download AAB file
# 3. Upload to Google Play Console
# 4. Fill in store listing
# 5. Submit for review
```

### For Apple App Store:

```bash
# 1. Build production IPA
eas build -p ios --profile production

# 2. Download IPA
# 3. Upload to App Store Connect
# 4. Fill in app information
# 5. Submit for review
```

---

## 📊 Build Times

- **Android APK (EAS)**: 5-10 minutes
- **iOS IPA (EAS)**: 10-15 minutes
- **Local Android**: 3-5 minutes
- **Local iOS**: 5-10 minutes

---

## 💡 Tips

1. **Use EAS Build** - Easiest and most reliable
2. **Start with APK** - Test on Android first
3. **Use preview profile** - For testing builds
4. **Use production profile** - For store submission
5. **Test thoroughly** - Before submitting to stores

---

## 🆘 Troubleshooting

### Build fails?
```bash
# Clear cache and retry
eas build --clear-cache -p android
```

### Can't install APK?
```
Enable "Install from unknown sources" in Android settings
```

### iOS build fails?
```
Make sure you have Apple Developer account ($99/year)
Configure signing in eas.json
```

---

## 🎉 Success!

After building, you'll have:
- ✅ **Android**: APK file you can install on any Android phone
- ✅ **iOS**: IPA file for TestFlight or App Store
- ✅ **Standalone app** that works without Expo Go

**Your FitQuest app is ready to install and use! 🏃‍♂️🗺️🏆**

---

## 📝 Next Steps

1. Build APK with `eas build -p android --profile preview`
2. Download and install on your phone
3. Test all features
4. Share with friends!
5. Submit to app stores when ready

**Start building now! It only takes 10 minutes! 🚀**
