# @gitbook/api

## 0.228.0

### Minor Changes

- d72279e: Add `de-informal` to the `TranslationLanguage` enum (informal German interface language).

## 0.227.0

### Minor Changes

- d4388f5: Bump API to latest version.

## 0.226.0

### Minor Changes

- bea16b7: Bump API to latest version, with the MCP connect button setting.

## 0.225.0

### Minor Changes

- dd88c40: Add types for site change request previews, including the selector in URL resolution and the saved site revision on the change request.

## 0.224.0

### Minor Changes

- ceb21dd: Bump API to latest version.

## 0.223.0

### Minor Changes

- 6661806: Bump API to latest version.

## 0.222.0

### Minor Changes

- 3b5e706: Bump API to latest version.

## 0.221.0

### Minor Changes

- 4dae301: Regenerate `@gitbook/api` and `@gitbook/cli` from the latest OpenAPI spec with `resultsCount` on `SiteInsightsEventSearchTypeQuery`.

## 0.220.0

### Minor Changes

- 82934a1: Bump API and CLI to update type for Updates block

## 0.219.0

### Minor Changes

- 3b2f48b: Regenerate the API client and CLI from the latest OpenAPI spec.

## 0.218.0

### Minor Changes

- a485982: Add `site:url:query` integration scope and `canAccessUrlQuery` on `ContentKitRenderOutputElement`.

## 0.217.0

### Minor Changes

- 90b06ee: Regenerate the API client and CLI from the latest OpenAPI spec.

## 0.216.0

### Minor Changes

- dc26e4a: Add `canonicalUrl` to the external redirects of published content URL lookups: the public URL of the requested resource, which differs from the requested URL on sites served through a proxy.

## 0.215.0

### Minor Changes

- 6af7038: Add heading-4 to type enum in DocumentBlockHeading

## 0.214.0

### Minor Changes

- faf3909: Add authored page keywords to document pages, change request page metadata and page change attributes.

## 0.213.0

### Minor Changes

- c141380: Regenerate the API client and CLI from the current OpenAPI schema. Adds the endpoints that read a site's content and OpenAPI specs at a site revision, and `siteRevision` on resolved site content. `PublishedSiteContent` now types `revision`, `changeRequest` and `siteRevision` as mutually exclusive, so narrow the content before reading one of them.

## 0.212.0

### Minor Changes

- 2084c5a: Add `revokedAt` to personal API tokens, set when a token is revoked. Deprecate `revoked` field.

## 0.211.0

### Minor Changes

- 85d4090: Regenerate the API client and CLI from the current OpenAPI schema. Merge revisions can come from space or site change requests. The API may omit the source when the caller cannot view the site change request.

## 0.210.0

### Minor Changes

- c5a4983: Add an optional `target` (`self` or `blank`) to inline links, so a link can open in the same tab or a new tab.

## 0.209.1

### Patch Changes

- 3f1c362: License the `@gitbook/api` package under Apache-2.0.

## 0.209.0

### Minor Changes

- 92a6f32: Bump API version

## 0.208.0

### Minor Changes

- 4a4ab12: Add `secondaryColor` to site customization styles and `$secondary` to document text colors.

## 0.207.0

### Minor Changes

- 5763440: Add `condition` to site section groups (read, create and update).

## 0.206.0

### Minor Changes

- 7900e3a: Updates to align api validator with document model

## 0.205.0

### Minor Changes

- e2423f9: Bump API to include `scope` on search button actions

## 0.204.0

### Minor Changes

- 05af9b2: Bump API to include `tagTitle` on revision pages

## 0.203.0

### Minor Changes

- 4f2723f: Bump API to include `previousUrl` in site insights event locations
- a51c7bc: Add Ask AI click triggers tracking

## 0.202.0

### Minor Changes

- 142bfef: Bump API to include the anchors page layout option
- 55553e0: Bump API to include slug in tab's data properties

## 0.201.0

### Minor Changes

- 2d193ac: Add cachedMetadata property to the API revision call

## 0.200.0

### Minor Changes

- 95d1140: Bump API to expose the permanent flag on site redirects

## 0.199.0

### Minor Changes

- ea10371: Bump API

## 0.198.0

### Minor Changes

- e59c991: Bump API to 0.198.0 and regenerate CLI commands

## 0.197.0

