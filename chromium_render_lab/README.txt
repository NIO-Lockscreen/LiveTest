CHROMIUM RENDER LAB — local proof of concept

Use only on systems where you are authorized to test playback. If the device is in a vehicle, test only when parked and do not use it to defeat driving safety restrictions.

You can open index.html directly in Chromium to test a silent synthetic motion demo without installing anything. YouTube and phone QR require the server below.

1. Install Python 3.10+ and FFmpeg. FFmpeg must be in PATH.
   Windows: winget install --id Gyan.FFmpeg -e
   macOS: brew install ffmpeg
   Ubuntu/Debian: sudo apt install ffmpeg
   On Windows, open a new terminal after installing FFmpeg.
2. Extract the ZIP and open a terminal in the extracted folder.
3. Run (Windows: replace python3 with py if necessary):
       python3 -m pip install -r requirements.txt
       python3 server.py
4. Open http://localhost:8765 on the server computer. From another device on the same network, use the LAN address printed by server.py. If necessary, allow Python through your local firewall on a trusted private network.
5. Click Motion demo to test the renderer without YouTube. Then paste a YouTube URL, choose Play URL, and switch between Canvas, ASCII text and Color blocks.
6. Click Phone QR. Scan with your phone's camera, open the URL, and paste a YouTube link. The phone and server must be reachable on the same network. If the QR points to the wrong IP, change the server address in the QR panel. Tap the player first to unlock browser audio.

Windows shortcut: double-click start-windows.bat after installing Python and FFmpeg.

No HTML video tag, browser extension, or installation on the viewing device is required. The server uses yt-dlp and FFmpeg to decode YouTube streams and sends RGB and PCM over WebSockets. The test source is 160x90 at 15 FPS; canvas displays that source, ASCII uses 80x30 monochrome characters, and color blocks use 80x22 half-block glyphs. The demo is a motion pattern with an optional test tone. Audio is approximate, not precisely synchronized. No pause/seek in this prototype. YouTube can change access requirements; update yt-dlp if extraction fails, and some videos may not be supported. Use YouTube only as permitted by its terms and applicable rights.

The server is intended for a trusted local network, not public internet deployment. It has no user authentication, rate limiting or TLS. Stop it with Ctrl+C when finished. Do not expose the port to the public internet. QR remote sessions use random room IDs.
