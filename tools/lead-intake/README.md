# Lead system on GitHub (free, private)

```
Website form  ->  Cloudflare Worker  ->  issue in a PRIVATE GitHub repo  ->  triage + CSV export
```
Every lead becomes one issue. GitHub Actions flags duplicates and exports the HoneyBook 11-column CSV. Each lead is then managed on a free GitHub Project board.

## Rules that protect families
- The leads repository **must stay private**. `setup.sh` refuses to run if it is public. Issues in a public repo are visible to everyone.
- GitHub is not a healthcare-grade service and there is no agreement with it for health information. For family inquiries the Worker keeps only name, contact details, category, source and the consent line. It drops the free-text notes so pregnancy details never reach GitHub. Do not type medical details, due dates or pregnancy information into issues.
- Only people who ticked the consent box reach GitHub. The Worker refuses a lead with no consent wording.
- Keep the repo's collaborators to the people who must see leads.

## One-time setup (about 20 minutes, no cost)
1. **Private repo.** Create a private repo (for example `momma-leads`) and copy everything in `leads-repo-template/` into it. In that repo run `./setup.sh` (needs `gh auth login`). It makes the labels.
2. **Token.** GitHub, Settings, Developer settings, Fine-grained tokens. Repository access: only `momma-leads`. Permission: Issues, Read and write. Nothing else. Copy the token once.
3. **Worker.** Install Node, then in this folder run `npx wrangler login`, edit `wrangler.toml` (your site address and `owner/momma-leads`), run `npx wrangler secret put GH_TOKEN` and paste the token, then `npx wrangler deploy`. It prints the Worker address.
4. **App.** Settings, Lead inbox address: paste the Worker address. Use the test button. An issue labeled `test` should appear in the repo.
5. **Board.** In the repo, Projects, New project, Board. Add columns: New, Contacted, Consultation, Client, Not a fit. Turn on the built-in workflow "Auto-add to project" for issues labeled `lead`.

## Day to day
- New leads arrive labeled `lead` and `needs-review`. Review each, then label `contacted`, `consultation` or `client`, and close it when finished.
- `possible-duplicate` means the email or phone matches an earlier lead. Nothing is deleted for you.
- Add a lead by hand: Issues, New issue, New lead.
- Export: Actions, Export leads to CSV, Run workflow, download `leads-csv`. The file is kept 3 days and never committed. Import it into HoneyBook or the app's Lead Bank.

## Limits
- The Worker only accepts posts from your own website address. Inside the claude.ai preview the browser blocks the post, so it works once the app is hosted on your own address (for example GitHub Pages).
- Add a free Cloudflare rate limiting rule for the Worker address so one visitor cannot flood it.
- Tested here: Worker logic in Node (validation, consent rule, family note removal, origin check, token handling) and the issue parser round trip. Not tested: a real Cloudflare deploy or real GitHub runs.
