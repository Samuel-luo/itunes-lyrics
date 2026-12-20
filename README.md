English | [中文](README.zh.md)

- [Install](#install)
- [First launch](#first-launch)
- [Usage](#usage)
- [Updates](#updates)
- [Development](#development)
- [Contributing](#contributing)
- [Summary](#summary)

```mermaid
flowchart TD
  A[Download dmg] --> B[Drag lyrics.app to Applications]
  B --> C[Remove quarantine]
  C --> D[Open lyrics.app]
  D --> E[Play a song]
  E --> F[Lyrics follow playback]
```

# itunes-lyrics

A macOS desktop overlay that shows synced lyrics for the currently playing song.

## Install

Download the [latest dmg](https://github.com/Samuel-luo/itunes-lyrics/releases/latest/download/itunes-lyrics.dmg), then drag `lyrics.app` into Applications.

Fixed download URL:

```text
https://github.com/Samuel-luo/itunes-lyrics/releases/latest/download/itunes-lyrics.dmg
```

## First launch

This build is ad-hoc signed. A browser download adds a quarantine flag, so macOS may say the app is damaged and ask you to move it to the Trash. Remove the flag in Terminal first:

```bash
xattr -dr com.apple.quarantine /Applications/lyrics.app
```

Then open `lyrics.app`. Repeat this after every new download.

## Usage

Open `lyrics.app`, then play a song in Music, Spotify, or a browser. The window shows the track title, artist, album, and player, and the lyrics scroll with playback.

Hover the window to use the toolbar:

- Lyrics list: refresh results, or pick another lyrics version
- Offset: move lyrics earlier or later by 0.5 seconds; check **All songs** to apply the offset globally
- Color: set title, current line, and other lines, including opacity
- Pin: hide the other controls; hover the pin to click it again and unpin

## Updates

An installed release checks GitHub Releases for a newer version on launch. After the download finishes, the app notifies you and installs the update when you quit.

## Development

See [DEVELOPMENT.md](DEVELOPMENT.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Questions and ideas go to Discussions. Bugs and feature requests go to Issues. Code changes go to pull requests. An issue is optional.

## Summary

Download the dmg from the fixed link, remove quarantine, and open the app. Play a song and the lyrics follow along. Use the toolbar to switch lyrics, adjust timing and colors, or pin the window. Installed releases check for updates on launch.
