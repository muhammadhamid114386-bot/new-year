# New Year Garden

A mobile New Year card built with HTML, CSS and JavaScript. Walk through a moonlit garden, open the door, reveal Mifra's portrait, browse the original memories and save a postcard.

## Try it locally

Run `python -m http.server 8000 --bind 127.0.0.1 --directory dist` from the repository root and open [the local preview](http://127.0.0.1:8000/). The static site needs no build step.

The countdown ends at midnight on 1 January 2027 in Pakistan (UTC+05:00). Enter `2027` when the prompt appears. The timer uses the device clock. The code is a playful reveal and provides no access control.

On localhost and 127.0.0.1 the countdown is skipped, so the code entry is immediately available. The published website and offline export keep the scheduled countdown.

## Email alerts

The production deployment can send an anonymous email when a browser displays the website. Open [Resend API Keys](https://resend.com/api-keys), create a key with permission to send email, then open the Vercel project's Settings → Environment Variables.

Add these variables for Production and redeploy.

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` | The key from Resend |
| `VISIT_ALERT_TO` | Your Resend account email address |

The default sender is `New Year Alerts <onboarding@resend.dev>`. Resend allows that test sender to email only the address associated with your Resend account. To use another recipient, verify a sending domain in Resend and set `VISIT_ALERT_FROM` to a sender on that domain.

Alerts run in `api/visit.js`. Secrets stay in Vercel's environment variables. Until they are configured, the endpoint returns 204 and the website continues to work. Localhost, offline copies and preview deployments do not send alerts.

Refreshing the same tab within 30 minutes does not generate another alert. The server also groups requests from the same network into five-minute windows to reduce duplicates. An alert indicates that a browser loaded the page. It does not identify the visitor. Browser blockers or network failures can prevent an alert.

The configured website origin defaults to `https://new-year-ten-chi.vercel.app`. Set `VISIT_ALERT_ORIGIN` if you move to a different domain.

## Reply messages

The closing message includes an optional reply form. Replies are sent by `api/reply.js` using the same `RESEND_API_KEY`, `VISIT_ALERT_TO` and optional `VISIT_ALERT_FROM` settings as the visit alerts. The recipient is read only from server settings.

Add any additional exact website origins to `REPLY_ALLOWED_ORIGINS`, separated by commas, if you use the form in another hosted preview. Offline exports can submit when internet is available.

The form keeps an unsent draft in the current browser tab. It confirms delivery only after the email provider accepts the message. An unavailable email service keeps the text available for another attempt.

To preview with the reply API, run `node preview.cjs`. It serves `dist` at `http://127.0.0.1:8000` and reads mail configuration from environment variables. The optional `--root` and `--port` arguments select another local directory or port. Local previews skip the countdown.

When local mail credentials are absent, reply submissions use the deployed Vercel email endpoint. This lets you verify email delivery from localhost while keeping the API key in Vercel.

## Make an offline copy

Run `node pack-offline.mjs` with Node.js 18 or newer. Open `output/New-Year.html` in a browser. If you add MP4 clips to a local copy, install FFmpeg with WebP support before exporting.

## Customize a copy

- Edit the dedication, countdown date and letter in `dist/index.html`.
- Update the chapters, replies, passcode and postcard text in `dist/story.js`.
- Keep the offline asset list in `pack-offline.mjs` in sync with any new album images.
- See `dist/font-licenses.txt` for the bundled font licenses.

The published version includes the original supplied photos and video clips. Media in this repository and on the Vercel site are publicly accessible.
