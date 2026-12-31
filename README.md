# New Year Garden

A mobile New Year card built with HTML, CSS and JavaScript. Walk through a moonlit garden, open the door, browse the sample album and save a postcard.

## Try it locally

Run `python -m http.server 8000 --bind 127.0.0.1 --directory dist` from the repository root and open [the local preview](http://127.0.0.1:8000/). The static site needs no build step.

The countdown ends at midnight on 1 January 2027 in Pakistan (UTC+05:00). Enter `2027` when the prompt appears. The timer uses the device clock. The code is a playful reveal and provides no access control.

## Make an offline copy

Run `node pack-offline.mjs` with Node.js 18 or newer. Open `output/New-Year.html` in a browser. If you add MP4 clips to a local copy, install FFmpeg with WebP support before exporting.

## Customize a copy

- Edit the dedication, countdown date and letter in `dist/index.html`.
- Update the sample chapters, replies, passcode and postcard text in `dist/story.js`.
- Keep the offline asset list in `pack-offline.mjs` in sync with any new album images.
- See `dist/font-licenses.txt` for the bundled font licenses.

Keep personal content in a separate private copy. The public demo uses landscape illustrations and generic messages.
