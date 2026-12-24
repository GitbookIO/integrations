# Welcome to GitBook's contributing guide!

Thank you for investing your time in contributing to our integration platform! Any contribution you make will be reviewed by our team.

In this guide, you'll learn the differnt ways you can contribute to our platform!

## Types of Contributions

This repository contains code related to different parts of our integration platform. Depending on what you'd like to contribute to, head to the section below to find the necessary steps.

### Issues

#### Create a new issue

If you spot a problem within a repository, [search if an issue already exists](https://docs.github.com/en/github/searching-for-information-on-github/searching-on-github/searching-issues-and-pull-requests#search-by-the-title-body-or-comments). If a related issue doesn't exist, you can open a new issue [here](https://github.com/GitbookIO/integrations/issues/new/choose)!

Please make sure any added issues are

- Descriptive
- Thoughtful
- Organized

We recommend adding as many relevant links, minimal reproductions of the issue, and other materials that will help our team solve the issue fast.

#### Solve an issue

If you're interested in solving an issue in our repository, start by scanning through it's exisiting issues to find one that you're interested in working on. If you find an issue to work on, you are welcome to open a PR with a fix. See the following sections below for more information on contributing for specific sections.

### Integrations
The integrations found in this repository are owned and maintained by the GitBook organization. If you're interested in creating your own integration - you can! Head to our [getting started guide](https://developer.gitbook.com/getting-started/setup-guide) to build your first integration.

If you're interested in contributing to any of our already published integrations that live in [/integrations](../integrations/), you're more than welcome to add or update any changes you think would make our integrations better. Every contribution will be reviewed and tested by our team.

### Packages
You're also welcome to contribute updates or improvements to the packages living in [/packages](../packages/). Head to each package's documentation page to learn more about what each one does.

`@gitbook/cli`: https://gitbook.com/docs/developers/integrations/reference
`@gitbook/api`: https://gitbook.com/docs/developers/gitbook-api/overview
`@gitbook/runtime`: https://gitbook.com/docs/developers/integrations/runtime

#### Releasing packages

Package releases are driven by [changesets](https://github.com/changesets/changesets). Add one with `bun run changeset` (or write a `.changeset/*.md` file by hand) describing the change and the version bump for each affected package. Merges to `main` are then versioned and published automatically by the release workflow.

The integrations in this repository are published only by these workflows: staging from `release.yaml` on each merge to `main`, production from `production.yaml` when an integration's release is published. They authenticate with the workflow's GitHub OIDC token, so `gitbook integration publish` from a laptop is refused for them, whatever token it uses.

In both workflows, a preparation job builds the Workers, static assets, and Pages Functions without
deployment credentials. A second job publishes the Workers, and a third verifies the prepared Pages
files and uploads them. All integrations share one Pages project per environment, so an older run
skips the upload if Pages already serves assets from a newer commit. Each production release waits
for one approval, of the `production` environment, before the Worker publish. The Pages upload follows
it without another approval. The prepared files are kept for 30 days, as long as GitHub lets a job wait for approval.

Before switching workflows, put the staging Pages project in a separate Cloudflare account
and verify its asset URLs and Functions. Set the repository variables `STAGING_PAGES_ACCOUNT_ID`
and `PRODUCTION_PAGES_ACCOUNT_ID` to the accounts that own the respective projects.
Issue one Pages Write token per account, restricted to that account alone. Store
`STAGING_PAGES_API_TOKEN` in the `staging` GitHub environment and `PRODUCTION_PAGES_API_TOKEN`
in a `production-pages` environment that allows only `@gitbook/integration-*` tags and has no required
reviewers. Keep both token names exclusive to their
environments. During the release pause, revoke the old shared Cloudflare token and remove the
repository secret `CLOUDFLARE_PAGES_API_TOKEN` before resuming staging builds.

Tags older than the integration's highest published version are refused, so re-running an earlier
release does not roll an integration back. To undo a release, publish a higher version. A rotated secret
also needs a higher version in production, and a new push to `main` in staging.

Deploy Pages manually only from a commit on `main`. The workflows refuse to replace assets from a commit
outside their history. To recover, deploy again with `--commit-hash` set to a commit on `main`.

##### Bumping `@gitbook/api` also bumps `@gitbook/cli`

The `gitbook` CLI generates its command tree from the GitBook OpenAPI spec at build time. When you bump `@gitbook/api`, add a `@gitbook/cli` changeset in the same PR so the CLI is regenerated and republished with the new spec. A single changeset file can bump both:

```markdown
---
'@gitbook/api': minor
'@gitbook/cli': patch
---

Bump API to 0.x.0 and regenerate CLI commands
```

You don't need to run codegen or commit anything generated — the CLI's commands are regenerated from the live spec during the release build. This is the only extra step. A CI check (`Changeset guard`) fails any PR that bumps `@gitbook/api` without a pending `@gitbook/cli` changeset.

## Contributing

### Tooling
To start, make sure you have the appropriate tooling installed on your machine:

- [Set up Git](https://docs.github.com/en/get-started/quickstart/set-up-git)
- [Install NodeJS](https://nodejs.org/en/download/)

### Make changes locally

1. Fork the repository.

- Using GitHub Desktop:

  - [Getting started with GitHub Desktop](https://docs.github.com/en/desktop/installing-and-configuring-github-desktop/getting-started-with-github-desktop) will guide you through setting up Desktop.
  - Once Desktop is set up, you can use it to [fork the repo](https://docs.github.com/en/desktop/contributing-and-collaborating-using-github-desktop/cloning-and-forking-repositories-from-github-desktop)!

- Using the command line:

  - [Fork the repo](https://docs.github.com/en/github/getting-started-with-github/fork-a-repo#fork-an-example-repository) so that you can make your changes without affecting the original project until you're ready to merge them.

- GitHub Codespaces:
  - [Fork, edit, and preview](https://docs.github.com/en/free-pro-team@latest/github/developing-online-with-codespaces/creating-a-codespace) using [GitHub Codespaces](https://github.com/features/codespaces) without having to install and run the project locally.

2. Create a working branch and start with your changes!

### Commit your update

[Commit your changes](https://github.com/git-guides/git-commit) once you are happy with them. See [Atom's contributing guide](https://github.com/atom/atom/blob/master/CONTRIBUTING.md#git-commit-messages) to know how to use emoji for commit messages!

Once your changes are ready, don't forget to self-review your code to double check that your chagnes are ready to be added.

### Pull Request

When you're finished with the changes, [create a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request), also known as a PR.

- Don't forget to [link PR to issue](https://docs.github.com/en/issues/tracking-your-work-with-issues/linking-a-pull-request-to-an-issue) if you are solving one.
- Enable the checkbox to [allow maintainer edits](https://docs.github.com/en/github/collaborating-with-issues-and-pull-requests/allowing-changes-to-a-pull-request-branch-created-from-a-fork) so the branch can be updated for a merge.
  Once you submit your PR, a GitBook team member will review your proposal. We may ask questions or request for additional information.
- We may ask for changes to be made before a PR can be merged, either using [suggested changes](https://docs.github.com/en/github/collaborating-with-issues-and-pull-requests/incorporating-feedback-in-your-pull-request) or pull request comments. You can apply suggested changes directly through the UI. You can make any other changes in your fork, then commit them to your branch.
- As you update your PR and apply changes, mark each conversation as [resolved](https://docs.github.com/en/github/collaborating-with-issues-and-pull-requests/commenting-on-a-pull-request#resolving-conversations).
- If you run into any merge issues, checkout this [git tutorial](https://lab.github.com/githubtraining/managing-merge-conflicts) to help you resolve merge conflicts and other issues.

### Your PR is merged

Congratulations 🎉 

Thank you for your contribution! Once your PR is merged, your contributions will be publicly visible on the relevant repository.