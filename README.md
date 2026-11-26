# LiveTest

The Chromium Render Lab runs at [dawiiztest.vercel.app](https://dawiiztest.vercel.app/). Select **Motion demo** to view a synthetic animation in Canvas, ASCII text, or color blocks. Paste a YouTube URL to open its embedded player.

**Phone QR** pairs a phone with the hosted player for 30 minutes. Keep the QR panel open on the player, scan the code, and send a YouTube link from the phone. The Vercel function stores the most recent selection in the project's regional Runtime Cache. Tap Play on the receiving screen.

## Development and deployment

Run `npm ci` and `npm run dev` from the repository root to start Vercel's local development server. For a static preview, run `npm run build` and `python3 -m http.server --directory dist`. Phone pairing requires the Vercel function.

The connected Vercel project builds pushes to `main` using `vercel.json`. The build places the Render Lab at `/` and the earlier video layout test at `/video-layout-test`.

## Local Python companion

For server-decoded video and audio on a trusted LAN, run the Python companion with FFmpeg. Opening `chromium_render_lab/index.html` directly also runs the silent motion demo. See the [local setup instructions](chromium_render_lab/README.txt).
