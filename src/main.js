import * as THREE from 'three';
import { World } from './World.js?v=3';
import { Player } from './Player.js?v=3';
import { Controls } from './Controls.js?v=3';
import { HUD } from './HUD.js?v=3';

class NovaVelaGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.clock = new THREE.Clock();
    this.started = false;
    this.hasBag = false;
    this.completed = false;
    this.cash = 0;
    this.cameraYaw = 0;
    this.cameraTarget = new THREE.Vector3();
    this.cameraPosition = new THREE.Vector3();
    this.initRenderer();
    this.initScene();
    this.hud = new HUD();
    this.world = new World(this.scene);
    this.player = new Player(this.scene);
    this.controls = new Controls(() => this.action(), crouched => {
      this.hud.toast(crouched ? 'Ti abbassi in posizione furtiva' : 'Ti rialzi in piedi');
    });
    this.bindStart();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.animate();
    this.player.readyPromise.then(ok => {
      this.hud.loading(ok ? 'PERSONAGGIO 3D PRONTO' : 'MODALITÀ DI RISERVA');
    });
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.45));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x899ba2);
    this.scene.fog = new THREE.Fog(0x899ba2, 95, 190);
    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 280);
    this.camera.position.set(0, 4.4, 25);
    this.scene.add(new THREE.HemisphereLight(0xe4eff4, 0x4e584c, 1.55));
    const sun = new THREE.DirectionalLight(0xffdfb5, 2.0);
    sun.position.set(-34, 55, 28);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
    sun.shadow.normalBias = 0.035;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0x9cb6cf, 0.55);
    fill.position.set(35, 18, -38);
    this.scene.add(fill);
  }

  bindStart() {
    document.getElementById('startButton').addEventListener('click', () => {
      this.started = true;
      this.hud.showGame();
      this.hud.toast('Nova Vela · Buona fortuna');
    });
  }

  resize() {
    if (!this.renderer) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.45));
  }

  action() {
    if (!this.started) return;
    const pos = this.player.root.position;
    if (!this.hasBag && pos.distanceTo(this.world.bag.position) < 3.1) {
      this.hasBag = true;
      this.world.scene.remove(this.world.bag);
      this.cash += 250;
      this.hud.setCash(this.cash);
      this.hud.setObjective('Raggiungi il punto di fuga senza farti prendere', 'MISSIONE · FUGA');
      this.hud.setWanted(true);
      this.hud.toast('Borsone recuperato. La polizia ti sta cercando.');
      return;
    }
    if (this.hasBag && !this.completed && pos.distanceTo(this.world.exit) < 4.1) {
      this.completed = true;
      this.cash += 500;
      this.hud.setCash(this.cash);
      this.hud.setObjective('Colpo riuscito · Nova Vela è di nuovo tranquilla', 'MISSIONE COMPLETATA');
      this.hud.setWanted(false);
      this.hud.toast('Missione completata · Ricompensa € 500');
      return;
    }
    this.hud.toast('Avvicinati al bersaglio per interagire');
  }

  updateCamera(dt) {
    const input = this.controls;
    const yaw = input.cameraYaw;
    const crouch = this.player.crouch;
    const distance = 6.2;
    const height = THREE.MathUtils.lerp(2.55, 1.85, crouch);
    const lookHeight = THREE.MathUtils.lerp(1.48, 0.95, crouch);
    const desired = new THREE.Vector3(
      this.player.root.position.x - Math.sin(yaw) * distance,
      this.player.root.position.y + height + Math.sin(input.cameraPitch) * distance,
      this.player.root.position.z - Math.cos(yaw) * distance
    );
    // Camera collision: prevent the camera from entering building geometry.
    const origin = this.player.root.position.clone().add(new THREE.Vector3(0, lookHeight, 0));
    const ray = new THREE.Raycaster(origin, desired.clone().sub(origin).normalize(), 0.25, distance + 1);
    const hits = ray.intersectObjects(this.world.cameraBlockers, true);
    if (hits.length) {
      const hitDistance = Math.max(1.3, hits[0].distance - 0.35);
      desired.copy(origin).add(ray.ray.direction.clone().multiplyScalar(hitDistance));
    }
    this.camera.position.lerp(desired, 1 - Math.exp(-dt * 8));
    this.cameraTarget.set(this.player.root.position.x, this.player.root.position.y + lookHeight, this.player.root.position.z);
    this.camera.lookAt(this.cameraTarget);
  }

  update(dt) {
    if (!this.started) return;
    this.controls.update(dt);
    const input = this.controls;
    const magnitude = Math.hypot(input.move.x, input.move.y);
    const moving = magnitude > 0.12;
    const sprinting = moving && input.isRunning() && !input.crouching;
    this.player.update(dt, moving, sprinting, input.crouching);

    if (moving) {
      const yaw = input.cameraYaw;
      const forwardX = Math.sin(yaw), forwardZ = Math.cos(yaw);
      const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
      const dx = (rightX * input.move.x + forwardX * -input.move.y);
      const dz = (rightZ * input.move.x + forwardZ * -input.move.y);
      const speed = input.crouching ? 1.55 : sprinting ? 6.15 : 3.65;
      const next = this.world.resolveMove(this.player.root.position, dx * speed * dt, dz * speed * dt);
      this.player.root.position.copy(next);
      this.player.face(dx, dz, dt);
    }

    this.world.update(dt, this.player.root.position, this.hasBag && !this.completed);
    this.updateCamera(dt);

    const playerPos = this.player.root.position;
    const bagDistance = playerPos.distanceTo(this.world.bag.position);
    const exitDistance = playerPos.distanceTo(this.world.exit);
    let hint = '';
    if (!this.hasBag && bagDistance < 3.4) hint = 'AZIONE · PRENDI IL BORSONE';
    if (this.hasBag && !this.completed && exitDistance < 4.5) hint = 'AZIONE · COMPLETA IL COLPO';
    this.hud.hintText(hint);

    if (this.hasBag && !this.completed) {
      const policePos = this.world.police.group.position;
      if (playerPos.distanceTo(policePos) < 2.4) {
        this.hasBag = false;
        this.cash = Math.max(0, this.cash - 250);
        this.hud.setCash(this.cash);
        this.hud.setWanted(false);
        this.hud.setObjective('Riprova: recupera il borsone', 'MISSIONE · RECUPERO');
        this.player.root.position.set(0, 0, 18);
        this.world.bag.position.set(0, 0.06, -22);
        this.world.scene.add(this.world.bag);
        this.world.police.group.position.set(-54, 0, 48);
        this.hud.toast('La polizia ti ha fermato. Il colpo non è riuscito.');
      }
    }

    const target = this.hasBag ? this.world.exit : this.world.bag.position;
    this.hud.drawRadar(
      playerPos, this.player.root.rotation.y, target,
      this.world.police.group.position, this.hasBag && !this.completed
    );
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.04);
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

try {
  window.game = new NovaVelaGame();
} catch (error) {
  console.error(error);
  document.getElementById('loadingStatus').textContent = 'ERRORE 3D: ' + error.message;
}
