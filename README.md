# Sprout Island

[**Play in your browser**](https://sproutisland.layerwise.site/) · [**Watch First Place**](docs/Sprout-Island-First-Place.mp4?raw=true) (2:31, 720p MP4) · [Game notes in Chinese](SPROUT-ISLAND.md)

Sixteen sprouts line up for a four-round knockout race. Bounce off drums above the clouds, dodge rolling oranges, and spread your leaves to glide across gaps. Make the final four and the race turns into a fight for the last patch of ground.

[![Pip, the coral sprout, on the island’s character selection screen. Open the full match video.](screenshots/first-place-title.jpg)](docs/Sprout-Island-First-Place.mp4?raw=true)

## Play a match

Use a desktop browser with a keyboard and mouse. You can play solo against bots or invite up to 15 friends. No account is required. Each player can choose English or Chinese in the same room.

1. Pick a nickname and a color, then select **Create room**.
2. Select **Invite** to copy the link, or share the five-character code for friends to enter under **Join room**.
3. Select **Start race**. Bots fill the empty spots. Anyone who joins mid-match can spectate and race when the host selects **Play again**.

Keep the host tab open. Refreshing it or leaving closes the room for everyone. If a guest disconnects, they have 15 seconds to reconnect in the same tab before a bot takes over.

| Control          | Action                                                                |
| ---------------- | --------------------------------------------------------------------- |
| W, A, S, D       | Move relative to the camera.                                          |
| Mouse drag       | Turn the camera.                                                      |
| Space            | Jump. Hold as you descend to glide, then release to fold your leaves. |
| Shift            | Dive once per jump. Allow half a second to slide on landing.          |
| Mouse wheel      | Zoom in or out in either final.                                       |
| On-screen arrows | Switch between racers while spectating.                               |

## First Place

Follow Pip from the starting line to the podium in the [full match recording](docs/Sprout-Island-First-Place.mp4). Turn on the English subtitle track for Pip’s commentary. The championship duel starts at **2:00**.

|                                        0:02 · Cloud Bounce                                        |                                          0:33 · Orange Run                                           |
| :-----------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------: |
| ![Pip jumps toward a gold drum among hot air balloons](screenshots/first-place-cloud-bounce.jpg)  |        ![Two giant oranges roll downhill toward Pip](screenshots/first-place-orange-run.jpg)         |
|                                      **1:15 · Lily Seesaw**                                       |                                         **1:36 · Neon Grid**                                         |
| ![Pip jumps toward a ferry on the way to the lighthouse](screenshots/first-place-lily-seesaw.jpg) | ![Four finalists dodge a pink shockwave and collapsing tiles](screenshots/first-place-neon-grid.jpg) |

## How to qualify

Each match draws three different courses from six, then one of two finals. That gives **240 possible lineups**. A rematch always opens on a course you skipped in the previous match.

The field shrinks from **16 → 10 → 6 → 4**. Each race ends when all qualifying spots are taken or 90 seconds run out. If spots remain, the game ranks unfinished racers by checkpoint, then by their furthest progress on solid ground. Whoever reached that point first wins the tie.

| Course        | Tip                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------- |
| Cloud Bounce  | Jump from a gold drum for extra height. Steer against the wind as you glide.                 |
| Orange Run    | Watch the shadows to spot a gap between oranges, or ride the fan up to the shortcut.         |
| Lily Seesaw   | Use another sprout’s weight to launch off the seesaw. Aim ahead of the moving ferries.       |
| Candy Factory | Steer against the conveyor belts and cross just as a candy press lifts.                      |
| Frost Pass    | Start turning before each gate. You’ll keep sliding on the ice.                              |
| Star Express  | Aim for where the train will be when you land. Run under high lasers and jump over low ones. |

In **Neon Grid**, leave tiles marked with an X and jump over the shockwaves. In **Last Petal**, jump the rotating bars as the flower sheds its petals. In both arenas, the last two sprouts play a best-of-three duel for gold.

## Run locally

Use Node.js 24 and pnpm 11. The repository pins pnpm 11.20.0.

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 52061
```

Open [the local game](http://127.0.0.1:52061/) in Chrome. If you’re using Layerwise, its preview already runs the development server. To test multiplayer on one computer, open the invite link in a private window. For friends on other devices, share a room from the [live game](https://sproutisland.layerwise.site/). Development and production rooms use separate codes.

Creating or joining a room requires internet access to the public PeerJS signaling service, even when playing solo. The game needs no database setup or separate match server.

## How it works

- **Game loop.** The [host’s browser](src/game/net/room.ts) runs the [simulation](src/game/sim.ts) at 30 Hz. Bots use the same movement, jump, glide, and dive inputs as human players.
- **Multiplayer.** [PeerJS](src/game/net/peer.ts) connects each guest to the host over WebRTC. A reliable channel carries rosters and results. A second channel carries inputs and [binary state updates](src/game/net/protocol.ts). The [client](src/game/client.ts) tracks unacknowledged inputs so it can replay them against the host’s latest snapshot.
- **Rendering.** [Three.js](src/game/view.ts) builds the sprouts and courses from geometry. The renderer prefers WebGPU and falls back to WebGL 2. Open **How to play** to check the active renderer and switch between Smooth, High, and Ultra. Add `?webgl` to the URL to force WebGL 2.
- **Interface and sound.** [React and TanStack Start](src/routes/index.tsx) handle the lobby, race HUD, and results. [Web Audio](src/game/audio.ts) mixes synthesized sounds with [Kenney’s CC0 samples](public/sfx/CREDITS.txt).

## Tests and production build

```sh
pnpm test
pnpm run check-types
pnpm run build
```

The [Node tests](tests/) cover course selection, physics, bot pacing, room behavior, and results. The following checks also need Chrome and internet access.

```sh
# Exercise the WebRTC protocol in two isolated browsers.
pnpm run test:rtc

# With the dev server running, play a match and start a rematch.
SHOTS=test-results/ GAME_URL=http://127.0.0.1:52061/ pnpm run test:browser --release
```

Set `GAME_URL` to your server’s address if it uses a different port. The `SHOTS` prefix keeps test captures separate from the screenshots in this repository.
