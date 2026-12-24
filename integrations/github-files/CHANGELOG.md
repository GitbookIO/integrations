# @gitbook/integration-github

## 0.3.0

### Minor Changes

- cf9c5cf: Connect GitHub Files through a GitHub App with read-only access to the repositories you select.

### Patch Changes

- Updated dependencies [d72279e]
  - @gitbook/api@0.228.0

## 0.2.9

### Patch Changes

- dc3f60b: Report recognized authentication, saved configuration and input failures with safe recovery guidance. Keep provider outages, rate limits and malformed responses unexpected, and preserve existing preview fallbacks and custom authentication responses.
- Updated dependencies [2084c5a]
- Updated dependencies [dc3f60b]
  - @gitbook/api@0.212.0
  - @gitbook/runtime@0.26.1

## 0.2.8

### Patch Changes

- 7d9cafb: Preserve the existing GitHub Files connection when an OAuth token exchange fails, and omit expiry metadata for non-expiring tokens.

## 0.2.7

### Patch Changes

- 16c96f1: Rebuild all built-in integrations with the updated runtime’s support for recoverable errors and safe handling of integration authentication failures.

## 0.2.6

### Patch Changes

- 6c91f6d: Update integrations to support new Oauth transaction Id
- Updated dependencies [6c91f6d]
- Updated dependencies [92a6f32]
  - @gitbook/runtime@0.25.0
  - @gitbook/api@0.209.0

## 0.2.5

### Patch Changes

- 5580f32: Restrict URL pattern for unfurling block

## 0.2.4

### Patch Changes

- 0bf599e: Fix Github files URL parsing
- Updated dependencies [8edbe3b]
  - @gitbook/api@0.128.0

## 0.2.3

### Patch Changes

- 8ac0f8d: Fix GitHub & GitLab files embed hide/show action

## 0.2.2

### Patch Changes

- 126f152: Update images to 2x exports

## 0.2.1

### Patch Changes

- 8a8a07d: Update preview images and old logos
- 8a8a07d: Update images

## 0.2.0

### Minor Changes

- ee488d1: Bump integrations' target

## 0.1.5

### Patch Changes

- 144bcc3: Fix errors and improve some messages
- Updated dependencies [0cd6eb4]
- Updated dependencies [4842312]
  - @gitbook/api@0.65.0
  - @gitbook/runtime@0.16.0

## 0.1.4

### Patch Changes

- 7d76dfb: Update integrations to use latest runtime and api client with `User-Agent`

## 0.1.3

### Patch Changes

- d648cc2: Release to use the latest runtime package

## 0.1.2

### Patch Changes

- Updated dependencies [51eca27]
  - @gitbook/api@0.4.0

## 0.1.1

### Patch Changes

- Updated dependencies [2b19969]
  - @gitbook/runtime@0.4.0
