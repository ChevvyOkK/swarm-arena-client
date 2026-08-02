# SwarmArena — client

Canvas 2D + vanilla JS client for [SwarmArena](https://github.com/ChevvyOkK/swarm-arena-server),
a real-time multiplayer arena game. No framework, no build step, no
dependencies — same "zero-npm" approach as
[AetherAgency](https://github.com/ChevvyOkK/aether-agency) and
[NexusPC](https://github.com/ChevvyOkK/nexuspc), applied this time to a
real-time WebSocket client instead of a static site.

## How it works

- **`js/protocol.js`** — thin JSON encode/decode helpers matching the
  server's message format exactly.
- **`js/render.js`** — camera centered on the player (zoom scales with
  size, agar.io-style), and interpolation between the last two server
  snapshots so movement looks smooth on screen even though the server only
  broadcasts state at 20Hz.
- **`js/main.js`** — WebSocket connection with auto-reconnect, mouse input
  throttled to ~25Hz, join/death/respawn UI.

Mouse position is sent as a world-space *target*, not a direction — the
server moves the player toward it each tick and decides the actual speed
(bigger players move slower). The client never has authority over its own
position; it only ever proposes where it wants to go.

## Running locally

Static files, no build step:

```bash
python -m http.server 8090
```

By default it connects to `ws://localhost:8080/ws` when run from
`localhost`, and the deployed server otherwise — see the top of
`js/main.js` for the exact switch.
