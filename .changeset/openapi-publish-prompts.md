---
'@gitbook/cli': minor
---

`gitbook openapi publish` now asks for missing options when it runs in a terminal: the organization, whether to publish live or preview on a site, the site, and the specification. A command with every option set asks nothing, so scripts and CI work as before. `-o` also reads `GITBOOK_ORGANIZATION` by default, and `--site` without `--preview` publishes live a specification owned by that site.
