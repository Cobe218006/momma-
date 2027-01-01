# Momma Mindframe Connected

Prototype site for Antoinnette Majors, Prenatal Mindset Coach & Birth Doula.
Single-page app in `index.html` (no build step). Photos are in `img/`.

## Run locally
Open `index.html` in a browser, or run `python3 -m http.server` in this folder.

## Lead intake
Both lead doors (expecting mothers, partners) create records in the HoneyBook CSV schema:
Contact Name, Business, Category, Phone, Email, Website, City, Market, Fit Type, Why It Fits / Notes, Source.

To send public form submissions to your CRM, set `CONFIG.endpoint` near the top of the lead engine in `index.html`
to an HTTPS URL that accepts a JSON POST with those 11 column names as keys (a HoneyBook or Zapier webhook, for example).
Until it is set, forms show a preview of the record and send nothing.

`leads-template.csv` is a blank file with the correct header row for importing in the Lead Bank.

## Still to connect
Lead endpoint, Meta Lead Ads webhook, video generation tool, live language model for the companion
(same rules: education only, no diagnosis, route symptoms to the care provider), custom domain and email.
Add the original Momma Mindframe logo file to the header slot.

## Safety boundary
No fetal heartbeat or vital-sign monitoring, and no claim the app can medically communicate with or assess the baby.

## GitHub setup (after the repo exists)
1. Push this folder to a private repo named momma-mindframe-connected.
2. Settings > Pages > Source: GitHub Actions. The pages.yml workflow deploys index.html and img/. Note: Pages on private repos needs a paid GitHub plan.
3. Settings > Code security: turn on Dependabot alerts, secret scanning and push protection.
4. Replace the username in .github/CODEOWNERS.
5. Lead CSVs are ignored by git on purpose. Keep them in the app's Lead Bank.

## Photos
Client photos are not in this public repo. Add an img/ folder (antoinnette-table.jpg, doula-shirt.jpg, yoga-outdoors.jpg, reflection-beach.jpg) only after the repo is private.

## Daily automation
- `research.yml` runs every morning, pulls new birth, postpartum and maternal-health papers from PubMed, writes `research.json`, and redeploys the site. The app reads that file for the Research Journal, the Learning Studio and the AI-readable markup.
- `daily-leads.yml` runs every morning and lists up to 25 new local referral partners from the public CMS NPI Registry. It only runs while this repository is **private**. It saves `leads/new-DATE.csv` and opens an issue with the list. Paste it into Lead Bank > Import CSV. Set an optional `LEAD_WEBHOOK` secret to also post each row to HoneyBook or Zapier.
