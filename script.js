"use strict";

(() => {
  const WIDTH = 960;
  const HEIGHT = 600;
  const LANES = [290, 480, 670];
  const ROAD_LEFT = 190;
  const ROAD_RIGHT = 770;
  const PLAYER_Y = 490;

  const LEVELS = [
    { name: "Midnight Run", distance: 3200, cells: 4, speed: 270, obstacleRate: 1.2, cellRate: 1.05 },
    { name: "Electric Avenue", distance: 3900, cells: 5, speed: 300, obstacleRate: 1.05, cellRate: 1.0 },
    { name: "Chrome Canyon", distance: 4550, cells: 6, speed: 330, obstacleRate: 0.95, cellRate: 0.92 },
    { name: "Violet Overdrive", distance: 5200, cells: 7, speed: 360, obstacleRate: 0.86, cellRate: 0.86 },
    { name: "Neon Horizon", distance: 5900, cells: 8, speed: 390, obstacleRate: 0.78, cellRate: 0.8 }
  ];

  class PlayerController {
    constructor(state) {
      this.state = state;
    }

    reset() {
      Object.assign(this.state.player, {
        x: WIDTH / 2,
        y: PLAYER_Y,
        vx: 0,
        radius: 17,
        invulnerable: 0
      });
    }

    update(delta, direction) {
      const player = this.state.player;
      const acceleration = 1750;
      const maxSpeed = 450;

      if (direction !== 0) {
        player.vx += direction * acceleration * delta;
      } else {
        player.vx *= Math.exp(-7 * delta);
      }

      player.vx = Math.max(-maxSpeed, Math.min(maxSpeed, player.vx));
      player.x += player.vx * delta;

      const minX = ROAD_LEFT + player.radius + 12;
      const maxX = ROAD_RIGHT - player.radius - 12;
      if (player.x < minX || player.x > maxX) {
        player.x = Math.max(minX, Math.min(maxX, player.x));
        player.vx = 0;
      }

      player.invulnerable = Math.max(0, player.invulnerable - delta);
    }

    draw(context, time) {
      const player = this.state.player;
      if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;

      context.save();
      context.translate(player.x, player.y);
      context.rotate(Math.max(-0.2, Math.min(0.2, player.vx / 2300)));
      context.shadowBlur = 22;
      context.shadowColor = "#38f5e1";

      context.fillStyle = "#38f5e1";
      context.beginPath();
      context.moveTo(0, -25);
      context.lineTo(19, -10);
      context.lineTo(15, 18);
      context.lineTo(0, 24);
      context.lineTo(-15, 18);
      context.lineTo(-19, -10);
      context.closePath();
      context.fill();

      context.shadowBlur = 0;
      context.fillStyle = "#10152a";
      context.beginPath();
      context.moveTo(0, -13);
      context.lineTo(9, -4);
      context.lineTo(7, 9);
      context.lineTo(-7, 9);
      context.lineTo(-9, -4);
      context.closePath();
      context.fill();

      context.fillStyle = "rgba(255, 77, 157, 0.9)";
      context.fillRect(-10, 17, 5, 6);
      context.fillRect(5, 17, 5, 6);
      context.restore();
    }
  }

  class LevelManager {
    constructor(state) {
      this.state = state;
    }

    get current() {
      return LEVELS[this.state.levelIndex];
    }

    reset(index) {
      this.state.levelIndex = index;
      this.state.distance = 0;
      this.state.elapsed = 0;
      this.state.cells = 0;
    }

    update(delta) {
      this.state.distance += this.current.speed * delta;
      this.state.elapsed += delta;
      return this.state.distance >= this.current.distance && this.state.cells >= this.current.cells;
    }

    get progress() {
      return Math.min(1, this.state.distance / this.current.distance);
    }
  }

  class ObstacleManager {
    constructor(state) {
      this.state = state;
      this.obstacleClock = 0;
      this.cellClock = 0;
      this.lastLane = -1;
    }

    reset() {
      this.state.obstacles.length = 0;
      this.obstacleClock = 0.65;
      this.cellClock = 0.5;
      this.lastLane = -1;
    }

    update(delta) {
      const level = this.state.level;
      if (!level) return;

      this.obstacleClock -= delta;
      this.cellClock -= delta;
      if (this.obstacleClock <= 0) {
        this.spawn("hazard");
        this.obstacleClock = level.obstacleRate * (0.82 + Math.random() * 0.36);
      }
      if (this.cellClock <= 0) {
        this.spawn("cell");
        this.cellClock = level.cellRate * (0.85 + Math.random() * 0.3);
      }

      for (let index = this.state.obstacles.length - 1; index >= 0; index -= 1) {
        const item = this.state.obstacles[index];
        item.y += (level.speed + (item.type === "cell" ? 0 : 25)) * delta;
        if (item.y > HEIGHT + 50) this.state.obstacles.splice(index, 1);
      }
    }

    spawn(type) {
      let lane = Math.floor(Math.random() * LANES.length);
      if (lane === this.lastLane) lane = (lane + 1 + Math.floor(Math.random() * 2)) % LANES.length;
      this.lastLane = lane;
      this.state.obstacles.push({
        type,
        x: LANES[lane],
        y: -35,
        radius: type === "cell" ? 13 : 19,
        phase: Math.random() * Math.PI * 2
      });
    }

    draw(context, time) {
      for (const item of this.state.obstacles) {
        context.save();
        context.translate(item.x, item.y);
        if (item.type === "cell") {
          context.rotate(time * 2 + item.phase);
          context.shadowBlur = 18;
          context.shadowColor = "#ffd166";
          context.fillStyle = "#ffd166";
          context.beginPath();
          context.moveTo(0, -14);
          context.lineTo(12, 0);
          context.lineTo(0, 14);
          context.lineTo(-12, 0);
          context.closePath();
          context.fill();
          context.fillStyle = "#fff4c4";
          context.fillRect(-2, -7, 4, 14);
        } else {
          context.shadowBlur = 16;
          context.shadowColor = "#ff4d9d";
          context.fillStyle = "#ff4d9d";
          context.beginPath();
          context.roundRect(-17, -22, 34, 44, 8);
          context.fill();
          context.shadowBlur = 0;
          context.fillStyle = "#501b45";
          context.fillRect(-11, -9, 7, 5);
          context.fillRect(4, -9, 7, 5);
          context.fillStyle = "rgba(255,255,255,0.65)";
          context.fillRect(-13, 14, 6, 3);
          context.fillRect(7, 14, 6, 3);
        }
        context.restore();
      }
    }
  }

  class CollisionManager {
    constructor(state, effects) {
      this.state = state;
      this.effects = effects;
    }

    update() {
      const player = this.state.player;
      for (let index = this.state.obstacles.length - 1; index >= 0; index -= 1) {
        const item = this.state.obstacles[index];
        const dx = player.x - item.x;
        const dy = player.y - item.y;
        const reach = player.radius + item.radius;
        if (dx * dx + dy * dy > reach * reach) continue;

        this.state.obstacles.splice(index, 1);
        if (item.type === "cell") {
          this.state.cells += 1;
          this.state.score += 250;
          this.effects.burst(item.x, item.y, "#ffd166", 12);
        } else if (player.invulnerable === 0) {
          this.state.lives -= 1;
          this.state.score = Math.max(0, this.state.score - 100);
          player.invulnerable = 1.15;
          this.effects.burst(player.x, player.y, "#ff4d9d", 20);
        }
      }
    }
  }

  class HUDManager {
    constructor(state) {
      this.state = state;
      this.elements = {
        level: document.getElementById("hud-level"),
        cells: document.getElementById("hud-cores"),
        distance: document.getElementById("hud-distance"),
        progress: document.getElementById("distance-progress"),
        lives: document.getElementById("hud-lives"),
        score: document.getElementById("hud-score"),
        status: document.getElementById("game-status"),
        overlay: document.getElementById("game-overlay"),
        eyebrow: document.getElementById("overlay-eyebrow"),
        title: document.getElementById("overlay-title"),
        copy: document.getElementById("overlay-copy"),
        action: document.getElementById("primary-action"),
        pause: document.getElementById("pause-button")
      };
    }

    update() {
      const level = this.state.level;
      const number = String(this.state.levelIndex + 1).padStart(2, "0");
      this.elements.level.textContent = `${number} / 05`;
      this.elements.cells.textContent = `${this.state.cells} / ${level.cells}`;
      this.elements.distance.textContent = `${Math.floor(this.state.distance).toLocaleString()} / ${level.distance.toLocaleString()} m`;
      this.elements.progress.style.width = `${this.state.levelProgress * 100}%`;
      this.elements.lives.textContent = `${"◆ ".repeat(Math.max(0, this.state.lives))}`.trim() || "—";
      this.elements.lives.setAttribute("aria-label", `${this.state.lives} lives`);
      this.elements.score.textContent = String(this.state.score).padStart(6, "0");
      this.elements.pause.disabled = this.state.phase !== "running" && this.state.phase !== "paused";
      this.elements.pause.textContent = this.state.phase === "paused" ? "Resume" : "Pause";
    }

    setStatus(message) {
      this.elements.status.textContent = message;
    }

    showOverlay({ eyebrow, title, copy, action, visible = true }) {
      this.elements.eyebrow.textContent = eyebrow;
      this.elements.title.textContent = title;
      this.elements.copy.textContent = copy;
      this.elements.action.textContent = action;
      this.elements.overlay.classList.toggle("is-hidden", !visible);
      if (visible) this.elements.action.focus({ preventScroll: true });
    }
  }

  class InputManager {
    constructor(onAction, onPause) {
      this.onAction = onAction;
      this.onPause = onPause;
      this.keys = new Set();
      this.touch = { left: false, right: false };
    }

    initialize() {
      window.addEventListener("keydown", (event) => {
        const key = event.key.toLowerCase();
        if (key === "arrowleft" || key === "arrowright" || key === " ") event.preventDefault();
        if ((key === " " || key === "enter") && !event.repeat) this.onAction();
        if (key === "escape" && !event.repeat) this.onPause();
        this.keys.add(key);
      });
      window.addEventListener("keyup", (event) => this.keys.delete(event.key.toLowerCase()));
      window.addEventListener("blur", () => {
        this.keys.clear();
        this.touch.left = false;
        this.touch.right = false;
      });

      document.getElementById("primary-action").addEventListener("click", this.onAction);
      document.getElementById("pause-button").addEventListener("click", this.onPause);
      document.querySelectorAll("[data-steer]").forEach((button) => {
        const direction = button.dataset.steer;
        const release = () => { this.touch[direction] = false; };
        button.addEventListener("pointerdown", (event) => {
          event.preventDefault();
          this.touch[direction] = true;
          button.setPointerCapture(event.pointerId);
        });
        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
      });
    }

    get direction() {
      const left = this.keys.has("arrowleft") || this.keys.has("a") || this.touch.left;
      const right = this.keys.has("arrowright") || this.keys.has("d") || this.touch.right;
      return Number(right) - Number(left);
    }
  }

  class EffectsManager {
    constructor() {
      this.particles = [];
    }

    reset() {
      this.particles.length = 0;
    }

    burst(x, y, color, count) {
      for (let index = 0; index < count; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 55 + Math.random() * 190;
        this.particles.push({
          x, y, color,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.35 + Math.random() * 0.45,
          maxLife: 0.8,
          size: 1.5 + Math.random() * 3
        });
      }
    }

    update(delta) {
      for (let index = this.particles.length - 1; index >= 0; index -= 1) {
        const particle = this.particles[index];
        particle.life -= delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.vx *= Math.exp(-2.2 * delta);
        particle.vy *= Math.exp(-2.2 * delta);
        if (particle.life <= 0) this.particles.splice(index, 1);
      }
    }

    draw(context) {
      for (const particle of this.particles) {
        context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    }
  }

  class GameManager {
    constructor(canvas) {
      this.canvas = canvas;
      this.context = canvas.getContext("2d");
      if (!this.context) throw new Error("Unable to initialize the HTML5 Canvas 2D context.");

      this.state = {
        phase: "ready",
        levelIndex: 0,
        level: LEVELS[0],
        distance: 0,
        elapsed: 0,
        cells: 0,
        lives: 3,
        score: 0,
        levelProgress: 0,
        player: { x: WIDTH / 2, y: PLAYER_Y, vx: 0, radius: 17, invulnerable: 0 },
        obstacles: [],
        roadOffset: 0
      };

      this.player = new PlayerController(this.state);
      this.levels = new LevelManager(this.state);
      this.obstacles = new ObstacleManager(this.state);
      this.effects = new EffectsManager();
      this.collisions = new CollisionManager(this.state, this.effects);
      this.hud = new HUDManager(this.state);
      this.input = new InputManager(() => this.handleAction(), () => this.togglePause());
      this.lastFrame = 0;
      this.elapsedTime = 0;

      this.resizeCanvas();
      window.addEventListener("resize", () => this.resizeCanvas());
      this.input.initialize();
      this.loadLevel(0);
      this.hud.showOverlay({
        eyebrow: "NEON DRIFT // ARCADE RUN",
        title: "Own the night.",
        copy: "Collect the required energy cells, reach the distance marker, and stay clear of traffic. Five stages. Three hull points. One run.",
        action: "Start run"
      });
      this.hud.setStatus("Ready when you are.");
      this.hud.update();
      requestAnimationFrame((time) => this.frame(time));
    }

    resizeCanvas() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = WIDTH * ratio;
      this.canvas.height = HEIGHT * ratio;
      this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    loadLevel(index) {
      this.levels.reset(index);
      this.state.level = this.levels.current;
      this.state.levelProgress = 0;
      this.player.reset();
      this.obstacles.reset();
      this.effects.reset();
    }

    handleAction() {
      if (this.state.phase === "running") return;
      if (this.state.phase === "paused") {
        this.state.phase = "running";
        this.hud.showOverlay({ visible: false });
        this.hud.setStatus("Run resumed.");
        return;
      }
      if (this.state.phase === "levelComplete") {
        if (this.state.levelIndex === LEVELS.length - 1) {
          this.startNewRun();
        } else {
          this.loadLevel(this.state.levelIndex + 1);
          this.state.phase = "running";
          this.hud.showOverlay({ visible: false });
          this.hud.setStatus(`${this.state.level.name} — collect ${this.state.level.cells} energy cells.`);
        }
        this.hud.update();
        return;
      }
      if (this.state.phase === "ready" || this.state.phase === "gameOver" || this.state.phase === "victory") {
        this.startNewRun();
      }
    }

    startNewRun() {
      this.state.lives = 3;
      this.state.score = 0;
      this.loadLevel(0);
      this.state.phase = "running";
      this.hud.showOverlay({ visible: false });
      this.hud.setStatus(`${this.state.level.name} — collect ${this.state.level.cells} energy cells.`);
      this.hud.update();
    }

    togglePause() {
      if (this.state.phase === "running") {
        this.state.phase = "paused";
        this.hud.showOverlay({
          eyebrow: "RUN PAUSED",
          title: "Catch your breath.",
          copy: "Your distance, cells, and hull are saved. Pick up where you left off.",
          action: "Resume"
        });
        this.hud.setStatus("Run paused.");
      } else if (this.state.phase === "paused") {
        this.handleAction();
      }
      this.hud.update();
    }

    frame(timestamp) {
      const delta = this.lastFrame === 0 ? 0 : Math.min((timestamp - this.lastFrame) / 1000, 0.05);
      this.lastFrame = timestamp;
      this.elapsedTime = timestamp / 1000;

      if (this.state.phase === "running") this.update(delta);
      else this.effects.update(delta);

      this.draw();
      this.hud.update();
      requestAnimationFrame((time) => this.frame(time));
    }

    update(delta) {
      this.state.roadOffset = (this.state.roadOffset + this.state.level.speed * delta) % 80;
      this.state.levelProgress = this.levels.progress;
      this.player.update(delta, this.input.direction);
      this.obstacles.update(delta);
      this.collisions.update();
      this.effects.update(delta);

      if (this.state.lives <= 0) {
        this.state.phase = "gameOver";
        this.hud.showOverlay({
          eyebrow: `RUN ENDED // SCORE ${String(this.state.score).padStart(6, "0")}`,
          title: "The night wins.",
          copy: `You made it to Stage ${this.state.levelIndex + 1}. Collect cells, avoid traffic, and take another shot at all five stages.`,
          action: "Try again"
        });
        this.hud.setStatus("Hull depleted. Run over.");
        return;
      }

      if (this.levels.update(delta)) {
        this.state.levelProgress = 1;
        if (this.state.levelIndex === LEVELS.length - 1) {
          this.state.phase = "victory";
          this.state.score += 1000;
          this.hud.showOverlay({
            eyebrow: `ALL FIVE STAGES CLEARED // SCORE ${String(this.state.score).padStart(6, "0")}`,
            title: "You own the night.",
            copy: "Every marker reached. Every stage survived. The neon highway is yours.",
            action: "Race again"
          });
          this.hud.setStatus("Five stages cleared. Champion.");
        } else {
          this.state.phase = "levelComplete";
          this.state.score += 500;
          this.hud.showOverlay({
            eyebrow: `STAGE ${this.state.levelIndex + 1} COMPLETE`,
            title: "Clean getaway.",
            copy: `${this.state.level.name} cleared. Your hull carries over. The next route is faster and asks for more energy cells.`,
            action: "Next stage"
          });
          this.hud.setStatus(`Stage ${this.state.levelIndex + 1} cleared.`);
        }
      }
    }

    draw() {
      const context = this.context;
      context.clearRect(0, 0, WIDTH, HEIGHT);
      this.drawBackground(context);
      this.drawRoad(context);
      this.obstacles.draw(context, this.elapsedTime);
      this.effects.draw(context);
      this.player.draw(context, this.elapsedTime);
    }

    drawBackground(context) {
      const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
      gradient.addColorStop(0, "#11152d");
      gradient.addColorStop(1, "#090c19");
      context.fillStyle = gradient;
      context.fillRect(0, 0, WIDTH, HEIGHT);

      context.fillStyle = "rgba(102, 117, 204, 0.45)";
      for (let index = 0; index < 48; index += 1) {
        const x = (index * 197 + 31) % WIDTH;
        const y = (index * 113 + 17) % HEIGHT;
        context.fillRect(x, y, index % 4 === 0 ? 2 : 1, index % 4 === 0 ? 2 : 1);
      }
    }

    drawRoad(context) {
      context.fillStyle = "#10142a";
      context.fillRect(ROAD_LEFT, 0, ROAD_RIGHT - ROAD_LEFT, HEIGHT);

      context.shadowBlur = 15;
      context.shadowColor = "#5554ee";
      context.strokeStyle = "rgba(103, 105, 255, 0.6)";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(ROAD_LEFT, 0);
      context.lineTo(ROAD_LEFT, HEIGHT);
      context.moveTo(ROAD_RIGHT, 0);
      context.lineTo(ROAD_RIGHT, HEIGHT);
      context.stroke();
      context.shadowBlur = 0;

      context.strokeStyle = "rgba(143, 151, 210, 0.22)";
      context.lineWidth = 2;
      context.setLineDash([26, 30]);
      context.lineDashOffset = -this.state.roadOffset;
      context.beginPath();
      context.moveTo(ROAD_LEFT + (ROAD_RIGHT - ROAD_LEFT) / 3, 0);
      context.lineTo(ROAD_LEFT + (ROAD_RIGHT - ROAD_LEFT) / 3, HEIGHT);
      context.moveTo(ROAD_LEFT + (ROAD_RIGHT - ROAD_LEFT) * 2 / 3, 0);
      context.lineTo(ROAD_LEFT + (ROAD_RIGHT - ROAD_LEFT) * 2 / 3, HEIGHT);
      context.stroke();
      context.setLineDash([]);

      context.fillStyle = "rgba(56, 245, 225, 0.12)";
      context.fillRect(ROAD_LEFT - 4, 0, 2, HEIGHT);
      context.fillRect(ROAD_RIGHT + 2, 0, 2, HEIGHT);
    }
  }

  const canvas = document.getElementById("game-canvas");
  if (!canvas) throw new Error("Required game canvas element was not found.");
  new GameManager(canvas);
})();
