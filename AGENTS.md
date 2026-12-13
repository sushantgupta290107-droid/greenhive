# Repository Rules

## Hard rule: NEVER push to GitHub (now or in any future session)
- Do not run `git push` in any form, open or merge pull requests, or change the remote repository through the GitHub CLI, API, MCP tools or IDE sync buttons.
- This stays in force even if a later task seems to need a push. If the user asks for one, remind them of this rule and do not push; they will do it themselves.
- Never undo either safeguard (`AGENTS.md` rule or `git remote set-url --push <remote> DISABLED`). Local commits on a new branch are fine.

## Maintenance
- At the start of every session, read `RUBRIC.md` and `RUBRIC_STATUS.md`.
- After any change, re-check the affected criteria and update `RUBRIC_STATUS.md`.

