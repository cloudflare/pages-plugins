# Filing a feature request or issue

Please file any feature requests or issues on the [Issues](https://github.com/cloudflare/pages-plugins/issues) page for this repository.

# Development

If an issue has been labelled as "validated", this indicates that we intend to work on it.

If you would like to contribute to this repository, for any non-trivial changes, please first open an issue to discuss the proposed change.

## Getting Started

1. Clone the repository
1. `npm i`
1. `npm run build`

Before opening a pull request, run `npm test` and `npm run check`. `npm run check:fix` fixes formatting and some lint findings.

## Changesets

When making a change, [add and commit a changeset as part of work](https://github.com/changesets/changesets/blob/main/docs/intro-to-using-changesets.md#adding-changesets). This allows us to automatically generate a CHANGELOG and to publish the updated package to npm.

`npx changeset` in the root of the monorepo and follow the prompts.
