[English](README.md) | 中文

- [安装](#安装)
- [首次打开](#首次打开)
- [使用](#使用)
- [更新](#更新)
- [开发](#开发)
- [贡献](#贡献)
- [总结](#总结)

```mermaid
flowchart TD
  A[下载 dmg] --> B[把 lyrics.app 拖进应用程序]
  B --> C[去掉隔离标记]
  C --> D[打开 lyrics.app]
  D --> E[播放歌曲]
  E --> F[歌词跟随播放]
```

# itunes-lyrics

macOS 桌面歌词窗口，显示当前正在播放歌曲的同步歌词。

## 安装

下载 [最新版 dmg](https://github.com/Samuel-luo/itunes-lyrics/releases/latest/download/itunes-lyrics.dmg)，打开后把 `lyrics.app` 拖进「应用程序」。

固定下载地址：

```text
https://github.com/Samuel-luo/itunes-lyrics/releases/latest/download/itunes-lyrics.dmg
```

## 首次打开

这个包是 ad-hoc 签名。浏览器下载会带上隔离标记，直接打开时系统会提示已损坏并要求移到废纸篓。先在终端去掉隔离：

```bash
xattr -dr com.apple.quarantine /Applications/lyrics.app
```

然后再打开 `lyrics.app`。每次重新下载后都要再执行一次。

## 使用

打开 `lyrics.app`，再在「音乐」、Spotify 或浏览器里播放歌曲。窗口会显示歌名、歌手、专辑和播放器，歌词随播放进度滚动。

把鼠标移到窗口上可以使用工具栏：

- 歌词列表：刷新结果，或切换其他歌词版本
- 歌词偏移：每次提前或延后 0.5 秒；勾选「所有歌曲」后对全部歌曲生效
- 颜色：设置标题、当前歌词、其他歌词的颜色和透明度
- 固定：隐藏其他控件；把鼠标移到固定按钮上，再点一次即可取消固定

## 更新

已安装的正式包启动时会检查 GitHub Release 里的新版本。下载完成后通知用户，退出应用时安装。

## 开发

见 [DEVELOPMENT.zh.md](DEVELOPMENT.zh.md)。

## 贡献

见 [CONTRIBUTING.zh.md](CONTRIBUTING.zh.md)。提问和想法走 Discussions。缺陷和功能需求走 Issue。代码改动走 pull request。Issue 可选。

## 总结

从固定链接下载 dmg，去掉隔离后打开应用。播放歌曲后歌词会跟着进度走。用工具栏可以切换歌词、调整时间和颜色，或固定窗口。已安装的正式包会在启动时检查更新。
