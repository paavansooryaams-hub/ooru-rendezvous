const socket = io();
const $ = id => document.getElementById(id);
let avatar = "Kutti", room = null, selectedSize = 4, selectedGame = "Kannamoochi", isReady = false;
const faces = { Kutti:"😎", Thala:"🕶️", Rowdy:"😈", Kutty:"🥰" };
function show(id) { ["home","lobby","game"].forEach(x => $(x).hidden = x !== id); }
function name() { return $("playerName").value.trim() || "Player"; }
function err(message) { $("homeError").textContent = message || ""; }
function toast(message) { $("toast").textContent = message; setTimeout(() => $("toast").textContent = "", 3000); }
function setConnection(ok, text) { $("connection").textContent = text; $("connection").classList.toggle("good", ok); }
socket.on("connect", () => setConnection(true, "● Connected to multiplayer server"));
socket.on("disconnect", () => setConnection(false, "○ Reconnecting…"));
socket.on("connect_error", () => setConnection(false, "○ Server connection unavailable"));
document.querySelectorAll(".avatar").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".avatar").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected"); avatar = btn.dataset.avatar;
  if (room) socket.emit("player:avatar", avatar);
}));
document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b === btn));
  $("createPane").hidden = btn.dataset.tab !== "create";
  $("joinPane").hidden = btn.dataset.tab !== "join"; err("");
}));
document.querySelectorAll("[data-size]").forEach(btn => btn.addEventListener("click", () => {
  selectedSize = Number(btn.dataset.size);
  document.querySelectorAll("[data-size]").forEach(b => b.classList.toggle("active", b === btn));
}));
$("createRoom").onclick = () => {
  err("");
  socket.emit("room:create", { name: name(), avatar, maxPlayers: selectedSize }, result => {
    if (!result?.ok) return err("Couldn't create room. Please try again.");
    room = result.room; isReady = false; renderRoom(); show("lobby");
  });
};
$("joinRoom").onclick = () => {
  err("");
  const code = $("roomCodeInput").value.trim().toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return err("Enter a valid 6-character room code.");
  socket.emit("room:join", { code, name: name(), avatar }, result => {
    if (!result?.ok) return err(result?.error || "Couldn't join room.");
    room = result.room; isReady = false; renderRoom(); show("lobby");
  });
};
function renderRoom() {
  if (!room) return;
  $("roomCode").textContent = room.code;
  $("playerCount").textContent = `${room.players.length} / ${room.maxPlayers}`;
  $("playerList").innerHTML = "";
  room.players.forEach(p => {
    const el = document.createElement("div"); el.className = "player";
    const face = document.createElement("span"); face.className = "face"; face.textContent = faces[p.avatar] || "🙂";
    const info = document.createElement("div"); info.className = "pname"; info.textContent = p.name;
    const sub = document.createElement("small"); sub.textContent = p.ready ? "Ready ✓" : "Getting ready…"; info.append(sub);
    el.append(face, info);
    if (p.id === room.hostId) { const host = document.createElement("span"); host.className = "host"; host.textContent = "HOST"; el.append(host); }
    $("playerList").append(el);
  });
  document.querySelectorAll(".game-choice").forEach(b => {
    b.classList.toggle("selected", b.dataset.game === room.game);
    b.querySelector("em").textContent = b.dataset.game === room.game ? "✓" : "";
    b.disabled = socket.id !== room.hostId;
  });
  selectedGame = room.game;
  $("readyBtn").textContent = isReady ? "Not ready" : "I'm ready ✨";
  $("startGame").hidden = socket.id !== room.hostId;
}
socket.on("room:update", updated => {
  if (!room || updated.code !== room.code) return;
  room = updated; renderRoom();
});
socket.on("notice", toast);
$("copyCode").onclick = async () => {
  try { await navigator.clipboard.writeText(room.code); toast("Room code copied! Send it to your gang."); }
  catch { toast("Your room code is " + room.code); }
};
document.querySelectorAll(".game-choice").forEach(btn => btn.addEventListener("click", () => {
  if (!room || socket.id !== room.hostId) return;
  socket.emit("room:game", btn.dataset.game);
}));
$("readyBtn").onclick = () => { isReady = !isReady; socket.emit("player:ready", isReady); $("readyBtn").textContent = isReady ? "Not ready" : "I'm ready ✨"; };
$("startGame").onclick = () => socket.emit("game:start", {}, result => { if (!result?.ok) toast(result?.error); });
socket.on("game:started", ({ game }) => { $("gameTitle").textContent = game + (game === "Kannamoochi" ? " 🙈" : ""); show("game"); });
$("leaveRoom").onclick = () => { socket.emit("room:leave"); room = null; show("home"); };
$("backLobby").onclick = () => show("lobby");
document.querySelectorAll("[data-dir]").forEach(btn => btn.addEventListener("click", () => {
  socket.emit("game:move", { direction: btn.dataset.dir });
  moveSprite(socket.id, btn.dataset.dir);
}));
function moveSprite(id, dir) {
  const key = id === socket.id ? "self" : id;
  let el = document.querySelector(`[data-player="${key}"]`);
  if (!el) { el = document.createElement("span"); el.dataset.player = key; el.textContent = "🙂"; $("sprites").append(el); }
  const offsets = { up:[0,-5],down:[0,5],left:[-5,0],right:[5,0] };
  const [x,y] = offsets[dir]; el.style.transform = `translate(${x}px,${y}px)`;
}
socket.on("game:move", data => moveSprite(data.playerId, data.direction));
window.addEventListener("beforeunload", () => { if (room) socket.emit("room:leave"); });
