# Front Line Online (version 62)

A 10 vs 10 online team shooter that runs in the browser. Everything is in the repository root, with no folders, so it uploads to GitHub with drag and drop.

## Files

| File | What it does |
| --- | --- |
| `server.js` | Web server and WebSocket rooms. Serves the game files and runs the rooms at 20 ticks per second. |
| `game.js` | The match rules on the server: lobby, bots, voting, modifiers, killstreaks, vehicles, dev tools. |
| `shared.js` | Data used by both sides: weapons, maps, vehicles, modifiers. |
| `index.html`, `client.js`, `render.js`, `vehicles.js` | The game in the browser: menus, controls, drawing, vehicle driving. |
| `package.json`, `render.yaml` | Tells Render how to build and start the server. |

## Put it online (GitHub and Render)

1. On github.com create a new repository (public or private).
2. Click **Add file, Upload files** and drag in every file from this folder (the files only, no folder). Commit.
3. On render.com choose **New, Blueprint**, pick the repository and apply. Render reads `render.yaml` and starts a free web service. (If you prefer **New, Web Service**: runtime Node, build command `npm install`, start command `npm start`, health check path `/health`.)
4. When the deploy finishes, open the `onrender.com` address Render shows. Share that link with friends.

Free plan notes: Render puts a free service to sleep after about 15 minutes without visitors, and the first visit afterwards can take about a minute. Free instances also have a small share of a CPU, so one or two rooms is plenty. To change how many rooms can run at once, add the environment variable `MAX_ROOMS` (default 2).

## How a match works

- Players who open the link join a lobby. The lobby waits **60 seconds** for 20 players. When the timer ends (or 20 players are in, or everybody clicks **Start now**) the match begins with **10 vs 10**. Empty slots are filled with bots.
- If someone joins while a match is running, they take the place of a bot. If a player leaves, a bot takes their place.
- Everybody votes for the **map** and the **modifiers** in the lobby and again on the end screen for the next match.
- **Skip match time** button (or the K key): when every player present has clicked it, the match ends early.
- Battle Royale maps are one life, a shrinking storm, loot, last team standing.

### Modifiers

A modifier turns on when **more than half of the players present** vote for it. At most 3 run at once, and the ones that clash (for example Knives only and Gun game) never run together. Battle Royale ignores Gun game, Loot rain and Knives only.

- **Low gravity**: Floaty jumps and long falls.
- **Big heads**: Heads are twice as big, so headshots are easier.
- **Explosive kills**: Every kill blows up and hurts whoever is close.
- **Double damage**: Every hit does twice the damage.
- **Rapid fire**: Guns fire 60 percent faster.
- **Sprinters**: Everyone runs 35 percent faster.
- **Bloodthirst**: Every kill heals you for 40.
- **Unlimited ammo**: Reloads never run out.
- **Thick fog**: Short view distance. Bots see less too.
- **Loot rain**: Power-ups keep dropping all over the map.
- **Gun game**: Each kill upgrades your gun. Finish the ladder to win for your team.
- **Headhunters**: Body shots do a quarter damage. Aim for the head.
- **Knives only**: Guns are switched off. Get close and stab.

## Developer tools

Only a player named **Mathias** who types the passcode **0128** gets dev weapons and the vehicle summon tools (the server checks both, not the browser). To change them, set the environment variables `DEV_NAME` and `DEV_PASSCODE` on Render.

- Open the pause menu (Esc, or the red **Dev** button on a phone) to summon any vehicle, switch to a dev weapon, or **give dev powers to other players until the match ends**. Click their name again to take the powers back. Granted players can summon vehicles and use dev weapons, but cannot hand the powers on.
- **H** (or the **Veh** button) never summons anything. It only gets you into the nearest free vehicle of your team and out again, so anybody can drive a vehicle that exists. J summons the next vehicle for devs.

## Vehicles for everyone (killstreak drops)

- 19 kills in a row: Buggy drops for you (70 seconds or 6 kills, whichever comes first)
- 21 kills in a row: Tank drops for you (90 seconds or 8 kills, whichever comes first)
- 22 kills in a row: Attack Heli drops for you (80 seconds or 8 kills, whichever comes first)
- 23 kills in a row: Rocket Truck drops for you (90 seconds or 8 kills, whichever comes first)
- 24 kills in a row: Hoverbike drops for you (70 seconds or 6 kills, whichever comes first)
- 26 kills in a row: Stealth Jet drops for you (70 seconds or 8 kills, whichever comes first)
- 27 kills in a row: Gunship drops for you (80 seconds or 10 kills, whichever comes first)
- 28 kills in a row: Mech drops for you (90 seconds or 10 kills, whichever comes first)
- 30 kills in a row: Artillery drops for you (90 seconds or 8 kills, whichever comes first)

## Controls

WASD move, mouse aim, click fire, right-click aim, R reload, G equipment, V knife, C crouch, H vehicle in/out, Space jump, Shift sprint, Q dash, hold Tab for the scoreboard, K vote to skip the match time. On touch screens everything has an on-screen button.

## Lag and slow computers

- The name screen has a **Potato** graphics setting (best for weak Chromebooks), a **30 fps cap**, and the game lowers its resolution by itself when the frame rate drops. Computers with 2 cores or 2 GB of memory start on Potato automatically.
- The server sends compact snapshots 20 times per second and ignores vote spam.

## Environment variables (all optional)

`PORT` (Render sets it), `MAX_ROOMS` (default 2), `LOBBY_SECONDS` (default 60), `MATCH_SECONDS` (default 600), `DEV_NAME` (default Mathias), `DEV_PASSCODE` (default 0128).

## Counts in this version

82 regular weapons plus 7 dev weapons, 35 maps, 13 modifiers, 8 equipment types, 21 vehicles, killstreaks from 2 up to 40 kills.
