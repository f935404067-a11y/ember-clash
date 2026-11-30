# Ember Clash — a two-player fighting game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/f935404067-a11y/ember-clash/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/f935404067-a11y/ember-clash/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash is an original two-player fighting game that runs entirely from
static files — no build step, no network. Open `game/index.html` in desktop
Chrome and fight on one keyboard, or against the CPU.

**The fighters:** Kiko the Ember Fox (fast, close-range jab combos, fire
uppercut) versus Sora the Gale Crane (long reach, heavy kicks, wind strike).
First to win 2 rounds takes the match. Each fighter has their own three
moves — same buttons, different reach, damage and recovery, so the matchup
has to be learned:

| Fighter | Jab | Heavy | Special (50 meter) |
| --- | --- | --- | --- |
| Kiko the Ember Fox | Ember Jab — 6 dmg, reach 74, very fast | Fox Tail Sweep — 11 dmg, reach 98 | Rising Flame — 22 dmg, launches the foe into the air |
| Sora the Gale Crane | Crane Peck — 5 dmg, reach 92 | Gale Kick — 14 dmg, reach 124, slow recovery | Cyclone Strike — 20 dmg, hurls the foe across the roof |

**Modes:** local 2-player versus, or versus CPU (press 1 for 2P, 2 for CPU
on the title screen, or click). The CPU comes in three difficulties —
easy, normal, hard — press 3 on the title screen (or click the difficulty
line) to change it; a harder CPU re-plans faster, attacks and blocks more,
and jumps slow heavies. R restarts a match, M mutes sound.

**What makes a fight:** jabs are fast with short reach; heavy kicks reach
farther but recover slowly; specials cost meter and launch; blocking stops
chip damage; hits freeze the action for a few frames, throw sparks and shake
the screen. Health bars, a 60-second round timer, round pips and a K.O.
banner are all on screen. The screenshots in `screenshots/` are real frames
of the game: the cover is a mid-fight hit, then the K.O., the special, and
the title screen with the full movelist.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vf6yenpr&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
