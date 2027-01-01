# Momma Mindframe calling server

Lets the app place a call from the browser through Twilio. The app cannot do this on its own, so this small server sits between the page and Twilio. It does not record calls.

## What you need
- A Twilio account with one phone number (or a verified caller ID).
- A Cloudflare account (free tier is fine for the Worker).
- The app hosted at your own website address. Calls from the browser do not work inside the Claude page, because it blocks connections to other sites.

## Set up
1. In Twilio, create an **API key** (Account > API keys). Save the key SID and the secret.
2. In Twilio, create a **TwiML App**. Set its Voice request URL to `https://YOUR-WORKER-ADDRESS/voice` with method POST. Save its SID.
3. Edit `wrangler.toml` with your site address, Worker address and caller ID.
4. Deploy and add the secrets (never put them in the web page or in GitHub):
   ```
   npx wrangler deploy
   npx wrangler secret put TWILIO_ACCOUNT_SID
   npx wrangler secret put TWILIO_API_KEY
   npx wrangler secret put TWILIO_API_SECRET
   npx wrangler secret put TWILIO_AUTH_TOKEN
   npx wrangler secret put TWILIO_TWIML_APP_SID
   npx wrangler secret put OWNER_KEY        # a long random phrase you choose
   ```
5. In the app, open Settings > Connectors and paste the Worker address under **Calling server address**. Save.
6. Open Call Card, enter a number, type your owner phrase, and press Call.

## Safety notes
- Only call people who asked to be contacted.
- Calls are not recorded. Tell the person before you use any recording or AI note-taker and wait for a yes.
- The owner phrase is typed each time and is not saved by the app.
- Twilio sets the per-minute cost. Check its current pricing before you start.
- This is not legal advice. Check the rules for calls in your state.
