# Product workflow portal

Summary: a static, read-only page that renders `docs/planning/task-status.json`: tasks by phase and status, the current step and next action. Installed and refreshed by the `product-dev-workflow` skill.
Read when: you want to see task progress in a browser.

## Open it

```sh
python3 -m http.server --directory docs     # then open http://localhost:8000/portal/
```

Any static server works. The page re-reads the JSON every few seconds. Opened straight from disk (`file://`), the browser blocks `fetch`, so the page loads the generated `../planning/task-status.js` (made by `sync-task-status.py`) by default; press **Reload** to re-read it after changes. Without that file it asks you to choose `task-status.json`. Use `?data=<url>` for a JSON in another place. The page follows the system light or dark setting.

## Where the data comes from

Only `docs/planning/task-status.json`. The agents update it whenever a task changes status; do not edit it to change the portal, edit the workflow artifacts. Descriptions, acceptance criteria and evidence detail stay in the plan, which each task links to.
