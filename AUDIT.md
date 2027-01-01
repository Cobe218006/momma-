# Technical audit and Phase 1 change report

Date: 2027-01-01. Repository: Cobe218006/momma-. This file only states what was actually checked.

## Architecture
- One `index.html` (vanilla JS, hash routes). Runs as a Claude artifact and can be served by GitHub Pages.
- Data: the artifact `db` capability (no Supabase, no Vercel). Write access needs edit access to the artifact.
- Tools: Python video maker, Cloudflare Worker calling server (Twilio), Node feed scripts, 5 GitHub workflows.

## Findings
| Area | Status | Evidence |
|---|---|---|
| Call Hub (list, card, role play, legacy routes, Call in app) | Working, tested with a mock database only | Headless browser runs; no live database, no real calls |
| Twilio calling server | Implemented, logic tested locally | Token, signature and number checks ran in Node; never run against Twilio |
| 18 videos | Working and verified | All rendered, frames viewed, h264/aac 1080x1920 |
| Video approval and status | Was missing | Added this phase (see below) |
| Mac installer | Was untested; rewritten without Homebrew | Script ran end to end on Linux with a stub `open`. Not run on any Mac |
| GitHub workflows | Not run from here | `checks.yml` and `social-videos.yml` read; never seen executing |
| Lead schema | 11 HoneyBook columns only | Extra fields were missing; added additively |
| Security | Lead and invoice data admin-only; secrets kept out of repo | Not a HIPAA assessment. No compliance claim is made |

## Phase 1 changes
- **Installer:** `install-mac.command` no longer needs Homebrew. It checks chip and macOS version, uses the Mac's Python 3.8+, and installs Pillow plus a bundled ffmpeg (`imageio-ffmpeg`) into a private `.venv`. Wheels for Intel macOS 10.9+ exist (checked with pip). Right-click, Open if macOS warns.
- **Video tool:** uses ffmpeg from PATH or the bundled one; keeps going after a failure; writes `out/status.json`; exits with an error if any video failed.
- **Workflow:** writes the run result to the run summary, uploads files even on failure.
- **App, Video queue:** approve, reject, mark posted (only after approval), archive; add and edit topics; download `topics.json`; record runs by hand; enter views, comments and clicks by hand.
- **App, Lead cards:** next follow-up date, stage, permission to contact, video that brought the lead, call history.
- **App, Dashboard:** counts from saved records only; duplicate finder (email or phone); change log; retention rule field.
- **App, Referral partners:** profiles, status, last contact, next follow-up, referral log, CSV export.
- **Consent:** public forms that record consent now also set a structured permission field.

## Not done yet
- Midwife-specific role-play scenarios and pricing scenarios.
- Google Places sourcing (needs your approval for a paid API key). Businesses only, never individual families.
- Automatic video analytics (no platform connected; all results are typed in by hand).
- Real server-side roles. Authorization is the artifact's edit permission plus client code.
- A real test on a Mac. Please run the installer and send the Terminal output.

## Security notes
- The audit log stores the action and an id only, never names or health details.
- Duplicate detection can only run for signed-in editors, so public form submissions are checked after the fact on the Dashboard.
- Do not put health details in GitHub issues, logs or artifacts.
