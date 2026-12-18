- [使用](#使用)
- [总体](#总体)
- [本地开发](#本地开发)
- [记录变更](#记录变更)
- [升版本](#升版本)
- [自动发布](#自动发布)
- [安装和更新](#安装和更新)
- [总结](#总结)

```mermaid
flowchart TD
  A[Conventional Commits 提交] --> B["pnpm changeset:gen"]
  B --> C["pnpm changeset version"]
  C --> D[推送到 main]
  D --> E{version 变了?}
  E -->|是| F[Actions 打包并创建 Release]
  E -->|否| G[不打包]
  F --> H[固定下载地址指向新的 dmg]
```

## 使用

下载 [最新版 dmg](https://github.com/Samuel-luo/itunes-lyrics/releases/latest/download/itunes-lyrics.dmg)，打开后把 `lyrics.app` 拖进「应用程序」。

这个包是 ad-hoc 签名。浏览器下载会带上隔离标记，直接打开时系统会提示已损坏并要求移到废纸篓。先在终端去掉隔离：

```bash
xattr -dr com.apple.quarantine /Applications/lyrics.app
```

然后再打开 `lyrics.app`。每次重新下载后都要再执行一次。

## 总体

在 `main` 上用 [Conventional Commits](https://www.conventionalcommits.org/) 提交。发版时先生成 changeset，再升版本并推送。`package.json` 的 `version` 变化后，GitHub Actions 打 macOS 包并创建 Release。

## 本地开发

```bash
pnpm install
pnpm dev
```

只在本机出包、不上传：

```bash
pnpm build:mac
pnpm build:linux
```

`pnpm build:mac` 不会创建 GitHub Release。

## 记录变更

提交说明使用 Conventional Commits。`feat` 升 minor，带 `!` 或正文中有 `BREAKING CHANGE:` 升 major，`fix`、`chore` 等升 patch。

在 `main` 上执行：

```bash
pnpm changeset:gen
```

这条命令使用 [`@samuelluo/changeset-conventional-commits-root`](https://www.npmjs.com/package/@samuelluo/changeset-conventional-commits-root)，根据上次发版之后的 Conventional Commits，在 `.changeset/` 写入 markdown。

## 升版本

```bash
pnpm changeset version
```

[Changesets](https://changesets.dev/) 会抬高 `package.json` 的 `version`，写入 `CHANGELOG.md`，并自动做一次提交。把这次提交推到 `main`。

## 自动发布

`.github/workflows/release.yml` 在 `main` 上 `package.json` 变更时运行。只有 `version` 和上一次 `main` 不同才打包。

Actions 用 pnpm 12 在 macOS 上执行 `pnpm build:mac`，创建 Release `v${version}`。附件包括：

- `itunes-lyrics-${version}.dmg`
- `itunes-lyrics.dmg`
- 供 [electron-updater](https://www.electron.build/docs/features/auto-update/) 使用的 zip、blockmap 和 `latest-mac.yml`

当前包是 ad-hoc 签名，没有公证。自动更新可以检查到新版本，安装需要 Developer ID 签名后才能被系统接受。

## 安装和更新

固定下载地址：

```text
https://github.com/Samuel-luo/itunes-lyrics/releases/latest/download/itunes-lyrics.dmg
```

已安装的正式包启动时会检查 GitHub Release 里的新版本。下载完成后通知用户，退出应用时安装。

## 总结

下载固定链接的 dmg，去掉隔离后再打开应用。日常用 Conventional Commits 提交。发版时执行 `pnpm changeset:gen` 和 `pnpm changeset version`，再把升版本的提交推到 `main`。Actions 发布带版本号和固定文件名的 dmg，固定链接始终指向最新正式版。
