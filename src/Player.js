import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const MODEL_URL = './assets/models/Xbot.glb?v=3';

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.position.set(0, 0, 18);
    this.scene.add(this.root);
    this.mixer = null;
    this.actions = {};
    this.currentAction = null;
    this.model = null;
    this.bones = {};
    this.crouch = 0;
    this.crouchApplied = 0;
    this.walkPhase = 0;
    this.ready = false;
    this.loadError = false;
    this.makeFallback();
    this.readyPromise = this.loadModel();
  }

  makeFallback() {
    const skin = new THREE.MeshStandardMaterial({ color: 0xb77e5b, roughness: 0.8 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0x263744, roughness: 0.85 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x202a35, roughness: 0.9 });
    const add = (geometry, material, x, y, z, parent = this.root) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
    };
    add(new THREE.CapsuleGeometry(0.34, 0.72, 5, 10), shirt, 0, 1.28, 0);
    add(new THREE.SphereGeometry(0.23, 16, 12), skin, 0, 2.02, 0);
    add(new THREE.SphereGeometry(0.24, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x171719 }), 0, 2.1, 0);
    const legs = [];
    for (const x of [-0.18, 0.18]) {
      const upper = new THREE.Group(); upper.position.set(x, 0.88, 0); this.root.add(upper);
      add(new THREE.CapsuleGeometry(0.14, 0.42, 4, 8), pants, 0, -0.28, 0, upper);
      const lower = new THREE.Group(); lower.position.y = -0.51; upper.add(lower);
      add(new THREE.CapsuleGeometry(0.11, 0.34, 4, 8), pants, 0, -0.19, 0, lower);
      add(new THREE.BoxGeometry(0.26, 0.17, 0.42), new THREE.MeshStandardMaterial({ color: 0x111519 }), 0, -0.42, 0.1, lower);
      legs.push({ upper, lower });
    }
    this.fallback = { legs };
  }

  async loadModel() {
    try {
      const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
      const model = gltf.scene;
      model.traverse(o => {
        if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
      });
      const bounds = new THREE.Box3().setFromObject(model);
      const height = Math.max(0.01, bounds.max.y - bounds.min.y);
      const scale = 1.78 / height;
      model.scale.setScalar(scale);
      model.position.y = -bounds.min.y * scale;
      model.rotation.y = 0;
      this.root.remove(...this.root.children);
      this.root.add(model);
      this.model = model;
      this.modelBaseScale = scale;
      this.mixer = new THREE.AnimationMixer(model);
      const clips = gltf.animations || [];
      const find = re => clips.find(c => re.test(c.name));
      const idle = find(/idle/i) || clips[0];
      const walk = find(/walk/i);
      const run = find(/run/i);
      const sneak = find(/sneak[_ ]?pose/i);
      if (idle) this.actions.idle = this.mixer.clipAction(idle);
      if (walk) this.actions.walk = this.mixer.clipAction(walk);
      if (run) this.actions.run = this.mixer.clipAction(run);
      if (sneak) this.actions.sneak = this.mixer.clipAction(sneak);
      this.indexBones(model);
      this.play('idle', 0);
      this.ready = true;
      return true;
    } catch (error) {
      console.warn('Avatar 3D non disponibile, uso il personaggio di riserva.', error);
      this.loadError = true;
      this.ready = true;
      return false;
    }
  }

  indexBones(model) {
    const list = [];
    model.traverse(o => { if (o.isBone) list.push(o); });
    const pick = name => list.find(b => b.name.toLowerCase().replace(/[^a-z]/g, '').endsWith(name.toLowerCase()));
    this.bones = {
      hips: pick('hips'),
      leftUpLeg: pick('leftupleg'),
      rightUpLeg: pick('rightupleg'),
      leftLeg: pick('leftleg'),
      rightLeg: pick('rightleg'),
      spine: pick('spine'),
      spine1: pick('spine1'),
      leftArm: pick('leftarm'),
      rightArm: pick('rightarm')
    };
  }

  play(name, fade = 0.22) {
    const next = this.actions[name] || this.actions.idle;
    if (!next || next === this.currentAction) return;
    if (this.currentAction) this.currentAction.fadeOut(fade);
    next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(fade).play();
    this.currentAction = next;
  }

  setAction(moving, sprinting, crouching) {
    const name = crouching && !moving && this.actions.sneak ? 'sneak' : moving ? (sprinting && !crouching ? 'run' : 'walk') : 'idle';
    this.play(name, name === 'sneak' ? 0.32 : 0.22);
    if (this.currentAction) this.currentAction.setEffectiveTimeScale(name === 'sneak' ? 1 : crouching ? 0.68 : sprinting ? 1.12 : 0.9);
  }

  removeCrouchPose() {
    const a = this.crouchApplied;
    if (!a || !this.model) return;
    const b = this.bones;
    if (b.hips) b.hips.position.y += a * 0.18;
    if (b.leftUpLeg) b.leftUpLeg.rotateX(a * 0.68);
    if (b.rightUpLeg) b.rightUpLeg.rotateX(a * 0.68);
    if (b.leftLeg) b.leftLeg.rotateX(-a * 1.28);
    if (b.rightLeg) b.rightLeg.rotateX(-a * 1.28);
    if (b.spine) b.spine.rotateX(a * 0.13);
    if (b.spine1) b.spine1.rotateX(a * 0.13);
    if (b.leftArm) b.leftArm.rotateX(a * 0.22);
    if (b.rightArm) b.rightArm.rotateX(a * 0.22);
    this.crouchApplied = 0;
  }

  applyCrouchPose(amount) {
    if (!this.model) {
      for (const leg of this.fallback.legs) {
        leg.upper.rotation.x = amount * 0.52;
        leg.lower.rotation.x = -amount * 1.05;
      }
      return;
    }
    const b = this.bones;
    if (b.hips) b.hips.position.y -= amount * 0.18;
    if (b.leftUpLeg) b.leftUpLeg.rotateX(-amount * 0.68);
    if (b.rightUpLeg) b.rightUpLeg.rotateX(-amount * 0.68);
    if (b.leftLeg) b.leftLeg.rotateX(amount * 1.28);
    if (b.rightLeg) b.rightLeg.rotateX(amount * 1.28);
    if (b.spine) b.spine.rotateX(-amount * 0.13);
    if (b.spine1) b.spine1.rotateX(-amount * 0.13);
    if (b.leftArm) b.leftArm.rotateX(-amount * 0.22);
    if (b.rightArm) b.rightArm.rotateX(-amount * 0.22);
    this.crouchApplied = amount;
  }

  update(dt, moving, sprinting, crouching) {
    this.crouch = THREE.MathUtils.damp(this.crouch, crouching ? 1 : 0, 7.5, dt);
    this.removeCrouchPose();
    if (this.mixer) this.mixer.update(dt);
    const useManualCrouch = !this.model || (crouching && moving);
    this.applyCrouchPose(useManualCrouch ? this.crouch : 0);
    if (!this.model) {
      this.walkPhase += dt * (sprinting ? 11 : crouching ? 5 : 7);
      const swing = moving ? Math.sin(this.walkPhase) * (crouching ? 0.16 : 0.42) : 0;
      for (const [i, leg] of this.fallback.legs.entries()) {
        leg.upper.rotation.x = swing * (i === 0 ? 1 : -1) + this.crouch * 0.52;
        leg.lower.rotation.x = -this.crouch * 1.05;
      }
    }
    this.setAction(moving, sprinting, crouching);
  }

  face(dx, dz, dt) {
    if (Math.hypot(dx, dz) < 0.001) return;
    const target = Math.atan2(dx, dz);
    const delta = Math.atan2(Math.sin(target - this.root.rotation.y), Math.cos(target - this.root.rotation.y));
    this.root.rotation.y += delta * Math.min(1, dt * 13);
  }
}