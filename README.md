# Blow My Candles

A mobile-first interactive birthday web app built with **React (Vite)**, **React Three Fiber**, **Vercel Serverless Functions**, and **MongoDB Atlas**.

---

## Features

- **Handwritten Intro Loader (`SignatureLoader`)**
  - Animates `"It's my bday ♥ 18/12/2026."` stroke-by-stroke using SVG `stroke-dashoffset` and a progress bar before revealing the page (respects `prefers-reduced-motion`).
- **Interactive 3D Birthday Cake (`Cake3D`)**
  - Two-tier pastel cake built from Three.js primitives (no external 3D models) with pink glaze drips, whipped-cream dollops, strawberries, sprinkles, and flickering candles.
  - Supports **360° drag and scroll inspection**, auto-rotation, and an aspect-ratio-responsive camera for mobile and desktop.
  - **Blowing out the candles** triggers rising smoke, pastel confetti (`canvas-confetti`), and plays `/music/happy-birthday.wav`.
  - **Slice-out interaction**: Clicking the cake after the candles are blown out slides out a `1/8` wedge slice onto a small side plate and displays *"Here's the sweetest piece of my day, for you 🍰"* through the character's speech bubble.
- **Microphone Blow Detection (`useMicBlow`)**
  - **"Blow with mic"** requests microphone access via the Web Audio API (`getUserMedia` + `AnalyserNode`), calibrates room noise after a short hardware warmup, and detects sustained breath/wind energy.
  - Clicking any lit candle directly works as an instant fallback.
- **Interactive Chilling Character (`PixelGirl`)**
  - Pixel-art character in the bottom-left corner with a 4-frame listening nod animation, 5 tap-triggered expressions (open eyes, blush, wink, sparkles, floating hearts), rotating birthday messages, and an audio player for `/music/22-taylor-swift.mp3` (**22 — Taylor Swift**).
- **Live Birthday Wishes Guestbook**
  - **Desktop**: Split-screen layout with the 3D cake on the left and a continuous, divider-separated **Birthday Wishes** feed on the right, plus a **`♡ Wish Me`** modal trigger.
  - **Mobile (`< 768px`)**: Full-screen cake hero with a bottom-right **`♡ Wish Me`** button (opens a bottom-sheet form with a thank-you state) and a bottom-center down arrow that scrolls to the wishes feed.
  - **Social feed features**: Circular pastel initial avatars, dynamic relative timestamps (`just now`, `5m ago`, `2h ago`, `1d ago`), heart/like toggle, nested replies, **Load more** pagination, immediate optimistic wish display, and 5-second polling that pauses automatically when the browser tab is hidden (`visibilitychange`).
- **Server-Side Security & Admin Moderation**
  - Server-side trimming and length validation (`name` max 30 chars, `wish` max 150 chars), plain-text storage, and **MongoDB-backed rate limiting** (5 posts per 10 minutes per IP using a TTL-indexed `rate_limits` collection).
  - Secret-protected comment deletion via `/?admin` using `ADMIN_SECRET` verified with `crypto.timingSafeEqual`.

---

## Tech Stack

- **Frontend**: React 19, Vite 6, Three.js, `@react-three/fiber`, `@react-three/drei`, `canvas-confetti`
- **Backend**: Vercel Serverless Functions (`api/wishes.js`)
- **Database**: MongoDB Atlas (`mongodb` Node.js driver)

---

## Project Structure

```text
blowMyCandles/
├── api/
│   ├── _lib/
│   │   ├── db.js                 # Cached MongoDB Atlas client helper
│   │   └── rateLimit.js          # MongoDB TTL-backed IP rate limiter
│   └── wishes.js                 # GET, POST, PATCH, DELETE /api/wishes
├── public/
│   └── music/
│       ├── 22-taylor-swift.mp3   # Background track for PixelGirl player
│       └── happy-birthday.wav    # Sound played when candles are blown out
├── src/
│   ├── assets/
│   │   └── pixel-girl.jpg        # Source sprite processed into listening/reaction sheets
│   ├── components/
│   │   ├── Cake3D.jsx            # 3D two-tier cake, candles, smoke, and 1/8 slice
│   │   ├── CommentItem.jsx       # Feed comment row, heart toggle, and nested replies
│   │   ├── MobileWishesWall.jsx  # Mobile scrollable wishes feed
│   │   ├── MobileWishModal.jsx   # Responsive wish form (bottom sheet / centered modal)
│   │   ├── PixelAvatar.jsx       # Deterministic pastel circular initial avatar
│   │   ├── PixelGirl.jsx         # Interactive pixel character + music player
│   │   ├── SignatureLoader.jsx   # Handwritten intro splash animation
│   │   └── WishBox.jsx           # Desktop Birthday Wishes panel
│   ├── data/
│   │   └── signaturePaths.js     # SVG path strokes for the handwritten loader
│   ├── hooks/
│   │   ├── useMicBlow.js         # Web Audio API blow detection hook
│   │   └── useWishes.js          # Wishes fetch, 5s visibility-aware polling, likes, replies
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── package.json
├── vercel.json
└── vite.config.js                # Includes local dev middleware for /api/wishes
```

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/blowMyCandle?retryWrites=true&w=majority
ADMIN_SECRET=change-this-to-a-strong-secret
```

- `MONGODB_URI`: Your MongoDB Atlas connection string.
- `ADMIN_SECRET`: Secret required to delete comments via `DELETE /api/wishes`.

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the dev server (serves both the Vite frontend and `/api/wishes` using `.env`):
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

---

## API Reference (`/api/wishes`)

| Method | Description |
| :--- | :--- |
| `GET` | Returns up to 100 latest wishes sorted newest-first (`_id`, `name`, `wish`, `likes`, `replies`, `createdAt`). |
| `POST` | Validates `name` (≤ 30) and `wish` (≤ 150), enforces MongoDB rate limiting, and inserts a new wish. |
| `PATCH` | Updates like count (`{ id, delta }`) or appends a validated nested reply (`{ id, reply: { name, text } }`). |
| `DELETE` | Deletes a wish by `?id=<objectId>` when `x-admin-secret` matches `ADMIN_SECRET`. |

---

## Admin Moderation

1. Open the app with `?admin` in the URL (e.g. `https://blowmycandles.vercel.app/?admin`).
2. Enter your `ADMIN_SECRET` in the admin input bar at the top of the Birthday Wishes list.
3. Click **Delete** next to any wish to remove it from MongoDB.

---

## Deploying to Vercel

1. In **MongoDB Atlas → Security → Network Access**, allow `0.0.0.0/0` so Vercel serverless functions can connect.
2. Add `MONGODB_URI` and `ADMIN_SECRET` under **Vercel Project → Settings → Environment Variables** (Production).
3. Deploy:
   ```bash
   npx vercel --prod
   ```
