<div align="center">

# ARISE `v1.1.1`

**From Zero to Unstoppable.**

![Version](https://img.shields.io/badge/version-1.1.1-1f6feb?style=for-the-badge)
![Linux](https://img.shields.io/badge/Linux-AppImage%20%C2%B7%20deb%20%C2%B7%20pacman-0a0a0a?style=for-the-badge&logo=linux&logoColor=white)
![Arch](https://img.shields.io/badge/Arch%20%2F%20CachyOS-supported-1793d1?style=for-the-badge&logo=archlinux&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-installer-0078d4?style=for-the-badge&logo=windows&logoColor=white)

*Stability release. Arch and CachyOS are now first-class.*

</div>

---

## Highlights

- **Arch / CachyOS fixed.** No more blank window after launch or update.
- **Native pacman package.** Install with one command.
- **Stable AppImage name.** Updates replace the file in place.
- **Gemini updated** to `gemini-3.5-flash-lite`.
- **Voice mode** is now fully cancellable.

---

## Fixes

### Arch Linux / CachyOS

| Problem | Fix |
| :-- | :-- |
| Blank window after update | GPU and shader caches are cleared automatically when the app version changes |
| Blank window on some GPU drivers | If the GPU process crashes, ARISE saves the choice and relaunches with software rendering |
| Renderer crash or failed load | Window reloads itself instead of staying blank |
| `The file is gone: ARISE-1.0.2.AppImage` in app managers | AppImage keeps one fixed file name, so updates overwrite the same path |

Force software rendering any time:

```bash
ARISE_NOGPU=1 ./ARISE-linux-x64.AppImage
```

### Prayer

- Prayer entry no longer shows in the sidebar when Prayer is turned **off** in Settings.
- Clicking it can no longer drop you onto the Dashboard by mistake.

### Onboarding

- Fixed the dashboard flashing between steps (Name, Age, Height, Weight, Hobbies).
- The overlay now fades in once, then stays solid.

### Voice (Nyxis)

- **Stop speaking** works in every state: listening, transcribing, thinking, speaking.
- Tap the mic while a reply is playing to cancel it and talk again.
- Late replies from a cancelled request are dropped, so no more stray "No reply" errors.
- Linux speech-dispatcher cancel quirk handled.

### AI

- Default Gemini model is now `gemini-3.5-flash-lite` for chat and voice transcription.
- Saved `gemini-2.5-flash` settings migrate automatically.

---

## New

### Official Arch Linux package

```bash
sudo pacman -U arise-1.1.1.pacman
```

Build from source with the included PKGBUILD:

```bash
cd packaging/arch/arise-bin
updpkgsums
makepkg -si
```

---

## Downloads

| Platform | File | Install |
| :-- | :-- | :-- |
| Arch / CachyOS | `arise-1.1.1.pacman` | `sudo pacman -U arise-1.1.1.pacman` |
| Any Linux | `ARISE-linux-x64.AppImage` | `chmod +x ARISE-linux-x64.AppImage && ./ARISE-linux-x64.AppImage` |
| Debian / Ubuntu | `arise_1.1.1_amd64.deb` | `sudo apt install ./arise_1.1.1_amd64.deb` |
| Windows | `ARISE Setup 1.1.1.exe` | Run the installer |

<details>
<summary><b>AppImage on Arch needs FUSE</b></summary>

```bash
sudo pacman -S fuse2
```

Or skip FUSE entirely:

```bash
./ARISE-linux-x64.AppImage --appimage-extract-and-run
```

</details>

<details>
<summary><b>Updating from an older AppImage</b></summary>

Remove the old `ARISE-1.0.x.AppImage` entry in your app manager and add the new `ARISE-linux-x64.AppImage` once. From now on updates keep the same path.

</details>

<details>
<summary><b>Still blank? Get the real error</b></summary>

```bash
./ARISE-linux-x64.AppImage
```

Run it from a terminal and open an issue with the output.

</details>

---

<div align="center">

[Full changelog](https://github.com/yourtoxic/arise/compare/v1.1.0...v1.1.1) &nbsp;·&nbsp; [Report an issue](https://github.com/yourtoxic/arise/issues)

</div>
