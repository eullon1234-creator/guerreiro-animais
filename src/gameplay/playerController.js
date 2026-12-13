import * as THREE from 'three';
import { BLOCK_ID, BLOCKS, ITEMS } from '../data/blocks.js';
import { CREATURES_BY_ID, getCreatureDisplayName } from '../data/creatures.js';
import {
  createOrbMesh,
  createPlayerVoxelMesh,
  createCreatureMesh,
  animateCreature,
  animatePlayerAvatar
} from '../creatures/creatureModels.js';
import { WORLD_SIZE_X, WORLD_SIZE_Z, WORLD_SIZE_Y, WATER_LEVEL } from '../world/worldGen.js';
import { soundEngine } from '../audio/soundEngine.js';
import { vibrate } from './settings.js';

function lerpAngle(current, target, alpha) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

const BONUS_ORE_BLOCKS = new Set([
  BLOCK_ID.STONE,
  BLOCK_ID.COBBLESTONE,
  BLOCK_ID.ORE_COAL,
  BLOCK_ID.ORE_CRYSTAL,
  BLOCK_ID.OBSIDIAN,
  BLOCK_ID.OAK_LOG,
  BLOCK_ID.PINE_LOG,
  BLOCK_ID.OAK_LEAVES,
  BLOCK_ID.PINE_LEAVES
]);

const PROTECTED_BLOCKS = new Set([
  BLOCK_ID.CRAFT_TABLE,
  BLOCK_ID.STORAGE_CHEST,
  BLOCK_ID.CAMP_BED,
  BLOCK_ID.PEDESTAL
]);

/**
 * Controlador de Jogador em 1ª / 3ª Pessoa — Beta 4.0 Mobile
 * Inclui Auto-Jump (degraus 1 bloco), Montaria no Líder com bônus elementais,
 * Mineração Contínua por toque e Construção Rápida (Blueprints).
 */
