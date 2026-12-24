# @gitbook/cli

## 0.34.11

### Patch Changes

- d72279e: Add `de-informal` to the `TranslationLanguage` enum (informal German interface language).
- Updated dependencies [d72279e]
  - @gitbook/api@0.228.0

## 0.34.10

### Patch Changes

- d4388f5: Bump API to latest version.
- Updated dependencies [d4388f5]
  - @gitbook/api@0.227.0

## 0.34.9

### Patch Changes

- bea16b7: Bump API to latest version, with the MCP connect button setting.
- Updated dependencies [bea16b7]
  - @gitbook/api@0.226.0

## 0.34.8

### Patch Changes

- dd88c40: Add types for site change request previews, including the selector in URL resolution and the saved site revision on the change request.
- Updated dependencies [dd88c40]
  - @gitbook/api@0.225.0

## 0.34.7

### Patch Changes

- ceb21dd: Bump API to latest version.
- Updated dependencies [ceb21dd]
  - @gitbook/api@0.224.0

## 0.34.6

### Patch Changes

- 6661806: Bump API to latest version.
- Updated dependencies [6661806]
  - @gitbook/api@0.223.0

## 0.34.5

### Patch Changes

- 3b5e706: Bump API to latest version.
- Updated dependencies [3b5e706]
  - @gitbook/api@0.222.0

## 0.34.4

### Patch Changes

- 4dae301: Regenerate `@gitbook/api` and `@gitbook/cli` from the latest OpenAPI spec with `resultsCount` on `SiteInsightsEventSearchTypeQuery`.
- Updated dependencies [4dae301]
  - @gitbook/api@0.221.0

## 0.34.3

### Patch Changes

- 82934a1: Bump API and CLI to update type for Updates block
- Updated dependencies [82934a1]
  - @gitbook/api@0.220.0

## 0.34.2

### Patch Changes

- 3b2f48b: Regenerate the API client and CLI from the latest OpenAPI spec.
- Updated dependencies [3b2f48b]
  - @gitbook/api@0.219.0

## 0.34.1

### Patch Changes

- a485982: Add `site:url:query` integration scope and `canAccessUrlQuery` on `ContentKitRenderOutputElement`.
- Updated dependencies [a485982]
  - @gitbook/api@0.218.0

## 0.34.0

### Minor Changes

- 950fb07: Add `--preview` and `--site` to `gitbook openapi publish`. The command uploads the file as a preview version on the site, without making it live, waits for it to process, and prints links to the site preview and to what changed.

### Patch Changes

- 90b06ee: Regenerate the API client and CLI from the latest OpenAPI spec.
- Updated dependencies [90b06ee]
  - @gitbook/api@0.217.0

## 0.33.10

### Patch Changes

- dc26e4a: Add `canonicalUrl` to the external redirects of published content URL lookups: the public URL of the requested resource, which differs from the requested URL on sites served through a proxy.
- Updated dependencies [dc26e4a]
  - @gitbook/api@0.216.0

## 0.33.9

### Patch Changes

- 6af7038: Add heading-4 to type enum in DocumentBlockHeading
- Updated dependencies [6af7038]
  - @gitbook/api@0.215.0

## 0.33.8

### Patch Changes

- faf3909: Add authored page keywords to document pages, change request page metadata and page change attributes.
- Updated dependencies [faf3909]
  - @gitbook/api@0.214.0

## 0.33.7

### Patch Changes

- c141380: Regenerate the API client and CLI from the current OpenAPI schema. Adds the endpoints that read a site's content and OpenAPI specs at a site revision, and `siteRevision` on resolved site content. `PublishedSiteContent` now types `revision`, `changeRequest` and `siteRevision` as mutually exclusive, so narrow the content before reading one of them.
- Updated dependencies [c141380]
  - @gitbook/api@0.213.0

## 0.33.6

### Patch Changes

- 2084c5a: Add `revokedAt` to personal API tokens, set when a token is revoked. Deprecate `revoked` field.
- Updated dependencies [2084c5a]
  - @gitbook/api@0.212.0

## 0.33.5

### Patch Changes

- 85d4090: Regenerate the API client and CLI from the current OpenAPI schema. Merge revisions can come from space or site change requests. The API may omit the source when the caller cannot view the site change request.
- Updated dependencies [85d4090]
  - @gitbook/api@0.211.0

## 0.33.4

### Patch Changes

- c5a4983: Add an optional `target` (`self` or `blank`) to inline links, so a link can open in the same tab or a new tab.
- Updated dependencies [c5a4983]
  - @gitbook/api@0.210.0

## 0.33.3

### Patch Changes

