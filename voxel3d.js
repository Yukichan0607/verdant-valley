// Verdant Valley 3D — Minecraft-Inspired Voxel Diorama Engine
// Zero-dependency procedural 16x16 pixel-art textures + Three.js r147 scene
(function (global) {
  'use strict';

  if (typeof THREE === 'undefined') {
    global.VoxelValley3D = null;
    return;
  }

  const GRID_SIZE = 5;
  const CELL_SIZE = 2.0;
  const BLOCK_H = 0.56;
  const COLS = ['A', 'B', 'C', 'D', 'E'];

  // Deterministic PRNG for crisp consistent Minecraft pixel textures
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makePixelTexture(size, painter, options = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    painter(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.wrapS = options.wrapS || THREE.RepeatWrapping;
    tex.wrapT = options.wrapT || THREE.RepeatWrapping;
    if (options.repeat) tex.repeat.set(options.repeat[0], options.repeat[1]);
    tex.needsUpdate = true;
    return tex;
  }

  function buildTextures() {
    const tex = {};

    // 1. Dirt
    tex.dirt = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(101);
      const pal = ['#7b5637', '#8a623f', '#6b492e', '#946b47', '#5c3e26'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Little pebbles
      ctx.fillStyle = '#55473c';
      for (let i = 0; i < 9; i++) {
        ctx.fillRect(Math.floor(rand() * s), Math.floor(rand() * s), 1, 1);
      }
    });

    // 2. Plains Grass Top
    tex.grassTop = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(202);
      const pal = ['#5ea835', '#6bb83e', '#52992c', '#74c445', '#4c8f27'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 3. Grass Side (dirt + jagged grass lip)
    tex.grassSide = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(303);
      const dirtPal = ['#7b5637', '#8a623f', '#6b492e', '#946b47'];
      const grassPal = ['#5ea835', '#6bb83e', '#4f9629', '#73c244'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = dirtPal[Math.floor(rand() * dirtPal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      for (let x = 0; x < s; x++) {
        const drop = 3 + Math.floor(rand() * 4);
        for (let y = 0; y < drop; y++) {
          ctx.fillStyle = grassPal[Math.floor(rand() * grassPal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
        // Subtle shadow line under lip
        ctx.fillStyle = '#533822';
        ctx.fillRect(x, drop, 1, 1);
      }
    });

    // 4. Forest Mossy Grass Top
    tex.forestTop = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(404);
      const pal = ['#397c2c', '#458c34', '#2e6b24', '#4e993b', '#337027'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 5. Forest Side
    tex.forestSide = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(405);
      const dirtPal = ['#6e4d31', '#7d593a', '#5e4027', '#876242'];
      const grassPal = ['#397c2c', '#458c34', '#2e6b24', '#4d963a'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = dirtPal[Math.floor(rand() * dirtPal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      for (let x = 0; x < s; x++) {
        const drop = 3 + Math.floor(rand() * 4);
        for (let y = 0; y < drop; y++) {
          ctx.fillStyle = grassPal[Math.floor(rand() * grassPal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 6. Meadow Bright Grass Top
    tex.meadowTop = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(505);
      const pal = ['#74c342', '#82d14e', '#65b537', '#8fdb5a', '#6bbd3d'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Subtle blossom flecks on grass
      const flecks = ['#ffe066', '#ff8fab', '#ffffff'];
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = flecks[i % flecks.length];
        ctx.fillRect(2 + Math.floor(rand() * 12), 2 + Math.floor(rand() * 12), 1, 1);
      }
    });

    // 7. Stone / Cobblestone
    tex.stone = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(606);
      const pal = ['#84888c', '#767a7e', '#92969a', '#6b6f73', '#8c9094'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Horizontal strata streaks
      for (let row = 0; row < 4; row++) {
        const y = row * 4 + 2;
        ctx.fillStyle = '#5e6266';
        for (let x = 0; x < s; x++) {
          if (rand() > 0.35) ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 8. Mountain Dark Stone / Andesite
    tex.darkStone = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(707);
      const pal = ['#62666b', '#565a5f', '#70757a', '#4c5055', '#7b8085'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 9. Snow Top
    tex.snowTop = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(808);
      const pal = ['#f4faff', '#eaf4fc', '#ffffff', '#e0eef9'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 10. Snow-on-Stone Side
    tex.snowSide = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(809);
      const stonePal = ['#72767b', '#65696e', '#82868b', '#5a5e63'];
      const snowPal = ['#f4faff', '#e8f3fb', '#ffffff'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = stonePal[Math.floor(rand() * stonePal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      for (let x = 0; x < s; x++) {
        const drop = 4 + Math.floor(rand() * 4);
        for (let y = 0; y < drop; y++) {
          ctx.fillStyle = snowPal[Math.floor(rand() * snowPal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
        ctx.fillStyle = '#b4cde0';
        ctx.fillRect(x, drop, 1, 1);
      }
    });

    // 11. Oak Log Side
    tex.oakLog = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(909);
      const pal = ['#6a4c2e', '#5d4126', '#775635', '#4f361e'];
      for (let x = 0; x < s; x++) {
        const colBase = pal[x % 2 === 0 ? 0 : 1];
        for (let y = 0; y < s; y++) {
          ctx.fillStyle = rand() > 0.65 ? pal[Math.floor(rand() * pal.length)] : colBase;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 12. Oak Leaves
    tex.oakLeaves = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1010);
      const pal = ['#2f7a24', '#3b8d2d', '#24661b', '#4ba139', '#1e5416'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 13. Spruce Leaves
    tex.spruceLeaves = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1111);
      const pal = ['#1f5932', '#286b3e', '#174727', '#327c4a', '#143b20'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 14. Animated Water Surface
    tex.water = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1212);
      const pal = ['#1b9ce5', '#22a9f2', '#158dd4', '#38baf8', '#1f9ee6'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Horizontal shimmer waves
      ctx.fillStyle = '#8ce0ff';
      for (let y = 2; y < s; y += 4) {
        const start = (y * 3) % 10;
        ctx.fillRect(start, y, 4, 1);
        ctx.fillRect((start + 8) % s, (y + 2) % s, 3, 1);
      }
    });

    // 15. Animated Waterfall Ribbon
    tex.waterfall = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1313);
      const pal = ['#2bb7fa', '#46c6ff', '#1fa6ec', '#7ad8ff', '#dcf6ff'];
      for (let x = 0; x < s; x++) {
        const isFoamCol = x === 1 || x === 2 || x === 7 || x === 13 || x === 14;
        for (let y = 0; y < s; y++) {
          if (isFoamCol && rand() > 0.35) {
            ctx.fillStyle = rand() > 0.4 ? '#e0f7ff' : '#9be3ff';
          } else {
            ctx.fillStyle = pal[Math.floor(rand() * 4)];
          }
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 16. Sand / Riverbank
    tex.sand = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1414);
      const pal = ['#d9c78c', '#e3d39a', '#cbb87b', '#eaddaa'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 17. Empty Plot Pad (Minecraft smooth grass/mossy plot with crisp stone border)
    tex.emptyPad = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1515);
      const pal = ['#a5c47c', '#9bbd72', '#aecb86', '#94b66b'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Subtle pixel border frame
      ctx.strokeStyle = '#7ea157';
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, 0.5, s - 1, s - 1);
      // Tiny corner rivets
      ctx.fillStyle = '#6c8d49';
      ctx.fillRect(1, 1, 1, 1);
      ctx.fillRect(s - 2, 1, 1, 1);
      ctx.fillRect(1, s - 2, 1, 1);
      ctx.fillRect(s - 2, s - 2, 1, 1);
    });

    // 18. Packed Ice / Glacier
    tex.ice = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1616);
      const pal = ['#7fd4ff', '#9be0ff', '#69c4f7', '#b8ecff', '#d6f5ff'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      // Diagonal frost glint lines
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(2 + i, 2 + i, 1, 1);
        ctx.fillRect(9 + (i % 4), 4 + i, 1, 1);
      }
    });

    // 19. Gold Block (for Lonely Peak crown & Harmony rails)
    tex.gold = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1717);
      const pal = ['#f7c631', '#ffda57', '#e5ad1c', '#ffe67d'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(1, 1, 14, 1);
      ctx.fillRect(1, 1, 1, 14);
      ctx.fillStyle = '#c48a0e';
      ctx.fillRect(1, 14, 14, 1);
      ctx.fillRect(14, 1, 1, 14);
    });

    // 20. Bedrock
    tex.bedrock = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1818);
      const pal = ['#2d2f33', '#3f4247', '#1f2024', '#50545a'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    });

    // 21. Oak Planks (island trim)
    tex.oakPlank = makePixelTexture(16, (ctx, s) => {
      const rand = mulberry32(1919);
      const pal = ['#b58954', '#a67b48', '#c29660', '#986f3e'];
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          ctx.fillStyle = pal[Math.floor(rand() * pal.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = '#75532b';
      for (let y = 0; y < s; y += 4) ctx.fillRect(0, y, s, 1);
    });

    return tex;
  }

  function makeCoordTexture(label) {
    return makePixelTexture(64, (ctx, s) => {
      ctx.fillStyle = '#8b6840';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#b48a58';
      ctx.fillRect(4, 4, s - 8, s - 8);
      ctx.strokeStyle = '#604526';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.fillStyle = '#241608';
      ctx.font = 'bold 36px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, s / 2 + 2, s / 2 + 3);
      ctx.fillStyle = '#fff9e6';
      ctx.fillText(label, s / 2, s / 2 + 1);
    });
  }

  class VoxelValleyScene {
    constructor(containerEl, overlayEl, callbacks) {
      this.container = containerEl;
      this.overlay = overlayEl;
      this.callbacks = callbacks || {};

      this.grid = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
      this.validSpots = [];
      this.selectedOption = null;
      this.hintSpot = null;
      this.hoveredSpot = null;
      this.highlightFilter = null; // { biome, category }
      this.showLabels = true;
      this.currentLang = 'zh';
      this.hasRolled = false;
      this.gameEnded = false;

      // Scene state containers
      this.textures = buildTextures();
      this.materials = this.buildMaterials();
      this.cellGroups = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
      this.cellPopAnims = new Map();
      this.hitMeshes = [];
      this.validMarkers = [];
      this.animatedObjects = [];
      this.butterflies = [];
      this.particles = [];
      this.clouds = [];
      this.harmonyRails = [];
      this.synergyArcs = [];
      this.floatingPopups = [];
      this.labelEls = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null));
      this.hoverTooltipEl = null;

      // Camera Orbit state (spherical around target)
      this.camTarget = new THREE.Vector3(0, 1.0, 0);
      this.camSpherical = { theta: Math.PI * 0.25, phi: Math.PI * 0.31, radius: 17.5 };
      this.camGoal = { theta: Math.PI * 0.25, phi: Math.PI * 0.31, radius: 17.5 };
      this.pointerDown = false;
      this.pointerMoved = false;
      this.pointerStart = { x: 0, y: 0 };
      this.pointerLast = { x: 0, y: 0 };
      this.pointerNDC = new THREE.Vector2(-9, -9);

      this.raycaster = new THREE.Raycaster();
      this.clock = new THREE.Clock();
      this.disposed = false;

      this.initThree();
      this.buildSkyAndLighting();
      this.buildFloatingIsland();
      this.buildHitPlanes();
      this.buildGhostAndHintGroups();
      this.buildOverlayElements();
      this.bindEvents();
      this.animate();
    }

    buildMaterials() {
      const t = this.textures;
      const std = (map, extra = {}) =>
        new THREE.MeshLambertMaterial(Object.assign({ map }, extra));

      return {
        dirt: std(t.dirt),
        grassTop: std(t.grassTop),
        grassSide: std(t.grassSide),
        forestTop: std(t.forestTop),
        forestSide: std(t.forestSide),
        meadowTop: std(t.meadowTop),
        stone: std(t.stone),
        darkStone: std(t.darkStone),
        snowTop: std(t.snowTop),
        snowSide: std(t.snowSide),
        oakLog: std(t.oakLog),
        oakLeaves: std(t.oakLeaves),
        spruceLeaves: std(t.spruceLeaves),
        sand: std(t.sand),
        emptyPad: std(t.emptyPad),
        gold: std(t.gold, { emissive: new THREE.Color('#5a3e00'), emissiveIntensity: 0.25 }),
        bedrock: std(t.bedrock),
        oakPlank: std(t.oakPlank),
        ice: new THREE.MeshLambertMaterial({
          map: t.ice,
          transparent: true,
          opacity: 0.88,
          emissive: new THREE.Color('#1d6fa3'),
          emissiveIntensity: 0.15
        }),
        water: new THREE.MeshLambertMaterial({
          map: t.water,
          transparent: true,
          opacity: 0.82,
          emissive: new THREE.Color('#0c4f7a'),
          emissiveIntensity: 0.18
        }),
        waterfall: new THREE.MeshLambertMaterial({
          map: t.waterfall,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          emissive: new THREE.Color('#1f8ec7'),
          emissiveIntensity: 0.22
        }),
        validPad: new THREE.MeshBasicMaterial({
          color: 0x38d968,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide
        }),
        validEdge: new THREE.LineBasicMaterial({ color: 0x16a34a }),
        ghostMaterial: (hex) =>
          new THREE.MeshLambertMaterial({
            color: hex,
            transparent: true,
            opacity: 0.56,
            emissive: new THREE.Color(hex),
            emissiveIntensity: 0.25,
            depthWrite: false
          })
      };
    }

    initThree() {
      const w = Math.max(this.container.clientWidth || 720, 320);
      const h = Math.max(this.container.clientHeight || 520, 320);

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#8ecae6');
      this.scene.fog = new THREE.Fog('#b8e2f5', 28, 62);

      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
      this.updateCameraTransform(true);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);
      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.renderer.domElement.style.cursor = 'grab';
    }

    buildSkyAndLighting() {
      // Hemisphere sky-ground light
      const hemi = new THREE.HemisphereLight('#e3f6ff', '#6a7a4f', 0.72);
      hemi.position.set(0, 25, 0);
      this.scene.add(hemi);

      // Warm Minecraft Sun directional light with soft shadows
      const sun = new THREE.DirectionalLight('#fff6dc', 1.08);
      sun.position.set(12, 22, 10);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 4;
      sun.shadow.camera.far = 48;
      const d = 11.5;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0008;
      this.scene.add(sun);

      // Gentle cool rim fill so shaded cliff sides stay legible
      const rim = new THREE.DirectionalLight('#9dd9ff', 0.3);
      rim.position.set(-10, 8, -12);
      this.scene.add(rim);

      // Blocky Minecraft Sun cube in the distance
      const sunMesh = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 2.6, 2.6),
        new THREE.MeshBasicMaterial({ color: '#fff3a1' })
      );
      sunMesh.position.set(22, 26, -24);
      this.scene.add(sunMesh);

      // Fluffy blocky Minecraft clouds drifting in the distant horizon sky
      const cloudMat = new THREE.MeshLambertMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.85
      });
      const cloudSpecs = [
        [-18, 9.5, -24, 5.2, 0.75, 2.6, 0.22],
        [14, 11.0, -26, 6.0, 0.75, 3.0, 0.16],
        [-24, 8.2, -8, 4.4, 0.65, 2.2, 0.25],
        [22, 8.8, -12, 5.0, 0.7, 2.5, 0.18],
        [0, 12.2, -30, 6.8, 0.8, 3.2, 0.14],
        [-22, 10.5, 16, 4.6, 0.65, 2.4, 0.2]
      ];
      cloudSpecs.forEach(([x, y, z, w, h, dep, speed]) => {
        const g = new THREE.Group();
        const m1 = new THREE.Mesh(new THREE.BoxGeometry(w, h, dep), cloudMat);
        const m2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, h * 0.9, dep * 0.7), cloudMat);
        m2.position.set(w * 0.15, h * 0.4, dep * 0.15);
        g.add(m1, m2);
        g.position.set(x, y, z);
        g.userData.speed = speed;
        this.scene.add(g);
        this.clouds.push(g);
      });
    }

    cellToWorld(r, c) {
      return {
        x: (c - 2) * CELL_SIZE,
        z: (r - 2) * CELL_SIZE
      };
    }

    buildFloatingIsland() {
      const island = new THREE.Group();
      this.islandGroup = island;

      // Top oak frame + dirt rim around the 5x5 board (10x10 inner + 0.65 border)
      const boardSpan = GRID_SIZE * CELL_SIZE; // 10
      const rimSpan = boardSpan + 1.1; // 11.1

      // Upper dirt/grass rim slab
      const topRimMats = [
        this.materials.grassSide,
        this.materials.grassSide,
        this.materials.oakPlank,
        this.materials.dirt,
        this.materials.grassSide,
        this.materials.grassSide
      ];
      const upperSlab = new THREE.Mesh(new THREE.BoxGeometry(rimSpan, 0.85, rimSpan), topRimMats);
      upperSlab.position.y = -0.43;
      upperSlab.receiveShadow = true;
      upperSlab.castShadow = true;
      island.add(upperSlab);

      // Lower stone cliff body (stepped skyblock taper)
      const midSlab = new THREE.Mesh(
        new THREE.BoxGeometry(rimSpan - 1.2, 1.15, rimSpan - 1.2),
        this.materials.stone
      );
      midSlab.position.y = -1.42;
      midSlab.castShadow = true;
      midSlab.receiveShadow = true;
      island.add(midSlab);

      const lowerSlab = new THREE.Mesh(
        new THREE.BoxGeometry(rimSpan - 3.2, 1.0, rimSpan - 3.2),
        this.materials.darkStone
      );
      lowerSlab.position.y = -2.45;
      island.add(lowerSlab);

      // Bedrock core tip
      const bedrockCore = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.8, 4.2),
        this.materials.bedrock
      );
      bedrockCore.position.y = -3.3;
      island.add(bedrockCore);

      // Decorative hanging stone/dirt voxel blocks underneath for authentic floating skyblock silhouette
      const rand = mulberry32(4242);
      for (let i = 0; i < 14; i++) {
        const bx = (rand() - 0.5) * 8.0;
        const bz = (rand() - 0.5) * 8.0;
        const bh = 0.6 + rand() * 1.3;
        const bw = 0.7 + rand() * 0.9;
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, bw),
          rand() > 0.35 ? this.materials.stone : this.materials.dirt
        );
        b.position.set(bx, -1.9 - bh * 0.5, bz);
        island.add(b);
      }

      // Base 5x5 empty plot pads (always visible beneath empty cells)
      const padGeo = new THREE.BoxGeometry(CELL_SIZE - 0.08, 0.14, CELL_SIZE - 0.08);
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const { x, z } = this.cellToWorld(r, c);
          const pad = new THREE.Mesh(padGeo, this.materials.emptyPad);
          pad.position.set(x, 0.02, z);
          pad.receiveShadow = true;
          island.add(pad);
        }
      }

      // Coordinate sign blocks along north edge (A-E) and west edge (1-5)
      const signGeo = new THREE.BoxGeometry(0.72, 0.14, 0.72);
      for (let c = 0; c < GRID_SIZE; c++) {
        const { x } = this.cellToWorld(0, c);
        const tex = makeCoordTexture(COLS[c]);
        const mat = new THREE.MeshLambertMaterial({ map: tex });
        const signTop = new THREE.Mesh(signGeo, [
          this.materials.oakPlank, this.materials.oakPlank, mat,
          this.materials.oakPlank, this.materials.oakPlank, this.materials.oakPlank
        ]);
        signTop.position.set(x, 0.06, -boardSpan / 2 - 0.36);
        signTop.receiveShadow = true;
        island.add(signTop);

        // Also south edge for easy reading from front-isometric angle!
        const signBot = signTop.clone();
        signBot.position.set(x, 0.06, boardSpan / 2 + 0.36);
        island.add(signBot);
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        const { z } = this.cellToWorld(r, 0);
        const tex = makeCoordTexture(String(r + 1));
        const mat = new THREE.MeshLambertMaterial({ map: tex });
        const signLeft = new THREE.Mesh(signGeo, [
          this.materials.oakPlank, this.materials.oakPlank, mat,
          this.materials.oakPlank, this.materials.oakPlank, this.materials.oakPlank
        ]);
        signLeft.position.set(-boardSpan / 2 - 0.36, 0.06, z);
        signLeft.receiveShadow = true;
        island.add(signLeft);

        const signRight = signLeft.clone();
        signRight.position.set(boardSpan / 2 + 0.36, 0.06, z);
        island.add(signRight);
      }

      this.scene.add(island);

      // Dynamic groups for tiles, valid highlights, harmony rails, synergy arcs
      this.tilesRoot = new THREE.Group();
      this.validRoot = new THREE.Group();
      this.harmonyRoot = new THREE.Group();
      this.synergyRoot = new THREE.Group();
      this.particlesRoot = new THREE.Group();
      this.scene.add(this.tilesRoot, this.validRoot, this.harmonyRoot, this.synergyRoot, this.particlesRoot);
    }

    buildHitPlanes() {
      // Invisible raycast targets for every cell so clicking empty or tall plots is effortless
      const hitGeo = new THREE.BoxGeometry(CELL_SIZE - 0.04, 0.25, CELL_SIZE - 0.04);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const { x, z } = this.cellToWorld(r, c);
          const mesh = new THREE.Mesh(hitGeo, hitMat);
          mesh.position.set(x, 0.14, z);
          mesh.userData = { r, c };
          this.scene.add(mesh);
          this.hitMeshes.push(mesh);
        }
      }
    }

    buildGhostAndHintGroups() {
      this.ghostGroup = new THREE.Group();
      this.ghostGroup.visible = false;
      this.scene.add(this.ghostGroup);

      // AI Hint golden beacon
      this.hintGroup = new THREE.Group();
      this.hintGroup.visible = false;

      const beamGeo = new THREE.CylinderGeometry(0.28, 0.45, 5.2, 4);
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xffd54f,
        transparent: true,
        opacity: 0.36,
        depthWrite: false
      });
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.y = 2.6;
      this.hintGroup.add(beam);

      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshLambertMaterial({
          color: 0xffca28,
          emissive: 0xd97706,
          emissiveIntensity: 0.6
        })
      );
      diamond.position.y = 2.8;
      diamond.name = 'hintDiamond';
      this.hintGroup.add(diamond);

      const ringGeo = new THREE.BoxGeometry(CELL_SIZE - 0.06, 0.14, CELL_SIZE - 0.06);
      const ringEdges = new THREE.EdgesGeometry(ringGeo);
      const ringLines = new THREE.LineSegments(
        ringEdges,
        new THREE.LineBasicMaterial({ color: 0xf59e0b })
      );
      ringLines.position.y = 0.18;
      this.hintGroup.add(ringLines);

      this.scene.add(this.hintGroup);
    }

    buildOverlayElements() {
      if (!this.overlay) return;
      this.overlay.innerHTML = '';

      // Per-cell subtle 3D-projected floating chips (elevation + synergy icon)
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const el = document.createElement('div');
          el.className = 'voxel-cell-tag';
          el.style.display = 'none';
          this.overlay.appendChild(el);
          this.labelEls[r][c] = el;
        }
      }

      // Hover live delta tooltip anchored above the ghost column
      this.hoverTooltipEl = document.createElement('div');
      this.hoverTooltipEl.className = 'voxel-hover-tooltip';
      this.hoverTooltipEl.style.display = 'none';
      this.overlay.appendChild(this.hoverTooltipEl);
    }

    getNeighbors(r, c) {
      const out = [];
      const deltas = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of deltas) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
          out.push([nr, nc, dr, dc]);
        }
      }
      return out;
    }

    getForestClusterSize(r, c) {
      if (this.grid[r][c]?.biome !== 'Forest') return 0;
      const visited = new Set([`${r},${c}`]);
      const q = [[r, c]];
      while (q.length) {
        const [cr, cc] = q.shift();
        for (const [nr, nc] of this.getNeighbors(cr, cc)) {
          const key = `${nr},${nc}`;
          if (this.grid[nr][nc]?.biome === 'Forest' && !visited.has(key)) {
            visited.add(key);
            q.push([nr, nc]);
          }
        }
      }
      return visited.size;
    }

    // Build a single 3D voxel tile column + biome diorama decorations
    buildTileGroup(r, c, cell, isGhost = false) {
      const g = new THREE.Group();
      const { x, z } = this.cellToWorld(r, c);
      g.position.set(x, 0, z);

      const elev = Math.max(1, cell.elevation || 1);
      const colH = elev * BLOCK_H;
      const w = CELL_SIZE - 0.04;

      if (cell.biome === 'Frozen') {
        const iceH = 2.0;
        const iceMain = new THREE.Mesh(
          new THREE.BoxGeometry(w - 0.08, iceH, w - 0.08),
          this.materials.ice
        );
        iceMain.position.y = iceH / 2 + 0.08;
        iceMain.castShadow = true;
        iceMain.receiveShadow = true;
        g.add(iceMain);

        // Jagged crystal spikes on top
        const spike1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.75), this.materials.ice);
        spike1.position.set(-0.3, iceH + 0.45, -0.2);
        spike1.castShadow = true;
        const spike2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.55), this.materials.ice);
        spike2.position.set(0.35, iceH + 0.3, 0.3);
        spike2.castShadow = true;
        g.add(spike1, spike2);

        g.userData = { r, c, topY: iceH + 0.9, biome: 'Frozen' };
        return g;
      }

      if (isGhost) {
        const colorMap = {
          Forest: 0x43a047,
          River: 0x039be5,
          Meadow: 0xec407a,
          Mountain: 0x90a4ae
        };
        const gMat = this.materials.ghostMaterial(colorMap[cell.biome] || 0x4caf50);
        const col = new THREE.Mesh(new THREE.BoxGeometry(w, colH, w), gMat);
        col.position.y = colH / 2 + 0.08;
        g.add(col);

        // Crisp wireframe outline
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.02, colH + 0.02, w + 0.02)),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
        );
        edges.position.y = colH / 2 + 0.08;
        g.add(edges);

        // Mini biome silhouette on top of ghost so biome is unmistakable
        const topY = colH + 0.08;
        if (cell.biome === 'Forest') {
          const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.8, 0.36), gMat);
          trunk.position.y = topY + 0.4;
          const crown = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.8, 1.15), gMat);
          crown.position.y = topY + 1.05;
          g.add(trunk, crown);
        } else if (cell.biome === 'Mountain') {
          const peak = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.6, 1.25), gMat);
          peak.position.y = topY + 0.3;
          const cap = new THREE.Mesh(
            new THREE.BoxGeometry(0.75, 0.45, 0.75),
            cell.elevation >= 5 ? this.materials.ghostMaterial(0xffffff) : gMat
          );
          cap.position.y = topY + 0.78;
          g.add(peak, cap);

          // Preview Lonely Peak golden crown if eligible!
          const adjMt = this.getNeighbors(r, c).some(([nr, nc]) => this.grid[nr][nc]?.biome === 'Mountain');
          if (cell.elevation >= 5 && !adjMt) {
            const crown = new THREE.Mesh(
              new THREE.OctahedronGeometry(0.28, 0),
              this.materials.ghostMaterial(0xffd54f)
            );
            crown.position.y = topY + 1.38;
            g.add(crown);
          }
        } else if (cell.biome === 'Meadow') {
          const flPositions = [[-0.4, -0.3, 0xff5252], [0.4, 0.2, 0xffd740], [0, 0.4, 0x69f0ae], [-0.2, 0.35, 0x40c4ff]];
          flPositions.forEach(([fx, fz, fcol]) => {
            const f = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 0.24), this.materials.ghostMaterial(fcol));
            f.position.set(fx, topY + 0.22, fz);
            g.add(f);
          });
        } else if (cell.biome === 'River') {
          // Preview ghost waterfall if touching a Mountain or higher River
          for (const [nr, nc, dr, dc] of this.getNeighbors(r, c)) {
            const n = this.grid[nr][nc];
            if (n && (n.biome === 'Mountain' || (n.biome === 'River' && n.elevation > cell.elevation))) {
              const nTopY = n.elevation * BLOCK_H + 0.08;
              const wfH = Math.max(0.55, Math.abs(nTopY - topY) + 0.25);
              const wf = new THREE.Mesh(
                new THREE.BoxGeometry(dc !== 0 ? 0.16 : 0.9, wfH, dr !== 0 ? 0.16 : 0.9),
                this.materials.ghostMaterial(0x4fc3f7)
              );
              wf.position.set(dc * (w / 2 - 0.05), Math.min(topY, nTopY) + wfH / 2 - 0.1, dr * (w / 2 - 0.05));
              g.add(wf);
            }
          }
        }

        g.userData = { r, c, topY: topY + 1.2, biome: cell.biome };
        return g;
      }

      // === REAL PLACED TILE ===
      const baseTopY = colH + 0.08;

      if (cell.biome === 'Forest') {
        this.buildTerrainColumn(g, w, colH, this.materials.forestTop, this.materials.forestSide, this.materials.stone, elev);
        this.decorateForest(g, r, c, baseTopY);
        g.userData = { r, c, topY: baseTopY + 1.85, biome: 'Forest' };
      } else if (cell.biome === 'River') {
        this.buildRiverColumn(g, r, c, w, colH, elev);
        g.userData = { r, c, topY: baseTopY + 0.6, biome: 'River' };
      } else if (cell.biome === 'Meadow') {
        this.buildTerrainColumn(g, w, colH, this.materials.meadowTop, this.materials.grassSide, this.materials.stone, elev);
        this.decorateMeadow(g, r, c, baseTopY);
        g.userData = { r, c, topY: baseTopY + 0.95, biome: 'Meadow' };
      } else if (cell.biome === 'Mountain') {
        const peakTop = this.buildMountainColumn(g, r, c, w, colH, elev);
        g.userData = { r, c, topY: peakTop + 0.55, biome: 'Mountain' };
      }

      return g;
    }

    // Layered Minecraft strata column (stone base + dirt/grass top block)
    buildTerrainColumn(g, w, colH, topMat, sideTopMat, lowerMat, elev) {
      const topLayerH = Math.min(BLOCK_H, colH);
      const lowerH = Math.max(0, colH - topLayerH);

      if (lowerH > 0.01) {
        const lowerMesh = new THREE.Mesh(
          new THREE.BoxGeometry(w, lowerH, w),
          elev >= 4 ? this.materials.stone : this.materials.dirt
        );
        lowerMesh.position.y = lowerH / 2 + 0.08;
        lowerMesh.castShadow = true;
        lowerMesh.receiveShadow = true;
        g.add(lowerMesh);
      }

      const topMats = [sideTopMat, sideTopMat, topMat, this.materials.dirt, sideTopMat, sideTopMat];
      const topMesh = new THREE.Mesh(new THREE.BoxGeometry(w, topLayerH, w), topMats);
      topMesh.position.y = lowerH + topLayerH / 2 + 0.08;
      topMesh.castShadow = true;
      topMesh.receiveShadow = true;
      g.add(topMesh);
    }

    // 🌲 Forest Diorama: Solo oak tree vs Connected dense woodland + canopy bridges
    decorateForest(g, r, c, topY) {
      const clusterSize = this.getForestClusterSize(r, c);
      const rand = mulberry32((r + 1) * 73 + (c + 1) * 197);

      const addTree = (tx, tz, trunkH, crownW, crownH, isSpruce) => {
        const trunk = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, trunkH, 0.32),
          this.materials.oakLog
        );
        trunk.position.set(tx, topY + trunkH / 2, tz);
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        g.add(trunk);

        const leafMat = isSpruce ? this.materials.spruceLeaves : this.materials.oakLeaves;
        if (isSpruce) {
          const c1 = new THREE.Mesh(new THREE.BoxGeometry(crownW, crownH * 0.55, crownW), leafMat);
          c1.position.set(tx, topY + trunkH + crownH * 0.15, tz);
          c1.castShadow = true;
          c1.receiveShadow = true;
          const c2 = new THREE.Mesh(new THREE.BoxGeometry(crownW * 0.68, crownH * 0.45, crownW * 0.68), leafMat);
          c2.position.set(tx, topY + trunkH + crownH * 0.58, tz);
          c2.castShadow = true;
          const c3 = new THREE.Mesh(new THREE.BoxGeometry(crownW * 0.35, crownH * 0.32, crownW * 0.35), leafMat);
          c3.position.set(tx, topY + trunkH + crownH * 0.9, tz);
          c3.castShadow = true;
          g.add(c1, c2, c3);
        } else {
          const c1 = new THREE.Mesh(new THREE.BoxGeometry(crownW, crownH * 0.62, crownW), leafMat);
          c1.position.set(tx, topY + trunkH + crownH * 0.18, tz);
          c1.castShadow = true;
          c1.receiveShadow = true;
          const c2 = new THREE.Mesh(new THREE.BoxGeometry(crownW * 0.66, crownH * 0.45, crownW * 0.66), leafMat);
          c2.position.set(tx, topY + trunkH + crownH * 0.62, tz);
          c2.castShadow = true;
          g.add(c1, c2);
        }
      };

      if (clusterSize <= 1) {
        // Lone small oak tree
        addTree(0, 0, 0.68, 1.05, 0.72, false);
      } else {
        // Lush multi-tree grove! Bigger clusters grow taller & richer
        const boost = Math.min(clusterSize - 1, 3) * 0.12;
        addTree(-0.34, -0.26, 0.82 + boost, 1.08, 0.85, (r + c) % 2 === 0);
        addTree(0.38, 0.3, 0.64 + boost * 0.7, 0.92, 0.72, (r + c) % 2 !== 0);
        if (clusterSize >= 3) {
          addTree(0.34, -0.38, 0.54, 0.72, 0.58, false);
        }

        // Red mushroom / mossy fern accents for clustered forest life
        const mushStem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.1), this.materials.snowTop);
        mushStem.position.set(-0.42, topY + 0.07, 0.45);
        const mushCap = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.1, 0.2),
          new THREE.MeshLambertMaterial({ color: '#d93829' })
        );
        mushCap.position.set(-0.42, topY + 0.16, 0.45);
        g.add(mushStem, mushCap);

        // Visual leafy canopy bridge connecting to orthogonal Forest neighbors!
        for (const [nr, nc, dr, dc] of this.getNeighbors(r, c)) {
          if (this.grid[nr][nc]?.biome === 'Forest') {
            const bridge = new THREE.Mesh(
              new THREE.BoxGeometry(dc !== 0 ? 0.55 : 0.72, 0.26, dr !== 0 ? 0.55 : 0.72),
              this.materials.oakLeaves
            );
            bridge.position.set(dc * 0.76, topY + 0.95 + rand() * 0.15, dr * 0.76);
            bridge.castShadow = true;
            g.add(bridge);
          }
        }
      }
    }

    // 💧 River Diorama: Carved riverbed, animated water, cascading cliff waterfalls & riverbank reeds!
    buildRiverColumn(g, r, c, w, colH, elev) {
      const topY = colH + 0.08;
      const basinDepth = 0.26;
      const baseH = Math.max(0.2, colH - basinDepth);

      // Solid stone/dirt base beneath riverbed
      const baseMesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, baseH, w),
        elev >= 4 ? this.materials.stone : this.materials.dirt
      );
      baseMesh.position.y = baseH / 2 + 0.08;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      g.add(baseMesh);

      // Sandy riverbed floor
      const bed = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.08, w - 0.1), this.materials.sand);
      bed.position.y = baseH + 0.08;
      bed.receiveShadow = true;
      g.add(bed);

      // Inspect orthogonal neighbors
      const neighbors = this.getNeighbors(r, c);
      const waterSides = { n: false, s: false, w: false, e: false };
      const floraSides = [];
      const waterfallSources = [];

      for (const [nr, nc, dr, dc] of neighbors) {
        const nb = this.grid[nr][nc];
        if (!nb) continue;
        if (nb.biome === 'River') {
          if (dr === -1) waterSides.n = true;
          if (dr === 1) waterSides.s = true;
          if (dc === -1) waterSides.w = true;
          if (dc === 1) waterSides.e = true;
          if (nb.elevation > elev) {
            waterfallSources.push({ dr, dc, fromElev: nb.elevation, type: 'River' });
          }
        } else if (nb.biome === 'Mountain') {
          waterfallSources.push({ dr, dc, fromElev: Math.max(nb.elevation, elev + 0.7), type: 'Mountain' });
        } else if (nb.biome === 'Forest' || nb.biome === 'Meadow') {
          floraSides.push({ dr, dc, biome: nb.biome });
        }
      }

      // Riverbank walls on sides NOT linked to another River (leaves open flowing channels between linked Rivers!)
      const bankT = 0.22;
      const bankH = basinDepth + 0.04;
      const bankY = baseH + bankH / 2 + 0.08;
      const bankMat = [
        this.materials.grassSide, this.materials.grassSide, this.materials.grassTop,
        this.materials.dirt, this.materials.grassSide, this.materials.grassSide
      ];

      if (!waterSides.n) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, bankH, bankT), bankMat);
        m.position.set(0, bankY, -w / 2 + bankT / 2);
        m.castShadow = true; m.receiveShadow = true;
        g.add(m);
      }
      if (!waterSides.s) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, bankH, bankT), bankMat);
        m.position.set(0, bankY, w / 2 - bankT / 2);
        m.castShadow = true; m.receiveShadow = true;
        g.add(m);
      }
      if (!waterSides.w) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bankT, bankH, w), bankMat);
        m.position.set(-w / 2 + bankT / 2, bankY, 0);
        m.castShadow = true; m.receiveShadow = true;
        g.add(m);
      }
      if (!waterSides.e) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bankT, bankH, w), bankMat);
        m.position.set(w / 2 - bankT / 2, bankY, 0);
        m.castShadow = true; m.receiveShadow = true;
        g.add(m);
      }

      // Translucent animated water block inside basin (extends flush to edges where linked!)
      const waterW = w - (waterSides.w ? 0 : bankT) - (waterSides.e ? 0 : bankT) + 0.04;
      const waterD = w - (waterSides.n ? 0 : bankT) - (waterSides.s ? 0 : bankT) + 0.04;
      const waterOffsetX = ((waterSides.e ? bankT : 0) - (waterSides.w ? bankT : 0)) * 0.5;
      const waterOffsetZ = ((waterSides.s ? bankT : 0) - (waterSides.n ? bankT : 0)) * 0.5;

      const waterMesh = new THREE.Mesh(
        new THREE.BoxGeometry(waterW, basinDepth * 0.85, waterD),
        this.materials.water
      );
      waterMesh.position.set(waterOffsetX, baseH + basinDepth * 0.45 + 0.08, waterOffsetZ);
      g.add(waterMesh);

      // 🌊 DOWNHILL FLOW WATERFALLS!
      for (const src of waterfallSources) {
        const srcTopY = src.fromElev * BLOCK_H + 0.08;
        const dropTop = Math.max(srcTopY, topY + 0.42);
        const dropBot = topY - 0.14;
        const fallH = Math.max(0.45, dropTop - dropBot);

        const wfGeo = new THREE.BoxGeometry(
          src.dc !== 0 ? 0.18 : 0.88,
          fallH,
          src.dr !== 0 ? 0.18 : 0.88
        );
        const wfMesh = new THREE.Mesh(wfGeo, this.materials.waterfall);
        wfMesh.position.set(
          src.dc * (w / 2 - 0.06),
          dropBot + fallH / 2,
          src.dr * (w / 2 - 0.06)
        );
        g.add(wfMesh);

        // Top waterfall lip protruding slightly from the higher cliff/spring
        const lip = new THREE.Mesh(
          new THREE.BoxGeometry(src.dc !== 0 ? 0.34 : 0.88, 0.16, src.dr !== 0 ? 0.34 : 0.88),
          this.materials.waterfall
        );
        lip.position.set(src.dc * (w / 2 + 0.04), dropTop - 0.06, src.dr * (w / 2 + 0.04));
        g.add(lip);

        // Animated splash foam cubes at the bottom of the waterfall!
        const foamGroup = new THREE.Group();
        const foamMat = new THREE.MeshBasicMaterial({ color: '#e6faff', transparent: true, opacity: 0.88 });
        for (let i = -1; i <= 1; i++) {
          const fc = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.22), foamMat);
          fc.position.set(
            src.dc * (w / 2 - 0.24) + (src.dr !== 0 ? i * 0.28 : 0),
            topY - 0.04,
            src.dr * (w / 2 - 0.24) + (src.dc !== 0 ? i * 0.28 : 0)
          );
          fc.userData.phase = i * 1.4;
          foamGroup.add(fc);
        }
        g.add(foamGroup);
        this.animatedObjects.push({ type: 'foam', group: foamGroup });
      }

      // 🌿 FLORA NOURISHMENT REEDS / LILY PADS along banks bordering Forest or Meadow (+2 each!)
      const reedMat = new THREE.MeshLambertMaterial({ color: '#56c938' });
      const lilyMat = new THREE.MeshLambertMaterial({ color: '#2e8b3c' });
      for (const fl of floraSides) {
        for (let i = -1; i <= 1; i += 2) {
          const reedH = 0.42 + (i > 0 ? 0.16 : 0);
          const reed = new THREE.Mesh(new THREE.BoxGeometry(0.11, reedH, 0.11), reedMat);
          reed.position.set(
            fl.dc * (w / 2 - 0.16) + (fl.dr !== 0 ? i * 0.42 : 0),
            topY + reedH / 2 - 0.04,
            fl.dr * (w / 2 - 0.16) + (fl.dc !== 0 ? i * 0.42 : 0)
          );
          reed.castShadow = true;
          g.add(reed);
        }
        // Cute lily pad floating near the hydrated bank
        const lily = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.32), lilyMat);
        lily.position.set(fl.dc * 0.42, topY - 0.05, fl.dr * 0.42);
        g.add(lily);
      }
    }

    // 🌸 Meadow Diorama: Color-coded flower clusters reacting to each unique neighbor biome + butterflies!
    decorateMeadow(g, r, c, topY) {
      const stemMat = new THREE.MeshLambertMaterial({ color: '#3b8c28' });
      const addFlower = (fx, fz, petalColor, stemH = 0.26) => {
        const stem = new THREE.Mesh(new THREE.BoxGeometry(0.08, stemH, 0.08), stemMat);
        stem.position.set(fx, topY + stemH / 2, fz);
        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.16, 0.22),
          new THREE.MeshLambertMaterial({ color: petalColor })
        );
        head.position.set(fx, topY + stemH + 0.06, fz);
        head.castShadow = true;
        g.add(stem, head);
      };

      // Base meadow dandelions & white daisies
      addFlower(-0.35, -0.3, '#ffd43b', 0.22);
      addFlower(0.35, 0.28, '#ffffff', 0.24);
      addFlower(0.02, -0.05, '#ff85b3', 0.28);

      // Unique neighbor biodiversity blooms!
      const uniqueTypes = new Set();
      for (const [nr, nc, dr, dc] of this.getNeighbors(r, c)) {
        const nb = this.grid[nr][nc];
        if (!nb || nb.biome === 'Meadow' || nb.biome === 'Frozen') continue;
        uniqueTypes.add(nb.biome);

        // Directional color-coded bloom facing that biome
        const petal =
          nb.biome === 'Forest' ? '#ff4d94' :   // Magenta / Rose tulip
          nb.biome === 'River' ? '#38bdf8' :    // Blue cornflower / orchid
          '#ff5722';                             // Fiery Alpine poppy for Mountain
        addFlower(dc * 0.56 + (dr !== 0 ? -0.26 : 0), dr * 0.56 + (dc !== 0 ? -0.26 : 0), petal, 0.34);
        addFlower(dc * 0.56 + (dr !== 0 ? 0.26 : 0), dr * 0.56 + (dc !== 0 ? 0.26 : 0), petal, 0.28);
      }

      // If biodiversity >= 2, spawn fluttering voxel butterflies!
      if (uniqueTypes.size >= 2) {
        const bColors = ['#ffd43b', '#ff6ec7', '#7dd3fc'];
        const count = uniqueTypes.size >= 3 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const bf = new THREE.Group();
          const wingMat = new THREE.MeshBasicMaterial({ color: bColors[i % bColors.length] });
          const wL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.1), wingMat);
          wL.position.x = -0.08;
          const wR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.1), wingMat);
          wR.position.x = 0.08;
          bf.add(wL, wR);
          bf.position.set(0, topY + 0.72 + i * 0.18, 0);
          g.add(bf);
          this.butterflies.push({
            group: bf,
            baseY: topY + 0.72 + i * 0.18,
            radius: 0.42 + i * 0.1,
            speed: 1.6 + i * 0.5,
            phase: i * 2.1 + r + c
          });
        }
      }
    }

    // ⛰️ Mountain Diorama: Stepped stone crags, snow caps on 5-6, golden beacon crown if Lonely Peak!
    buildMountainColumn(g, r, c, w, colH, elev) {
      const isHigh = elev >= 5;
      const baseH = colH;

      // Stepped stone pillar
      const mainMat = isHigh
        ? [
            this.materials.snowSide, this.materials.snowSide, this.materials.snowTop,
            this.materials.darkStone, this.materials.snowSide, this.materials.snowSide
          ]
        : this.materials.stone;

      const lowerH = Math.max(0, baseH - BLOCK_H);
      if (lowerH > 0.01) {
        const lower = new THREE.Mesh(new THREE.BoxGeometry(w, lowerH, w), this.materials.darkStone);
        lower.position.y = lowerH / 2 + 0.08;
        lower.castShadow = true;
        lower.receiveShadow = true;
        g.add(lower);
      }

      const topSliceH = Math.min(BLOCK_H, baseH);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w, topSliceH, w), mainMat);
      upper.position.y = lowerH + topSliceH / 2 + 0.08;
      upper.castShadow = true;
      upper.receiveShadow = true;
      g.add(upper);

      // Stepped crag summit
      const tier1H = 0.42;
      const tier1 = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.68, tier1H, w * 0.68),
        isHigh ? mainMat : this.materials.stone
      );
      tier1.position.y = baseH + tier1H / 2 + 0.08;
      tier1.castShadow = true;
      tier1.receiveShadow = true;
      g.add(tier1);

      let peakTop = baseH + tier1H + 0.08;

      if (elev >= 3) {
        const tier2H = isHigh ? 0.48 : 0.34;
        const tier2 = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.38, tier2H, w * 0.38),
          isHigh ? this.materials.snowTop : this.materials.darkStone
        );
        tier2.position.y = peakTop + tier2H / 2;
        tier2.castShadow = true;
        g.add(tier2);
        peakTop += tier2H;
      }

      // 👑 LONELY PEAK BONUS (+4 if elev >= 5 and NO adjacent Mountain!)
      const hasAdjMountain = this.getNeighbors(r, c).some(([nr, nc]) => this.grid[nr][nc]?.biome === 'Mountain');
      if (isHigh && !hasAdjMountain) {
        const crownGroup = new THREE.Group();
        crownGroup.position.y = peakTop + 0.44;

        // Golden floating voxel crown/crystal
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), this.materials.gold);
        crystal.castShadow = true;
        crownGroup.add(crystal);

        // Subtle golden sunbeam beacon rising from the lonely summit
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.24, 1.8, 4),
          new THREE.MeshBasicMaterial({
            color: 0xffe082,
            transparent: true,
            opacity: 0.34,
            depthWrite: false
          })
        );
        beam.position.y = 0.72;
        crownGroup.add(beam);

        g.add(crownGroup);
        this.animatedObjects.push({ type: 'crown', group: crownGroup, baseY: peakTop + 0.44 });
        peakTop += 0.65;
      }

      return peakTop;
    }

    // Rebuild all 3D tiles, harmony rails, and labels from current game grid
    syncGrid(grid, meta = {}) {
      // Deep copy lightweight reference
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          this.grid[r][c] = grid[r][c] ? { ...grid[r][c] } : null;
        }
      }

      // Clear previous dynamic tile meshes & animations
      while (this.tilesRoot.children.length > 0) {
        this.tilesRoot.remove(this.tilesRoot.children[0]);
      }
      this.animatedObjects = [];
      this.butterflies = [];

      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          this.cellGroups[r][c] = null;
          const cell = this.grid[r][c];
          if (cell) {
            const tileGroup = this.buildTileGroup(r, c, cell, false);
            this.tilesRoot.add(tileGroup);
            this.cellGroups[r][c] = tileGroup;

            // Update hit mesh height to match column so hovering filled tiles works naturally
            const hit = this.hitMeshes[r * GRID_SIZE + c];
            if (hit) hit.position.y = Math.max(0.14, (cell.elevation || 1) * BLOCK_H);

            // Pop-in drop animation if this cell was just placed
            if (meta.animateCell && meta.animateCell.r === r && meta.animateCell.c === c) {
              this.cellPopAnims.set(`${r},${c}`, { t: 0, group: tileGroup });
              this.spawnPlacementParticles(r, c, cell.biome, (cell.elevation || 1) * BLOCK_H + 0.35);
            }
          } else {
            const hit = this.hitMeshes[r * GRID_SIZE + c];
            if (hit) hit.position.y = 0.14;
          }
        }
      }

      this.rebuildHarmonyRails();
      this.applyCategoryHighlight();
      this.refreshCellLabels();
      if (this.hoveredSpot) {
        this.updateHoverPreview(this.hoveredSpot.r, this.hoveredSpot.c);
      }
    }

    rebuildHarmonyRails() {
      while (this.harmonyRoot.children.length > 0) {
        this.harmonyRoot.remove(this.harmonyRoot.children[0]);
      }
      this.harmonyRails = [];

      const span = GRID_SIZE * CELL_SIZE;

      // Full Rows
      for (let r = 0; r < GRID_SIZE; r++) {
        const rowFull = this.grid[r].every(cell => cell !== null && cell.biome !== 'Frozen');
        if (rowFull) {
          const { z } = this.cellToWorld(r, 0);
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(span + 1.0, 0.18, 0.24),
            this.materials.gold
          );
          rail.position.set(0, 0.1, z);
          this.harmonyRoot.add(rail);

          // Glowing gold end pillars at both sides of the island
          [-span / 2 - 0.45, span / 2 + 0.45].forEach(ex => {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.32), this.materials.gold);
            pillar.position.set(ex, 0.32, z);
            this.harmonyRoot.add(pillar);
          });
          this.harmonyRails.push({ type: 'row', index: r });
        }
      }

      // Full Columns
      for (let c = 0; c < GRID_SIZE; c++) {
        let colFull = true;
        for (let r = 0; r < GRID_SIZE; r++) {
          if (!this.grid[r][c] || this.grid[r][c].biome === 'Frozen') {
            colFull = false;
            break;
          }
        }
        if (colFull) {
          const { x } = this.cellToWorld(0, c);
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.18, span + 1.0),
            this.materials.gold
          );
          rail.position.set(x, 0.1, 0);
          this.harmonyRoot.add(rail);

          [-span / 2 - 0.45, span / 2 + 0.45].forEach(ez => {
            const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.32), this.materials.gold);
            pillar.position.set(x, 0.32, ez);
            this.harmonyRoot.add(pillar);
          });
          this.harmonyRails.push({ type: 'col', index: c });
        }
      }
    }

    // Update pulsing green valid placement tiles
    setValidState(validSpots, selectedOption, hasRolled, gameEnded) {
      this.validSpots = validSpots || [];
      this.selectedOption = selectedOption || null;
      this.hasRolled = !!hasRolled;
      this.gameEnded = !!gameEnded;

      while (this.validRoot.children.length > 0) {
        this.validRoot.remove(this.validRoot.children[0]);
      }
      this.validMarkers = [];

      if (!this.hasRolled || this.gameEnded) {
        this.clearHoverPreview();
        this.setHintSpot(null);
        return;
      }

      const padGeo = new THREE.PlaneGeometry(CELL_SIZE - 0.18, CELL_SIZE - 0.18);
      const boxEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(CELL_SIZE - 0.14, 0.16, CELL_SIZE - 0.14));

      for (const [r, c] of this.validSpots) {
        const { x, z } = this.cellToWorld(r, c);
        const marker = new THREE.Group();
        marker.position.set(x, 0.11, z);

        const pad = new THREE.Mesh(padGeo, this.materials.validPad.clone());
        pad.rotation.x = -Math.PI / 2;
        marker.add(pad);

        const frame = new THREE.LineSegments(boxEdgeGeo, this.materials.validEdge);
        frame.position.y = 0.08;
        marker.add(frame);

        marker.userData = { r, c, pad };
        this.validRoot.add(marker);
        this.validMarkers.push(marker);
      }

      // Refresh hover ghost if pointer is currently over a valid spot
      if (this.hoveredSpot) {
        this.updateHoverPreview(this.hoveredSpot.r, this.hoveredSpot.c);
      }
    }

    setHintSpot(spot) {
      this.hintSpot = spot;
      if (!spot) {
        this.hintGroup.visible = false;
        return;
      }
      const { x, z } = this.cellToWorld(spot.r, spot.c);
      this.hintGroup.position.set(x, 0.08, z);
      this.hintGroup.visible = true;
    }

    setCategoryHighlight(filter) {
      this.highlightFilter = filter;
      this.applyCategoryHighlight();
    }

    applyCategoryHighlight() {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const group = this.cellGroups[r][c];
          if (!group) continue;
          const cell = this.grid[r][c];
          let match = false;
          if (!this.highlightFilter) {
            group.position.y = 0;
            continue;
          }
          if (this.highlightFilter.biome && cell?.biome === this.highlightFilter.biome) {
            match = true;
          } else if (this.highlightFilter.category === 'Harmony') {
            const rowFull = this.grid[r].every(x => x !== null && x.biome !== 'Frozen');
            const colFull = this.grid.every(rowX => rowX[c] !== null && rowX[c].biome !== 'Frozen');
            if (rowFull || colFull) match = true;
          }
          group.position.y = match ? 0.34 : 0;
        }
      }
    }

    setLabelsVisible(show) {
      this.showLabels = show;
      this.refreshCellLabels();
    }

    setLanguage(lang) {
      this.currentLang = lang;
      this.refreshCellLabels();
    }

    refreshCellLabels() {
      if (!this.overlay) return;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const el = this.labelEls[r][c];
          const cell = this.grid[r][c];
          if (!el) continue;
          if (!cell || !this.showLabels) {
            el.style.display = 'none';
            continue;
          }
          const synergy = this.callbacks.getSynergyBadge ? this.callbacks.getSynergyBadge(r, c) : '';
          if (cell.biome === 'Frozen') {
            el.innerHTML = `<span class="vtag-elev">❄️</span>`;
            el.className = 'voxel-cell-tag tag-frozen';
          } else {
            const icon = cell.biome === 'Forest' ? '🌲' : cell.biome === 'River' ? '💧' : cell.biome === 'Meadow' ? '🌸' : '⛰️';
            el.innerHTML = `<span class="vtag-icon">${icon}</span><span class="vtag-elev">${cell.elevation}</span>${synergy ? `<span class="vtag-syn">${synergy}</span>` : ''}`;
            el.className = `voxel-cell-tag tag-${cell.biome.toLowerCase()}`;
          }
          el.style.display = 'flex';
        }
      }
    }

    // Spawn 3D floating "+X pts!" badge above placed tile
    spawnFloatingScore(r, c, delta, sim) {
      if (!this.overlay) return;
      const tags = [];
      if (delta > 0) {
        tags.push(this.currentLang === 'zh' ? `+${delta} 分!` : `+${delta} pts!`);
      }
      if (sim && sim.harmony > 0) {
        tags.push(this.currentLang === 'zh' ? '📐 和諧連線!' : '📐 Harmony!');
        this.spawnHarmonyFireworks(r, c);
      }
      if (tags.length === 0) return;

      const el = document.createElement('div');
      el.className = 'voxel-float-score';
      el.innerText = tags.join(' ');
      this.overlay.appendChild(el);

      const { x, z } = this.cellToWorld(r, c);
      const cell = this.grid[r][c];
      const startY = (cell ? (cell.elevation || 1) * BLOCK_H : 0.6) + 1.4;
      this.floatingPopups.push({
        el,
        pos: new THREE.Vector3(x, startY, z),
        age: 0,
        duration: 1.45
      });
    }

    spawnPlacementParticles(r, c, biome, yPos) {
      const palette = {
        Forest: [0x2e7d32, 0x66bb6a, 0x8d6e63],
        River: [0x29b6f6, 0x81d4fa, 0xffffff],
        Meadow: [0xf48fb1, 0xffeb3b, 0x81c784],
        Mountain: [0x90a4ae, 0xcfd8dc, 0xffffff],
        Frozen: [0x80deea, 0xe0f7fa, 0xffffff]
      };
      const cols = palette[biome] || [0x66bb6a];
      const { x, z } = this.cellToWorld(r, c);
      const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);

      for (let i = 0; i < 14; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: cols[i % cols.length] });
        const p = new THREE.Mesh(geo, mat);
        p.position.set(x + (Math.random() - 0.5) * 1.1, yPos, z + (Math.random() - 0.5) * 1.1);
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 2.2;
        this.particlesRoot.add(p);
        this.particles.push({
          mesh: p,
          vel: new THREE.Vector3(Math.cos(angle) * speed, 2.2 + Math.random() * 2.4, Math.sin(angle) * speed),
          age: 0,
          life: 0.75 + Math.random() * 0.35
        });
      }
    }

    spawnHarmonyFireworks(r, c) {
      const { x, z } = this.cellToWorld(r, c);
      const colors = [0xffd54f, 0x4caf50, 0x29b6f6, 0xff4081, 0xffffff];
      const geo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
      for (let i = 0; i < 28; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
        const p = new THREE.Mesh(geo, mat);
        p.position.set(x, 3.0, z);
        const a = Math.random() * Math.PI * 2;
        const spd = 2.0 + Math.random() * 4.2;
        this.particlesRoot.add(p);
        this.particles.push({
          mesh: p,
          vel: new THREE.Vector3(Math.cos(a) * spd, 2.5 + Math.random() * 3.8, Math.sin(a) * spd),
          age: 0,
          life: 1.05 + Math.random() * 0.45
        });
      }
    }

    // Build curved glowing 3D synergy arc beams connecting hovered plot to interacting neighbors
    updateHoverPreview(r, c) {
      this.clearHoverPreview();
      if (!this.hasRolled || this.gameEnded || !this.selectedOption) return;
      const isValid = this.validSpots.some(([vr, vc]) => vr === r && vc === c);
      if (!isValid || this.grid[r][c] !== null) return;

      this.hoveredSpot = { r, c };

      // 1. Translucent voxel ghost column
      const ghostTile = this.buildTileGroup(r, c, this.selectedOption, true);
      this.ghostGroup.add(ghostTile);
      this.ghostGroup.visible = true;

      // 2. Synergy arc beams to neighbors that interact with this placement!
      const { biome, elevation } = this.selectedOption;
      const startW = this.cellToWorld(r, c);
      const startY = elevation * BLOCK_H + 0.55;
      const startVec = new THREE.Vector3(startW.x, startY, startW.z);

      for (const [nr, nc] of this.getNeighbors(r, c)) {
        const nb = this.grid[nr][nc];
        if (!nb || nb.biome === 'Frozen') continue;

        let beamColor = null;
        if (biome === 'Forest' && nb.biome === 'Forest') {
          beamColor = 0x4ade80; // Forest cluster link
        } else if (biome === 'River') {
          if (nb.biome === 'River') beamColor = nb.elevation > elevation ? 0x38bdf8 : 0x0ea5e9;
          else if (nb.biome === 'Mountain') beamColor = 0x38bdf8; // Downhill waterfall!
          else if (nb.biome === 'Forest' || nb.biome === 'Meadow') beamColor = 0x34d399; // Flora nourishment
        } else if (biome === 'Meadow' && nb.biome !== 'Meadow') {
          beamColor = 0xf472b6; // Biodiversity bonus
        } else if (biome === 'Mountain' && nb.biome === 'Mountain') {
          // Warning if breaking an existing Lonely Peak!
          if (nb.elevation >= 5) beamColor = 0xef4444;
        } else if ((biome === 'Forest' || biome === 'Meadow') && nb.biome === 'River') {
          beamColor = 0x34d399; // Nourishing an existing river!
        } else if (nb.biome === 'Meadow' && biome !== 'Meadow') {
          beamColor = 0xf472b6; // Adding biodiversity to an existing meadow!
        } else if (biome === 'Mountain' && nb.biome === 'River') {
          beamColor = 0x38bdf8; // Feeding downhill water to an existing river!
        }

        if (beamColor !== null) {
          const endW = this.cellToWorld(nr, nc);
          const endY = nb.elevation * BLOCK_H + 0.55;
          const endVec = new THREE.Vector3(endW.x, endY, endW.z);
          const midVec = startVec.clone().add(endVec).multiplyScalar(0.5);
          midVec.y = Math.max(startY, endY) + 1.1;

          const curve = new THREE.QuadraticBezierCurve3(startVec, midVec, endVec);
          const points = curve.getPoints(18);
          const geo = new THREE.BufferGeometry().setFromPoints(points);
          const line = new THREE.Line(
            geo,
            new THREE.LineBasicMaterial({ color: beamColor, transparent: true, opacity: 0.95 })
          );
          this.synergyRoot.add(line);

          // Small glowing orb riding along the curve
          const orb = new THREE.Mesh(
            new THREE.BoxGeometry(0.18, 0.18, 0.18),
            new THREE.MeshBasicMaterial({ color: beamColor })
          );
          this.synergyRoot.add(orb);
          this.synergyArcs.push({ curve, orb, phase: Math.random() });
        }
      }

      // 3. Live floating tooltip above hovered ghost with exact point breakdown
      if (this.callbacks.simulateDelta && this.hoverTooltipEl) {
        const sim = this.callbacks.simulateDelta(r, c, biome, elevation);
        const ptsText = this.currentLang === 'zh'
          ? `${sim.delta >= 0 ? '+' + sim.delta : sim.delta} 分`
          : `${sim.delta >= 0 ? '+' + sim.delta : sim.delta} pts`;
        const parts = [];
        if (sim.forest) parts.push(`🌲${sim.forest > 0 ? '+' + sim.forest : sim.forest}`);
        if (sim.river) parts.push(`💧${sim.river > 0 ? '+' + sim.river : sim.river}`);
        if (sim.meadow) parts.push(`🌸${sim.meadow > 0 ? '+' + sim.meadow : sim.meadow}`);
        if (sim.mountain) parts.push(`⛰️${sim.mountain > 0 ? '+' + sim.mountain : sim.mountain}`);
        if (sim.harmony) parts.push(`📐+${sim.harmony}`);

        this.hoverTooltipEl.innerHTML = `
          <div class="vtip-main ${sim.delta < 0 ? 'neg' : sim.delta === 0 ? 'zero' : 'pos'}">${ptsText}</div>
          ${parts.length ? `<div class="vtip-sub">${parts.join(' ')}</div>` : ''}
        `;
        this.hoverTooltipEl.style.display = 'flex';
        this.hoverTooltipPos = new THREE.Vector3(startW.x, elevation * BLOCK_H + 1.85, startW.z);
      }

      if (this.callbacks.onHoverCell) {
        this.callbacks.onHoverCell(r, c);
      }
    }

    clearHoverPreview() {
      while (this.ghostGroup.children.length > 0) {
        this.ghostGroup.remove(this.ghostGroup.children[0]);
      }
      this.ghostGroup.visible = false;

      while (this.synergyRoot.children.length > 0) {
        this.synergyRoot.remove(this.synergyRoot.children[0]);
      }
      this.synergyArcs = [];

      if (this.hoverTooltipEl) {
        this.hoverTooltipEl.style.display = 'none';
      }
      this.hoveredSpot = null;
    }

    // Camera Presets
    setCameraPreset(preset) {
      if (preset === 'iso') {
        this.camGoal = { theta: Math.PI * 0.25, phi: Math.PI * 0.31, radius: 17.5 };
      } else if (preset === 'top') {
        this.camGoal = { theta: 0.001, phi: 0.14, radius: 17.0 };
      } else if (preset === 'rotate90') {
        this.camGoal.theta += Math.PI * 0.5;
      } else if (preset === 'zoomIn') {
        this.camGoal.radius = Math.max(10.5, this.camGoal.radius - 2.5);
      } else if (preset === 'zoomOut') {
        this.camGoal.radius = Math.min(25.0, this.camGoal.radius + 2.5);
      }
    }

    updateCameraTransform(immediate = false) {
      const lerp = immediate ? 1 : 0.12;
      this.camSpherical.theta += (this.camGoal.theta - this.camSpherical.theta) * lerp;
      this.camSpherical.phi += (this.camGoal.phi - this.camSpherical.phi) * lerp;
      this.camSpherical.radius += (this.camGoal.radius - this.camSpherical.radius) * lerp;

      const { theta, phi, radius } = this.camSpherical;
      const sinPhi = Math.sin(phi);
      this.camera.position.set(
        this.camTarget.x + radius * sinPhi * Math.sin(theta),
        this.camTarget.y + radius * Math.cos(phi),
        this.camTarget.z + radius * sinPhi * Math.cos(theta)
      );
      this.camera.lookAt(this.camTarget);
    }

    projectToScreen(vec3) {
      const v = vec3.clone().project(this.camera);
      const w = this.container.clientWidth || 1;
      const h = this.container.clientHeight || 1;
      return {
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        visible: v.z < 1
      };
    }

    raycastCell(clientX, clientY) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);

      // Intersect invisible cell hit boxes first
      const hits = this.raycaster.intersectObjects(this.hitMeshes, false);
      if (hits.length > 0) {
        return hits[0].object.userData;
      }
      return null;
    }

    bindEvents() {
      const dom = this.renderer.domElement;

      const onPointerDown = (e) => {
        this.pointerDown = true;
        this.pointerMoved = false;
        this.pointerStart = { x: e.clientX, y: e.clientY };
        this.pointerLast = { x: e.clientX, y: e.clientY };
        dom.style.cursor = 'grabbing';
      };

      const onPointerMove = (e) => {
        if (this.pointerDown) {
          const dx = e.clientX - this.pointerLast.x;
          const dy = e.clientY - this.pointerLast.y;
          const totalDist = Math.hypot(e.clientX - this.pointerStart.x, e.clientY - this.pointerStart.y);
          if (totalDist > 5) this.pointerMoved = true;

          this.camGoal.theta -= dx * 0.008;
          this.camGoal.phi = Math.max(0.14, Math.min(Math.PI * 0.44, this.camGoal.phi - dy * 0.007));
          this.pointerLast = { x: e.clientX, y: e.clientY };
          return;
        }

        const hit = this.raycastCell(e.clientX, e.clientY);
        if (hit) {
          const isValid = this.hasRolled && !this.gameEnded && this.validSpots.some(([vr, vc]) => vr === hit.r && vc === hit.c);
          dom.style.cursor = isValid ? 'pointer' : 'grab';
          if (isValid) {
            if (!this.hoveredSpot || this.hoveredSpot.r !== hit.r || this.hoveredSpot.c !== hit.c) {
              this.updateHoverPreview(hit.r, hit.c);
            }
          } else if (this.hoveredSpot) {
            this.clearHoverPreview();
            if (this.callbacks.onLeaveCell) this.callbacks.onLeaveCell();
          }
        } else {
          dom.style.cursor = 'grab';
          if (this.hoveredSpot) {
            this.clearHoverPreview();
            if (this.callbacks.onLeaveCell) this.callbacks.onLeaveCell();
          }
        }
      };

      const onPointerUp = (e) => {
        if (!this.pointerDown) return;
        this.pointerDown = false;
        dom.style.cursor = 'grab';

        if (!this.pointerMoved && e.button === 0) {
          const hit = this.raycastCell(e.clientX, e.clientY);
          if (hit && this.callbacks.onClickCell) {
            this.callbacks.onClickCell(hit.r, hit.c);
          }
        }
      };

      const onWheel = (e) => {
        e.preventDefault();
        this.camGoal.radius = Math.max(10.5, Math.min(25.5, this.camGoal.radius + e.deltaY * 0.012));
      };

      const onResize = () => {
        if (this.disposed) return;
        const w = Math.max(this.container.clientWidth || 720, 320);
        const h = Math.max(this.container.clientHeight || 520, 320);
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
      };

      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('resize', onResize);

      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(onResize);
        this.resizeObserver.observe(this.container);
      }
    }

    animate() {
      if (this.disposed) return;
      requestAnimationFrame(() => this.animate());

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const t = this.clock.elapsedTime;

      // Smooth camera lerp
      this.updateCameraTransform(false);

      // Animate water & waterfall textures!
      this.textures.water.offset.x = (t * 0.14) % 1;
      this.textures.water.offset.y = (t * 0.09) % 1;
      this.textures.waterfall.offset.y = (t * 1.45) % 1;

      // Drift blocky Minecraft clouds
      for (const c of this.clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 24) c.position.x = -24;
      }

      // Pulse valid placement markers
      for (let i = 0; i < this.validMarkers.length; i++) {
        const m = this.validMarkers[i];
        const pulse = 0.24 + 0.18 * Math.sin(t * 3.8 + i * 0.3);
        m.userData.pad.material.opacity = pulse;
      }

      // Bob Ghost preview slightly
      if (this.ghostGroup.visible) {
        this.ghostGroup.position.y = 0.08 + Math.sin(t * 5.0) * 0.06;
      }

      // Spin AI Hint diamond
      if (this.hintGroup.visible) {
        const d = this.hintGroup.getObjectByName('hintDiamond');
        if (d) {
          d.rotation.y = t * 2.4;
          d.position.y = 2.75 + Math.sin(t * 3.6) * 0.28;
        }
      }

      // Animate crowns & waterfall splash foam
      for (const item of this.animatedObjects) {
        if (item.type === 'crown') {
          item.group.rotation.y = t * 1.8;
          item.group.position.y = item.baseY + Math.sin(t * 3.0) * 0.08;
        } else if (item.type === 'foam') {
          item.group.children.forEach(cube => {
            cube.position.y = cube.position.y;
            const s = 0.78 + 0.34 * Math.sin(t * 7.0 + cube.userData.phase);
            cube.scale.set(s, s, s);
          });
        }
      }

      // Flutter meadow butterflies
      for (const bf of this.butterflies) {
        const ang = t * bf.speed + bf.phase;
        bf.group.position.x = Math.cos(ang) * bf.radius;
        bf.group.position.z = Math.sin(ang) * bf.radius;
        bf.group.position.y = bf.baseY + Math.sin(t * 5.2 + bf.phase) * 0.14;
        bf.group.rotation.y = -ang;
        const flap = Math.sin(t * 18 + bf.phase) * 0.55;
        bf.group.children[0].rotation.z = flap;
        bf.group.children[1].rotation.z = -flap;
      }

      // Synergy beam orbs traveling along hover arcs
      for (const arc of this.synergyArcs) {
        const u = (t * 0.95 + arc.phase) % 1;
        arc.orb.position.copy(arc.curve.getPoint(u));
        arc.orb.rotation.y = t * 4;
      }

      // Block placement drop-in bounce animations
      this.cellPopAnims.forEach((anim, key) => {
        anim.t += dt * 3.2;
        if (anim.t >= 1) {
          anim.group.position.y = 0;
          anim.group.scale.set(1, 1, 1);
          this.cellPopAnims.delete(key);
        } else {
          // Overshoot spring drop
          const ease = 1 - Math.pow(1 - anim.t, 3);
          anim.group.position.y = (1 - ease) * 1.6;
          const sc = 0.65 + 0.35 * ease + Math.sin(anim.t * Math.PI) * 0.08;
          anim.group.scale.set(sc, sc, sc);
        }
      });

      // Voxel burst particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          this.particlesRoot.remove(p.mesh);
          this.particles.splice(i, 1);
          continue;
        }
        p.vel.y -= 9.5 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 4 * dt;
        const sc = Math.max(0.01, 1 - p.age / p.life);
        p.mesh.scale.setScalar(sc);
      }

      // Update projected 2D overlay badges (tile chips, hover tooltip, floating scores)
      this.updateProjectedOverlays(dt);

      this.renderer.render(this.scene, this.camera);
    }

    updateProjectedOverlays(dt) {
      if (!this.overlay) return;

      // Cell tags
      if (this.showLabels) {
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const el = this.labelEls[r][c];
            const group = this.cellGroups[r][c];
            if (!el || !group || el.style.display === 'none') continue;
            const { x, z } = this.cellToWorld(r, c);
            const topY = (group.userData.topY || 1.2) + group.position.y;
            const scr = this.projectToScreen(new THREE.Vector3(x, topY, z));
            if (scr.visible) {
              el.style.transform = `translate(-50%, -100%) translate(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px)`;
            }
          }
        }
      }

      // Hover live delta tooltip
      if (this.hoverTooltipEl && this.hoverTooltipEl.style.display !== 'none' && this.hoverTooltipPos) {
        const scr = this.projectToScreen(this.hoverTooltipPos);
        if (scr.visible) {
          this.hoverTooltipEl.style.transform = `translate(-50%, -100%) translate(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px)`;
        }
      }

      // Floating score popups
      for (let i = this.floatingPopups.length - 1; i >= 0; i--) {
        const fp = this.floatingPopups[i];
        fp.age += dt;
        if (fp.age >= fp.duration) {
          if (fp.el.parentNode) fp.el.parentNode.removeChild(fp.el);
          this.floatingPopups.splice(i, 1);
          continue;
        }
        const progress = fp.age / fp.duration;
        const pos = fp.pos.clone();
        pos.y += progress * 1.4;
        const scr = this.projectToScreen(pos);
        fp.el.style.opacity = progress < 0.7 ? '1' : String(Math.max(0, 1 - (progress - 0.7) / 0.3));
        fp.el.style.transform = `translate(-50%, -100%) translate(${scr.x.toFixed(1)}px, ${scr.y.toFixed(1)}px)`;
      }
    }
  }

  global.VoxelValley3D = {
    create(containerEl, overlayEl, callbacks) {
      return new VoxelValleyScene(containerEl, overlayEl, callbacks);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
