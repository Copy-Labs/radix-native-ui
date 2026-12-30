# Release process

> This is a work-in-progress document and will be updated as we refine our release process.

## Release strategy

We track versions during the pull request process. As features are added, modified or improved it's important to keep track of these via versioning.

### Tracking version changes

This is currently done manually. PRs that fix bugs or add features should include an addition to `packages/radix-ui-themes-native/CHANGELOG.md` under a new version heading. The actual release version may differ, so be sure to double check this at publish time.

### Publishing a stable release

1. Checkout latest `main`
2. Run `pnpm clean && pnpm i && pnpm build:pkg`
3. Run `pnpm lint` and ensure there are no errors
4. Update the version in `packages/radix-ui-themes-native/package.json` and ensure the changelog is up to date
5. Run `pnpm publish -r` to publish the new version (publishes only the workspace package; confirm `dist/` is built first with `pnpm build`)

- If publishing a pre-release version, use `pnpm publish -r --tag <tag>`, where `<tag>` is the pre-release tag (e.g. `alpha`, `beta`, `rc`)

## Updating documentation

Documentation lives in the [`docs/`](./docs) directory of this repository (Mintlify config in [`docs/docs.json`](./docs/docs.json)):

1. Update [`packages/radix-ui-themes-native/CHANGELOG.md`](./packages/radix-ui-themes-native/CHANGELOG.md) under the new version heading
2. Update any affected component or theming pages under `docs/`
3. Verify `pnpm typecheck`, `pnpm test`, and `pnpm build:pkg` pass before publishing