- 7ff90c4: Disambiguate the `integration` and `integrations` command groups in `--help`: `integration` is for developing your own integration from local source, `integrations` is for finding and installing published integrations through the API, and each group's help points to the other.

## 0.33.2

### Patch Changes

- 2cb98d6: Describe the CLI as a general GitBook tool in `--help` (spaces, change requests, sites and publishing, integrations), link to the CLI, publishing, and agent setup docs from the root help, and explain that `gitbook login` needs a localhost callback, pointing remote and sandboxed environments to `gitbook auth`.

## 0.33.1

### Patch Changes

- 3f1c362: License the `@gitbook/api` package under Apache-2.0.
- Updated dependencies [3f1c362]
  - @gitbook/api@0.209.1

## 0.33.0

### Minor Changes

- 92a6f32: Bump API version

### Patch Changes

- Updated dependencies [92a6f32]
  - @gitbook/api@0.209.0

## 0.32.12

### Patch Changes

- 4a4ab12: Add `secondaryColor` to site customization styles and `$secondary` to document text colors.
- Updated dependencies [4a4ab12]
  - @gitbook/api@0.208.0

## 0.32.11

### Patch Changes

- 5763440: Add `condition` to site section groups (read, create and update).
- Updated dependencies [5763440]
  - @gitbook/api@0.207.0

## 0.32.10

### Patch Changes

- 7900e3a: Updates to align api validator with document model
- Updated dependencies [7900e3a]
  - @gitbook/api@0.206.0

## 0.32.9

### Patch Changes

- e2423f9: Bump API to include `scope` on search button actions
- 9056ac5: Make `--env` a global option accepted by every command (before or after the command name), and allow `gitbook auth --env <name>` / `gitbook login --env <name>` to create a new environment instead of failing with "not found".
- Updated dependencies [e2423f9]
  - @gitbook/api@0.205.0

## 0.32.8

### Patch Changes

- 05af9b2: Bump API to include `tagTitle` on revision pages
- Updated dependencies [05af9b2]
  - @gitbook/api@0.204.0

## 0.32.7

### Patch Changes

- 4f2723f: Bump API to include `previousUrl` in site insights event locations
- a51c7bc: Add Ask AI click triggers tracking
- Updated dependencies [4f2723f]
- Updated dependencies [a51c7bc]
  - @gitbook/api@0.203.0

## 0.32.6

### Patch Changes

- 142bfef: Bump API to include the anchors page layout option
- 55553e0: Bump API to include slug in tab's data properties
- Updated dependencies [142bfef]
- Updated dependencies [55553e0]
  - @gitbook/api@0.202.0

## 0.32.5

### Patch Changes

- 2d193ac: Add cachedMetadata property to the API revision call
- Updated dependencies [2d193ac]
  - @gitbook/api@0.201.0

## 0.32.4

### Patch Changes

- 95d1140: Bump API to expose the permanent flag on site redirects
- Updated dependencies [95d1140]
  - @gitbook/api@0.200.0

## 0.32.3

### Patch Changes

- ea10371: Bump API
- Updated dependencies [ea10371]
  - @gitbook/api@0.199.0

## 0.32.2

### Patch Changes

- e59c991: Bump API to 0.198.0 and regenerate CLI commands
- Updated dependencies [e59c991]
  - @gitbook/api@0.198.0

## 0.32.1

### Patch Changes

- e6934d9: Bump API to expose external link site-structure nodes
- Updated dependencies [e6934d9]
  - @gitbook/api@0.197.0

## 0.32.0

### Minor Changes

- 1dde90e: Publishing integrations no longer requires a personal API token: `gitbook login` alone is now enough for the whole integration developer workflow, since the GitBook API exposes the integration developer endpoints to OAuth tokens through the new `integration:*` scopes. A session created before those scopes existed gets actionable guidance (naming the scopes the API says are missing) telling it to run `gitbook login` again, instead of a raw 403.

## 0.31.2

### Patch Changes

- 4109cbf: Bump API & CLI to 0.196.0
- Updated dependencies [4109cbf]
  - @gitbook/api@0.196.0

## 0.31.1

### Patch Changes

- ae38b36: Bump API to expose new visitor.type prop
- Updated dependencies [ae38b36]
  - @gitbook/api@0.195.0

## 0.31.0

### Minor Changes

- a7d6ac2: Add page ids to site spaces
- bd799e8: Add custom greeting to AI assistant

### Patch Changes

- Updated dependencies [a7d6ac2]
- Updated dependencies [bd799e8]
  - @gitbook/api@0.194.0

## 0.30.0

### Minor Changes

- b4a0336: Update CLI to use new API version.

