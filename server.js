const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;
const rooms = new Map();
const CHARACTERS = ["Kutti", "Thala", "Rowdy", "Kutty"];
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

app.use(express.static(path.join(__dirname, "public")));
app.get("/health", (_, res) => res.json({ ok: true, game: "OORU RENDEZVOUS" }));

function makeCode() {
  let code;
  do {
    code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
  } while (rooms.has(code));
  return code;
}
function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    maxPlayers: room.maxPlayers,
    game: room.game,
    players: [...room.players.values()].map(p => ({
      id: p.id, name: p.name, avatar: p.avatar, ready: p.ready
    }))
  };
}
function emitRoom(room) {
  io.to(room.code).emit("room:update", publicRoom(room));
}
function cleanName(value) {
  return String(value || "Player").trim().replace(/[<>]/g, "").slice(0, 18) || "Player";
}

io.on("connection", socket => {
  socket.on("room:create", ({ name, avatar, maxPlayers }, ack = () => {}) => {
    const code = makeCode();
    const room = {
      code, hostId: socket.id,
      maxPlayers: [2, 3, 4].includes(Number(maxPlayers)) ? Number(maxPlayers) : 4,
      game: "Kannamoochi",
      players: new Map()
    };
    room.players.set(socket.id, {
      id: socket.id, name: cleanName(name),
      avatar: CHARACTERS.includes(avatar) ? avatar : "Kutti", ready: false
    });
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    ack({ ok: true, room: publicRoom(room) });
    emitRoom(room);
  });

  socket.on("room:join", ({ code, name, avatar }, ack = () => {}) => {
    code = String(code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return ack({ ok: false, error: "Room not found. Check the code!" });
    if (room.players.size >= room.maxPlayers) return ack({ ok: false, error: "This room is full." });
    if (socket.data.roomCode) return ack({ ok: false, error: "You are already in a room." });
    room.players.set(socket.id, {
      id: socket.id, name: cleanName(name),
      avatar: CHARACTERS.includes(avatar) ? avatar : "Kutti", ready: false
    });
    socket.join(code);
    socket.data.roomCode = code;
    ack({ ok: true, room: publicRoom(room) });
    emitRoom(room);
    socket.to(code).emit("notice", `${cleanName(name)} joined the gang!`);
  });

  socket.on("player:avatar", avatar => {
    const room = rooms.get(socket.data.roomCode);
    const player = room?.players.get(socket.id);
    if (!player || !CHARACTERS.includes(avatar)) return;
    player.avatar = avatar; emitRoom(room);
  });

  socket.on("player:ready", ready => {
    const room = rooms.get(socket.data.roomCode);
    const player = room?.players.get(socket.id);
    if (!player) return;
    player.ready = !!ready; emitRoom(room);
  });

  socket.on("room:game", game => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return;
    const allowed = ["Kannamoochi", "Kollywood Chaos", "Veedu Thedi", "Yaar Andha Kolaiyaali?", "Chennai Express", "Kadhal Kadhai", "Theeya Velai"];
    if (!allowed.includes(game)) return;
    room.game = game; emitRoom(room);
  });

  socket.on("game:start", (_, ack = () => {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return ack({ ok: false, error: "Only the host can start." });
    if (room.players.size < 2) return ack({ ok: false, error: "At least 2 players are needed." });
    io.to(room.code).emit("game:started", { game: room.game });
    ack({ ok: true });
  });

  socket.on("game:move", data => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || !data || !["up", "down", "left", "right"].includes(data.direction)) return;
    socket.to(room.code).emit("game:move", { playerId: socket.id, direction: data.direction });
  });

  socket.on("room:leave", () => leaveRoom(socket));
  socket.on("disconnect", () => leaveRoom(socket));
});

function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;
  room.players.delete(socket.id);
  if (room.players.size === 0) {
    rooms.delete(code);
    return;
  }
  if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
  emitRoom(room);
  io.to(code).emit("notice", "A player left the room.");
}

server.listen(PORT, () => console.log(`OORU RENDEZVOUS running on ${PORT}`));