### Minor Changes

- e6934d9: Bump API to expose external link site-structure nodes

## 0.196.0

### Minor Changes

- 4109cbf: Bump API & CLI to 0.196.0

## 0.195.0

### Minor Changes

- ae38b36: Bump API to expose new visitor.type prop

## 0.194.0

### Minor Changes

- a7d6ac2: Add page ids to site spaces
- bd799e8: Add custom greeting to AI assistant

## 0.193.0

### Minor Changes

- b4a0336: Bump API version

## 0.192.0

### Minor Changes

- bf57975: Minor API bump for new InlineButton action

## 0.191.0

### Minor Changes

- 6aa7fbb: Bump API

## 0.190.0

### Minor Changes

- 9bfc7f4: Bump API for prompt block data additions

## 0.189.0

### Minor Changes

- b2dc5f3: Bump API to 0.189.0

## 0.188.0

### Minor Changes

- 3be6159: Bump to 0.188.0

## 0.187.0

### Minor Changes

- 5c0dbb6: Bump API to latest version

## 0.186.0

### Minor Changes

- 4c4fc84: Bump 0.186.0

## 0.185.0

### Minor Changes

- 651e18d: Bump API version

## 0.184.0

### Minor Changes

- 3655d93: Bump API

## 0.183.1

### Patch Changes

- 48ed708: Update API

## 0.183.0

### Minor Changes

- 7a19945: Bump API version for renderIntegrationUI spec changes

## 0.182.0

### Minor Changes

- 17a85eb: Add support for icons in tab items

## 0.181.0

### Minor Changes

- 2eeed90: Update API with latest document block integration schema

## 0.180.0

### Minor Changes

- 8fcd14a: Update API client with latest OpenAPI spec.

## 0.179.0

### Minor Changes

- 4629e41: Update API client with latest OpenAPI spec.

## 0.178.0

### Minor Changes

- d12bbb0: Fix git sync export showing no commit message for computed revisions

## 0.177.0

### Minor Changes

- 4e27cbe: Bump API to latest version

## 0.176.0

### Minor Changes

- a419454: Bump API to latest version

## 0.175.0

### Minor Changes

- 21a4ec5: Bump API to latest version

## 0.174.0

### Minor Changes

- 16379b1: Bump API to use new localized fields

## 0.173.0

### Minor Changes

- 8e9e854: Bump API to support sticky table headers

## 0.172.0

### Minor Changes

- 3508d78: Bump API

## 0.171.0

### Minor Changes

- 4f86286: Update API client with latest OpenAPI spec.

## 0.170.0

### Minor Changes

- bde00d5: Bump API to expose login url for published site

## 0.169.0

### Minor Changes

- ad22455: Bump API

## 0.168.0

### Minor Changes

- d3a5fc8: Bump API to use the latest spec

## 0.167.0

### Minor Changes

- 9d92f77: Bump API

## 0.166.0

### Minor Changes

- c1a41ad: Update API client with latest OpenAPI spec.
- 6baff43: Bump API to use OpenAPI 3.1

## 0.165.0

### Minor Changes

- 30ca6c3: Bump API client

## 0.164.0

### Minor Changes

- ba33ced: Update API client with latest OpenAPI spec.

## 0.163.0

### Minor Changes

- ed24481: Update API client with latest OpenAPI spec.

## 0.162.0

### Minor Changes

- 3b3bd97: Update API client with latest OpenAPI spec.

## 0.161.0

### Minor Changes

- 5fedaf9: Bump API version

## 0.160.1

### Patch Changes

- 25d0e77: Use NPM trusted publishing for publishing the package.

## 0.160.0

### Minor Changes

- 55992f4: Add tags support on pages and updates

## 0.159.0

### Minor Changes

- 6048cf2: Bump 0.159.0

## 0.158.0

### Minor Changes

- 26bb94e: Bump 0.158.0

## 0.157.0

### Minor Changes

- 6733e2a: Update API to include new manifest limits

## 0.155.0

### Minor Changes

- 6db938f: Bump to 0.155.0 to include button actions

## 0.154.0

### Minor Changes

- 1ddf69b: Bump API to include customization.ai.suggestions

## 0.153.0

### Minor Changes

- 1e03949: Bump GitBook API

## 0.152.1

### Patch Changes

