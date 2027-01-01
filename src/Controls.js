export class Controls {
  constructor(onAction, onCrouch) {
    this.move = { x: 0, y: 0 };
    this.target = { x: 0, y: 0 };
    this.running = false;
    this.crouching = false;
    this.cameraYaw = 0;
    this.cameraPitch = 0.2;
    this.lookId = null;
    this.stickId = null;
    this.lastX = 0;
    this.lastY = 0;
    this.keys = new Set();
    this.onAction = onAction;
    this.onCrouch = onCrouch;
    this.bind();
  }

  bind() {
    const stick = document.getElementById('stick');
    const nub = document.getElementById('nub');
    const look = document.getElementById('lookZone');
    const run = document.getElementById('runButton');
    const crouch = document.getElementById('crouchButton');
    const action = document.getElementById('actionButton');

    const updateStick = (e) => {
      const rect = stick.getBoundingClientRect();
      const knob = nub.getBoundingClientRect();
      const limit = (rect.width - knob.width) / 2 - 7;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const distance = Math.hypot(dx, dy);
      if (distance > limit) { dx *= limit / distance; dy *= limit / distance; }
      let x = dx / limit, y = dy / limit;
      const magnitude = Math.hypot(x, y);
      if (magnitude < 0.09) { x = 0; y = 0; }
      this.target.x = x;
      this.target.y = y;
      nub.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    };

    stick.addEventListener('pointerdown', e => {
      e.preventDefault();
      this.stickId = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      updateStick(e);
    });
    stick.addEventListener('pointermove', e => {
      if (this.stickId === e.pointerId) { e.preventDefault(); updateStick(e); }
    });
    const releaseStick = e => {
      if (this.stickId !== null && (!e || e.pointerId === this.stickId)) {
        this.stickId = null; this.target.x = 0; this.target.y = 0;
        nub.style.transform = 'translate(0,0)';
      }
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => stick.addEventListener(ev, releaseStick));

    look.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      this.lookId = e.pointerId;
      this.lastX = e.clientX; this.lastY = e.clientY;
      try { look.setPointerCapture(e.pointerId); } catch (_) {}
    });
    look.addEventListener('pointermove', e => {
      if (this.lookId !== e.pointerId) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.cameraYaw -= dx * 0.0062;
      this.cameraPitch = Math.max(-0.15, Math.min(0.62, this.cameraPitch + dy * 0.0039));
      this.lastX = e.clientX; this.lastY = e.clientY;
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => look.addEventListener(ev, () => { this.lookId = null; }));

    const holdRun = e => { e.preventDefault(); this.running = true; try { run.setPointerCapture(e.pointerId); } catch (_) {} };
    const stopRun = () => { this.running = false; };
    run.addEventListener('pointerdown', holdRun);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => run.addEventListener(ev, stopRun));

    crouch.addEventListener('pointerdown', e => {
      e.preventDefault();
      this.crouching = !this.crouching;
      crouch.classList.toggle('active', this.crouching);
      crouch.querySelector('.button-label').textContent = this.crouching ? 'IN PIEDI' : 'ACCOV.';
      this.onCrouch(this.crouching);
    });
    action.addEventListener('pointerdown', e => { e.preventDefault(); this.onAction(); });

    window.addEventListener('keydown', e => {
      if (['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight','Space','KeyE'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code);
      if ((e.code === 'ControlLeft' || e.code === 'ControlRight') && !e.repeat) {
        this.crouching = !this.crouching;
        crouch.classList.toggle('active', this.crouching);
        crouch.querySelector('.button-label').textContent = this.crouching ? 'IN PIEDI' : 'ACCOV.';
        this.onCrouch(this.crouching);
      }
      if ((e.code === 'KeyE' || e.code === 'Space') && !e.repeat) this.onAction();
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.running = false; this.keys.clear(); releaseStick(); });
  }

  update(dt) {
    let x = this.target.x, y = this.target.y;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    const n = Math.hypot(x, y);
    if (n > 1) { x /= n; y /= n; }
    const smoothing = Math.min(1, dt * 14);
    this.move.x += (x - this.move.x) * smoothing;
    this.move.y += (y - this.move.y) * smoothing;
    this.running = this.running || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  isRunning() {
    return this.running || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }
}
