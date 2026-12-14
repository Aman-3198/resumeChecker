# CareerLaunch — Deployment Checklist

## Pre-flight

- [ ] `NODE_ENV=production` set in server env
- [ ] `JWT_SECRET` is at least 32 random characters (not the dev value)
- [ ] All three `GEMINI_API_KEY_*` vars set
- [ ] `USE_LOCAL_STORAGE=false` and AWS S3 bucket created with private ACL
- [ ] Firebase project created, `google-services.json` added to Android build
- [ ] `CLIENT_URL` set to the production web URL
- [ ] MongoDB Atlas cluster created, `MONGODB_URI` updated
- [ ] MongoDB Atlas IP whitelist includes your server IP

## Server — Railway / Render / Fly.io

```bash
# Render: add a Web Service
# Build command:  npm install
# Start command:  node src/index.js
# Root directory: server/
```

Environment variables to set in dashboard:
```
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<32+ char random string>
GEMINI_API_KEY_1=...
GEMINI_API_KEY_2=...
GEMINI_API_KEY_3=...
GEMINI_MODEL=gemini-1.5-flash
USE_LOCAL_STORAGE=false
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REGION=us-east-1
AWS_S3_BUCKET=careerlaunch-resumes
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n..."
CLIENT_URL=https://your-web-app.vercel.app
MATCH_ALERT_THRESHOLD=70
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

## Web — Vercel

```bash
cd web
npm run build

# Install Vercel CLI
npm i -g vercel
vercel --prod
```

If the API is on a different origin, create `web/.env.production`:
```
VITE_API_URL=https://your-api.onrender.com/api
```

Then update `web/src/services/api.js` line 4:
```js
baseURL: import.meta.env.VITE_API_URL || '/api',
```

Add a `vercel.json` to handle SPA routing:
```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

## Flutter — Android (Play Store)

1. Create `mobile/android/key.properties`:
   ```
   storePassword=<your-keystore-password>
   keyPassword=<your-key-password>
   keyAlias=upload
   storeFile=<path-to-keystore.jks>
   ```

2. Update `mobile/android/app/build.gradle` to sign the release build.

3. Build:
   ```bash
   cd mobile
   flutter build appbundle --release \
     --dart-define=API_BASE_URL=https://your-api.onrender.com/api
   ```

4. Upload `build/app/outputs/bundle/release/app-release.aab` to Google Play Console.

## Flutter — iOS (App Store, macOS only)

1. Open `mobile/ios/Runner.xcworkspace` in Xcode.
2. Set the Bundle ID and signing team.
3. Build:
   ```bash
   flutter build ipa --release \
     --dart-define=API_BASE_URL=https://your-api.onrender.com/api
   ```
4. Upload via Xcode Organiser or `xcrun altool`.

## Post-deployment

- [ ] Smoke-test `/health` endpoint
- [ ] Register a student account and upload a resume end-to-end
- [ ] Verify Swagger docs load at `/api/docs`
- [ ] Send a test push via `POST /api/notifications/test`
- [ ] Run seed script against production DB once: `npm run seed`
- [ ] Set up MongoDB Atlas backup schedule