- 7cb9bbc: Bump GitBook API

## 0.152.0

### Minor Changes

- de9f017: Bump API

## 0.151.0

### Minor Changes

- 526e63a: Bump API to latest version

## 0.150.0

### Minor Changes

- b485c8a: bump api changelog-props

## 0.149.0

### Minor Changes

- d7b4c43: Bump API to use the latest spec

## 0.148.0

### Minor Changes

- 5c9aabe: bump api including updates

## 0.147.0

### Minor Changes

- b0fcacf: Update api for search results ancestors

## 0.146.0

### Minor Changes

- 70c7d11: Bump API version

## 0.145.0

### Minor Changes

- 2b5f94a: add page cover resizing

## 0.144.0

### Minor Changes

- dd6352d: Update API

## 0.143.2

### Patch Changes

- 900d88d: Bump API version

## 0.143.1

### Patch Changes

- 2e86c87: Bump API version to update Space content API endpoints

## 0.143.0

### Minor Changes

- 7a8ee22: Introduce the Webhook integration and bumps api and cli to latest openapi spec.

## 0.142.0

### Minor Changes

- 096b155: Bump to use the latest API spec

## 0.141.0

### Minor Changes

- 0497150: Update API client with latest OpenAPI spec.

## 0.140.0

### Minor Changes

- 3207736: Deprecate search scope API param

## 0.139.0

### Minor Changes

- d80f7f3: Support setting objectFit on cards cover images

## 0.138.0

### Minor Changes

- 8dff8d6: Update API client with latest OpenAPI spec.

## 0.137.0

### Minor Changes

- ac1b6e5: Bump @gitbook/api to use the latest API spec

## 0.136.0

### Minor Changes

- 21e2539: Update API client with latest OpenAPI spec.

## 0.135.0

### Minor Changes

- c1caf3e: Update API client with latest OpenAPI spec.

## 0.134.0

### Minor Changes

- 9f92c1f: Bump @gitbook/api to use the latest API spec

## 0.133.0

### Minor Changes

- 7a26de2: Bump @gitbook/api to use latest spec

## 0.132.0

### Minor Changes

- 41e242f: Update API client with latest OpenAPI spec.

## 0.131.0

### Minor Changes

- b72b44b: Bump @gitbook/api to use latest spec

## 0.130.0

### Minor Changes

- 4d07deb: Bump @gitbook/api to use the latest spec

## 0.129.0

### Minor Changes

- 4b359c7: Update API client with latest OpenAPI spec.

## 0.128.0

### Minor Changes

- 8edbe3b: Bump to include AI assistant in API schema

## 0.127.0

### Minor Changes

- 4db20d3: Bump API to use the latest OpenAPI spec

## 0.126.0

### Minor Changes

- ada360e: Update API client with latest OpenAPI spec.

## 0.125.0

### Minor Changes

- 365b77e: Update API client with latest OpenAPI spec.

## 0.124.0

### Minor Changes

- c33c32e: Bump API to use the latest spec

## 0.123.0

### Minor Changes

- b67367a: Update API client with latest OpenAPI spec.

## 0.122.0

### Minor Changes

- 59a8ccc: Update API with latest OpenAPI spec.

## 0.121.0

### Minor Changes

- 40bf04e: Update API client with latest OpenAPI spec.

## 0.120.0

### Minor Changes

- dfc36e3: Update API client with latest OpenAPI spec.

## 0.119.0

### Minor Changes

- 7fa5586: Update API client with latest OpenAPI specification.

## 0.118.0

### Minor Changes

- 9bdef53: Bump to add customization options: `depth` style and `circular` corner style option

## 0.117.1

### Patch Changes

- a9192a5: Bump API version for resizable columns.

## 0.117.0

### Minor Changes

- 3225e22: Update API with latest OpenAPI spec version.

## 0.116.0

### Minor Changes

- 464a113: Increment API minor version

## 0.115.0

### Minor Changes

- 6d36fa0: Bump API client to latest spec version

## 0.114.0

### Minor Changes

- 202ff3d: Bump api to use the latest spec

## 0.113.0

### Minor Changes

- aaad92c: Bump GitBook API version.

## 0.112.0

### Minor Changes

- 7fe583c: Bump @gitbook/api to use the latest spec

## 0.111.0

### Minor Changes

