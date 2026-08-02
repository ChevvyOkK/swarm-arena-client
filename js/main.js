const SERVER_WS_URL =
  location.hostname === 'localhost' || location.hostname === '127.0.0.1'
    ? 'ws://localhost:8080/ws'
    : 'wss://swarm-arena-server.onrender.com/ws';

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);

const joinOverlay = document.getElementById('join-overlay');
const deathOverlay = document.getElementById('death-overlay');
const deathMessage = document.getElementById('death-message');
const connStatus = document.getElementById('conn-status');
const nameInput = document.getElementById('name-input');
const playButton = document.getElementById('play-button');
const respawnButton = document.getElementById('respawn-button');
const hud = document.getElementById('hud');
const playerCountEl = document.getElementById('player-count');
const leaderboardList = document.getElementById('leaderboard-list');

let ws = null;
let myId = null;
let lastName = 'Anon';
let connected = false;

function connect() {
  ws = new WebSocket(SERVER_WS_URL);

  ws.addEventListener('open', () => {
    connected = true;
    connStatus.textContent = 'Подключено';
    playButton.disabled = false;
  });

  ws.addEventListener('message', (event) => {
    const msg = Protocol.parse(event.data);
    if (!msg) return;

    if (msg.type === 'welcome') {
      myId = msg.id;
      renderer.worldSize = msg.worldSize;
    } else if (msg.type === 'state') {
      renderer.pushState({ players: msg.players, food: msg.food });
    } else if (msg.type === 'died') {
      deathMessage.textContent = `Съел(а) вас: ${msg.eatenBy}`;
      deathOverlay.hidden = false;
      hud.hidden = true;
    }
  });

  ws.addEventListener('close', () => {
    connected = false;
    connStatus.textContent = 'Соединение потеряно, переподключаюсь…';
    playButton.disabled = true;
    setTimeout(connect, 1500);
  });

  ws.addEventListener('error', () => ws.close());
}

playButton.addEventListener('click', () => {
  lastName = nameInput.value.trim() || 'Anon';
  ws.send(Protocol.join(lastName));
  joinOverlay.hidden = true;
  hud.hidden = false;
});

respawnButton.addEventListener('click', () => {
  ws.send(Protocol.join(lastName));
  deathOverlay.hidden = true;
  hud.hidden = false;
});

nameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && connected) playButton.click();
});

let lastInputSentAt = 0;
canvas.addEventListener('mousemove', (e) => {
  const now = performance.now();
  if (now - lastInputSentAt < 40) return; // ~25Hz, plenty for target-position updates
  lastInputSentAt = now;
  if (!ws || ws.readyState !== WebSocket.OPEN || !myId) return;
  const { x, y } = renderer.screenToWorld(e.clientX, e.clientY);
  ws.send(Protocol.input(x, y));
});

let lastHudUpdateAt = 0;
function frame() {
  const { players } = renderer.draw(myId);

  const now = performance.now();
  if (now - lastHudUpdateAt > 200) {
    lastHudUpdateAt = now;
    updateHud(players);
  }

  requestAnimationFrame(frame);
}

function updateHud(players) {
  playerCountEl.textContent = players.length;

  const top = [...players].sort((a, b) => b.radius - a.radius).slice(0, 5);
  leaderboardList.innerHTML = top
    .map((p) => {
      const isMe = p.id === myId;
      return `<li class="${isMe ? 'me' : ''}"><span>${escapeHtml(p.name)}</span><span>${Math.round(p.radius)}</span></li>`;
    })
    .join('');
}

function escapeHtml(s) {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

connect();
requestAnimationFrame(frame);
