#!/bin/bash
# Run once inside your PRIVATE leads repo (needs the GitHub CLI: gh auth login).
set -e
gh repo view --json isPrivate -q .isPrivate | grep -q true || { echo "This repository is not private. Stopping."; exit 1; }
for l in "lead:0E8A16" "needs-review:FBCA04" "family-inquiry:1D76DB" "partner-lead:5319E7" "applicant:C2E0C6" "possible-duplicate:D93F0B" "test:CCCCCC" "contacted:0E8A16" "consultation:1D76DB" "client:0E8A16" "not-a-fit:CCCCCC"; do
  gh label create "${l%%:*}" --color "${l##*:}" --force >/dev/null && echo "label ${l%%:*}"
done