export class PlayerController {
  constructor({ scene, camera, canvas, world, mesher, particles, foliage, drops, gameState, settings, onAction }) {
    this.scene = scene;
    this.camera = camera;
    this.canvas = canvas;
    this.world = world;
    this.mesher = mesher;
    this.particles = particles;
    this.foliage = foliage;
    this.drops = drops;
    this.gameState = gameState;
    this.settings = settings || { autoJump: true, touchSensitivity: 1.0, haptics: true };
    this.onAction = onAction;

    this.pos = new THREE.Vector3(49.5, 9.0, 58.0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.yaw = 0.08;
    this.avatarYaw = 0.08;
    this.pitch = -0.06;
    this.onGround = false;
    this.thirdPerson = true;
    this.targetCamDist = 4.6;
    this.currentCamDist = 4.6;
    this.aiming = false;
    this.crouchToggle = false;
    this.crouching = false;
    this.whistleAnimTimer = 0;
    this.enabled = false;
    this.pointerLocked = false;
    this.draggingLook = false;
    this.rightLookActive = false;
    this.rightDownAt = 0;
    this.rightDragMoved = false;
    this.rightLastMouse = { x: 0, y: 0 };
    this.lastMouse = { x: 0, y: 0 };
    this.stepTimer = 0;
    this.swingTimer = 0;
    this.swingDuration = 0.22;
    this.handOrbSparkles = null;
    this.touchMove = { forward: 0, strafe: 0, jump: false, sprint: false };

    this.miningHold = false;
    this.mineRepeatTimer = 0;

    this.mounted = false;
    this.mountRig = null;
    this.mountPrevThirdPerson = false;

    this.keys = new Set();

    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    this.targetOutline = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 })
    );
    this.targetOutline.visible = false;
    this.scene.add(this.targetOutline);

    this.avatarRig = createPlayerVoxelMesh();
    this.avatar = this.avatarRig.root;
    this.avatar.visible = false;
    this.scene.add(this.avatar);

    this.handGroup = new THREE.Group();
    this.camera.add(this.handGroup);
    this.scene.add(this.camera);
    this.handOrbSparkles = null;
    this.handItemMesh = null;
    this.thirdPersonItemMesh = null;
    this.thirdPersonOrbSparkles = null;
    this.buildHandItem(this.gameState.getSelectedItemId());

    this.currentTarget = null;
    this.bindEvents();
  }

  updateSettings(newSettings) {
    this.settings = { ...this.settings, ...(newSettings || {}) };
  }

  applyLookDelta(dx, dy) {
    if (!this.enabled) return;
    const sens = 0.0045 * (this.settings?.touchSensitivity || 1.0);
    this.yaw -= dx * sens;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * sens));
  }

  getMountBonus() {
    if (!this.mounted) return null;
    const leader = this.gameState.party[0];
    if (!leader) return null;
    const sp = CREATURES_BY_ID[leader.speciesId];
    const elem = sp?.element || 'neutro';

    if (elem === 'fogo' || elem === 'sombrio' || elem === 'eletrico') {
      const isFalcon = leader.speciesId === 'falcao_trovao';
      return {
        label: isFalcon ? '⚡ Turbo & Planar' : '⚡ Turbo +52%',
        speedMult: 1.52,
        jumpVel: 8.6,
        glide: isFalcon,
        floatWater: false,
        magnetRadius: 3.2
      };
    }
    if (elem === 'agua' || elem === 'gelo') {
      return {
        label: '🌊 Surf na Água',
        speedMult: 1.32,
        jumpVel: 7.4,
        glide: false,
        floatWater: true,
        magnetRadius: 3.2
      };
    }
    return {
      label: '🧲 Coleta +120%',
      speedMult: 1.25,
      jumpVel: 7.6,
      glide: false,
      floatWater: false,
      magnetRadius: 6.8
    };
  }

  getDropMagnetRadius() {
    return this.getMountBonus()?.magnetRadius || 3.0;
  }

  toggleMount() {
    if (this.mounted) {
      this.dismount(true);
      return { mounted: false };
    }
    const leader = this.gameState.party[0];
    if (!leader || leader.hp <= 0) {
      return { mounted: false, reason: 'Seu Líder precisa ter HP maior que 0 para montar!' };
    }

    this.mountPrevThirdPerson = this.thirdPerson;
    this.mounted = true;
    this.crouchToggle = false;
    this.crouching = false;
    this.thirdPerson = true;
    this.handGroup.visible = false;
    this.avatar.visible = this.enabled;

    if (this.mountRig) {
      this.scene.remove(this.mountRig.root);
    }
    this.mountRig = createCreatureMesh(
      leader.speciesId,
      1.08,
      Boolean(leader.evolved),
      Boolean(leader.shiny)
    );
    this.mountRig.root.position.copy(this.pos);
    this.mountRig.root.rotation.y = this.avatarYaw + Math.PI;
    this.scene.add(this.mountRig.root);

    soundEngine.playHeal();
    vibrate(22);
    return {
      mounted: true,
      name: getCreatureDisplayName(leader),
      bonus: this.getMountBonus()
    };
  }

  dismount(restoreCamera = true) {
    if (!this.mounted) return;
    this.mounted = false;
    if (this.mountRig) {
      this.scene.remove(this.mountRig.root);
      this.mountRig = null;
    }
    if (restoreCamera) {
      this.thirdPerson = this.mountPrevThirdPerson;
    }
    this.handGroup.visible = this.enabled && !this.thirdPerson;
    this.avatar.visible = this.enabled && this.thirdPerson;
    this.buildHandItem(this.gameState.getSelectedItemId());
  }

  setMiningHold(active) {
    this.miningHold = Boolean(active);
    if (this.miningHold && this.enabled) {
      this.handlePrimaryAction();
      this.mineRepeatTimer = (this.swingDuration || 0.22) + 0.08;
    }
  }

  createHeldItemVisual(itemId) {
    if (!itemId) return null;
    const item = ITEMS[itemId];

    if (itemId === 'orb_gold' || itemId === 'orb_common' || itemId === 'orb_supreme') {
      const tier = itemId === 'orb_supreme' ? 'supreme' : itemId === 'orb_gold' ? 'gold' : 'common';
      const orbWrap = new THREE.Group();
      const orb = createOrbMesh(tier, 0.155);
      orbWrap.add(orb);

      const sparkles = new THREE.Group();
      const sparkMat = new THREE.MeshBasicMaterial({
        color: itemId === 'orb_supreme' ? '#fde047' : '#67e8f9'
      });
      const sparkGeo = new THREE.BoxGeometry(0.025, 0.025, 0.025);
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const sp = new THREE.Mesh(sparkGeo, sparkMat);
        sp.position.set(Math.cos(ang) * 0.14, (i - 1) * 0.05, Math.sin(ang) * 0.14);
        sparkles.add(sp);
      }
      orbWrap.add(sparkles);
      return { root: orbWrap, itemMesh: orb, sparkles };
    }

    if (itemId === 'tool_pickaxe' || itemId === 'tool_pickaxe_crystal') {
      const isCrystal = itemId === 'tool_pickaxe_crystal';
      const pick = new THREE.Group();
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.38, 0.045),
        new THREE.MeshLambertMaterial({ color: isCrystal ? '#ca8a04' : '#854d0e' })
      );
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.065, 0.055),
        isCrystal
          ? new THREE.MeshBasicMaterial({ color: '#22d3ee' })
          : new THREE.MeshLambertMaterial({ color: '#cbd5e1' })
      );
      head.position.y = 0.17;
      pick.add(handle, head);
      return { root: pick, itemMesh: pick, sparkles: null };
    }

    if (item?.category === 'heal' || item?.category === 'ep_heal' || item?.category === 'cure') {
      const color =
        itemId === 'potion_super'
          ? '#fbbf24'
          : itemId === 'potion_ep'
            ? '#38bdf8'
            : itemId === 'antidote_elem'
              ? '#e879f9'
              : '#4ade80';
      const bottle = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.18, 0.14),
        new THREE.MeshBasicMaterial({ color })
      );
      const neck = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, 0.07, 0.07),
        new THREE.MeshLambertMaterial({ color: '#e2e8f0' })
      );
      neck.position.y = 0.12;
      bottle.add(body, neck);
      return { root: bottle, itemMesh: bottle, sparkles: null };
    }

    if (item?.category === 'amulet') {
      const amulet = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 0.06),
        new THREE.MeshBasicMaterial({
          color: itemId === 'amulet_solar' ? '#facc15' : itemId === 'amulet_obsidian' ? '#a855f7' : '#38bdf8'
        })
      );
      return { root: amulet, itemMesh: amulet, sparkles: null };
    }

    if (item?.category === 'blueprint') {
      const bp = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.06, 0.16),
        new THREE.MeshBasicMaterial({
          color: item.blueprintId === 'camp' ? '#f97316' : item.blueprintId === 'bridge' ? '#fbbf24' : '#38bdf8'
        })
      );
      return { root: bp, itemMesh: bp, sparkles: null };
    }

    if (item?.blockId) {
      const bColor = BLOCKS[item.blockId]?.color || '#888888';
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, 0.18),
        new THREE.MeshLambertMaterial({ color: bColor })
      );
      return { root: cube, itemMesh: cube, sparkles: null };
    }

    return null;
  }

  buildHandItem(itemId) {
    while (this.handGroup.children.length > 0) {
      this.handGroup.remove(this.handGroup.children[0]);
    }
    this.handOrbSparkles = null;
    this.handItemMesh = null;

    if (this.avatarRig?.heldAnchor) {
      while (this.avatarRig.heldAnchor.children.length > 0) {
        this.avatarRig.heldAnchor.remove(this.avatarRig.heldAnchor.children[0]);
      }
    }
    this.thirdPersonItemMesh = null;
    this.thirdPersonOrbSparkles = null;

    if (!this.enabled) return;

    if (this.thirdPerson) {
      const visual = this.createHeldItemVisual(itemId);
      if (visual && this.avatarRig?.heldAnchor) {
        visual.root.scale.setScalar(0.9);
        if (itemId === 'tool_pickaxe' || itemId === 'tool_pickaxe_crystal') {
          visual.root.rotation.set(Math.PI * 0.35, Math.PI * 0.5, 0);
          visual.root.position.set(0, 0.04, 0.12);
        } else {
          visual.root.position.set(0, 0.02, 0.06);
        }
        this.avatarRig.heldAnchor.add(visual.root);
        this.thirdPersonItemMesh = visual.itemMesh;
        this.thirdPersonOrbSparkles = visual.sparkles;
      }
      return;
    }

    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.38, 0.16),
      new THREE.MeshLambertMaterial({ color: '#e8be9e' })
    );
    arm.position.set(0.54, -0.44, -0.58);
    arm.rotation.set(-0.55, -0.25, 0.18);
    this.handGroup.add(arm);

    const sleeve = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.2, 0.17),
      new THREE.MeshLambertMaterial({ color: '#2b2d38' })
    );
    sleeve.position.set(0.57, -0.53, -0.5);
    sleeve.rotation.copy(arm.rotation);
    this.handGroup.add(sleeve);

    const visual = this.createHeldItemVisual(itemId);
    if (!visual) return;

    if (itemId === 'orb_gold' || itemId === 'orb_common' || itemId === 'orb_supreme') {
      visual.root.position.set(0.46, -0.3, -0.78);
      visual.root.rotation.set(0.25, 0.6, 0.18);
    } else if (itemId === 'tool_pickaxe' || itemId === 'tool_pickaxe_crystal') {
      visual.root.position.set(0.48, -0.28, -0.74);
      visual.root.rotation.set(-0.35, -0.3, 0.2);
    } else if (ITEMS[itemId]?.category === 'amulet') {
      visual.root.position.set(0.47, -0.3, -0.74);
      visual.root.rotation.z = 0.4;
    } else if (ITEMS[itemId]?.category === 'blueprint') {
      visual.root.position.set(0.47, -0.31, -0.74);
      visual.root.rotation.set(0.35, 0.45, 0.1);
    } else if (ITEMS[itemId]?.blockId) {
      visual.root.position.set(0.47, -0.3, -0.74);
      visual.root.rotation.set(0.25, 0.55, 0);
    } else {
      visual.root.position.set(0.47, -0.3, -0.74);
    }

    this.handGroup.add(visual.root);
    this.handItemMesh = visual.itemMesh;
    this.handOrbSparkles = visual.sparkles;
  }

  setEnabled(val) {
    this.enabled = val;
    this.handGroup.visible = val && !this.thirdPerson;
    this.avatar.visible = val && this.thirdPerson;
    if (this.mountRig) this.mountRig.root.visible = val;
    if (!val) {
      this.keys.clear();
      this.touchMove.forward = 0;
      this.touchMove.strafe = 0;
      this.touchMove.jump = false;
      this.touchMove.sprint = false;
      this.miningHold = false;
      this.mineRepeatTimer = 0;
      this.aiming = false;
      this.rightLookActive = false;
      this.crouching = false;
      this.targetOutline.visible = false;
      this.exitPointerLock();
    } else {
      this.resolveVerticalOverlap();
      this.buildHandItem(this.gameState.getSelectedItemId());
    }
  }

  toggleThirdPerson() {
    if (this.mounted) {
      return this.thirdPerson;
    }
    this.thirdPerson = !this.thirdPerson;
    this.handGroup.visible = this.enabled && !this.thirdPerson;
    this.avatar.visible = this.enabled && this.thirdPerson;
    this.buildHandItem(this.gameState.getSelectedItemId());
    return this.thirdPerson;
  }

  adjustZoom(delta) {
    if (!this.thirdPerson) return this.currentCamDist;
    this.targetCamDist = Math.max(2.8, Math.min(8.2, this.targetCamDist + delta));
    return this.targetCamDist;
  }

  toggleCrouch() {
    if (this.mounted) {
      this.crouchToggle = false;
      this.crouching = false;
      return false;
    }
    this.crouchToggle = !this.crouchToggle;
    this.crouching = this.crouchToggle;
    return this.crouching;
  }

  isStealth() {
    return Boolean(this.crouching && !this.mounted);
  }

  triggerWhistle() {
    if (!this.enabled) return false;
    this.whistleAnimTimer = 0.55;
    this.onAction?.('whistle', this.pos.clone());
    return true;
  }

  requestPointerLock() {
    if (!this.enabled) return;
    try {
      if (document.pointerLockElement !== this.canvas && this.canvas.requestPointerLock) {
        const res = this.canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Fallback para arrastar/setas funciona perfeitamente mesmo sem Pointer Lock
    }
  }

  exitPointerLock() {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // ignore
    }
  }

  bindEvents() {
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });

    window.addEventListener('keydown', (e) => {
      if (!this.enabled) return;
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (!this.enabled) return;
      if (e.button === 0) {
        if (this.pointerLocked) {
          this.handlePrimaryAction();
        } else {
          this.draggingLook = true;
          this.lastMouse = { x: e.clientX, y: e.clientY };
          this.dragMoved = false;
        }
      } else if (e.button === 2) {
        this.rightLookActive = true;
        this.rightDownAt = performance.now();
        this.rightDragMoved = false;
        this.rightLastMouse = { x: e.clientX, y: e.clientY };
        this.aiming = true;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      if (this.pointerLocked) {
        this.yaw -= e.movementX * 0.0024;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - e.movementY * 0.0024));
      } else if (this.draggingLook) {
        const dx = e.clientX - this.lastMouse.x;
        const dy = e.clientY - this.lastMouse.y;
        this.lastMouse = { x: e.clientX, y: e.clientY };
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) this.dragMoved = true;
        this.yaw -= dx * 0.004;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * 0.004));
      } else if (this.rightLookActive) {
        const dx = e.clientX - this.rightLastMouse.x;
        const dy = e.clientY - this.rightLastMouse.y;
        this.rightLastMouse = { x: e.clientX, y: e.clientY };
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.rightDragMoved = true;
        this.yaw -= dx * 0.004;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * 0.004));
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0 && this.draggingLook) {
        this.draggingLook = false;
        if (!this.dragMoved && this.enabled && !this.pointerLocked) {
          this.handlePrimaryAction();
          this.requestPointerLock();
        }
      } else if (e.button === 2 && this.rightLookActive) {
        const elapsed = performance.now() - this.rightDownAt;
        const shouldAct = !this.rightDragMoved && elapsed < 260;
        this.rightLookActive = false;
        this.aiming = false;
        if (shouldAct && this.enabled) {
          this.handleSecondaryAction();
        }
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.enabled) return;
        if (this.thirdPerson && !e.shiftKey) {
          this.adjustZoom(e.deltaY * 0.0045);
          return;
        }
        const dir = e.deltaY > 0 ? 1 : -1;
        this.gameState.selectedSlot = (this.gameState.selectedSlot + dir + 9) % 9;
        this.buildHandItem(this.gameState.getSelectedItemId());
        this.onAction?.('hotbarChanged');
      },
      { passive: true }
    );
  }

  teleport(x, z, yaw = null) {
    const y = this.world.getSurfaceHeight(x, z);
    this.pos.set(x + 0.5, y, z + 0.5);
    this.vel.set(0, 0, 0);
    this.onGround = true;
    if (yaw !== null) {
      this.yaw = yaw;
      this.avatarYaw = yaw;
    }
    this.pitch = -0.05;
    this.resolveVerticalOverlap();
  }

  raycastBlock(maxDist = 5.5) {
    const eye = this.getEyePosition();
    let origin = eye;
    let dir = new THREE.Vector3(0, 0, -1).applyEuler(
      new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ')
    );
    let startT = 0.25;
    let endT = maxDist;

    if (this.thirdPerson) {
      origin = this.camera.position.clone();
      dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const camToEye = origin.distanceTo(eye);
      startT = Math.max(0.2, camToEye - 0.25);
      endT = camToEye + maxDist;
    }

    let prev = null;
    const step = 0.05;
    for (let t = startT; t <= endT; t += step) {
      const px = origin.x + dir.x * t;
      const py = origin.y + dir.y * t;
      const pz = origin.z + dir.z * t;
      const bx = Math.floor(px);
      const by = Math.floor(py);
      const bz = Math.floor(pz);
      const id = this.world.getBlock(bx, by, bz);
      if (id !== BLOCK_ID.AIR && id !== BLOCK_ID.WATER && id !== BLOCK_ID.LAVA) {
        if (this.thirdPerson) {
          const hitCenter = new THREE.Vector3(bx + 0.5, by + 0.5, bz + 0.5);
          const fromEye = hitCenter.clone().sub(eye);
          if (fromEye.length() > maxDist + 0.6) return null;
          if (fromEye.dot(dir) < -0.25) {
            continue;
          }
        }
        return { x: bx, y: by, z: bz, id, placePos: prev };
      }
      prev = { x: bx, y: by, z: bz };
    }
    return null;
  }

  handlePrimaryAction() {
    const heldId = this.gameState.getSelectedItemId();
    const heldItem = heldId ? ITEMS[heldId] : null;
    this.swingDuration = heldItem?.swingDuration || 0.22;
    this.swingTimer = this.swingDuration;

    const hit = this.raycastBlock();
    if (!hit) return;
    if (hit.y <= 0) return;
    const def = BLOCKS[hit.id];
    if (!def || !def.breakable) return;

    const isCrystalPick = heldId === 'tool_pickaxe_crystal' && this.gameState.getItemCount(heldId) > 0;
    const giveBonus = isCrystalPick && BONUS_ORE_BLOCKS.has(hit.id);

    this.world.setBlock(hit.x, hit.y, hit.z, BLOCK_ID.AIR, true);
    this.foliage?.removeAt(hit.x, hit.y + 1, hit.z);
    this.mesher.rebuildChunkAtBlock(hit.x, hit.z);
    this.particles.emitBlockBreak(
      hit.x + 0.5,
      hit.y + 0.5,
      hit.z + 0.5,
      giveBonus ? '#38bdf8' : def.color || '#9ca3af'
    );
    soundEngine.playBreak();
    vibrate(16);

    if (def.dropItem) {
      if (this.drops) {
        this.drops.spawnDrop(hit.x, hit.y, hit.z, def.dropItem, def.color || '#9ca3af');
        if (giveBonus) {
          this.drops.spawnDrop(hit.x + 0.2, hit.y + 0.25, hit.z - 0.15, def.dropItem, '#38bdf8');
        }
      } else {
        this.gameState.addItem(def.dropItem, giveBonus ? 2 : 1);
        this.onAction?.('itemCollected', def.dropItem);
      }
    }
  }

  safePlaceWorldBlock(bx, by, bz, blockId, dirtyCols) {
    if (!this.world.inBounds(bx, by, bz) || by <= 0 || by >= WORLD_SIZE_Y - 1) return false;
    const existing = this.world.getBlock(bx, by, bz);
    if (PROTECTED_BLOCKS.has(existing)) return false;

    const dx = Math.abs(bx + 0.5 - this.pos.x);
    const dz = Math.abs(bz + 0.5 - this.pos.z);
    if (
      blockId !== BLOCK_ID.AIR &&
      dx < 0.68 &&
      dz < 0.68 &&
      by >= Math.floor(this.pos.y) &&
      by <= Math.floor(this.pos.y + 1.8)
    ) {
      return false;
    }

    this.foliage?.removeAt(bx, by, bz);
    this.world.setBlock(bx, by, bz, blockId, true);
    dirtyCols.add(`${Math.floor(bx / 16)},${Math.floor(bz / 16)}:${bx}:${bz}`);
    return true;
  }

  placeBlueprint(item) {
    if (!this.gameState.consumeItem(item.id, 1)) return false;

    const dirYaw = this.thirdPerson ? this.avatarYaw : this.yaw;
    const dirX = -Math.sin(dirYaw);
    const dirZ = -Math.cos(dirYaw);
    const fx = Math.abs(dirX) >= Math.abs(dirZ) ? (dirX >= 0 ? 1 : -1) : 0;
    const fz = Math.abs(dirZ) > Math.abs(dirX) ? (dirZ >= 0 ? 1 : -1) : 0;
    const rx = -fz;
    const rz = fx;

    const dirtyCols = new Set();
    let effectPos = new THREE.Vector3(this.pos.x + fx * 2, this.pos.y + 1, this.pos.z + fz * 2);

    if (item.blueprintId === 'bridge') {
      const startX = Math.floor(this.pos.x + fx * 1.4);
      const startZ = Math.floor(this.pos.z + fz * 1.4);
      const deckY = Math.max(2, Math.floor(this.pos.y + 0.1) - 1);
      for (let s = 0; s < 5; s++) {
        const bx = startX + fx * s;
        const bz = startZ + fz * s;
        this.safePlaceWorldBlock(bx, deckY, bz, BLOCK_ID.PLANKS, dirtyCols);
      }
      effectPos.set(startX + fx * 2 + 0.5, deckY + 1.2, startZ + fz * 2 + 0.5);
    } else if (item.blueprintId === 'camp') {
      const cx = Math.floor(this.pos.x + fx * 2.5);
      const cz = Math.floor(this.pos.z + fz * 2.5);
      const cy = Math.max(2, this.world.getSurfaceHeight(cx, cz));
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          this.safePlaceWorldBlock(cx + dx, cy - 1, cz + dz, BLOCK_ID.COBBLESTONE, dirtyCols);
          if (!(dx === 0 && dz === 0)) {
            this.safePlaceWorldBlock(cx + dx, cy, cz + dz, BLOCK_ID.AIR, dirtyCols);
          }
        }
      }
      this.safePlaceWorldBlock(cx, cy, cz, BLOCK_ID.CAMPFIRE, dirtyCols);
      this.safePlaceWorldBlock(cx + rx, cy, cz + rz, BLOCK_ID.TORCH, dirtyCols);
      this.safePlaceWorldBlock(cx + fx - rx, cy, cz + fz - rz, BLOCK_ID.FENCE, dirtyCols);
      this.safePlaceWorldBlock(cx + fx + rx, cy, cz + fz + rz, BLOCK_ID.FENCE, dirtyCols);
      effectPos.set(cx + 0.5, cy + 1.1, cz + 0.5);
    } else if (item.blueprintId === 'tower') {
      const cx = Math.floor(this.pos.x + fx * 3.0);
      const cz = Math.floor(this.pos.z + fz * 3.0);
      const cy = Math.max(2, this.world.getSurfaceHeight(cx, cz));
      for (let dy = 0; dy <= 3; dy++) {
        this.safePlaceWorldBlock(cx, cy + dy, cz, BLOCK_ID.COBBLESTONE, dirtyCols);
        this.safePlaceWorldBlock(cx + rx, cy + dy, cz + rz, BLOCK_ID.COBBLESTONE, dirtyCols);
      }
      for (let s = 0; s <= 2; s++) {
        this.safePlaceWorldBlock(cx - fx * (s + 1), cy + (2 - s), cz - fz * (s + 1), BLOCK_ID.COBBLESTONE, dirtyCols);
      }
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          this.safePlaceWorldBlock(cx + a, cy + 4, cz + b, BLOCK_ID.PLANKS, dirtyCols);
        }
      }
      this.safePlaceWorldBlock(cx + fx, cy + 5, cz + fz, BLOCK_ID.TORCH, dirtyCols);
      effectPos.set(cx + 0.5, cy + 4.5, cz + 0.5);
    }

    const rebuilt = new Set();
    for (const entry of dirtyCols) {
      const [chunkKey, bxStr, bzStr] = entry.split(':');
      if (rebuilt.has(chunkKey)) continue;
      rebuilt.add(chunkKey);
      this.mesher.rebuildChunkAtBlock(Number(bxStr), Number(bzStr));
    }

    soundEngine.playPlace();
    vibrate([20, 30, 20]);
    this.particles.emitLevelUp(effectPos);
    this.onAction?.('blueprintPlaced', item.name);
    return true;
  }

  handleSecondaryAction() {
    this.swingDuration = 0.22;
    this.swingTimer = 0.22;
    const hit = this.raycastBlock();
    if (hit) {
      if (hit.id === BLOCK_ID.CAMPFIRE) {
        this.onAction?.('healCampfire');
        return;
      }
      if (hit.id === BLOCK_ID.CRAFT_TABLE) {
        this.onAction?.('openModal', 'craft');
        return;
      }
      if (hit.id === BLOCK_ID.STORAGE_CHEST) {
        this.onAction?.('openModal', 'party');
        return;
      }
      if (hit.id === BLOCK_ID.CAMP_BED) {
        this.onAction?.('restBed');
        return;
      }
    }

    const itemId = this.gameState.getSelectedItemId();
    const item = ITEMS[itemId];
    if (!item) return;

    if (item.category === 'blueprint') {
      this.placeBlueprint(item);
      return;
    }

    if (item.category === 'heal') {
      const idx = this.gameState.party.findIndex((c) => c.hp < c.maxHp);
      if (idx !== -1) {
        const healed = this.gameState.healCreatureWithPotion(idx, itemId);
        if (healed > 0) {
          soundEngine.playHeal();
          this.onAction?.('potionUsed', { creature: this.gameState.party[idx], healed });
        }
      } else {
        this.onAction?.('toast', 'Sua equipe já está com HP máximo!');
      }
      return;
    }

    if (item.category === 'ep_heal') {
      const idx = this.gameState.party.findIndex((c) => c.ep < c.maxEp);
      if (idx !== -1) {
        const gained = this.gameState.restoreEpWithPotion(idx, itemId);
        if (gained > 0) {
          soundEngine.playHeal();
          this.onAction?.('potionUsed', { creature: this.gameState.party[idx], healed: `${gained} EP` });
        }
      } else {
        this.onAction?.('toast', 'Toda a equipe já está com Energia máxima!');
      }
      return;
    }

    if (item.category === 'block' && hit && hit.placePos) {
      const { x, y, z } = hit.placePos;
      if (y <= 0 || y >= WORLD_SIZE_Y - 1) return;
      const dx = Math.abs(x + 0.5 - this.pos.x);
      const dz = Math.abs(z + 0.5 - this.pos.z);
      if (dx < 0.72 && dz < 0.72 && y >= Math.floor(this.pos.y) && y <= Math.floor(this.pos.y + 1.8)) {
        return;
      }
      if (this.gameState.consumeItem(itemId, 1)) {
        this.foliage?.removeAt(x, y, z);
        this.world.setBlock(x, y, z, item.blockId, true);
        this.mesher.rebuildChunkAtBlock(x, z);
        soundEngine.playPlace();
        this.onAction?.('blockPlaced', itemId);
      }
    }
  }

  getEyePosition() {
    const rideOffset = this.mounted ? 0.55 : 0;
    return new THREE.Vector3(this.pos.x, this.pos.y + 1.62 + rideOffset, this.pos.z);
  }

  collidesAt(x, y, z) {
    const r = 0.28;
    const h = 1.75;
    const minX = Math.floor(x - r);
    const maxX = Math.floor(x + r);
    const minY = Math.floor(y + 0.0005);
    const maxY = Math.floor(y + h);
    const minZ = Math.floor(z - r);
    const maxZ = Math.floor(z + r);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolid(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  getLandingY(x, nextY, z) {
    const r = 0.28;
    const minX = Math.floor(x - r);
    const maxX = Math.floor(x + r);
    const minZ = Math.floor(z - r);
    const maxZ = Math.floor(z + r);
    const startY = Math.floor(nextY + 0.0005);
    const endY = Math.floor(this.pos.y + 0.0005);
    let highestTop = null;

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = startY; by <= endY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolid(bx, by, bz)) {
            const top = by + 1;
            if (highestTop === null || top > highestTop) {
              highestTop = top;
            }
          }
        }
      }
    }
    return highestTop !== null ? highestTop : Math.floor(nextY + 0.0005) + 1;
  }

  getCeilingY(x, nextY, z) {
    const r = 0.28;
    const h = 1.75;
    const minX = Math.floor(x - r);
    const maxX = Math.floor(x + r);
    const minZ = Math.floor(z - r);
    const maxZ = Math.floor(z + r);
    const startY = Math.floor(this.pos.y + h);
    const endY = Math.floor(nextY + h);
    let lowestBottom = null;

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = startY; by <= endY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolid(bx, by, bz)) {
            if (lowestBottom === null || by < lowestBottom) {
              lowestBottom = by;
            }
          }
        }
      }
    }
    return lowestBottom !== null ? Math.min(this.pos.y, lowestBottom - h - 0.001) : this.pos.y;
  }

  resolveVerticalOverlap() {
    if (!this.collidesAt(this.pos.x, this.pos.y, this.pos.z)) return;
    const baseFloor = Math.floor(this.pos.y);
    for (let step = 1; step <= 4; step++) {
      const candidateY = baseFloor + step;
      if (!this.collidesAt(this.pos.x, candidateY, this.pos.z)) {
        this.pos.y = candidateY;
        this.vel.y = Math.max(0, this.vel.y);
        return;
      }
    }
    this.pos.y = this.world.getSurfaceHeight(this.pos.x, this.pos.z);
    this.vel.y = 0;
  }

  resolveThirdPersonCameraDist(camTarget, dirFromTarget, maxDist) {
    let safeDist = maxDist;
    const step = 0.12;
    for (let d = 0.35; d <= maxDist; d += step) {
      const px = camTarget.x + dirFromTarget.x * d;
      const py = camTarget.y + dirFromTarget.y * d;
      const pz = camTarget.z + dirFromTarget.z * d;
      if (this.world.isSolid(px, py, pz) || this.world.isSolid(px, py - 0.2, pz)) {
        safeDist = Math.max(0.75, d - 0.24);
        break;
      }
    }
    return safeDist;
  }

  update(dt, time) {
    if (!this.enabled) return;

    this.resolveVerticalOverlap();

    if (this.miningHold) {
      this.mineRepeatTimer -= dt;
      if (this.mineRepeatTimer <= 0) {
        this.handlePrimaryAction();
        this.mineRepeatTimer = (this.swingDuration || 0.22) + 0.08;
      }
    }

    const turnSpd = 2.0;
    if (this.keys.has('ArrowLeft')) this.yaw += turnSpd * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= turnSpd * dt;
    if (this.keys.has('ArrowUp')) this.pitch = Math.min(1.4, this.pitch + 1.4 * dt);
    if (this.keys.has('ArrowDown')) this.pitch = Math.max(-1.4, this.pitch - 1.4 * dt);

    let forward = this.touchMove.forward || 0;
    let strafe = this.touchMove.strafe || 0;
    if (this.keys.has('KeyW')) forward += 1;
    if (this.keys.has('KeyS')) forward -= 1;
    if (this.keys.has('KeyA')) strafe -= 1;
    if (this.keys.has('KeyD')) strafe += 1;

    const mountBonus = this.getMountBonus();
    const holdingCrouchKey =
      this.keys.has('ControlLeft') || this.keys.has('ControlRight');
    this.crouching = !this.mounted && (this.crouchToggle || holdingCrouchKey);
    const sprinting =
      !this.crouching &&
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchMove.sprint);
    const stealthMult = this.crouching ? 0.55 : 1.0;
    const moveSpeed = (sprinting ? 7.6 : 4.9) * stealthMult * (mountBonus?.speedMult || 1.0);

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    let mx = -sinY * forward + cosY * strafe;
    let mz = -cosY * forward - sinY * strafe;
    const len = Math.hypot(mx, mz);
    if (len > 0) {
      mx /= len;
      mz /= len;
    }

    if (!this.thirdPerson || this.aiming || this.swingTimer > 0 || this.miningHold) {
      this.avatarYaw = lerpAngle(this.avatarYaw, this.yaw, Math.min(1, dt * 18));
    } else if (len > 0) {
      const targetAvatarYaw = Math.atan2(-mx, -mz);
      this.avatarYaw = lerpAngle(this.avatarYaw, targetAvatarYaw, Math.min(1, dt * 12));
    }

    const blockFeet = this.world.getBlock(this.pos.x, this.pos.y + 0.25, this.pos.z);
    const inWater = blockFeet === BLOCK_ID.WATER;

    if (mountBonus?.floatWater && inWater) {
      const targetSurf = WATER_LEVEL + 1.02;
      if (this.pos.y < targetSurf) {
        this.pos.y = Math.min(targetSurf, this.pos.y + 8 * dt);
        this.vel.y = Math.max(0, this.vel.y);
      }
      this.onGround = true;
    }

    const holdingJump = this.keys.has('Space') || this.touchMove.jump;
    if (holdingJump) {
      if (inWater && !mountBonus?.floatWater) {
        this.vel.y = 4.4;
      } else if (this.onGround) {
        this.vel.y = mountBonus?.jumpVel || 7.4;
        this.onGround = false;
      }
    }

    this.vel.y -= (inWater && !mountBonus?.floatWater ? 9.0 : 20.0) * dt;
    if (mountBonus?.glide && holdingJump && this.vel.y < -3.2) {
      this.vel.y = -3.2;
    } else if (this.vel.y < -18) {
      this.vel.y = -18;
    }

    let autoJumped = false;
    const nextX = Math.max(2, Math.min(WORLD_SIZE_X - 2, this.pos.x + mx * moveSpeed * dt));
    if (!this.collidesAt(nextX, this.pos.y, this.pos.z)) {
      this.pos.x = nextX;
    } else if (
      this.settings.autoJump &&
      this.onGround &&
      !this.collidesAt(nextX, this.pos.y + 1.08, this.pos.z)
    ) {
      this.vel.y = Math.max(this.vel.y, mountBonus?.jumpVel ? mountBonus.jumpVel * 0.85 : 6.9);
      this.onGround = false;
      autoJumped = true;
    }

    const nextZ = Math.max(2, Math.min(WORLD_SIZE_Z - 2, this.pos.z + mz * moveSpeed * dt));
    if (!this.collidesAt(this.pos.x, this.pos.y, nextZ)) {
      this.pos.z = nextZ;
    } else if (
      this.settings.autoJump &&
      (this.onGround || autoJumped) &&
      !this.collidesAt(this.pos.x, this.pos.y + 1.08, nextZ)
    ) {
      this.vel.y = Math.max(this.vel.y, mountBonus?.jumpVel ? mountBonus.jumpVel * 0.85 : 6.9);
      this.onGround = false;
    }

    const nextY = this.pos.y + this.vel.y * dt;
    if (this.collidesAt(this.pos.x, nextY, this.pos.z)) {
      if (this.vel.y < 0) {
        this.onGround = true;
        this.pos.y = this.getLandingY(this.pos.x, nextY, this.pos.z);
      } else if (this.vel.y > 0) {
        this.pos.y = this.getCeilingY(this.pos.x, nextY, this.pos.z);
      }
      this.vel.y = 0;
    } else {
      this.pos.y = nextY;
      if (!(mountBonus?.floatWater && inWater)) {
        this.onGround = false;
      }
    }

    if (this.pos.y < 1) {
      this.pos.y = this.world.getSurfaceHeight(this.pos.x, this.pos.z);
      this.vel.y = 0;
    }

    if (len > 0 && (this.onGround || inWater)) {
      this.stepTimer -= dt * (sprinting || this.mounted ? 1.45 : 1.0);
      if (this.stepTimer <= 0) {
        soundEngine.playStep(inWater);
        this.stepTimer = 0.38;
      }
    }

    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
    if (this.whistleAnimTimer > 0) this.whistleAnimTimer = Math.max(0, this.whistleAnimTimer - dt);
    const dur = this.swingDuration || 0.22;
    const swing = Math.sin((this.swingTimer / dur) * Math.PI);

    const eye = this.getEyePosition();
    if (!this.thirdPerson) {
      this.camera.position.copy(eye);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.updateMatrixWorld();
    } else {
      const desiredDist = this.aiming
        ? Math.min(this.targetCamDist, 3.4)
        : this.mounted
          ? Math.max(4.6, this.targetCamDist)
          : this.targetCamDist;
      const camTarget = new THREE.Vector3(
        this.pos.x,
        this.pos.y + (this.mounted ? 2.45 : this.crouching ? 1.82 : 2.02),
        this.pos.z
      );
      const backDir = new THREE.Vector3(0, 0, 1).applyEuler(
        new THREE.Euler(this.pitch * 0.72, this.yaw, 0, 'YXZ')
      );
      backDir.y += 0.16;
      backDir.normalize();

      const safeDist = this.resolveThirdPersonCameraDist(camTarget, backDir, desiredDist);
      if (safeDist < this.currentCamDist) {
        this.currentCamDist = safeDist;
      } else {
        this.currentCamDist += (safeDist - this.currentCamDist) * Math.min(1, dt * 10);
      }

      const camPos = camTarget.clone().addScaledVector(backDir, this.currentCamDist);
      if (this.world.isSolid(camPos.x, camPos.y - 0.15, camPos.z)) {
        camPos.y = Math.max(camPos.y, Math.floor(camPos.y) + 1.15);
      }
      this.camera.position.copy(camPos);
      this.camera.lookAt(camTarget);
      this.camera.updateMatrixWorld();

      this.avatar.position.set(this.pos.x, this.pos.y + (this.mounted ? 0.65 : 0), this.pos.z);
      this.avatar.rotation.y = this.avatarYaw + Math.PI;
      animatePlayerAvatar(this.avatarRig, dt, {
        moving: len > 0,
        sprinting,
        onGround: this.onGround || inWater,
        mounted: this.mounted,
        crouching: this.crouching,
        swing,
        whistleTimer: this.whistleAnimTimer
      });
    }

    if (this.mounted && this.mountRig) {
      this.mountRig.root.position.copy(this.pos);
      this.mountRig.root.rotation.y = this.avatarYaw + Math.PI;
      animateCreature(this.mountRig, dt, len > 0 ? 'walk' : 'idle', time);
    }

    const selId = this.gameState.getSelectedItemId();
    const isOrb = selId === 'orb_gold' || selId === 'orb_common' || selId === 'orb_supreme';

    if (!this.thirdPerson) {
      const bob =
        len > 0 && this.onGround
          ? Math.sin(time * (sprinting ? 12 : 8)) * 0.025
          : Math.sin(time * 2) * 0.006;
      const swingAmt = swing * 0.45;
      this.handGroup.position.set(0, bob - swingAmt * 0.14, -swingAmt * 0.16);
      this.handGroup.rotation.x = -swingAmt * 0.65;
      if (this.handItemMesh && isOrb) {
        this.handItemMesh.rotation.y += dt * 1.1;
      }
      if (this.handOrbSparkles) {
        this.handOrbSparkles.rotation.y -= dt * 2.4;
        this.handOrbSparkles.rotation.x = Math.sin(time * 2.0) * 0.25;
      }
    } else {
      if (this.thirdPersonItemMesh && isOrb) {
        this.thirdPersonItemMesh.rotation.y += dt * 1.1;
      }
      if (this.thirdPersonOrbSparkles) {
        this.thirdPersonOrbSparkles.rotation.y -= dt * 2.4;
        this.thirdPersonOrbSparkles.rotation.x = Math.sin(time * 2.0) * 0.25;
      }
    }

    this.currentTarget = this.raycastBlock();
    if (this.currentTarget) {
      this.targetOutline.visible = true;
      this.targetOutline.position.set(
        this.currentTarget.x + 0.5,
        this.currentTarget.y + 0.5,
        this.currentTarget.z + 0.5
      );
    } else {
      this.targetOutline.visible = false;
    }
  }
}
