# Vivah Connect

Run the new portal from `backend/` with Node 22 and MongoDB 8 installed.

```sh
npm install
npm run demo
```

Open [Vivah Connect](http://127.0.0.1:5050). Demo mode starts a separate local mongod on port 27981, uses fictional profiles and generated portraits, and offers a sample administrator account through Explore demo. The temporary database is unique to each run. Keep it local and avoid real personal data. To exercise the two-member flow, run `npm run test:portal` while the demo is running. Restart the demo afterwards for a fresh dataset.

## Persistent development

Set `MONGO_URI` to a dedicated MongoDB database and `JWT_SECRET` to a fresh random secret in `backend/.env`. Use `npm run portal` for registration and sign-in without sample data or automatic administrator access. The server binds to loopback and uses port 5050 unless `PORT` is set. Only accounts with the database role `admin` can see Performance. The previous API remains available separately through `npm start`. The old integration guide and missing frontend gitlink concern that earlier version.

The browser client lives in `backend/public`. After changing `backend/icons.js`, run `npm run icons` to rebuild the local Lucide bundle. The new server uses the existing Mongoose models with additional optional profile fields. It uses its own profile photo field, without importing legacy uploads or exposing legacy payment or OTP routes.

## Profiles and photos

Open a profile to visit its own `#profile/<member-id>` page. Select thumbnails, use the arrow keys, or swipe on a phone. Open your avatar and choose **Edit profile** to manage up to five photos on the Photos tab. Choose an existing image to replace only that photo, or select an empty slot to add images. Set cover moves the selected image to the first position. Selected images are center-cropped to a square and compressed in the browser. Saving without a selection keeps the existing gallery.

The demo uses generated portraits of fictional adults. The additional four photo sheets load only on profile pages. Uploaded member photos are served through authenticated endpoints. For a second isolated demo instance, set both `PORT` and `DEMO_DB_PORT` to unused ports.

## Metrics and matching

Member charts show inbound views, interests, matches and messages. A visitor counts once per rolling 24 hours. Arrows compare absolute counts with the previous equal period. Charts use UTC calendar days. The activity feed groups recent events by person and type. Recommendations check both members’ age and gender preferences and prioritise new connections. Only matched accounts can exchange messages. Reopen a conversation to fetch new replies.

This is a local development version. Discovery currently loads the visible member directory into the browser. Add server-side pagination and search before scaling. Before public launch, review privacy and moderation, verification, recovery and payments, and rotate any previously committed keys.

## Phone and photo checks

From backend run `sh verification/setup.sh` with Python 3.14, curl and sha256sum available. It installs a virtual environment and downloads the [YuNet and SFace models](https://docs.opencv.org/4.x/d0/dd4/tutorial_dnn_face.html). Model files are ignored by Git.

Open your avatar, save one to five solo photos and choose Verify profile. Demo mode displays a test code instead of sending SMS and labels successful comparisons Demo. For the persistent portal, configure the three Twilio Verify variables in .env. SMS incurs provider charges. Phone camera access requires HTTPS or localhost. Keep the demo local, especially because its test account is shared.

The server checks a fresh capture against each uploaded image, with a provisional cosine cutoff of 0.75. It retains the phone number and verification timestamp after live approval. It does not store the selfie or embeddings. Changing photos clears the status. A comparison is not liveness detection or proof of identity. Before public use, evaluate accuracy with consented representative samples, add spoof protection and an appeal process, and review biometric consent, retention and SMS abuse controls. Verification challenges are local to one server process.

## Google sign-in

Create a Google OAuth web application client and register the exact root URL including the trailing slash, e.g. `http://127.0.0.1:5054/` when running with PORT=5054. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REDIRECT_URI in backend/.env and restart the portal. Keep the secret server-side. Use HTTPS for production. The code flow uses PKCE, state and nonce, with five-minute, single-process challenges. Google users complete required profile fields on first login. Existing password accounts are not automatically linked by email. Sign out clears the current tab's local session, not the Google account or other sessions.

## Local admin

Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before starting the portal. Use a unique password of 16–72 bytes. Restart after changing credentials. The portal creates a dedicated admin outside the candidate directory and updates its password on startup. Sign in with the username or email to access Performance. Explore demo uses a member account. Use separate credentials for any deployed instance and keep .env out of Git.
