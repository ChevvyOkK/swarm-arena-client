const TICK_MS = 50;
const GRID_SIZE = 100;

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.prevState = null;
    this.currState = null;
    this.currReceivedAt = 0;
    this.worldSize = 3000;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  pushState(state) {
    this.prevState = this.currState ?? state;
    this.currState = state;
    this.currReceivedAt = performance.now();
  }

  interpolated(myId) {
    if (!this.currState) return { players: [], food: [] };
    if (!this.prevState) return this.currState;

    const t = Math.min(1, (performance.now() - this.currReceivedAt) / TICK_MS);
    const prevById = new Map(this.prevState.players.map((p) => [p.id, p]));

    const players = this.currState.players.map((p) => {
      const prev = prevById.get(p.id);
      if (!prev) return p;
      return {
        ...p,
        x: lerp(prev.x, p.x, t),
        y: lerp(prev.y, p.y, t),
        radius: lerp(prev.radius, p.radius, t),
      };
    });

    return { players, food: this.currState.food };
  }

  draw(myId) {
    const { ctx, canvas } = this;
    const { players, food } = this.interpolated(myId);
    const me = players.find((p) => p.id === myId);

    ctx.fillStyle = '#0a0a12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const camX = me ? me.x : this.worldSize / 2;
    const camY = me ? me.y : this.worldSize / 2;
    const viewSize = Math.max(500, (me ? me.radius : 20) * 14);
    const scale = Math.min(canvas.width, canvas.height) / viewSize;
    this.lastCam = { camX, camY, scale };

    const toScreen = (wx, wy) => [
      canvas.width / 2 + (wx - camX) * scale,
      canvas.height / 2 + (wy - camY) * scale,
    ];

    this.drawGrid(toScreen, scale);
    this.drawWorldBounds(toScreen);

    for (const f of food) {
      const [sx, sy] = toScreen(f.x, f.y);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, 5 * scale), 0, Math.PI * 2);
      ctx.fillStyle = '#4ade80';
      ctx.fill();
    }

    const sorted = [...players].sort((a, b) => a.radius - b.radius);
    for (const p of sorted) {
      const [sx, sy] = toScreen(p.x, p.y);
      const r = p.radius * scale;

      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = p.id === myId ? 3 : 1.5;
      ctx.strokeStyle = p.id === myId ? '#ffffff' : 'rgba(255,255,255,0.3)';
      ctx.stroke();

      if (r > 12) {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.font = `${Math.max(11, Math.min(18, r * 0.35))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.name, sx, sy);
      }
    }

    return { players, me };
  }

  screenToWorld(sx, sy) {
    if (!this.lastCam) return { x: this.worldSize / 2, y: this.worldSize / 2 };
    const { camX, camY, scale } = this.lastCam;
    return {
      x: camX + (sx - this.canvas.width / 2) / scale,
      y: camY + (sy - this.canvas.height / 2) / scale,
    };
  }

  drawGrid(toScreen, scale) {
    const { ctx, canvas } = this;
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    const step = GRID_SIZE * scale;
    if (step < 8) return;
    const [originX, originY] = toScreen(0, 0);
    for (let x = originX % step; x < canvas.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = originY % step; y < canvas.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
  }

  drawWorldBounds(toScreen) {
    const { ctx } = this;
    const [x0, y0] = toScreen(0, 0);
    const [x1, y1] = toScreen(this.worldSize, this.worldSize);
    ctx.strokeStyle = 'rgba(124,124,255,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  }
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}
