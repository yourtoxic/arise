<<<<<<< HEAD
# ARISE

A productivity, discipline and activity app for Linux, styled like a game "System" interface.
Turn real tasks into quests, earn XP, level up, and recover fairly when you miss a deadline.

=======
<div align="center">

# ARISE

**From Zero to Unstoppable.**

A productivity, discipline and activity app styled like a game "System" interface.
Turn real tasks into quests, earn XP, level up, and recover fairly when you miss a deadline.

![Version](https://img.shields.io/github/v/release/yourtoxic/arise?style=for-the-badge&color=1f6feb)
![Linux](https://img.shields.io/badge/Linux-AppImage%20%C2%B7%20deb%20%C2%B7%20pacman-0a0a0a?style=for-the-badge&logo=linux&logoColor=white)
![Arch](https://img.shields.io/badge/Arch%20%2F%20CachyOS-supported-1793d1?style=for-the-badge&logo=archlinux&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-installer-0078d4?style=for-the-badge&logo=windows&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-2ea043?style=for-the-badge)

</div>

>>>>>>> master
> **Unofficial fan project.** ARISE is inspired by the anime and manhwa *Solo Leveling*.
> It is not affiliated with or endorsed by its creators or publishers.
> All rights to *Solo Leveling* belong to their owners. No official art, music or logos are included.

<!-- Add a screenshot: put it at docs/screenshot.png, then uncomment -->
<!-- ![ARISE dashboard](docs/screenshot.png) -->

<<<<<<< HEAD
=======
---

>>>>>>> master
## Why ARISE

- Rewards consistency and real progress, not busyness
- Fair penalties: capped, visible, reversible, never harmful
- Easy restart after a bad day, no shaming
- Everything stays on your computer. No account, no tracking

<<<<<<< HEAD
=======
---

## Install

Get the latest build from the [Releases page](https://github.com/yourtoxic/arise/releases/latest).

| Platform | File | Install |
| :-- | :-- | :-- |
| Arch / CachyOS / Manjaro | `arise-<version>.pacman` | `sudo pacman -U arise-<version>.pacman` |
| Any Linux | `ARISE-linux-x64.AppImage` | `chmod +x ARISE-linux-x64.AppImage && ./ARISE-linux-x64.AppImage` |
| Debian / Ubuntu | `arise_<version>_amd64.deb` | `sudo apt install ./arise_<version>_amd64.deb` |
| Windows | `ARISE Setup <version>.exe` | Run the installer |

<details>
<summary><b>Arch / CachyOS notes</b></summary>

**AppImage needs FUSE:**

```bash
sudo pacman -S fuse2
```

Or run without FUSE:

```bash
./ARISE-linux-x64.AppImage --appimage-extract-and-run
```

**AUR-style build from the release AppImage:**

```bash
cd packaging/arch/arise-bin
updpkgsums
makepkg -si
```

**Blank window?** ARISE clears stale GPU caches after every update and switches to software rendering by itself if the GPU process crashes. To force it:

```bash
ARISE_NOGPU=1 ./ARISE-linux-x64.AppImage
```

Still blank? Start it from a terminal and read the output.

</details>

### Updates

- **AppImage**: checks GitHub Releases, downloads and installs in place. The file name stays the same, so app managers keep the path.
- **deb / pacman**: install the new package over the old one. Your data is kept.

Your data lives in the app data folder (Settings, About shows the path). Updating never touches it.

---

>>>>>>> master
## Features

| Area | What it does |
| --- | --- |
| Dashboard | Rank badge, level, XP bar, HP / MP / Stamina, five stats, daily quests, system messages |
| Quests | Priority, due time, repeat daily or weekly, subtasks, "Start for 5 min" button |
| Calendar | Month view, per-day details, add quests to any day, rest days marked |
| Status | 7-day planned vs cleared chart, focus chart, activity log, XP ledger |
| Skills | Learning tracker with session logs and revision reminders |
| Shadow Army | Focus timer ("dungeon"), unlocks shadow soldiers by total focus time. Each gives a small passive bonus |
| Puzzle | Dual N-Back, Nonograms (pixel art collection), Sudoku / Killer / Wordoku, Logic Grid, Block Puzzle. Daily challenges, saved progress, capped XP |
| Inventory | Badges for milestones |
<<<<<<< HEAD
| Nyxis (AI assistant) | Optional, rename it in Settings. Text chat and Voice mode (speak, hear replies). Read-only, suggestions only |
| Profile | Name, goal, avatar, rank title, lifetime totals |
| Prayer | Optional, off by default. Location based prayer times, countdown, rak’ah and rules, reminders, offline calculation |
| Guide | In-app instructions |
| Settings | Penalty config, rest days, reminders, data export and import |

### Fair penalty system
=======
| Nyxis (AI assistant) | Optional, rename it in Settings. Text chat and Voice mode. Read-only, suggestions only |
| Profile | Name, goal, avatar, rank title, lifetime totals |
| Prayer | Optional, off by default. Location based prayer times, countdown, rak’ah and rules, reminders, offline calculation. Hidden from the menu while turned off |
| Guide | In-app instructions |
| Settings | Penalty config, rest days, reminders, data export and import |

### First run

A short setup asks for name, age, height, weight and hobbies. Every step except the name can be skipped, and everything is editable later in Profile.

---

## Nyxis, the AI assistant

Bring your own API key. Keys are stored only on your computer, in a file readable by your user alone.

**Providers:** Gemini, Groq, OpenRouter, Mistral, NVIDIA, Cerebras, DeepSeek, Anthropic, and Ollama (local, no key needed).

- Default Gemini model: `gemini-3.5-flash-lite`
- Nyxis can read your app data to answer questions. It cannot change anything. It tells you which button to press and you decide.
- Replies follow the language you write in.

### Voice mode

1. Tap the mic and speak
2. Speech is transcribed by **Gemini** or **Groq (Whisper)**
3. Nyxis replies in text and, if enabled, out loud with your system voice

- **Stop speaking** works in every state: listening, transcribing, thinking, speaking
- Tap the mic while a reply is playing to cancel it and talk again
- Audio is recorded only while you are listening and is sent only to the speech provider you chose
- Linux: install `speech-dispatcher` for spoken replies

---

## Fair penalty system
>>>>>>> master

1. Deadline passes, then a grace period (default 30 min)
2. Neutral message: "Task overdue, choose your next step"
3. You choose: done late, reschedule, drop, or not done with an optional reason
4. Illness and emergency reasons give no penalty
5. At most one penalty per task, with daily and weekly XP caps
6. Every penalty comes with a recovery step. Finish it and the penalty is resolved
7. Wrong penalty? Appeal it. The reversal is logged

Penalties only ever cost XP and add a recovery task. Nothing else. All values are configurable.

<<<<<<< HEAD
### Stats and meters
=======
---

## Stats and meters
>>>>>>> master

- **HP**: discipline. Drops with penalties this week
- **MP**: focus minutes today out of 60
- **Stamina**: workout and water logged today
- **STR / AGI / INT / VIT / PER**: workouts, habits, quests and skills, water and recoveries, focus

Activity and wellness numbers are manual personal tracking, not medical advice.

<<<<<<< HEAD
## Install

### Download (recommended)

Get the latest build from the [Releases](../../releases) page.

**AppImage** (updates itself):
```bash
mkdir -p ~/Applications
mv ~/Downloads/ARISE-*.AppImage ~/Applications/
chmod +x ~/Applications/ARISE-*.AppImage
~/Applications/ARISE-*.AppImage
```
If it does not start: `sudo apt install libfuse2t64` (Ubuntu 24.04 and newer) or `libfuse2` (older).

**Debian package** (Ubuntu, Debian and derivatives):
```bash
sudo dpkg -i ~/Downloads/arise_*_amd64.deb
sudo apt -f install   # only if dependencies are missing
```
The package fixes the Chromium sandbox permission automatically after install.

### Build from source

Requirements: Node.js 20+ and npm, Git.

```bash
git clone https://github.com/YOURNAME/arise.git
=======
---

## Prayer times (optional)

Off by default. Turn it on in **Settings, Prayer**.

- Pick a calculation method and Asr school
- Choose your location by city search, IP detection, or manual coordinates. Nothing is sent until you press a button
- Times are calculated on your device and refreshed monthly from an online service when internet is available. Offline, the on-device calculation is used
- Reminders before and at prayer time, while ARISE is open or in the tray

Calculated times can differ from your local mosque timetable by a few minutes. Ask a qualified scholar for rulings.

---

## Build from source

```bash
git clone git@github.com:yourtoxic/arise.git
>>>>>>> master
cd arise
npm install
npm start
```

<<<<<<< HEAD
If you see a `chrome-sandbox` error when running from source:
```bash
sudo chown root:root node_modules/electron/dist/chrome-sandbox
sudo chmod 4755 node_modules/electron/dist/chrome-sandbox
```

Build packages:
```bash
npm run build:deb               # .deb only
npx electron-builder --linux    # AppImage and .deb, per package.json
```
Output goes to `dist/`.

## Your data

- Stored locally in `~/.config/arise/arise.json`
- Back up with Settings, then Export data. Restore with Import data
- Updating the app never deletes your data

## AI coach (optional)

- Off until you add your own Anthropic API key
- Data is sent only when you press a coach button: quest titles, priorities, due dates and counts
- The key is stored in `~/.config/arise/arise-key.json` with owner-only permissions. It is **plain text**, so use a key with a spending limit
- The coach never changes your quests on its own. You approve every change
- Skip it and the app works fully offline

## Project layout

```
main.js            Electron main process, file storage, AI coach request
preload.js         Safe bridge between main and page
renderer/
  index.html       Page shell
  style.css        Design system
  app.js           All screens and logic
build/             Icon and install scripts
```

## Contributing

Contributions are welcome. Small, focused pull requests are easiest to review.

1. Fork the repo and create a branch: `git checkout -b feature-name`
2. Make your change and test it with `npm start`
3. Check syntax: `node --check renderer/app.js`
4. Commit with a clear message and open a pull request

Guidelines:

- Keep the penalty system non-harmful: no shaming, no real-world punishments
- Do not rename existing saved fields. Add new fields with defaults so old saves keep working
- Do not add official *Solo Leveling* assets
- No telemetry or network calls without clear opt-in

Ideas: sound effects, bundled font, translations (Bangla and others), more activity types, accessibility improvements.

## Releasing (maintainers)

```bash
npm version minor        # or patch for small fixes
git push --follow-tags
```
GitHub Actions builds the packages and publishes a Release. The AppImage updates itself from it.

## License

[MIT](LICENSE) for the code in this repository. This does not cover *Solo Leveling* or any of its characters, names or artwork.
=======
| Command | Output |
| :-- | :-- |
| `npm run build:deb` | Debian / Ubuntu package |
| `npm run build:pacman` | Arch / CachyOS package |
| `npx electron-builder --linux AppImage` | AppImage |

Releases are built by GitHub Actions. Push a tag like `v1.1.1` and the workflow publishes the AppImage, deb, pacman package and Windows installer.

---

## Privacy

- No account, no analytics, no tracking
- All progress, notes and settings stay on your computer
- Network is used only for: update checks, your chosen AI provider, voice transcription, and optional prayer time lookups

---

## License

MIT. See [LICENSE](LICENSE).
>>>>>>> master
