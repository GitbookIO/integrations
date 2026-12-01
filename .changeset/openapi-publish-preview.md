---
'@gitbook/api': minor
'@gitbook/cli': minor
---

Add `--preview` and `--site` to `gitbook openapi publish`. The command uploads the file as a preview version on the site, without making it live, waits for it to process, and prints the URL to preview the site with it. Regenerate the API client from the current OpenAPI schema, which adds `createOpenApiSpecVersion` to upload a preview version of an OpenAPI spec on a site.
