# ARIA Design — AI Interior Design App

## Quick Start

```bash
# Install Expo CLI globally (if not installed)
npm install -g expo-cli

# Start the app
npx expo start
```

Then scan the QR code with **Expo Go** (iOS/Android) — download from App Store / Play Store.

## OpenAI Key
Your key is pre-configured in `src/services/openai.ts`. If you hit quota errors, replace it there.

## Stripe + Supabase
Placeholders exist in:
- `src/screens/SubscriptionScreen.tsx` → handleUpgrade() — wire in Stripe SDK
- `src/services/storage.ts` → swap AsyncStorage calls for Supabase

## App Flow
1. **Onboarding** (3 slides, shown once)
2. **Home** → projects list + generation counter
3. **New Project** → pick room type → upload photo + dimensions
4. **Chatbot (ARIA)** → chat to describe desired changes, upload reference images
5. **Design Brief** → AI summarises all changes, user approves
6. **Generate** → DALL-E 3 HD render
7. **Project Detail** → compare before/after, regenerate, continue chatting