### Patch Changes

- Updated dependencies [b4a0336]
  - @gitbook/api@0.193.0

## 0.29.4

### Patch Changes

- e8973bb: Patch cli for api change
- Updated dependencies [bf57975]
  - @gitbook/api@0.192.0

## 0.29.3

### Patch Changes

- 6aa7fbb: Bump API
- Updated dependencies [6aa7fbb]
  - @gitbook/api@0.191.0

## 0.29.2

### Patch Changes

- fc57ad2: Generated commands now accept each path parameter as both a positional argument and a `--<name>` flag (the positional wins when both are given), with a clearer error when a required path parameter is missing. Added commands for the 5 streaming (SSE) API endpoints — `organizations ask stream`, `organizations ask questions stream`, `organizations sites ask stream`, `organizations sites ask questions stream`, and `organizations sites ai response stream` — which stream NDJSON/YAML records in machine mode and render incrementally in pretty mode. `gitbook login` now falls back to the spec-derived OAuth scope list when the server's discovery metadata omits `scopes_supported`.

## 0.29.1

### Patch Changes

- 17de11e: Improve command discoverability: `--help` now shows a nested "Command groups" tree so subgroups like `organizations sites` are visible without drilling in; shell completion now includes the hand-written `integration` and `openapi` subcommands; and `gitbook integrations --help` points to `gitbook integration` for the build/publish lifecycle commands.

## 0.29.0

### Minor Changes

- d52fb27: Add `gitbook login` / `gitbook logout` to authenticate through the browser using OAuth, with automatic token refresh. A browser session and a personal API token can be configured at the same time: the OAuth session is used for API commands, while a personal token (via `gitbook auth --token`) is still used — and required — for publishing integrations.
- d52fb27: The `gitbook` CLI is now the spec-generated CLI: every GitBook API operation is available as a command group (e.g. `gitbook organizations list`), alongside shell completion (`gitbook completion`). The integration build/publish lifecycle now lives under `gitbook integration <verb>` (`new`, `dev`, `publish`, `unpublish`, `tail`, `check`); the historical top-level spellings (`gitbook publish`, …) keep working as deprecated aliases that print a warning. The separate `gitbook2` binary has been removed — it is now just `gitbook`.

## 0.28.0

### Minor Changes

- 147f70b: Add support for publishing integration with site:visitor:claims scope

## 0.27.2

### Patch Changes

- ce9b4c3: Fix NPM trusted publishing by defining repository in the package.json

## 0.27.1

### Patch Changes

- 25d0e77: Use NPM trusted publishing for publishing the package.
- Updated dependencies [25d0e77]
  - @gitbook/api@0.160.1

## 0.27.0

### Minor Changes

- bea08c8: Use new property limits in manifest

## 0.26.3

### Patch Changes

- 67d2581: Log the environment currently used when executing a command.

## 0.26.2

### Patch Changes

- 2d9dc8b: Bump CLI to use new OpenAPI slug pattern

## 0.26.1

### Patch Changes

- 9275222: Validate OpenAPI slug with pattern

## 0.26.0

### Minor Changes

- 7a8ee22: Introduce the Webhook integration and bumps api and cli to latest openapi spec.

### Patch Changes

- Updated dependencies [7a8ee22]
  - @gitbook/api@0.143.0

## 0.25.1

### Patch Changes

- b48b226: Remove outdated scopes references from CLI

## 0.25.0

### Minor Changes

- 81ffafe: Bump @gitbook/cli with runtime support in the manifest

## 0.24.0

### Minor Changes