- 675f801: Bump API client with latest OpenAPI spec

## 0.110.0

### Minor Changes

- dd54834: Bump API client with latest OpenAPI spec

## 0.109.0

### Minor Changes

- 0ad4713: Bump API

## 0.108.0

### Minor Changes

- 7714abe: Bump @gitbook/api to use the latest OpenAPI spec

## 0.107.0

### Minor Changes

- ff77f54: Add `ai` object to site customization

## 0.106.0

### Minor Changes

- c3431ff: Update API client with latest translations API

### Patch Changes

- 60e18d0: Update API client with latest OpenAPI spec

## 0.105.0

### Minor Changes

- 64be7d6: Update API client with latest OpenAPI spec

## 0.104.0

### Minor Changes

- f505435: Bump API to use the latest spec

## 0.103.0

### Minor Changes

- 8e1b3e0: Update API client with latest OpenAPI spec

## 0.102.0

### Minor Changes

- 711dbf3: Update API client with latest OpenAPI spec

## 0.101.0

### Minor Changes

- b1b1931: Update API client with latest OpenAPI spec.

## 0.100.0

### Minor Changes

- 0cf871d: Bump API to include fonts updates

## 0.99.0

### Minor Changes

- 523ded0: Bump API - OpenAPI schemas

## 0.98.0

### Minor Changes

- 6341510: Bump API version to include search bar styles customization option

### Patch Changes

- f0d076e: Fix use of the API client in some Cloudflare environment where it throws "Illegal invocation"

## 0.97.0

### Minor Changes

- 4540a2b: Add support for a 'serviceBinding' options to pass a custom service binding
- f1616a0: Update API spec

## 0.96.1

### Patch Changes

- c24bcd1: Add support for OpenAPI operation block

## 0.96.0

### Minor Changes

- 7fbee58: Update API client with latest OpenAPI spec.

## 0.95.0

### Minor Changes

- 0d67d6e: Bump API version to include latest customization settings

## 0.94.0

### Minor Changes

- ac4735e: Update API client with latest OpenAPI spec

## 0.93.0

### Minor Changes

- 30caa3e: Update API with latest OpenAPI spec

## 0.92.0

### Minor Changes

- a5d441f: Bump API to include section groups and section description

## 0.91.0

### Minor Changes

- 5238e32: Update API client with latest OpenAPI spec

## 0.90.0

### Minor Changes

- a2fe83c: Update API client with latest OpenAPI spec

## 0.89.0

### Minor Changes

- ffe5fd1: Update with latest OpenAPI changes.

## 0.88.1

### Patch Changes

- 1950ba3: Improve error handling for streamed API operations.

## 0.88.0

### Minor Changes

- 3c684e6: Revert integration images for now and release API changes

## 0.87.0

### Minor Changes

- 4315745: Bump API for vertical alignment types

## 0.86.0

### Minor Changes

- 3111054: Bump API version to enable vertical-align in table text cells

## 0.85.0

### Minor Changes

- 55ca36f: Bump API version to expose new site insight events.

## 0.84.0

### Minor Changes

- e3d615d: Bump API version to expose site events tracking.

## 0.83.0

### Minor Changes

- 70e35fb: Bump API version to expose redirectOnError query param for getPublishedContentByURL

## 0.82.0

### Minor Changes

- d7583bd: Bump API version to include latest sidebar customization settings

## 0.81.0

### Minor Changes

- 5c14848: Bump GitBook API.

## 0.80.1

### Patch Changes

- 879203a: Fix an issue where body data was not passed when using a streamed endpoint. It allows body data to be passed to POST endpoints that stream their response.

## 0.80.0

### Minor Changes

- 610c240: Bump @gitbook/api version for customization settings (tint)

## 0.79.0

### Minor Changes

- 9dd3c5f: Bump @gitbook/api version to include latest tint customization options

## 0.78.0

### Minor Changes

- 139e499: Bump @gitbook/api to use the latest OpenAPI spec

## 0.77.0

### Minor Changes

- c3a7bb5: Bump @gitbook/api to use the latest OpenAPI spec

## 0.76.0

### Minor Changes

- 672a718: Bump @gitbook/api to use the latest OpenAPI spec

## 0.75.0

### Minor Changes

- 763949e: Adding site space information to page views

## 0.74.0

