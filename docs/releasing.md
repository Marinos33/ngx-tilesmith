# Releasing

A release is a tag. Pushing `v22.3.0` runs `.github/workflows/release.yml`, which checks the versions, lints, builds, tests, publishes on npm, then creates the GitHub release with the notes of `CHANGELOG.md`. A version with a suffix (`22.4.0-rc.0`) goes to the npm tag `next`.

The package major is the Angular major. A published version can never be used again, even after it is removed.

## Steps

1. Set the same version in `package.json` and `projects/ngx-tilesmith/package.json`, then run `npm install --package-lock-only`.
2. In `CHANGELOG.md`, rename `## Unreleased` to `## 22.3.0`.
3. Check with `node scripts/check-release.mjs v22.3.0`, and merge into `main`.
4. Tag the merge commit and push the tag: `git tag v22.3.0` then `git push origin v22.3.0`.

## npm access

There is no npm token. npm trusts this repository's `release.yml` through [trusted publishing](https://docs.npmjs.com/trusted-publishers), which also signs where the package was built (provenance).

It is set up once, by the owner of the npm account with two-factor authentication on, after a first version was published by hand:

```bash
npm trust github ngx-tilesmith --file release.yml --repo Marinos33/ngx-tilesmith --allow-publish
```

npm drops this setting if no release succeeds within two days. Renaming `release.yml` breaks it: run `npm trust list ngx-tilesmith`, `npm trust revoke ngx-tilesmith --id <id>`, then create it again.
