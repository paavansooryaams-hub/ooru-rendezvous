# OORU RENDEZVOUS

A mobile-first Tamil-themed online co-op game prototype. Includes real-time private rooms (2–4 players), six-character room codes, player presence, character selection, host-selected mini-game, ready state, and a basic synchronized movement test.

## Run locally

Requirements: Node.js 18+

```bash
npm install
npm start
```

Open http://localhost:3000

For testing on two devices on the same Wi-Fi, open the computer's LAN IP on the second device (for example `http://192.168.1.10:3000`). For friends in different countries, deploy the app to a public Node.js host.

## Deploy on Render (one straightforward option)

1. Create a GitHub account if you don't already have one.
2. Create a new GitHub repository and upload the contents of this folder.
3. Sign in to Render and choose **New → Web Service**.
4. Connect your GitHub repository.
5. Use:
   - Runtime: Node
   - Build command: `npm install`
   - Start command: `npm start`
6. Deploy. Render will provide a public `https://...onrender.com` URL.
7. Open that URL on both phones. One person creates a room; the other enters the six-character code.

Use a persistent Node web service that supports WebSockets. Do not deploy this as a static-only site.

## What's implemented

- Public web app served by Express
- Socket.IO realtime room creation and joining
- Unique six-character room codes
- 2–4 player room limits
- Player join/leave presence
- Host handoff if the host leaves
- Character selection and ready state
- Host-selected mini-game
- Synchronized directional movement demo
- Responsive mobile layout

## What's not implemented yet

The seven tiles are game selections, not seven finished games. Kannamoochi currently has a basic movement-sync test; its actual hide-and-seek rules, map, hiding, seeking, round timer and scoring still need to be developed. There is no voice chat, accounts, persistent progress or audio soundtrack yet.

## Notes

Rooms live in server memory, so they disappear if the server restarts or sleeps. This is fine for an early prototype. A later production version should add reconnection handling, abuse protection, rate limits, persistent storage and stronger room lifecycle management.