### Minor Changes

- 825b8c1: Bump @gitbook/api to use the latest API spec

## 0.73.0

### Minor Changes

- 94036f0: Bump GitBook API to most recent version.

## 0.72.0

### Minor Changes

- 0f9bcb4: Bump @gitbook/api to use the latest API spec

## 0.71.0

### Minor Changes

- 788cc8a: Bump GitBook API to most recent version.

## 0.70.0

### Minor Changes

- fa8e361: Bump the gitbook API

## 0.69.0

### Minor Changes

- 6df6ac5: Update the API client with the latest OpenAPI specification

## 0.68.0

### Minor Changes

- 33e8900: Update the API client with the latest OpenAPI specification

## 0.67.0

### Minor Changes

- 597ba64: Bump @gitbook/api to use the latest OpenAPI spec

## 0.66.0

### Minor Changes

- 3b3316a: Bump @gitbook/api to use the latest OpenAPI spec

## 0.65.0

### Minor Changes

- 0cd6eb4: Update the API client with the latest OpenAPI specification

## 0.64.1

### Patch Changes

- 76f2716: Bump @gitbook/api to use the latest OpenAPI spec

## 0.63.0

### Minor Changes

- 5956e14: Bump @gitbook/api to use the latest OpenAPI spec

## 0.62.0

### Minor Changes

- af3d4b1: Update API client with latest OpenAPI spec.

## 0.61.0

### Minor Changes

- 0d9a2aa: Bump @gitbook/api to use the latest spec

## 0.60.0

### Minor Changes

- dfbbfb0: Update API client with latest OpenAPI spec

## 0.59.0

### Minor Changes

- 75466c1: Update API client with latest OpenAPI spec

## 0.58.0

### Minor Changes

- a04dfb8: Bump @gitbook/api to use the latest OpenAPI spec

## 0.57.0

### Minor Changes

- d3fcacc: Bump @gitbook/api to use the latest OpenAPI spec

## 0.56.0

### Minor Changes

- 436f5b6: Update API client with latest OpenAPI spec

## 0.55.0

### Minor Changes

- 8f8179d: Update API client with latest OpenAPI spec

## 0.54.0

### Minor Changes

- e3944b8: Adds new endpoint for searching specific to Sites

## 0.53.0

### Minor Changes

- 59ea476: Bump @gitbook/api to use the latest OpenAPI spec

## 0.52.0

### Minor Changes

- 35b8bf0: Add in source details when there is no AI answer

## 0.51.0

### Minor Changes

- 88c532b: Bump @gitbook/api to use the latest OpenAPI spec

## 0.50.0

### Minor Changes

- 5551561: Bump @gitbook/api to use latest API spec

## 0.49.0

### Minor Changes

- faa1893: Bump @gitbook/api to use the latest OpenAPI spec
- dd212a5: Bump @gitbook/api to use the latest spec

## 0.48.0

### Minor Changes

- 874462c: Bump @gitbook/api to use the latest OpenAPI spec

## 0.47.0

### Minor Changes

- 73b6d7b: Bump @gitbook/api to use the latest OpenAPI spec

## 0.46.0

### Minor Changes

- 38fc6b2: Updated getEmbedByUrlInSpace endpoint to include the integration name.

## 0.45.0

### Minor Changes

- 94067cb: Bump GitBook API.

## 0.44.0

### Minor Changes

- 65c7dc7: Bumping API and CLI package to use latest specs

## 0.43.0

### Minor Changes

- 6a01ef0: Bump API client to use the latest OpenAPI spec

## 0.42.0

### Minor Changes

- ddf1538: Bump API client to use the latest OpenAPI spec

## 0.41.0

### Minor Changes

- a568d01: Bump API client to use the latest OpenAPI spec

## 0.40.0

### Minor Changes

- 0eff9e8: Bump API client to use the latest OpenAPI spec

## 0.39.0

### Minor Changes

- 8a6c869: Bump the version of the GitBook API

## 0.38.0

### Minor Changes

- ca87848: Update the API client with the latest OpenAPI specification

## 0.37.0

### Minor Changes

- 2fe33b4: Update the API client with the latest OpenAPI specification

## 0.36.0

### Minor Changes

- 2cddf6a: Update API client with latest OpenAPI spec

## 0.35.0

### Minor Changes

