<div align="center">

<img src="build/icon.png" alt="ARISE" width="160" />

# ARISE

**From Zero to Unstoppable.**

A productivity, discipline and activity app styled like a game "System" interface.
Turn real tasks into quests, earn XP, level up, and recover fairly when you miss a deadline.

![Version](https://img.shields.io/github/v/release/yourtoxic/arise?style=for-the-badge&color=1f6feb)
![Linux](https://img.shields.io/badge/Linux-AppImage%20%C2%B7%20deb%20%C2%B7%20pacman-0a0a0a?style=for-the-badge&logo=linux&logoColor=white)
![Arch](https://img.shields.io/badge/Arch%20%2F%20CachyOS-supported-1793d1?style=for-the-badge&logo=archlinux&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-installer-0078d4?style=for-the-badge&logo=windows&logoColor=white)

</div>

> **Unofficial fan project.** ARISE is inspired by the anime and manhwa *Solo Leveling*.
> It is not affiliated with or endorsed by its creators or publishers.
> All rights to *Solo Leveling* belong to their owners. No official art, music or logos are included.

<!-- Main screenshot: put it at docs/screenshots/dashboard.png, then remove the comment markers -->
<!--
<p align="center"><img src="docs/screenshots/dashboard.png" alt="ARISE dashboard" width="900"></p>
-->

---

## Why ARISE

- Rewards consistency and real progress, not busyness
- Fair penalties: capped, visible, reversible, never harmful
- Easy restart after a bad day, no shaming
- Everything stays on your computer. No account, no tracking

---

## Screenshots


<table>
  <tr>
    <td align="center"><img src="build/screenshots/dashboard.png" alt="Dashboard"><br><sub>Dashboard</sub></td>
    <td align="center"><img src="build/screenshots/dungeon.png" alt="Dungeon"><br><sub>Dungeon</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="build/screenshots/quest.png" alt="Quests"><br><sub>Quests</sub></td>
    <td align="center"><img src="build/screenshots/army.png" alt="Shadow Army"><br><sub>Shadow Army</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="build/screenshots/vocu.png" alt="Vocu"><br><sub>Vocu</sub></td>
    <td align="center"><img src="build/screenshots/clock.png" alt="Clock"><br><sub>Clock</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="build/screenshots/alarm.png" alt="Alarm"><br><sub>Alarm</sub></td>
    <td align="center"><img src="build/screenshots/nyxis.png" alt="Nyxis"><br><sub>Nyxis</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="build/screenshots/prayer.png" alt="Prayer"><br><sub>Prayer</sub></td>
    <td align="center"><img src="build/screenshots/about.png" alt="About"><br><sub>About</sub></td>
  </tr>
</table>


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

**Blank window?** ARISE clears stale GPU caches after every update and switches to software rendering by itself if the GPU process crashes. To force it:

```bash
ARISE_NOGPU=1 ./ARISE-linux-x64.AppImage
```

Still blank? Start it from a terminal and read the output.

</details>

<details>
<summary><b>Spoken replies on Linux</b></summary>

If your system has no text-to-speech voices, install them:

```bash
sudo pacman -S espeak-ng speech-dispatcher      # Arch, CachyOS
sudo apt install espeak-ng speech-dispatcher    # Ubuntu, Debian
```

ARISE then speaks through `espeak-ng`. For a natural voice, pick **Gemini** as the reply voice in Nyxis, Voice settings.

</details>

### Updates

- **AppImage**: checks GitHub Releases, downloads and installs in place. The file name stays the same, so app managers keep the path.
- **deb / pacman**: install the new package over the old one. Your data is kept.

Your data lives in the app data folder (About shows the path). Updating never touches it.

---

## Features

| Area | What it does |
| --- | --- |
| Dashboard | Rank badge, level, XP bar, HP / MP / Stamina rings, quick stats, daily goals, daily quests, System messages, quote ticker |
| Quests | Priority, due time, repeat daily or weekly, subtasks, "Start for 5 min" button |
| Calendar | Month view, per-day details, add quests to any day, rest days marked |
| Status | 7-day planned vs cleared chart, focus chart, activity log, XP ledger |
| Skills | Learning tracker with session logs and revision reminders |
| Shadow Army | Dungeon gate with presets (15 / 25 / 45 / 60 / 90 min) and reward preview, full-screen focus timer, shadow soldiers unlocked by total focus time |
| Vocu | Daily vocabulary written by Nyxis. Saved and Draft lists with `.txt` export |
| Clock | Digital clock with themes, fonts and colors, plus an alarm manager (repeat, snooze, skip, sounds) |
| Puzzle | Dual N-Back, Nonograms, Sudoku / Killer / Wordoku, Logic Grid, Block Puzzle. Daily challenges, saved progress, capped XP |
| Inventory | Badges for milestones |
| Nyxis (AI assistant) | Text chat and Voice mode. Read-only, suggestions only |
| Profile | Name, goal, avatar, rank title, lifetime totals |
| Prayer | On by default, turn it off in Settings. Location based prayer times, countdown, rak’ah and rules, reminders, offline calculation |
| Guide | In-app instructions |
| Settings | Penalty config, rest days, reminders, data export and import |

### First run

A short setup asks for name, age, height, weight and hobbies. Every step except the name can be skipped, and everything is editable later in Profile.

---

## Vocu: daily vocabulary

1. Open **Vocu**, type a topic (for example `historical`), choose how many words (1 to 20) and press **Generate**.
2. Every word comes with part of speech, pronunciation, meaning, an optional Bangla meaning and an example.
3. The words stay for the whole day. New words can be generated the next day.
4. Tick a word when learned: **+1 XP** and it moves to **Saved**.
5. Words not ticked when the day ends move to **Draft** and cost **5 XP** each. Tick a Draft word later to move it to Saved.
6. **Export .txt** saves the Saved or Draft list. ARISE also keeps a copy in its data folder.

Vocu needs a provider and key in Nyxis (Provider and key).

---

## Clock and alarms

- **Clock**: digital time with seconds, date, day and month. Customize font, theme, accent color, background, seconds, date, 12/24-hour and blinking colon.
- **Alarm**: label, repeat days (none = once), sound, volume, gradual volume and snooze. Skip next, copy and delete from the list. Quick alarms for 5, 10, 30 minutes or 1 hour.
- Alarms ring with a full-screen alert and a desktop notification, and keep working while ARISE is minimized or in the system tray.
- Alarms cannot wake a sleeping computer. Alarms missed in the last 30 minutes are reported when ARISE opens.

---

## Nyxis, the AI assistant

Bring your own API key. Keys are stored only on your computer, in a file readable by your user alone.

**Providers:** Gemini, Groq, OpenRouter, Mistral, NVIDIA, Cerebras, DeepSeek, Anthropic, and Ollama (local, no key needed).

- Default Gemini model: `gemini-3.5-flash-lite`
- Nyxis can read your app data to answer questions. It cannot change anything. It tells you which button to press and you decide.
- Replies follow the language you write in.
- Provider and key and Voice settings are collapsed by default. Click a header to open it.

### Voice mode

1. Tap the mic and speak
2. Speech is transcribed by **Gemini** or **Groq (Whisper)**
3. Nyxis replies in text and, if enabled, out loud. Reply voice: **Gemini** (natural, eight voices) or **System** (offline)

- **Stop speaking** works in every state. Tap the mic while a reply is playing to cancel it and talk again.
- Audio is recorded only while you are listening and is sent only to the speech provider you chose.
- Gemini voice sends the reply text to Google to create the audio. Choose the System voice to stay offline.

---

## Fair penalty system

1. Deadline passes, then a grace period (default 30 min)
2. Neutral message: "Task overdue, choose your next step"
3. You choose: done late, reschedule, drop, or not done with an optional reason
4. Illness and emergency reasons give no penalty
5. At most one penalty per task, with daily and weekly XP caps
6. Every penalty comes with a recovery step. Finish it and the penalty is resolved
7. Wrong penalty? Appeal it. The reversal is logged

Penalties only ever cost XP and add a recovery task. Nothing else. All values are configurable.

---

## Stats and meters

- **HP**: discipline. Drops with penalties this week
- **MP**: focus minutes today out of 60
- **Stamina**: workout and water logged today
- **STR / AGI / INT / VIT / PER**: workouts, habits, quests and skills, water and recoveries, focus

Activity and wellness numbers are manual personal tracking, not medical advice.

---

## Prayer times

On by default. To hide it, turn it off in **Settings, Prayer**. The menu item then disappears.

- Pick a calculation method and Asr school
- Choose your location by city search, IP detection, or manual coordinates. Nothing is sent until you press a button
- Times are calculated on your device and refreshed monthly from an online service when internet is available. Offline, the on-device calculation is used
- Reminders before and at prayer time, while ARISE is open or in the tray

Calculated times can differ from your local mosque timetable by a few minutes. Ask a qualified scholar for rulings.

---

## Build from source

```bash
git clone git@github.com:yourtoxic/arise.git
cd arise
npm install
npm start
```

| Command | Output |
| :-- | :-- |
| `npm run build:deb` | Debian / Ubuntu package |
| `npm run build:pacman` | Arch / CachyOS package |
| `npx electron-builder --linux AppImage` | AppImage |

Releases are built by GitHub Actions. Publish a release with a tag like `v1.2.0` and the workflow adds the AppImage, deb, pacman package and Windows installer.

---

## Privacy

- No account, no analytics, no tracking
- All progress, notes and settings stay on your computer
- Network is used only for: update checks, your chosen AI provider (Nyxis, Vocu, voice), voice audio, and optional prayer time lookups

---

## License

See [LICENSE](LICENSE).