- e730d23: Add support for developing an integration over multiple environments using `envs` in the manifest file and the `--env` CLI arguments for all commands.
- 507b491: Add support for referencing secrets from 1Password using ${{ op://... }}.

### Patch Changes

- Updated dependencies [a9192a5]
  - @gitbook/api@0.117.1

## 0.23.0

### Minor Changes

- 2d1f642: Add site scope suggestions to gitbook new command

## 0.22.0

### Minor Changes

- 43cecf9: Allow .raw.css files to be imported in the integration

## 0.21.2

### Patch Changes

- ee7f211: Allow to publish an OpenAPI spec from URL
- Updated dependencies [0ad4713]
  - @gitbook/api@0.109.0

## 0.21.1

### Patch Changes

- ddecb2b: Add completion_url and enum to the integration configuration manifest.
- Updated dependencies [c3431ff]
- Updated dependencies [60e18d0]
  - @gitbook/api@0.106.0

## 0.21.0

### Minor Changes

- 0cbe3ea: Add command to publish OpenAPI specification

## 0.20.1

### Patch Changes

- 34b1ae9: Improve CLI to support definition of content sources
- Updated dependencies [ac4735e]
  - @gitbook/api@0.94.0

## 0.20.0

### Minor Changes

- ebfa12c: Allow publishing integrations with content sources

### Patch Changes

- Updated dependencies [a5d441f]
  - @gitbook/api@0.92.0

## 0.19.0

### Minor Changes

- a477524: Bump @gitbook/cli to use the latest OpenAPI spec

## 0.18.1

### Patch Changes

- f95262e: Fix missing dependencies when running the CLI

## 0.18.0

### Minor Changes

- bfe5f27: Improve `dev` command to no longer require a space and handle all events in the owning organization

### Patch Changes

- Updated dependencies [76f2716]
  - @gitbook/api@0.64.1

## 0.17.0

### Minor Changes

- d3fcacc: Remove entities from CLI

### Patch Changes

- Updated dependencies [d3fcacc]
  - @gitbook/api@0.57.0

## 0.16.0

### Minor Changes

- 6646aac: Update the CLI to accommodate new category

## 0.15.2

### Patch Changes

- 65c7dc7: Bumping API and CLI package to use latest specs
- Updated dependencies [65c7dc7]
  - @gitbook/api@0.44.0

## 0.15.1

### Patch Changes

- 7d76dfb: Update integrations to use latest runtime and api client with `User-Agent`
- Updated dependencies [46c9686]
  - @gitbook/api@0.27.0

## 0.15.0

### Minor Changes

- 2dfce83: Bump CLI to use the latest OpenAPI spec

## 0.14.0

### Minor Changes

- a5e0e14: Updates the CLI to check for Windows machines in order to install dependencies correctly

### Patch Changes

- Updated dependencies [1c45194]
  - @gitbook/api@0.16.0

## 0.13.1

### Patch Changes

- 28fb7f2: Validation method for target property in the manifest

## 0.13.0

### Minor Changes

- 5f9c5c9: - Bump API client to use the latest spec
  - Update CLI to use the latest manifest with target support

### Patch Changes

- Updated dependencies [5f9c5c9]
  - @gitbook/api@0.11.0

## 0.12.0

### Minor Changes

- 6109681: Update CLI to support entities while publishing an integration

## 0.11.0

### Minor Changes

- 21891ed: Bump @gitbook/cli to use the latest API spec

## 0.10.0

### Minor Changes

- Update CLI to include new scopes during the `init` command

## 0.9.1

### Patch Changes

- e2972b9: Fix `gitbook new` script to generate correct (dev) deps
- 4f00cea: Destroy request during postinstall if there is a redirect

## 0.9.0

### Minor Changes

- bd562ec: Update CLI template

## 0.8.0

### Minor Changes

- 3326853: Update init template

## 0.7.0

### Minor Changes

- 0b60654: Fix logic to match tunnel output using an updated pattern

## 0.6.0

### Minor Changes

- 62ec05b: Disable autoupdate of cloudflared binary

## 0.5.0

### Minor Changes

- 014e2e6: Suppress experimental warning in the CLI

## 0.4.0

### Minor Changes

- ab8df1d: - Install deps for gitbook new command
  - Create root folder when running gitbook new
  - Bump cloudflared to 2023.4.0

## 0.3.0

### Minor Changes

- 87a1411: rebuild in dev mode in the watcher

## 0.2.0

### Minor Changes

- 0a17e3b: new command: gitbook dev

## 0.1.0

### Minor Changes

- 980fd90: Handle integration requests for v1 of the integration API
- 9dff6c5: Add Linear integration
- 6e144c5: Add command "gitbook unpublish" to remove an integration
- 4f6e234: Add CLI argument '--organization' or environment variable 'GITBOOK_ORGANIZATION' to override with which organization the publish command will run with
- ce12efa: Publish custom blocks defined in the manifest

### Patch Changes

- a1b68dd: Prioritize environment variable when setting configuration value
- a2bba42: Interpolate environment variables in the manifest' secrets using \${{ env.SOMETHING }}
- 704ae2b: Added the Plausible and Fathom integrations.

  Also added some logic to load script with the `.raw.js` extension as text in the integrations. This should make sure
  that script injection is as seamless to develop as the other parts of teh integration by allowing us to write code
  in script file, then loading it as a script during the build process.

- 44d577c: Log the url of the newly published integration
- a472e04: Warn about missing environment variables used in secrets
- Updated dependencies [f0c07cb]
- Updated dependencies [782d91b]
  - @gitbook/api@null

## 0.0.1

### Patch Changes

- d588454: Add support for publishing preview images and external links