- a04e370: Add synced block endpoints

## 0.34.0

### Minor Changes

- e3fdaae: Store the original error message as GitBookAPIError.errorMessage

## 0.33.0

### Minor Changes

- 17099cf: Use fetch and a custom EventSource parsing to support node/browser/worker for streaming operations

## 0.32.0

### Minor Changes

- aadb319: Use a custom EventSource client to support Cloudflare Worker environments

## 0.31.0

### Minor Changes

- 0961cf4: Improve streaming client to support last "done" message and throw error event

## 0.30.0

### Minor Changes

- 41f811e: Update the API client with the latest OpenAPI specification and add support for streaming operations.

## 0.29.0

### Minor Changes

- d5ba3df: Update API client with latest OpenAPI spec

## 0.28.0

### Minor Changes

- 4cb31e9: Bump @gitbook/api to use the latest openAPI spec

## 0.27.0

### Minor Changes

- 46c9686: Allow passing a `userAgent` to the API client (`@gitbook/api`) and set a default user-agent for all integrations

## 0.26.0

### Minor Changes

- 980a262: Update API client with latest OpenAPI spec

## 0.25.0

### Minor Changes

- d43bc17: Update api client with latest OpenAPI spec

## 0.24.0

### Minor Changes

- 73a437c: Publicly expose type for endpoint / authToken

## 0.23.0

### Minor Changes

- ad9df8e: Update API client with latest OpenAPI spec

## 0.22.0

### Minor Changes

- 5598f59: Update API client with latest OpenAPI spec

## 0.21.0

### Minor Changes

- 4e17700: Update API client with latest OpenAPI spec

## 0.20.1

### Patch Changes

- 0bcacd8: Throw error instead of Response in API client

## 0.20.0

### Minor Changes

- a63371a: Update swagger-typescript-api and fix passing signal to requests

## 0.19.0

### Minor Changes

- b0a616e: Update api client with latest OpenAPI spec (`cover` in `RevisionPageDocument)

## 0.18.0

### Minor Changes

- 7318cb3: Update API client with latest OpenAPI changes

## 0.17.0

### Minor Changes

- f358a79: Update API client with latest OpenAPI spec and pass request data to errors

## 0.16.0

### Minor Changes

- 1c45194: Update API client with latest OpenAPI spec

## 0.15.0

### Minor Changes

- 634cd65: Bump API client to use the latest spec

## 0.14.0

### Minor Changes

- 619e1e9: Update api client with latest OpenAPI spec

## 0.13.0

### Minor Changes

- 4a45acf: Update OpenAPI spec for API client to get customization API

## 0.12.0

### Minor Changes

- 1a823ae: Update API client with latest OpenAPI spec

## 0.11.1

### Patch Changes

- 531c11c: Document the @gitbook/api package and update the OpenAPI spec

## 0.11.0

### Minor Changes

- 5f9c5c9: - Bump API client to use the latest spec
  - Update CLI to use the latest manifest with target support

## 0.10.0

### Minor Changes

- 2f49b3f: Bump API client to use the latest OpenAPI spec

## 0.9.0

### Minor Changes

- 4affdac: Add ContentKit support for codeblock element for input

## 0.8.0

### Minor Changes

- 691bc05: Bump API client to use the latest spec

## 0.7.0

### Minor Changes

- 0e469e0: Bump API client to use the latest spec

## 0.6.0

### Minor Changes

- d7d3f37: - Bump @gitbook/api client to use the latest Gitbook API spec

## 0.5.0

### Minor Changes

- a2d3bc3: - Bump @gitbook/api client to use the latest Gitbook API spec

## 0.4.0

### Minor Changes

- 51eca27: Bump client to use the latest gitbook API spec

## 0.3.0

### Minor Changes

- 5c68046: Output both esm and cjs for @gitbook/api

## 0.2.2

### Patch Changes

- bd01cd4: Output @gitbook/api build in ESM format

## 0.2.1

### Patch Changes

- 357eedd: Point main and types properly in package.json

## 0.2.0

### Minor Changes

- d27de5f: Publish @gitbook/api to NPM

## null

### Patch Changes

- f0c07cb: Throw a GitBookAPIError when api is returning a non-2XX response
- 782d91b: Add new "createInstallationClient" to initialize an API client for an installation
