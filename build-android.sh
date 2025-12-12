#!/bin/bash

echo "========================================"
echo "FitQuest - Build Android APK"
echo "========================================"
echo ""

cd mobile

echo "Step 1: Installing EAS CLI..."
npm install -g eas-cli

echo ""
echo "Step 2: Logging in to Expo..."
echo "Please login with your Expo account (create one at expo.dev if needed)"
eas login

echo ""
echo "Step 3: Configuring project..."
eas build:configure

echo ""
echo "Step 4: Building Android APK..."
echo "This will take 5-10 minutes..."
eas build --platform android --profile preview

echo ""
echo "========================================"
echo "Build Complete!"
echo "========================================"
echo ""
echo "Download your APK from the link above"
echo "Install it on your Android phone"
echo ""
