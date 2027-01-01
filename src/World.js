import * as THREE from 'three';

const mat = (color, roughness = 0.86, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function box(parent, size, position, material, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent, rt, rb, h, position, material, sides = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.cameraBlockers = [];
    this.time = 0;
    this.buildMaterials();
    this.buildGround();
    this.buildRoads();
    this.buildBuildings();
    this.buildStreetLife();
    this.buildPlaza();
    this.bag = this.buildBag(new THREE.Vector3(0, 0, -22));
    this.exit = new THREE.Vector3(-96, 0, -53);
    this.exitMarker = this.buildExit(this.exit);
    this.police = this.buildPolice(new THREE.Vector3(-54, 0, 48));
  }

  buildMaterials() {
    this.m = {
      asphalt: mat(0x30363a, 0.96), roadEdge: mat(0x777a76),
      sidewalk: mat(0xb9b2a3), stone: mat(0x8e8b81),
      line: mat(0xe4ddc9), yellow: mat(0xd1a85d),
      cream: mat(0xc9b79c), ivory: mat(0xd8c9ae),
      ochre: mat(0xb68f70), pink: mat(0xb99387),
      sage: mat(0x879a91), pale: mat(0xd2c6af),
      window: mat(0x263e4d, 0.28, 0.16),
      frame: mat(0xe6d7bd), dark: mat(0x493b32),
      roof: mat(0x554d46), tile: mat(0x76584b),
      iron: mat(0x283036, 0.52, 0.58),
      foliage: mat(0x385b43), foliage2: mat(0x4c6a4e),
      trunk: mat(0x61452f), planter: mat(0x777a70),
      bench: mat(0x795b43), gold: mat(0xe4b66c, 0.35, 0.15)
    };
  }

  buildGround() {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mat(0x67715e));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.13;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const sky = new THREE.Mesh(
      new THREE.CylinderGeometry(180, 180, 34, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x87969a, side: THREE.BackSide })
    );
    sky.position.y = 12;
    this.scene.add(sky);

    // Low hills frame the city so the world has a horizon instead of an abrupt edge.
    const hillMat = mat(0x697b67);
    for (let i = 0; i < 14; i++) {
      const angle = i / 14 * Math.PI * 2;
      const radius = 118 + (i % 3) * 7;
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(20 + (i % 4) * 5, 12, 8),
        hillMat
      );
      hill.scale.set(1.7, 0.52, 1);
      hill.position.set(Math.cos(angle) * radius, -2, Math.sin(angle) * radius);
      this.scene.add(hill);
    }
  }

  buildRoads() {
    const road = this.m.asphalt, curb = this.m.roadEdge, sidewalk = this.m.sidewalk;
    for (let p = -96; p <= 96; p += 48) {
      box(this.scene, [220, 0.12, 13.5], [0, -0.015, p], road, false);
      box(this.scene, [13.5, 0.12, 220], [p, -0.015, 0], road, false);
      for (const side of [-1, 1]) {
        box(this.scene, [220, 0.16, 0.34], [0, 0.08, p + side * 7.0], curb, false);
        box(this.scene, [0.34, 0.16, 220], [p + side * 7.0, 0.08, 0], curb, false);
        box(this.scene, [220, 0.13, 1.1], [0, 0.07, p + side * 7.75], sidewalk, false);
        box(this.scene, [1.1, 0.13, 220], [p + side * 7.75, 0.07, 0], sidewalk, false);
      }
      for (let q = -104; q < 105; q += 8) {
        box(this.scene, [3.2, 0.022, 0.12], [q, 0.065, p], this.m.line, false);
        box(this.scene, [0.12, 0.022, 3.2], [p, 0.065, q], this.m.line, false);
      }
      // Zebra crossings.
      for (const side of [-1, 1]) {
        for (let n = -4; n <= 4; n++) {
          box(this.scene, [0.72, 0.025, 0.26], [p + n * 0.83, 0.07, side * 6.15 + p], this.m.line, false);
          box(this.scene, [0.26, 0.025, 0.72], [side * 6.15 + p, 0.07, p + n * 0.83], this.m.line, false);
        }
      }
    }
  }

  addBuilding(x, z, w, d, h, facade, seed) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    this.scene.add(group);
    box(group, [w, h, d], [0, h / 2, 0], facade);
    box(group, [w + 0.55, 0.22, d + 0.55], [0, h + 0.1, 0], this.m.roof);
    box(group, [w + 0.25, 0.18, d + 0.25], [0, 3.08, 0], this.m.frame);
    box(group, [w + 0.3, 0.14, 0.28], [0, h * 0.58, d / 2 + 0.08], this.m.frame);

    const columns = Math.max(2, Math.floor(w / 2.65));
    const rows = Math.max(2, Math.floor((h - 3.6) / 2.75));
    const glassInstances = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.95, 1.35, 0.09), this.m.window, columns * rows
    );
    const frameInstances = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.08, 0.09, 0.16), this.m.frame, columns * rows * 2
    );
    const dummy = new THREE.Object3D();
    let glassCount = 0, frameCount = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        if ((seed + row * 5 + col * 3) % 11 === 0) continue;
        const wx = -w / 2 + (col + 0.5) * w / columns;
        const wy = 3.0 + row * 2.65;
        dummy.position.set(wx, wy, d / 2 + 0.065);
        dummy.updateMatrix();
        glassInstances.setMatrixAt(glassCount++, dummy.matrix);
        for (const offset of [0.72, -0.72]) {
          dummy.position.set(wx, wy + offset, d / 2 + 0.12);
          dummy.updateMatrix();
          frameInstances.setMatrixAt(frameCount++, dummy.matrix);
        }
      }
    }
    glassInstances.count = glassCount;
    frameInstances.count = frameCount;
    glassInstances.instanceMatrix.needsUpdate = true;
    frameInstances.instanceMatrix.needsUpdate = true;
    glassInstances.castShadow = false; glassInstances.receiveShadow = false;
    frameInstances.castShadow = false; frameInstances.receiveShadow = false;
    group.add(glassInstances, frameInstances);

    // Ground floor, glazed shopfront, door and sign.
    const front = d / 2 + 0.1;
    box(group, [w * 0.66, 2.3, 0.12], [0, 1.18, front], this.m.window, false);
    box(group, [1.1, 2.2, 0.14], [0, 1.1, front + 0.1], this.m.dark, false);
    box(group, [w * 0.74, 0.28, 0.3], [0, 2.65, front + 0.12], this.m.ochre, false);
    box(group, [w + 0.45, 0.14, d + 0.45], [0, 0.16, 0], this.m.frame, false);

    if (seed % 2 === 0) {
      // Small projecting balcony.
      const bx = w * 0.23;
      box(group, [2.05, 0.13, 0.72], [bx, 3.02, front + 0.23], this.m.frame, false);
      box(group, [2.05, 0.07, 0.07], [bx, 3.47, front + 0.56], this.m.iron, false);
      for (let k = -2; k <= 2; k++) {
        box(group, [0.06, 0.42, 0.06], [bx + k * 0.42, 3.25, front + 0.56], this.m.iron, false);
      }
    }

    this.colliders.push({ x, z, hx: w / 2 + 0.35, hz: d / 2 + 0.35 });
    this.cameraBlockers.push(group);
  }

  buildBuildings() {
    const palette = [this.m.cream, this.m.ivory, this.m.ochre, this.m.pink, this.m.sage, this.m.pale];
    let seed = 1;
    const blocks = [-72, -24, 24, 72];
    for (const bx of blocks) {
      for (const bz of blocks) {
        // Leave the central square open and make the surrounding blocks asymmetrical.
        if (Math.abs(bx) < 30 && Math.abs(bz) < 30) continue;
        const h1 = 8 + (seed * 7 % 10);
        this.addBuilding(bx - 8.3, bz, 13.8, 24, h1, palette[seed % palette.length], seed++);
        if (seed % 3 !== 0) {
          const h2 = 7 + (seed * 5 % 7);
          this.addBuilding(bx + 9.2, bz + 1.3, 12.5, 19, h2, palette[seed % palette.length], seed++);
        }
      }
    }
    // A small row of lower shops on the southern boulevard.
    for (let i = 0; i < 4; i++) {
      this.addBuilding(-68 + i * 22, 88, 16, 13, 6 + (i % 2) * 2, palette[(i + 2) % palette.length], seed++);
    }
  }

  addTree(x, z, scale = 1) {
    cylinder(this.scene, 0.17 * scale, 0.23 * scale, 1.8 * scale, [x, 0.9 * scale, z], this.m.trunk, 8);
    for (let i = 0; i < 3; i++) {
      const crown = new THREE.Mesh(
        new THREE.IcosahedronGeometry((0.82 - i * 0.08) * scale, 1),
        i === 1 ? this.m.foliage2 : this.m.foliage
      );
      crown.position.set(x + (i - 1) * 0.26 * scale, 1.72 * scale + i * 0.27 * scale, z);
      crown.castShadow = true;
      this.scene.add(crown);
    }
    this.colliders.push({ x, z, r: 0.62 * scale });
  }

  addLamp(x, z) {
    cylinder(this.scene, 0.065, 0.105, 4.1, [x, 2.05, z], this.m.iron, 8);
    box(this.scene, [0.82, 0.08, 0.12], [x + 0.32, 3.98, z], this.m.iron, false);
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffd49a, emissive: 0xffa43a, emissiveIntensity: 1.2 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulbMat);
    bulb.position.set(x + 0.66, 3.83, z);
    this.scene.add(bulb);
    const light = new THREE.PointLight(0xffc27d, 0.65, 10);
    light.position.set(x + 0.66, 3.7, z);
    this.scene.add(light);
    this.colliders.push({ x: x + 0.1, z, r: 0.43 });
  }

  addCar(x, z, color, rotation = 0) {
    const g = new THREE.Group();
    const paint = mat(color, 0.42, 0.28);
    box(g, [1.9, 0.65, 3.8], [0, 0.67, 0], paint);
    box(g, [1.55, 0.72, 1.88], [0, 1.28, -0.12], mat(0x435762, 0.3, 0.12));
    box(g, [1.65, 0.12, 3.3], [0, 0.98, 0], mat(color, 0.4, 0.25), false);
    for (const sx of [-0.98, 0.98]) {
      for (const sz of [-1.15, 1.15]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14), mat(0x111315, 0.9));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.34, sz);
        wheel.castShadow = true;
        g.add(wheel);
      }
    }
    for (const sx of [-0.58, 0.58]) {
      box(g, [0.25, 0.17, 0.04], [sx, 0.78, 1.92], mat(0xf4dfa9, 0.35, 0.1), false);
      box(g, [0.25, 0.17, 0.04], [sx, 0.78, -1.92], mat(0xb53e36, 0.35), false);
    }
    g.position.set(x, 0, z);
    g.rotation.y = rotation;
    this.scene.add(g);
    this.colliders.push({ x, z, hx: 1.28, hz: 2.05 });
    this.cameraBlockers.push(g);
  }

  buildStreetLife() {
    for (let n = -2; n <= 2; n++) {
      const p = n * 42;
      this.addLamp(-7.6, p + 10);
      this.addLamp(7.6, p - 10);
      if (n !== 0) {
        this.addTree(-10.2, p + 20, 0.8);
        this.addTree(10.2, p - 20, 0.75);
      }
    }
    this.addCar(-21, 21, 0x6d3731, Math.PI / 2);
    this.addCar(22, 33, 0x344c5b, -Math.PI / 2);
    this.addCar(-69, -25, 0x77776d);
    this.addCar(70, 72, 0x565e68, Math.PI);
    this.addCar(25, -68, 0x7b6849, Math.PI / 2);
  }

  buildPlaza() {
    const stone = mat(0xaaa493);
    box(this.scene, [29, 0.16, 29], [0, 0.03, 0], stone, false);
    for (let q = -12; q <= 12; q += 4) {
      box(this.scene, [0.055, 0.02, 27], [q, 0.13, 0], this.m.frame, false);
      box(this.scene, [27, 0.02, 0.055], [0, 0.13, q], this.m.frame, false);
    }
    // Fountain.
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.6, 32), mat(0x777e7d));
    basin.position.set(-7, 0.38, -5);
    basin.castShadow = true;
    this.scene.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.07, 32), new THREE.MeshStandardMaterial({ color: 0x6c9a9f, roughness: 0.2, metalness: 0.2 }));
    water.position.set(-7, 0.72, -5);
    this.scene.add(water);
    cylinder(this.scene, 0.34, 0.48, 1.35, [-7, 1.35, -5], this.m.stone, 16);
    const waterJet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.55, 12), mat(0x82b0b2, 0.22));
    waterJet.position.set(-7, 2.26, -5);
    this.scene.add(waterJet);
    for (const x of [-12, 12]) {
      this.addTree(x, 10, 0.7);
      box(this.scene, [2.5, 0.14, 0.55], [x, 0.65, -10], this.m.bench);
      for (const leg of [-0.85, 0.85]) box(this.scene, [0.12, 0.65, 0.12], [x + leg, 0.34, -10], this.m.iron, false);
    }
  }

  buildBag(position) {
    const g = new THREE.Group();
    const cloth = mat(0x303a33, 0.94);
    const body = box(g, [0.92, 0.48, 0.62], [0, 0.34, 0], cloth);
    body.castShadow = true;
    const trim = mat(0x171d1a);
    box(g, [0.98, 0.09, 0.66], [0, 0.1, 0], trim, false);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 16, Math.PI), trim);
    handle.rotation.x = Math.PI / 2;
    handle.position.y = 0.63;
    g.add(handle);
    const marker = new THREE.PointLight(0xe6b45e, 1.15, 6);
    marker.position.y = 1.2;
    g.add(marker);
    g.position.copy(position);
    this.scene.add(g);
    return g;
  }

  buildExit(position) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.75, 48),
      new THREE.MeshBasicMaterial({ color: 0x61d69a, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(position.x, 0.16, position.z);
    this.scene.add(ring);
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(2.75, 2.75, 0.04, 48, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x61d69a, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    beam.position.set(position.x, 1.15, position.z);
    this.scene.add(beam);
    return { ring, beam };
  }

  buildPolice(position) {
    const g = new THREE.Group();
    const paint = mat(0x182b3e, 0.48, 0.22);
    box(g, [1.95, 0.68, 3.9], [0, 0.7, 0], paint);
    box(g, [1.58, 0.7, 1.88], [0, 1.34, -0.16], mat(0x8da2aa, 0.28, 0.1));
    box(g, [1.78, 0.1, 2.4], [0, 1.05, 0.48], mat(0x182b3e), false);
    for (const sx of [-0.98, 0.98]) for (const sz of [-1.18, 1.18]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 14), mat(0x111315));
      w.rotation.z = Math.PI / 2; w.position.set(sx, 0.34, sz); g.add(w);
    }
    const red = new THREE.MeshStandardMaterial({ color: 0xff4747, emissive: 0xd00000, emissiveIntensity: 1.2 });
    const blue = new THREE.MeshStandardMaterial({ color: 0x4e91ff, emissive: 0x164eff, emissiveIntensity: 1.2 });
    const r = box(g, [0.42, 0.13, 0.22], [-0.25, 1.83, 0], red, false);
    const b = box(g, [0.42, 0.13, 0.22], [0.25, 1.83, 0], blue, false);
    g.position.copy(position);
    this.scene.add(g);
    return { group: g, red: r.material, blue: b.material, active: false };
  }

  update(dt, playerPosition, wanted) {
    this.time += dt;
    this.bag.rotation.y += dt * 0.55;
    this.bag.position.y = 0.06 + Math.sin(this.time * 2.1) * 0.06;
    this.exitMarker.ring.material.opacity = 0.72 + Math.sin(this.time * 2.2) * 0.22;
    this.exitMarker.ring.rotation.z += dt * 0.18;

    const p = this.police;
    if (wanted) {
      const dx = playerPosition.x - p.group.position.x;
      const dz = playerPosition.z - p.group.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 4) {
        p.group.position.x += dx / dist * 2.8 * dt;
        p.group.position.z += dz / dist * 2.8 * dt;
        p.group.rotation.y = Math.atan2(dx, dz);
      }
      p.red.emissiveIntensity = Math.sin(this.time * 13) > 0 ? 2.8 : 0.25;
      p.blue.emissiveIntensity = Math.sin(this.time * 13) > 0 ? 0.25 : 2.8;
    } else {
      p.red.emissiveIntensity = 0.45;
      p.blue.emissiveIntensity = 0.45;
    }
  }

  isBlocked(x, z, radius = 0.38) {
    if (Math.abs(x) > 108 || Math.abs(z) > 108) return true;
    for (const c of this.colliders) {
      if (c.r !== undefined) {
        if (Math.hypot(x - c.x, z - c.z) < c.r + radius) return true;
      } else if (Math.abs(x - c.x) < c.hx + radius && Math.abs(z - c.z) < c.hz + radius) {
        return true;
      }
    }
    return false;
  }

  resolveMove(position, dx, dz, radius = 0.38) {
    const next = position.clone();
    if (!this.isBlocked(next.x + dx, next.z, radius)) next.x += dx;
    if (!this.isBlocked(next.x, next.z + dz, radius)) next.z += dz;
    return next;
  }
}
