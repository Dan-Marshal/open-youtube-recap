# Open YouTube Recap

100% client-side YouTube Recap generator from Google Takeout `watch-history.json` — built for regions where official YouTube Recap is unavailable, or for anyone who wants deeper stats (Videos vs Shorts vs YouTube Music) without uploading their history to a server.

**[Live Demo →](https://billowing-cloud-534f.mr-danij.workers.dev/)** · **[Visual Export Guide →](https://billowing-cloud-534f.mr-danij.workers.dev/guide.html)**

## Privacy First
- **Your `watch-history.json` never leaves your device.** All parsing, filtering, and chart generation run 100% locally in your browser.
- The tiny Cloudflare Worker (`worker.js`) is only used to proxy public YouTube channel avatars (`/avatar?id=UC...`) with CORS headers so PNG export works cleanly, and to detect country (`/geo`) for automatic EN/UA language selection.

## Features
- **Videos vs Shorts vs YouTube Music** — separates Shorts automatically using scroll-session detection (4+ consecutive non-music videos ≤75s apart) + `#shorts` tags, and computes realistic watch-time estimates per format.
- **Multilingual Google Takeout support** — parses English, Ukrainian, and Russian Takeout exports, automatically filtering out Google Ads, Community posts, polls, and deleted videos.
- **6 interactive story cards**:
  1. Year summary + year-over-year comparison (`+X% vs previous year`)
  2. Top 5 Creators (toggle by **Hours / Videos** and **No Shorts / + Shorts**) with live channel avatars
  3. Format balance (**Videos / Shorts / Music**) + **Record Shorts Marathon**
  4. Most rewatched video + Top #1 YouTube Music artist
  5. Viewer archetype, peak hour, max daily streak & 24h sparkline
  6. Monthly pulse & record day
- **Mobile-first & Share-ready** — touch swipe/tap navigation, hold-to-pause, native mobile Share Sheet (`navigator.share`) for Instagram Stories / Telegram, and PNG download on desktop.
- **Step-by-step visual Takeout guide** (`/guide.html`) — shows how to export *only* watch history in JSON (~2–20 MB) instead of downloading gigabytes of videos.
- **Auto language** — English by default, Ukrainian automatically for Ukraine (`UA`), with manual `EN | UA` switcher.

## Project Structure
```text
open-youtube-recap/
├── worker.js          # Cloudflare Worker (/avatar proxy + /geo + static assets)
├── wrangler.jsonc     # Cloudflare Workers config
└── public/
    ├── index.html     # Main single-file web app
    ├── guide.html     # Step-by-step Google Takeout visual guide
    └── guide-1..5.png # Annotated guide screenshots
```

## Self-Hosting / Local Usage

### Option 1: Open locally
Simply open `public/index.html` in any modern browser. Everything works offline (channel avatars fall back to initials or can use a custom Worker URL / YouTube Data API v3 key in settings).

### Option 2: Deploy to Cloudflare Workers (Free tier)
```bash
npx wrangler deploy
```

## License
MIT — see [LICENSE](LICENSE).
