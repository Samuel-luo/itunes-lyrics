English | [中文](DEVELOPMENT.zh.md)

- [Overview](#overview)
- [Local development](#local-development)
- [Record changes](#record-changes)
- [Bump version](#bump-version)
- [Auto release](#auto-release)
- [Summary](#summary)

```mermaid
flowchart TD
  A[Conventional Commits] --> B["pnpm changeset:gen"]
  B --> C["pnpm changeset version"]
  C --> D[Push to main]
  D --> E{version changed?}
  E -->|Yes| F[Actions builds and creates a Release]
  E -->|No| G[Skip packaging]
  F --> H[Fixed download URL points to the new dmg]
```

# Development

Commit on `main` with [Conventional Commits](https://www.conventionalcommits.org/). To release, generate a changeset, bump the version, and push. When `package.json` `version` changes, GitHub Actions builds the macOS package and creates a Release.

User install and usage: [README.md](README.md).

## Local development

```bash
pnpm install
pnpm dev
```

Build locally without uploading:

```bash
pnpm build:mac
pnpm build:linux
```

`pnpm build:mac` does not create a GitHub Release.

## Record changes

Commit messages use Conventional Commits. `feat` bumps minor. A `!` or `BREAKING CHANGE:` in the body bumps major. `fix`, `chore`, and similar types bump patch.

On `main`, run:

```bash
pnpm changeset:gen
```

This command uses [`@samuelluo/changeset-conventional-commits-root`](https://www.npmjs.com/package/@samuelluo/changeset-conventional-commits-root). It reads Conventional Commits since the last release and writes markdown files in `.changeset/`.

## Bump version

```bash
pnpm changeset version
```

[Changesets](https://changesets.dev/) raises `package.json` `version`, writes `CHANGELOG.md`, and creates a commit. Push that commit to `main`.

## Auto release

`.github/workflows/release.yml` runs on `main` when `package.json` changes. It packages only when `version` differs from the previous `main`.

Actions uses pnpm 12 on macOS to run `pnpm build:mac`, then creates Release `v${version}`. Assets include:

- `itunes-lyrics-${version}.dmg`
- `itunes-lyrics.dmg`
- zip, blockmap, and `latest-mac.yml` for [electron-updater](https://www.electron.build/docs/features/auto-update/)

The current package is ad-hoc signed and not notarized. Auto-update can detect a new version. Installation is accepted by the system after Developer ID signing.

## Summary

Develop locally with `pnpm install` and `pnpm dev`. Commit with Conventional Commits. To release, run `pnpm changeset:gen` and `pnpm changeset version`, then push the version bump to `main`. Actions publishes both a versioned dmg and a fixed filename, so the fixed download URL always points to the latest release.
