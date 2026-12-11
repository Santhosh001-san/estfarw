/**
 * STATION 1 — THE LOST UNDERWATER CITY (Premium Architectural & Exploration World)
 * Anchored seamlessly into the Aquarium Track at engine.stationHooks.stationOneU.
 *
 * Connected Continuous City Layout (No Secret Chamber):
 *  - Glass-and-Bronze Station Quay & Grand Staircase -> Stone Entry Causeway
 *  - Location 1: The Ancient Gate (two mechanical capstan wheels + bevel gears + chain lift)
 *  - Location 2: The Guardian Statue (sculpted Atlantean colossus, handprint altar, eyes & memory sequence)
 *  - Location 3: The Lost Library (arched colonnade vault, bookshelves, codices, 3 stone tablets -> murals + clue)
 *  - Location 4: The Coral Garden (volcanic terraces, multi-species coral, tapered seagrass, schooling fish -> grotto passage)
 *  - Location 5: Forgotten Treasure (arched ruin treasury, scattered gold coins, hidden key pickup, hinged mahogany chest)
 *  - Location 6: The Sunken Bell Tower (walkable stone stairs to upper belfry balcony, engraved bronze bell, deep toll & city lights)
 *  - Final Central Activity: Ancient Symbol Puzzle (central forum 3-dial stone mechanism -> grand city illumination finale)
 */
(function () {
  'use strict';

  const SYMBOLS = [
    { key: 'moon',    glyph: '☽',  name: 'Crescent Moon' },
    { key: 'sun',     glyph: '☀',  name: 'Solar Eye' },
    { key: 'wave',    glyph: '〰', name: 'Tidal Wave' },
    { key: 'trident', glyph: '🔱', name: 'Trident Crest' }
  ];
  // Clue discovered across The Lost Library & Guardian Vision: [Moon (0), Solar Eye (1), Tidal Wave (2)]
  const PUZZLE_TARGET = [0, 1, 2];

  class LostCityStation {
    constructor(engine) {
      this.engine = engine;
      this.scene = engine.scene;
      this.camera = engine.camera;
      this.isMobile = !!engine.isMobile;
      this.isLowPerf = this.isMobile || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
      this.disposed = false;
      this.active = false;

      // Anchor city frame strictly to Aquarium curve basis at stationOneU
      const anchorU = (engine.stationHooks && typeof engine.stationHooks.stationOneU === 'number')
        ? engine.stationHooks.stationOneU
        : 0.878;
      this.anchorU = anchorU;
      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      engine.getCurveBasis(anchorU, p, t, l, u);
      this.cityMatrix = new THREE.Matrix4().makeBasis(l, u, t);
      this.cityMatrix.setPosition(p);
      this.cityMatrixInv = this.cityMatrix.clone().invert();

      this.cityGroup = new THREE.Group();
      this.cityGroup.name = 'Station1_LostUnderwaterCity';
      this.cityGroup.matrixAutoUpdate = false;
      this.cityGroup.matrix.copy(this.cityMatrix);
      this.cityGroup.visible = !!engine.aquariumGroup && engine.aquariumGroup.visible;
      this.scene.add(this.cityGroup);

      this.disposables = { geoms: [], mats: [], texs: [] };
      this.colliders = [];
      this.camBlockers = [];

      // Player & Third-Person Camera State
      this.playerGroup = null;
      this.playerParts = {};
      this.contactShadow = null;
      this.playerPos = new THREE.Vector3(3.4, 0.72, -12.6);
      this.playerYaw = Math.PI * 0.5;
      this.camYaw = 0.0;
      this.camPitch = 0.22;
      this.camDist = 6.8;
      this.camCurrentWorld = new THREE.Vector3();
      this.camLookWorld = new THREE.Vector3();
      this.playerRadius = 0.54;
      this.moveSpeedCurrent = 0;
      this.walkCycle = 0;
      this.interactAnim = { type: null, timer: 0, duration: 0.9 };

      // Inputs
      this.keys = {};
      this.joyVec = { x: 0, y: 0 };
      this.isDraggingLook = false;
      this.lookPointerId = null;
      this.joyPointerId = null;
      this.lastLook = { x: 0, y: 0 };

      // Ambient Ocean Audio State (starts smoothly once on entry, never restarts between zones)
      this.audioMuted = false;
      this.ambienceNodes = null;

      // Connected Exploration Progress across all 7 milestones (6 locations + Final Puzzle)
      this.progress = {
        gate: false,
        guardian: false,
        library: false,
        coral: false,
        treasure: false,
        bell: false,
        puzzle: false
      };

      // Location 1: Ancient Gate State
      this.gateState = {
        wheels: [false, false],
        wheelMeshes: [],
        wheelAngles: [0, 0],
        gears: [],
        doorLeft: null,
        doorRight: null,
        openT: 0,
        opening: false,
        collider: null
      };

      // Location 2: Guardian Statue State
      this.guardianState = {
        activated: false,
        seqTimer: 0,
        playingSeq: false,
        eyes: [],
        eyeLight: null,
        palmMat: null,
        holoGroup: null
      };

      // Location 3: Lost Library State
      this.libraryState = {
        tabletsRead: [false, false, false],
        tabletMeshes: [],
        clueUnlocked: false
      };

      // Location 4: Coral Garden & Hidden Passage State
      this.coralState = {
        coralsActivated: [false, false, false],
        coralGroups: [],
        kelpCurtain: [],
        passageCollider: null,
        passageOpenT: 0,
        passageOpened: false,
        fishAttractTarget: null,
        fishAttractTimer: 0
      };

      // Location 5: Forgotten Treasure State
      this.treasureState = {
        hasKey: false,
        unlocked: false,
        chestOpenT: 0,
        keyMesh: null,
        padlockMesh: null,
        lidPivot: null,
        artefactGroup: null,
        chestLight: null
      };

      // Location 6: Sunken Bell Tower State
      this.bellState = {
        rung: false,
        bellPivot: null,
        capstanMesh: null,
        swingTimer: 0,
        amplitude: 0,
        pulseRing: null,
        pulseTimer: 0,
        fishScatterTimer: 0,
        towerLanterns: []
      };

      // Final Activity: Central Ancient Symbol Puzzle
      this.puzzleState = {
        dialIndices: [3, 0, 1],
        dialCurrentAngles: [0, 0, 0],
        dialMeshes: [],
        spireGroup: null,
        spireOrb: null,
        panelOpen: false,
        solved: false,
        cityIllumT: 0
      };

      this.cityFish = [];
      this.cityJellies = [];
      this.cityKelp = [];
      this.sunRays = [];
      this.avenueBraziers = [];
      this.conduitMats = [];
      this.marineDust = null;
      this.nearbyAction = null;
      this.feedbackTimer = 0;

      // Scratch vectors
      this._vLocal = new THREE.Vector3();
      this._vCamTarget = new THREE.Vector3();
      this._vLookTarget = new THREE.Vector3();

      this.buildCityWorld();
      this.bindControls();
    }

    trackGeom(g) { this.disposables.geoms.push(g); return g; }
    trackMat(m) { this.disposables.mats.push(m); return m; }
    trackTex(t) { this.disposables.texs.push(t); return t; }

    addBoxCollider(minX, maxX, minZ, maxZ, active = true, blockCam = false) {
      const c = { type: 'box', minX, maxX, minZ, maxZ, active };
      this.colliders.push(c);
      if (blockCam) this.camBlockers.push(c);
      return c;
    }

    addCircleCollider(x, z, r, active = true) {
      const c = { type: 'circle', x, z, r, active };
      this.colliders.push(c);
      return c;
    }

    // ------------------------------------------------------------------------
    // 1. PROCEDURAL PBR TEXTURES (Limestone, Carved Granite, Plaza, Wood, Dials)
    // ------------------------------------------------------------------------
    createProceduralTextures() {
      const sz = 512;

      // A. Weathered Submerged Limestone Ashlar + Chiseled BumpMap
      const colC = document.createElement('canvas');
      const bmpC = document.createElement('canvas');
      colC.width = bmpC.width = sz;
      colC.height = bmpC.height = sz;
      const cCtx = colC.getContext('2d');
      const bCtx = bmpC.getContext('2d');

      cCtx.fillStyle = '#334656';
      cCtx.fillRect(0, 0, sz, sz);
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, sz, sz);

      const rows = 8, rowH = sz / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH, off = (r % 2) * 64;
        for (let col = 0; col < 5; col++) {
          const x = col * 128 + off - 64;
          const s = ((r * 19 + col * 37) % 22) - 11;
          cCtx.fillStyle = `rgb(${50 + s}, ${68 + s}, ${82 + s})`;
          cCtx.fillRect(x + 2, y + 2, 124, rowH - 4);
          const bv = 152 + s * 2;
          bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bCtx.fillRect(x + 3, y + 3, 122, rowH - 6);
        }
        cCtx.fillStyle = '#19232c'; cCtx.fillRect(0, y, sz, 3);
        bCtx.fillStyle = '#222222'; bCtx.fillRect(0, y, sz, 4);
      }
      for (let i = 0; i < 1100; i++) {
        const px = (i * 197) % sz, py = (i * 313) % sz, rad = 1 + (i % 5);
        cCtx.fillStyle = i % 6 === 0 ? 'rgba(22, 68, 62, 0.28)' : 'rgba(18, 28, 36, 0.22)';
        cCtx.beginPath(); cCtx.arc(px, py, rad * 1.4, 0, Math.PI * 2); cCtx.fill();
        bCtx.fillStyle = i % 2 === 0 ? 'rgba(38,38,38,0.25)' : 'rgba(210,210,210,0.14)';
        bCtx.fillRect(px, py, rad, rad);
      }
      const stoneMap = this.trackTex(new THREE.CanvasTexture(colC));
      stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping; stoneMap.repeat.set(2, 2); stoneMap.encoding = THREE.sRGBEncoding;
      const stoneBump = this.trackTex(new THREE.CanvasTexture(bmpC));
      stoneBump.wrapS = stoneBump.wrapT = THREE.RepeatWrapping; stoneBump.repeat.set(2, 2);

      // B. Sculpted Basalt/Marble Texture for Guardian Colossus & Plinths (vertical erosion, NO brick stripes)
      const gC = document.createElement('canvas');
      gC.width = gC.height = 256;
      const gCtx = gC.getContext('2d');
      gCtx.fillStyle = '#364b5c';
      gCtx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 4) {
        const v = ((x * 29) % 18) - 9;
        gCtx.fillStyle = `rgb(${50 + v}, ${70 + v}, ${86 + v})`;
        gCtx.fillRect(x, 0, 4, 256);
      }
      for (let i = 0; i < 900; i++) {
        const px = (i * 149) % 256, py = (i * 223) % 256;
        gCtx.fillStyle = i % 5 === 0 ? 'rgba(26, 74, 68, 0.22)' : 'rgba(16, 26, 34, 0.18)';
        gCtx.beginPath(); gCtx.arc(px, py, 2 + (i % 4), 0, Math.PI * 2); gCtx.fill();
      }
      const sculptMap = this.trackTex(new THREE.CanvasTexture(gC));
      sculptMap.wrapS = sculptMap.wrapT = THREE.RepeatWrapping;
      sculptMap.encoding = THREE.sRGBEncoding;

      // C. Opus Sectile Wet Slate Plaza Pavement
      const pC = document.createElement('canvas');
      pC.width = pC.height = sz;
      const pCtx = pC.getContext('2d');
      pCtx.fillStyle = '#1a2d3d';
      pCtx.fillRect(0, 0, sz, sz);
      for (let ty = 0; ty < 8; ty++) {
        for (let tx = 0; tx < 8; tx++) {
          const jit = ((tx * 31 + ty * 53) % 16) - 8;
          pCtx.fillStyle = `rgb(${24 + jit}, ${43 + jit}, ${59 + jit})`;
          pCtx.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
        }
      }
      for (let i = 0; i < 1500; i++) {
        pCtx.fillStyle = i % 5 === 0 ? 'rgba(24, 66, 72, 0.20)' : 'rgba(72, 102, 122, 0.10)';
        pCtx.fillRect((i * 151) % sz, (i * 271) % sz, 2 + (i % 4), 2 + (i % 3));
      }
      pCtx.strokeStyle = 'rgba(162, 128, 68, 0.16)';
      pCtx.lineWidth = 2;
      pCtx.beginPath(); pCtx.arc(256, 256, 180, 0, Math.PI * 2); pCtx.stroke();
      const plazaMap = this.trackTex(new THREE.CanvasTexture(pC));
      plazaMap.wrapS = plazaMap.wrapT = THREE.RepeatWrapping; plazaMap.repeat.set(6, 6); plazaMap.encoding = THREE.sRGBEncoding;

      // D. Meandering Brain Coral & Sand Bump
      const brC = document.createElement('canvas');
      brC.width = brC.height = 256;
      const brCtx = brC.getContext('2d');
      brCtx.fillStyle = '#707070';
      brCtx.fillRect(0, 0, 256, 256);
      brCtx.strokeStyle = '#c8c8c8'; brCtx.lineWidth = 4; brCtx.lineCap = 'round';
      for (let r = 0; r < 14; r++) {
        brCtx.beginPath();
        for (let x = 0; x <= 256; x += 12) {
          const y = r * 19 + Math.sin(x * 0.08 + r) * 5.5;
          if (x === 0) brCtx.moveTo(x, y); else brCtx.lineTo(x, y);
        }
        brCtx.stroke();
      }
      const coralBump = this.trackTex(new THREE.CanvasTexture(brC));
      coralBump.wrapS = coralBump.wrapT = THREE.RepeatWrapping;

      // E. Dark Aged Mahogany Timber Grain
      const wC = document.createElement('canvas');
      wC.width = wC.height = 256;
      const wCtx = wC.getContext('2d');
      wCtx.fillStyle = '#3b2416'; wCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 2) {
        wCtx.fillStyle = y % 32 < 2 ? '#1a0e07' : (y % 6 === 0 ? 'rgba(20,10,4,0.42)' : 'rgba(92,58,34,0.24)');
        wCtx.fillRect(0, y, 256, 2);
      }
      const woodMap = this.trackTex(new THREE.CanvasTexture(wC));
      woodMap.encoding = THREE.sRGBEncoding;

      // F. Engraved Stone Symbol Dial Map (4 Quadrants: Moon, Solar Eye, Tidal Wave, Trident)
      const dC = document.createElement('canvas');
      dC.width = 512; dC.height = 128;
      const dCtx = dC.getContext('2d');
      dCtx.fillStyle = '#364758'; dCtx.fillRect(0, 0, 512, 128);
      for (let q = 0; q < 4; q++) {
        const cx = q * 128 + 64;
        dCtx.strokeStyle = '#1e2833'; dCtx.lineWidth = 4; dCtx.strokeRect(q * 128 + 4, 8, 120, 112);
        dCtx.strokeStyle = '#d9b466'; dCtx.fillStyle = '#d9b466'; dCtx.lineWidth = 4;
        if (q === 0) {
          dCtx.beginPath(); dCtx.arc(cx - 4, 64, 24, 0.35, Math.PI * 1.65); dCtx.stroke();
          dCtx.beginPath(); dCtx.arc(cx + 8, 64, 19, 0.45, Math.PI * 1.55); dCtx.stroke();
        } else if (q === 1) {
          dCtx.beginPath(); dCtx.arc(cx, 64, 16, 0, Math.PI * 2); dCtx.stroke();
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            dCtx.beginPath();
            dCtx.moveTo(cx + Math.cos(ang) * 20, 64 + Math.sin(ang) * 20);
            dCtx.lineTo(cx + Math.cos(ang) * 30, 64 + Math.sin(ang) * 30);
            dCtx.stroke();
          }
        } else if (q === 2) {
          for (const oy of [-12, 4, 20]) {
            dCtx.beginPath();
            for (let sx = -26; sx <= 26; sx += 4) {
              const wy = 64 + oy + Math.sin(sx * 0.22) * 6;
              if (sx === -26) dCtx.moveTo(cx + sx, wy); else dCtx.lineTo(cx + sx, wy);
            }
            dCtx.stroke();
          }
        } else {
          dCtx.beginPath(); dCtx.moveTo(cx, 34); dCtx.lineTo(cx, 96); dCtx.stroke();
          dCtx.beginPath(); dCtx.moveTo(cx - 18, 42); dCtx.lineTo(cx - 18, 66); dCtx.lineTo(cx + 18, 66); dCtx.lineTo(cx + 18, 42); dCtx.stroke();
        }
      }
      const dialMap = this.trackTex(new THREE.CanvasTexture(dC));
      dialMap.encoding = THREE.sRGBEncoding;

      return { stoneMap, stoneBump, sculptMap, plazaMap, coralBump, woodMap, dialMap };
    }

    // ------------------------------------------------------------------------
    // 2. MASTER CONNECTED CITY BUILDER
    // ------------------------------------------------------------------------
    buildCityWorld() {
      const tex = this.createProceduralTextures();

      // Low envMapIntensity (0.28) keeps deep ocean stone grounded rather than washed out!
      const mats = {
        stone: this.trackMat(new THREE.MeshStandardMaterial({
          map: tex.stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.22, roughness: 0.88, metalness: 0.06, envMapIntensity: 0.28
        })),
        stoneDark: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x263544, map: tex.stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.25, roughness: 0.92, metalness: 0.08, envMapIntensity: 0.24
        })),
        sculptStone: this.trackMat(new THREE.MeshStandardMaterial({
          map: tex.sculptMap, bumpMap: tex.coralBump, bumpScale: 0.08, roughness: 0.86, metalness: 0.06, envMapIntensity: 0.24
        })),
        plaza: this.trackMat(new THREE.MeshStandardMaterial({
          map: tex.plazaMap, bumpMap: tex.stoneBump, bumpScale: 0.10, roughness: 0.82, metalness: 0.12, envMapIntensity: 0.30
        })),
        sand: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x112734, bumpMap: tex.coralBump, bumpScale: 0.05, roughness: 0.95, metalness: 0.02, envMapIntensity: 0.18
        })),
        bronze: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x9b793e, roughness: 0.36, metalness: 0.78, envMapIntensity: 0.65
        })),
        iron: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x24303c, roughness: 0.45, metalness: 0.82, envMapIntensity: 0.50
        })),
        wood: this.trackMat(new THREE.MeshStandardMaterial({
          map: tex.woodMap, roughness: 0.76, metalness: 0.06, envMapIntensity: 0.25
        })),
        gold: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0xe6b655, roughness: 0.26, metalness: 0.85, emissive: 0x5c3a08, emissiveIntensity: 0.18, envMapIntensity: 0.75
        })),
        glass: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x7bcce6, transparent: true, opacity: 0.24, roughness: 0.12, metalness: 0.24, side: THREE.DoubleSide, depthWrite: false
        })),
        amberGlow: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.85, roughness: 0.28
        })),
        cyanDim: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x2a526e, emissive: 0x0c4a6e, emissiveIntensity: 0.18, roughness: 0.55, envMapIntensity: 0.22
        })),
        kelp: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x125444, emissive: 0x04261f, emissiveIntensity: 0.12, roughness: 0.68, side: THREE.DoubleSide, envMapIntensity: 0.20
        })),
        coralBump: tex.coralBump,
        dialMap: tex.dialMap
      };
      this.mats = mats;

      // Single restrained directional overhead ocean key (reuses milkyway.js scene lights -> NO double overexposure!)
      const rimKey = new THREE.DirectionalLight(0x7fd4ed, 0.34);
      rimKey.position.set(24, 68, -22);
      this.cityGroup.add(rimKey);

      this.buildTerrainPathsAndRuins(mats);
      this.buildRailwayStationArchitecture(mats);
      this.buildAncientGate(mats);            // Location 1
      this.buildGuardianStatue(mats);         // Location 2
      this.buildLostLibrary(mats);            // Location 3
      this.buildCoralGarden(mats);            // Location 4
      this.buildForgottenTreasure(mats);      // Location 5
      this.buildBellTower(mats);              // Location 6
      this.buildSymbolPuzzle(mats);           // Final Activity
      this.buildExplorerCharacter(mats);
      this.buildAmbientOceanLife(mats);
    }

    // ------------------------------------------------------------------------
    // 3. CONNECTED PATHWAYS, BRIDGES, VOLUMETRIC LIGHT RAYS & DISTANT RUINS
    // ------------------------------------------------------------------------
    buildTerrainPathsAndRuins(mats) {
      // Main Sunken City Limestone Forum (x: 21..115, z: -42..+42, y = -1.20)
      const plaza = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(95.0, 1.4, 84.0)), mats.plaza);
      plaza.position.set(68.0, -1.90, 0);
      this.cityGroup.add(plaza);

      // Connected Seabed Silt Shelf outside Plaza (kept strictly east of tunnel x >= 20)
      const shelf = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(146, 168, 20, 20)), mats.sand);
      shelf.rotation.x = -Math.PI * 0.5;
      shelf.position.set(93, -2.05, 0);
      const posAttr = shelf.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const lx = posAttr.getX(i), lz = posAttr.getY(i);
        const wx = lx + 93;
        const inside = wx >= 21 && wx <= 115 && Math.abs(lz) <= 42;
        if (!inside) posAttr.setZ(i, Math.sin(wx * 0.10) * 1.15 + Math.cos(lz * 0.10) * 0.95);
      }
      shelf.geometry.computeVertexNormals();
      this.cityGroup.add(shelf);

      // Raised Stone Causeway Curb Edging connecting Gate -> Forum -> Guardian / Library / Coral / Bell Tower
      const walkwaySegments = [
        [36.5, -6.3, 18.0, 4.4, -0.58],  // Diagonal causeway from Gate (28,-12.6) -> Forum (46, 0)
        [64.0, -14.0, 4.6, 18.0, 0.0],   // North promenade toward Guardian & Library
        [64.0,  14.0, 4.6, 18.0, 0.0],   // South promenade toward Coral & Treasure
        [83.5,   0.0, 29.0, 5.2, 0.0]    // East Grand Avenue toward Bell Tower
      ];
      for (const [wx, wz, wl, ww, rotY] of walkwaySegments) {
        const curb = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(wl, 0.14, ww)), mats.stone);
        curb.position.set(wx, -1.16, wz);
        curb.rotation.y = rotY;
        this.cityGroup.add(curb);
      }

      // Stepped Stone Bridge spanning sunken channel into Coral Garden (x=47, z=+14)
      const bridgeDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(5.2, 0.36, 9.0)), mats.stone);
      bridgeDeck.position.set(47.0, -0.96, 13.5);
      const brRailL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 0.72, 9.0)), mats.stoneDark);
      brRailL.position.set(44.6, -0.45, 13.5);
      const brRailR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 0.72, 9.0)), mats.stoneDark);
      brRailR.position.set(49.4, -0.45, 13.5);
      this.cityGroup.add(bridgeDeck, brRailL, brRailR);

      // City Boundaries Colliders
      this.addBoxCollider(-4.0, 2.2, -32.0, 6.0);    // Train / rail curb
      this.addBoxCollider(1.5, 22.0, -31.5, -28.0);  // Platform North
      this.addBoxCollider(1.5, 22.0, 2.2, 6.0);      // Platform South
      this.addBoxCollider(20.0, 115.0, -42.5, -40.2); // North rim
      this.addBoxCollider(20.0, 115.0, 40.2, 42.5);   // South rim
      this.addBoxCollider(112.5, 116.5, -42.0, 42.0); // East rim behind Bell Tower
      this.addBoxCollider(20.0, 22.6, -42.0, -21.0);  // West-North cliff
      this.addBoxCollider(20.0, 22.6, -3.5, 42.0);    // West-South cliff

      // Weathered Colonnade Pillars (InstancedMesh)
      const colCoords = [
        [33, -34], [33, -23], [33, -2], [33, 10], [33, 22], [33, 34],
        [44, -37], [62, -37], [73, -37],
        [44, 37],  [64, 37],  [75, 37],
        [97, -14], [97, 14]
      ];
      const shaftG = this.trackGeom(new THREE.CylinderGeometry(0.82, 1.02, 9.6, 14));
      const plinthG = this.trackGeom(new THREE.BoxGeometry(2.5, 0.9, 2.5));
      const capG = this.trackGeom(new THREE.CylinderGeometry(1.35, 0.88, 0.85, 14));
      const shaftInst = new THREE.InstancedMesh(shaftG, mats.stone, colCoords.length);
      const plInst = new THREE.InstancedMesh(plinthG, mats.stoneDark, colCoords.length);
      const capInst = new THREE.InstancedMesh(capG, mats.stoneDark, colCoords.length);
      const d = new THREE.Object3D();

      for (let i = 0; i < colCoords.length; i++) {
        const [cx, cz] = colCoords[i];
        const broken = (i % 5 === 2) ? 0.58 : (i % 7 === 4 ? 0.76 : 1.0);
        d.position.set(cx, -0.75, cz); d.scale.set(1, 1, 1); d.updateMatrix(); plInst.setMatrixAt(i, d.matrix);
        d.position.set(cx, -0.3 + (9.6 * broken) * 0.5, cz); d.scale.set(1, broken, 1); d.updateMatrix(); shaftInst.setMatrixAt(i, d.matrix);
        d.position.set(cx, -0.3 + 9.6 * broken + 0.4, cz); d.scale.set(1, broken >= 0.99 ? 1 : 0, 1); d.updateMatrix(); capInst.setMatrixAt(i, d.matrix);
        this.addCircleCollider(cx, cz, 1.25);
      }
      shaftInst.instanceMatrix.needsUpdate = plInst.instanceMatrix.needsUpdate = capInst.instanceMatrix.needsUpdate = true;
      this.cityGroup.add(plInst, shaftInst, capInst);

      // Distant Sunken Viaduct Ruins & Aqueduct Silhouettes receding into deep fog
      const distPierG = this.trackGeom(new THREE.BoxGeometry(3.8, 28, 3.8));
      const distArchG = this.trackGeom(new THREE.BoxGeometry(3.5, 3.4, 24));
      for (let i = 0; i < 8; i++) {
        const dx = 126 + (i % 3) * 18;
        const dz = -76 + i * 22;
        const pier = new THREE.Mesh(distPierG, mats.stoneDark);
        pier.position.set(dx, 10, dz);
        this.cityGroup.add(pier);
        if (i < 7 && i % 2 === 0) {
          const arch = new THREE.Mesh(distArchG, mats.stoneDark);
          arch.position.set(dx, 22.0, dz + 11);
          this.cityGroup.add(arch);
        }
      }

      // Volumetric Underwater Light Shafts filtering gently down from ocean surface
      const rayMat = this.trackMat(new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x6ec6e6) } },
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          varying vec2 vUv; uniform float uTime; uniform vec3 uColor;
          void main() {
            float edge = sin(vUv.x * 3.14159);
            float vFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.60, 1.0, vUv.y));
            float shimmer = 0.70 + 0.30 * sin(uTime * 0.65 + vUv.x * 5.0);
            gl_FragColor = vec4(uColor, edge * edge * vFade * shimmer * 0.10);
          }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      }));
      this.rayMat = rayMat;
      const rayG = this.trackGeom(new THREE.PlaneGeometry(14, 52));
      for (const [rx, rz, ryRot] of [[46, -8, 0.35], [64, 6, -0.45], [84, -10, 0.2], [48, 28, 0.65], [104, 2, -0.2]]) {
        const ray = new THREE.Mesh(rayG, rayMat);
        ray.position.set(rx, 21, rz);
        ray.rotation.set(0.18, ryRot, 0.22);
        this.cityGroup.add(ray);
        this.sunRays.push(ray);
      }

      // Grand Avenue Brazier Pillars (ignite warmly on Bell Toll or City Awakening)
      const brBaseG = this.trackGeom(new THREE.CylinderGeometry(0.32, 0.48, 2.5, 10));
      const brBowlG = this.trackGeom(new THREE.CylinderGeometry(0.55, 0.25, 0.38, 12));
      const brOrbG = this.trackGeom(new THREE.SphereGeometry(0.28, 10, 8));
      for (const bx of [37, 50, 78, 91]) {
        for (const bz of [-6.0, 6.0]) {
          const st = new THREE.Mesh(brBaseG, mats.stoneDark); st.position.set(bx, 0.05, bz);
          const bowl = new THREE.Mesh(brBowlG, mats.bronze); bowl.position.set(bx, 1.42, bz);
          const flameMat = this.trackMat(mats.cyanDim.clone());
          const orb = new THREE.Mesh(brOrbG, flameMat); orb.position.set(bx, 1.72, bz);
          this.cityGroup.add(st, bowl, orb);
          this.avenueBraziers.push(flameMat);
        }
      }
    }

    // ------------------------------------------------------------------------
    // 4. STATION PLATFORM, VAULTED GLASS CANOPY & GRAND STAIRWAY
    // ------------------------------------------------------------------------
    buildRailwayStationArchitecture(mats) {
      const plat = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(14.5, 2.2, 32.0)), mats.stoneDark);
      plat.position.set(9.25, -0.38, -13.0);
      const deckTop = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(14.2, 0.14, 31.6)), mats.plaza);
      deckTop.position.set(9.25, 0.68, -13.0);
      const brassCurb = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.36, 0.16, 31.8)), mats.bronze);
      brassCurb.position.set(2.15, 0.72, -13.0);
      this.cityGroup.add(plat, deckTop, brassCurb);

      // Vaulted Tempered-Glass & Riveted Bronze Station Canopy overhead rooted in stone piers
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.4, 0.8, 0),
        new THREE.Vector3(4.5, 6.2, 0),
        new THREE.Vector3(9.5, 8.1, 0),
        new THREE.Vector3(14.5, 6.2, 0),
        new THREE.Vector3(16.0, 0.8, 0)
      ]);
      const archG = this.trackGeom(new THREE.TubeGeometry(archCurve, 22, 0.22, 8, false));
      const ribFootG = this.trackGeom(new THREE.BoxGeometry(0.85, 0.65, 0.85));
      for (const az of [-27, -20, -6, 1]) {
        const rib = new THREE.Mesh(archG, mats.bronze); rib.position.z = az;
        const fL = new THREE.Mesh(ribFootG, mats.stone); fL.position.set(2.4, 0.95, az);
        const fR = new THREE.Mesh(ribFootG, mats.stone); fR.position.set(16.0, 0.95, az);
        this.cityGroup.add(rib, fL, fR);
      }
      const glassRoofG = this.trackGeom(new THREE.CylinderGeometry(6.8, 6.8, 12.0, 14, 1, true, -0.8, 1.6));
      glassRoofG.rotateX(Math.PI * 0.5);
      for (const gz of [-23.0, -3.0]) {
        const gRoof = new THREE.Mesh(glassRoofG, mats.glass);
        gRoof.position.set(9.2, 2.2, gz);
        this.cityGroup.add(gRoof);
      }

      // Carved Stone Waiting Benches & Warm Bronze Platform Lanterns
      const benchSeatG = this.trackGeom(new THREE.BoxGeometry(1.1, 0.18, 3.2));
      const benchLegG = this.trackGeom(new THREE.BoxGeometry(0.9, 0.45, 0.35));
      for (const bz of [-22.5, -3.5]) {
        const seat = new THREE.Mesh(benchSeatG, mats.stone); seat.position.set(11.8, 1.22, bz);
        const l1 = new THREE.Mesh(benchLegG, mats.stoneDark); l1.position.set(11.8, 0.94, bz - 1.2);
        const l2 = new THREE.Mesh(benchLegG, mats.stoneDark); l2.position.set(11.8, 0.94, bz + 1.2);
        this.cityGroup.add(seat, l1, l2);
        this.addBoxCollider(11.0, 12.6, bz - 1.7, bz + 1.7);
      }

      const postG = this.trackGeom(new THREE.CylinderGeometry(0.08, 0.14, 3.1, 10));
      const cageG = this.trackGeom(new THREE.CylinderGeometry(0.24, 0.18, 0.46, 6));
      for (const lz of [-25.5, -18.5, -7.2, 0.2]) {
        const p = new THREE.Mesh(postG, mats.bronze); p.position.set(5.2, 2.2, lz);
        const c = new THREE.Mesh(cageG, mats.amberGlow); c.position.set(5.2, 3.9, lz);
        this.cityGroup.add(p, c);
      }
      const platLight = new THREE.PointLight(0xfbbf24, 1.3, 24, 1.5);
      platLight.position.set(8.5, 5.2, -13.0);
      this.cityGroup.add(platLight);

      const paraG = this.trackGeom(new THREE.BoxGeometry(0.65, 1.2, 10.6));
      const paraN = new THREE.Mesh(paraG, mats.stone); paraN.position.set(16.1, 1.32, -23.0);
      const paraS = new THREE.Mesh(paraG, mats.stone); paraS.position.set(16.1, 1.32, -2.2);
      this.cityGroup.add(paraN, paraS);
      this.addBoxCollider(15.5, 16.8, -29.0, -17.8, true, true);
      this.addBoxCollider(15.5, 16.8, -7.4, 3.2, true, true);

      // Stepped Grand Stone Staircase down to Gate Forecourt
      const stepG = this.trackGeom(new THREE.BoxGeometry(0.96, 0.40, 9.6));
      for (let s = 0; s < 6; s++) {
        const st = new THREE.Mesh(stepG, mats.stone);
        st.position.set(16.8 + s * 0.88, 0.56 - s * 0.32, -12.6);
        this.cityGroup.add(st);
      }
      const strG = this.trackGeom(new THREE.BoxGeometry(5.8, 1.6, 0.7));
      const strN = new THREE.Mesh(strG, mats.stoneDark); strN.position.set(19.0, 0.25, -17.7); strN.rotation.z = -0.34;
      const strS = new THREE.Mesh(strG, mats.stoneDark); strS.position.set(19.0, 0.25, -7.5); strS.rotation.z = -0.34;
      this.cityGroup.add(strN, strS);
    }

    // ------------------------------------------------------------------------
    // 5. LOCATION 1: THE ANCIENT GATE + TWO MECHANICAL CAPSTAN WHEELS (x = 27.5, z = -12.6)
    // ------------------------------------------------------------------------
    buildAncientGate(mats) {
      this.addBoxCollider(21.0, 28.5, -22.8, -21.2, true, true);
      this.addBoxCollider(21.0, 28.5, -3.8, -2.2, true, true);

      const pylonG = this.trackGeom(new THREE.BoxGeometry(3.8, 12.4, 4.4));
      const wallwingG = this.trackGeom(new THREE.BoxGeometry(3.4, 10.6, 5.2));
      for (const zSign of [-1, 1]) {
        const pz = -12.6 + zSign * 6.6;
        const pylon = new THREE.Mesh(pylonG, mats.stoneDark); pylon.position.set(27.5, 5.0, pz);
        const cap = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.4, 0.85, 5.0)), mats.stone); cap.position.set(27.5, 11.4, pz);
        const wing = new THREE.Mesh(wallwingG, mats.stone); wing.position.set(27.5, 4.0, -12.6 + zSign * 10.2);
        this.cityGroup.add(pylon, cap, wing);
        this.addBoxCollider(25.3, 29.6, pz - 2.3, pz + 2.3, true, true);
      }
      this.addBoxCollider(26.4, 28.8, -40.5, -18.0, true, true);
      this.addBoxCollider(26.4, 28.8, -7.2, 40.5, true, true);

      const lintel = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.2, 2.8, 18.8)), mats.stoneDark);
      lintel.position.set(27.5, 10.4, -12.6);
      const cornice = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.6, 0.55, 19.6)), mats.bronze);
      cornice.position.set(27.5, 8.95, -12.6);
      this.cityGroup.add(lintel, cornice);

      // Heavy Mechanical Carved Stone Gate Leaves
      const doorLeafG = this.trackGeom(new THREE.BoxGeometry(1.3, 9.2, 4.6));
      const braceG = this.trackGeom(new THREE.BoxGeometry(1.48, 0.35, 4.5));
      const dl = new THREE.Mesh(doorLeafG, mats.stone); dl.position.set(27.5, 3.4, -14.95);
      const brL1 = new THREE.Mesh(braceG, mats.bronze); brL1.position.y = 1.2; dl.add(brL1);
      const brL2 = new THREE.Mesh(braceG, mats.bronze); brL2.position.y = -1.6; dl.add(brL2);

      const dr = new THREE.Mesh(doorLeafG, mats.stone); dr.position.set(27.5, 3.4, -10.25);
      const brR1 = new THREE.Mesh(braceG, mats.bronze); brR1.position.y = 1.2; dr.add(brR1);
      const brR2 = new THREE.Mesh(braceG, mats.bronze); brR2.position.y = -1.6; dr.add(brR2);

      this.cityGroup.add(dl, dr);
      this.gateState.doorLeft = dl; this.gateState.doorRight = dr;
      this.gateState.collider = this.addBoxCollider(26.5, 28.6, -17.6, -7.6, true, true);

      // Interlocking Bronze Counterweight Gears on Gate Lintel
      const gearG = this.trackGeom(new THREE.CylinderGeometry(1.15, 1.15, 0.32, 14));
      for (const gz of [-15.8, -9.4]) {
        const gear = new THREE.Mesh(gearG, mats.bronze);
        gear.rotation.z = Math.PI * 0.5; gear.position.set(25.6, 8.2, gz);
        this.cityGroup.add(gear);
        this.gateState.gears.push(gear);
      }

      // Twin Mechanical Capstan Wheels (North & South of Forecourt)
      const wheelRimG = this.trackGeom(new THREE.TorusGeometry(0.68, 0.09, 10, 24));
      const wheelHubG = this.trackGeom(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 12));
      const spokeG = this.trackGeom(new THREE.CylinderGeometry(0.045, 0.045, 1.32, 8));
      const pedG = this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.35, 10));

      for (let i = 0; i < 2; i++) {
        const wx = 24.2, wz = i === 0 ? -17.6 : -7.6;
        const ped = new THREE.Mesh(pedG, mats.stoneDark); ped.position.set(wx, -0.52, wz);
        const wGrp = new THREE.Group(); wGrp.position.set(wx, 0.32, wz); wGrp.rotation.y = Math.PI * 0.5;
        const rim = new THREE.Mesh(wheelRimG, mats.bronze);
        const hub = new THREE.Mesh(wheelHubG, mats.stone); hub.rotation.x = Math.PI * 0.5;
        wGrp.add(rim, hub);
        for (let s = 0; s < 3; s++) {
          const sp = new THREE.Mesh(spokeG, mats.bronze); sp.rotation.z = (s / 3) * Math.PI; wGrp.add(sp);
        }
        this.cityGroup.add(ped, wGrp);
        this.addCircleCollider(wx, wz, 0.82);
        this.gateState.wheelMeshes.push(wGrp);
      }
    }

    // ------------------------------------------------------------------------
    // 6. LOCATION 2: THE GUARDIAN STATUE (Sculpted Colossus, Handprint & Memory)
    // ------------------------------------------------------------------------
    buildGuardianStatue(mats) {
      const gx = 47, gz = -30;
      const grp = new THREE.Group();
      grp.position.set(gx, -1.20, gz);

      // Multi-tiered Weathered Basalt Podium
      const step1 = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(8.8, 0.85, 8.8)), mats.stoneDark);
      step1.position.y = 0.42;
      const step2 = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(6.8, 1.15, 6.8)), mats.stone);
      step2.position.y = 1.40;
      grp.add(step1, step2);

      // Draped Lower Mantle & Fluted Columnar Robes (sculptStone with vertical stone striations)
      const robePts = [
        new THREE.Vector2(2.25, 0), new THREE.Vector2(2.05, 1.4),
        new THREE.Vector2(1.78, 2.8), new THREE.Vector2(1.52, 3.9),
        new THREE.Vector2(1.66, 4.4)
      ];
      const robe = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(robePts, 18)), mats.sculptStone);
      robe.position.y = 1.95;
      grp.add(robe);

      // Broad Sculpted Armored Chest Cuirass, Bronze Sash & Carved Chest Emblem
      const torso = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(1.62, 1.36, 2.55, 16)), mats.stoneDark);
      torso.scale.set(1.24, 1, 0.84); torso.position.y = 6.95;
      const chestSigil = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.46, 0.08, 8, 20)), mats.bronze);
      chestSigil.position.set(0, 7.2, 1.36);
      const sash = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.48, 0.16, 8, 22)), mats.bronze);
      sash.rotation.x = Math.PI * 0.42; sash.rotation.y = 0.32; sash.position.y = 6.75;
      grp.add(torso, chestSigil, sash);

      // Draped Cloak Shoulder Pauldrons & Articulated Sculpted Arms
      for (const side of [-1, 1]) {
        const paul = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.90, 14, 12)), mats.stoneDark);
        paul.scale.set(1.12, 0.78, 1.0); paul.position.set(side * 2.02, 7.9, 0);
        const arm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.46, 0.38, 2.6, 12)), mats.sculptStone);
        arm.position.set(side * 2.15, 6.45, side > 0 ? 0.55 : 0.25);
        arm.rotation.x = side > 0 ? -0.55 : -0.2;
        arm.rotation.z = side * 0.16;
        const bracer = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.44, 0.40, 0.52, 12)), mats.bronze);
        bracer.position.set(side * 2.24, 5.42, side > 0 ? 1.15 : 0.45);
        bracer.rotation.x = side > 0 ? -0.55 : -0.2;
        grp.add(paul, arm, bracer);
      }

      // Sculpted Classical Bearded Head, Brow, Cheekbones & Bronze Circlet Crown
      const head = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.84, 16, 14)), mats.sculptStone);
      head.scale.set(0.86, 1.15, 0.96); head.position.set(0, 9.18, 0.12);
      const brow = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.95, 0.18, 0.32)), mats.stoneDark);
      brow.position.set(0, 9.42, 0.76);
      const beard = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.48, 0.95, 8)), mats.stoneDark);
      beard.rotation.x = Math.PI; beard.position.set(0, 8.42, 0.58);
      const crown = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.76, 0.11, 8, 20)), mats.bronze);
      crown.rotation.x = Math.PI * 0.5; crown.position.set(0, 9.85, 0.12);
      const nose = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.14, 0.36, 0.22)), mats.sculptStone);
      nose.position.set(0, 9.18, 0.92);
      grp.add(head, brow, beard, crown, nose);

      // Subtle Recessed Guardian Eye Slits (amber glow on awakening)
      const eyeG = this.trackGeom(new THREE.BoxGeometry(0.22, 0.10, 0.10));
      for (const ex of [-0.26, 0.26]) {
        const eMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x0f172a, emissive: 0xf59e0b, emissiveIntensity: 0.0, roughness: 0.30
        }));
        const eye = new THREE.Mesh(eyeG, eMat);
        eye.position.set(ex, 9.30, 0.86);
        grp.add(eye);
        this.guardianState.eyes.push(eMat);
      }
      const eyeLight = new THREE.PointLight(0xfbbf24, 0.0, 22, 1.5);
      eyeLight.position.set(0, 9.2, 2.4);
      grp.add(eyeLight);
      this.guardianState.eyeLight = eyeLight;

      // Encrusted Natural Coral & Moss Shelves on Pedestal
      const ledgeCoralG = this.trackGeom(new THREE.CylinderGeometry(0.68, 0.22, 0.14, 10));
      const lcMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1a7f74, roughness: 0.72 }));
      const lc1 = new THREE.Mesh(ledgeCoralG, lcMat); lc1.position.set(-1.95, 8.65, -0.2);
      const lc2 = new THREE.Mesh(ledgeCoralG, lcMat); lc2.position.set(2.8, 1.9, 1.2);
      grp.add(lc1, lc2);

      // Foreground Carved Handprint Seal Altar (x=47, z=-22.5)
      const altar = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.95, 1.25, 1.35, 10)), mats.stoneDark);
      altar.position.set(0, 0.68, 7.5);
      const tablet = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.1, 0.16, 1.1)), mats.stone);
      tablet.rotation.x = 0.28; tablet.position.set(0, 1.38, 7.65);

      const palmMat = this.trackMat(mats.cyanDim.clone());
      const palm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.20, 0.22, 0.06, 12)), palmMat);
      palm.position.set(0, 0.10, 0.08);
      tablet.add(palm);
      for (let f = 0; f < 5; f++) {
        const ang = (f - 2) * 0.22;
        const fMesh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8)), palmMat);
        fMesh.rotation.x = Math.PI * 0.5; fMesh.rotation.z = ang;
        fMesh.position.set(Math.sin(ang) * 0.22, 0.10, -0.14 - (f === 0 ? -0.08 : 0.02));
        tablet.add(fMesh);
      }
      grp.add(altar, tablet);

      // Sculptural Visual Memory Hologram (celestial rings + cosmic miniature spire)
      const holo = new THREE.Group();
      holo.position.set(0, 3.3, 7.5);
      holo.visible = false;
      const holoMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.72 }));
      const hRing1 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.35, 0.05, 8, 32)), holoMat);
      const hRing2 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.95, 0.04, 8, 28)), holoMat);
      hRing2.rotation.y = Math.PI * 0.5;
      const hCore = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.45, 0)), holoMat);
      holo.add(hRing1, hRing2, hCore);
      grp.add(holo);
      this.guardianState.holoGroup = holo;
      this.guardianState.palmMat = palmMat;

      this.cityGroup.add(grp);
      this.addBoxCollider(gx - 4.4, gx + 4.4, gz - 4.4, gz + 4.4, true, true);
      this.addCircleCollider(gx, gz + 7.5, 1.35);
    }

    // ------------------------------------------------------------------------
    // 7. LOCATION 3: THE LOST LIBRARY (Stone Shelves, Codices & 3 Stone Tablets)
    // ------------------------------------------------------------------------
    buildLostLibrary(mats) {
      const lx = 86, lz = -30;
      const libGrp = new THREE.Group();
      libGrp.position.set(lx, -1.20, lz);

      const dais = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(24.0, 0.48, 18.0)), mats.stoneDark);
      dais.position.y = 0.24; libGrp.add(dais);

      const backWall = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(23.2, 8.6, 1.4)), mats.stone);
      backWall.position.set(0, 4.5, -8.3);
      const sideW = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.4, 7.4, 15.0)), mats.stone);
      sideW.position.set(-11.2, 3.9, -1.2);
      const sideE = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.4, 7.4, 15.0)), mats.stone);
      sideE.position.set(11.2, 3.9, -1.2);
      const roofBeam = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(24.4, 1.1, 4.2)), mats.stoneDark);
      roofBeam.position.set(0, 8.4, -7.2);
      libGrp.add(backWall, sideW, sideE, roofBeam);

      this.addBoxCollider(lx - 12.2, lx + 12.2, lz - 9.4, lz - 7.3, true, true);
      this.addBoxCollider(lx - 12.2, lx - 10.2, lz - 8.5, lz + 6.6, true, true);
      this.addBoxCollider(lx + 10.2, lx + 12.2, lz - 8.5, lz + 6.6, true, true);

      const shelfG = this.trackGeom(new THREE.BoxGeometry(4.2, 5.2, 1.1));
      const plankG = this.trackGeom(new THREE.BoxGeometry(4.3, 0.22, 1.25));
      const bookG = this.trackGeom(new THREE.BoxGeometry(0.20, 0.62, 0.48));
      const bookMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, envMapIntensity: 0.22 }));
      const bookPalette = [new THREE.Color(0xb88658), new THREE.Color(0x8e4231), new THREE.Color(0xcba87a), new THREE.Color(0x41685a), new THREE.Color(0x70492f)];
      const bookTransforms = [];

      for (const sx of [-7.5, -2.5, 2.5, 7.5]) {
        const caseBack = new THREE.Mesh(shelfG, mats.stoneDark); caseBack.position.set(sx, 2.85, -7.1);
        libGrp.add(caseBack);
        for (const py of [1.2, 2.5, 3.8, 5.1]) {
          const plank = new THREE.Mesh(plankG, mats.stone); plank.position.set(sx, py, -6.95);
          libGrp.add(plank);
          if (py < 5.0) {
            for (let b = -6; b <= 6; b++) {
              if ((Math.abs(b) + Math.floor(sx)) % 4 === 0) continue;
              bookTransforms.push([sx + b * 0.29, py + 0.42, -6.78, ((b * 7) % 5) * 0.05]);
            }
          }
        }
      }
      const bookInst = new THREE.InstancedMesh(bookG, bookMat, bookTransforms.length);
      const bo = new THREE.Object3D();
      for (let i = 0; i < bookTransforms.length; i++) {
        const [bx, by, bz, tilt] = bookTransforms[i];
        bo.position.set(bx, by, bz); bo.rotation.set(0, 0, tilt); bo.updateMatrix();
        bookInst.setMatrixAt(i, bo.matrix);
        bookInst.setColorAt(i, bookPalette[i % bookPalette.length]);
      }
      bookInst.instanceMatrix.needsUpdate = true;
      if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
      libGrp.add(bookInst);

      const jarPts = [new THREE.Vector2(0.18, 0), new THREE.Vector2(0.38, 0.45), new THREE.Vector2(0.24, 0.9), new THREE.Vector2(0.28, 1.05)];
      const jarG = this.trackGeom(new THREE.LatheGeometry(jarPts, 12));
      for (const [jx, jz] of [[-9.6, -5.6], [9.6, -5.6], [-9.4, 3.8], [9.4, 3.8]]) {
        const jar = new THREE.Mesh(jarG, mats.wood); jar.position.set(jx, 0.48, jz);
        libGrp.add(jar);
      }
      const libLight = new THREE.PointLight(0xfbbf24, 1.2, 22, 1.5);
      libLight.position.set(0, 5.4, -2.5);
      libGrp.add(libLight);

      const tabletSpecs = [
        { id: 0, dx: -6.5, dz: 1.5, title: "Tablet I · The Starfarers' Oath", sub: "Across starlight seas they forged a bridge to memory." },
        { id: 1, dx: 0.0,  dz: -2.2, title: "Tablet II · The Sunken Sanctuary", sub: "Beneath deep waves, stone and tide became keeper of the city." },
        { id: 2, dx: 6.5,  dz: 1.5, title: "Tablet III · Riddle of the Three Seals", sub: "Seek the Moon first, the Solar Eye second, the Tidal Wave third." }
      ];
      const lectG = this.trackGeom(new THREE.CylinderGeometry(0.46, 0.62, 1.25, 8));
      const tabG = this.trackGeom(new THREE.BoxGeometry(0.95, 0.14, 0.72));

      for (const tCfg of tabletSpecs) {
        const lect = new THREE.Mesh(lectG, mats.sculptStone); lect.position.set(tCfg.dx, 0.92, tCfg.dz);
        const tabMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x54697a, roughness: 0.74, emissive: 0x0284c7, emissiveIntensity: 0.16, envMapIntensity: 0.25
        }));
        const tab = new THREE.Mesh(tabG, tabMat); tab.rotation.x = 0.48; tab.position.set(tCfg.dx, 1.62, tCfg.dz);
        libGrp.add(lect, tab);
        this.addCircleCollider(lx + tCfg.dx, lz + tCfg.dz, 0.95);
        this.libraryState.tabletMeshes.push({ ...tCfg, wx: lx + tCfg.dx, wz: lz + tCfg.dz, mesh: tab, mat: tabMat });
      }
      this.cityGroup.add(libGrp);
    }

    // ------------------------------------------------------------------------
    // 8. LOCATION 4: THE CORAL GARDEN & HIDDEN PASSAGE (x = 47, z = +28)
    // ------------------------------------------------------------------------
    buildCoralGarden(mats) {
      const cgX = 47, cgZ = 28;
      const cg = new THREE.Group();
      cg.position.set(cgX, -1.20, cgZ);

      // Multi-tiered Reef Basin Bed
      const mound = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(11.8, 14.0, 0.56, 20)), mats.sand);
      mound.position.y = 0.12; cg.add(mound);

      const brainG = this.trackGeom(new THREE.SphereGeometry(1.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58));
      const plateTierG = this.trackGeom(new THREE.CylinderGeometry(1.45, 0.35, 0.14, 12));
      const pipeG = this.trackGeom(new THREE.CylinderGeometry(0.14, 0.18, 1.5, 8));
      const coralPal = [0xd45b6d, 0x1e9e92, 0xd49635, 0x825ab8];
      const coralMatList = coralPal.map((hex) => this.trackMat(new THREE.MeshStandardMaterial({
        color: hex, bumpMap: mats.coralBump, bumpScale: 0.18, roughness: 0.65, emissive: hex, emissiveIntensity: 0.10, envMapIntensity: 0.24
      })));

      const branchA = this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, 0.9, 0.1), new THREE.Vector3(0.55, 1.7, -0.15)
      ]), 10, 0.11, 7, false));
      const branchB = this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.1, 0.7, 0), new THREE.Vector3(-0.35, 1.35, 0.28), new THREE.Vector3(-0.62, 1.85, 0.35)
      ]), 10, 0.09, 7, false));
      const fanG = this.trackGeom(new THREE.CylinderGeometry(1.4, 0.3, 0.10, 12, 1, false, -0.9, 1.8));
      fanG.rotateX(Math.PI * 0.42);

      // Rich Varied Ambient Reef Formations (Brain, Plate Coral Shelves, Organ-Pipe Tubes, Staghorns)
      const ambSpots = [[-9.5, -5.5], [-8.5, 6.2], [0.5, -9.2], [5.8, -8.5], [-4.5, 9.2], [8.0, 6.5]];
      for (let i = 0; i < ambSpots.length; i++) {
        const [ax, az] = ambSpots[i];
        const m = coralMatList[i % coralMatList.length];
        if (i % 3 === 0) {
          const br = new THREE.Mesh(brainG, m); br.position.set(ax, 0.35, az); br.scale.setScalar(0.85 + (i % 3) * 0.22); cg.add(br);
        } else if (i % 3 === 1) {
          const pl = new THREE.Mesh(plateTierG, m); pl.position.set(ax, 0.65, az);
          const pl2 = new THREE.Mesh(plateTierG, m); pl2.scale.setScalar(0.68); pl2.position.set(ax + 0.4, 1.15, az + 0.2);
          cg.add(pl, pl2);
        } else {
          for (let p = 0; p < 3; p++) {
            const tb = new THREE.Mesh(pipeG, m);
            tb.position.set(ax + (p - 1) * 0.32, 0.85 + p * 0.18, az);
            cg.add(tb);
          }
        }
        const st1 = new THREE.Mesh(branchA, coralMatList[(i + 1) % coralMatList.length]);
        st1.position.set(ax + 1.1, 0.3, az - 0.6);
        cg.add(st1);
      }

      // Three Interactive Living Coral Formations
      const coralSpots = [
        { id: 0, dx: -5.8, dz: -2.6, name: 'Crimson Sea Fan',     hex: 0xe14964 },
        { id: 1, dx:  0.0, dz:  5.8, name: 'Staghorn Crown',      hex: 0x26b5a5 },
        { id: 2, dx:  5.8, dz: -2.4, name: 'Golden Tide Anemone', hex: 0xd9922b }
      ];
      for (const cs of coralSpots) {
        const node = new THREE.Group(); node.position.set(cs.dx, 0.42, cs.dz);
        const cMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: cs.hex, bumpMap: mats.coralBump, bumpScale: 0.16, roughness: 0.55,
          emissive: cs.hex, emissiveIntensity: 0.14, envMapIntensity: 0.24
        }));
        const baseRock = new THREE.Mesh(this.trackGeom(new THREE.DodecahedronGeometry(1.15, 1)), mats.stoneDark);
        baseRock.scale.set(1.2, 0.55, 1.2); baseRock.position.y = 0.2;
        const meshA = new THREE.Mesh(branchA, cMat);
        const meshB = new THREE.Mesh(branchB, cMat);
        const fan = new THREE.Mesh(fanG, cMat); fan.position.set(0, 0.95, 0.2);
        node.add(baseRock, meshA, meshB, fan);
        cg.add(node);
        this.addCircleCollider(cgX + cs.dx, cgZ + cs.dz, 1.35);
        this.coralState.coralGroups.push({ ...cs, wx: cgX + cs.dx, wz: cgZ + cs.dz, group: node, mat: cMat });
      }

      // Rocky Grotto Arch & Tapered Seagrass Curtain sealing Hidden Passage East
      const archL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.2, 2.6)), mats.stoneDark); archL.position.set(16.0, 4.0, -5.0);
      const archR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.2, 2.6)), mats.stoneDark); archR.position.set(16.0, 4.0, 5.0);
      const archTop = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(3.2, 2.2, 13.4)), mats.stone); archTop.position.set(16.0, 8.2, 0);
      cg.add(archL, archR, archTop);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ - 12.0, cgZ - 3.6, true, true);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ + 3.6, cgZ + 12.0, true, true);

      // Tapered curved seagrass blade geometry
      const bladeG = this.createTaperedKelpGeometry(0.95, 6.4);
      for (let k = -3; k <= 3; k++) {
        const kb = new THREE.Mesh(bladeG, mats.kelp);
        kb.position.set(16.0, 0.0, k * 1.05);
        kb.userData = { baseZ: k * 1.05, side: k <= 0 ? -1 : 1, phase: k * 0.7 };
        cg.add(kb);
        this.coralState.kelpCurtain.push(kb);
      }
      this.coralState.passageCollider = this.addBoxCollider(cgX + 14.8, cgX + 17.2, cgZ - 3.8, cgZ + 3.8, true);

      this.cityGroup.add(cg);
    }

    createTaperedKelpGeometry(width, height) {
      const g = new THREE.PlaneGeometry(width, height, 1, 6);
      g.translate(0, height * 0.5, 0);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const t = Math.max(0, y / height);
        pos.setX(i, pos.getX(i) * (1.0 - t * 0.88)); // Tapers organically to a leaf tip!
        pos.setZ(i, Math.sin(t * Math.PI * 2.0) * 0.22);
      }
      g.computeVertexNormals();
      return this.trackGeom(g);
    }

    // ------------------------------------------------------------------------
    // 9. LOCATION 5: FORGOTTEN TREASURE (Coins, Urns, Hidden Key & Bound Chest)
    // ------------------------------------------------------------------------
    buildForgottenTreasure(mats) {
      const tx = 88, tz = 28;
      const tr = new THREE.Group();
      tr.position.set(tx, -1.20, tz);

      // Arched Ruined Treasury Portico Pillars + Crumbling Walls
      const wallBack = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.0, 6.2, 16.0)), mats.stoneDark); wallBack.position.set(10.5, 3.0, 0);
      const wallN = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(10.0, 4.8, 1.6)), mats.stone); wallN.position.set(5.5, 2.3, -8.0);
      const wallS = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(10.0, 4.8, 1.6)), mats.stone); wallS.position.set(5.5, 2.3, 8.0);
      tr.add(wallBack, wallN, wallS);
      this.addBoxCollider(tx + 9.2, tx + 11.8, tz - 9.0, tz + 9.0, true, true);
      this.addBoxCollider(tx + 0.5, tx + 10.5, tz - 9.0, tz - 7.0, true, true);
      this.addBoxCollider(tx + 0.5, tx + 10.5, tz + 7.0, tz + 9.0, true, true);

      // Amphorae, Chalice Goblets & Scattered Ancient Gold Coins (InstancedMesh)
      const urnPts = [new THREE.Vector2(0.2, 0), new THREE.Vector2(0.45, 0.55), new THREE.Vector2(0.28, 1.05)];
      const urnG = this.trackGeom(new THREE.LatheGeometry(urnPts, 10));
      const u1 = new THREE.Mesh(urnG, mats.stone); u1.position.set(-7.2, 0, 7.6);
      const u2 = new THREE.Mesh(urnG, mats.stone); u2.position.set(-9.4, 0.35, 6.8); u2.rotation.z = 1.1;
      const goblet = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.18, 0.12, 0.36, 10)), mats.gold);
      goblet.position.set(1.2, 0.60, 1.8);
      tr.add(u1, u2, goblet);

      const coinG = this.trackGeom(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 10));
      const coinInst = new THREE.InstancedMesh(coinG, mats.gold, 28);
      const co = new THREE.Object3D();
      for (let i = 0; i < 28; i++) {
        const ang = (i * 2.39) % (Math.PI * 2);
        const rad = 1.4 + (i % 5) * 0.32;
        co.position.set(3.5 + Math.cos(ang) * rad, 0.44 + (i % 3) * 0.025, Math.sin(ang) * rad);
        co.rotation.set((i % 3) * 0.12, ang, (i % 2) * 0.08);
        co.updateMatrix();
        coinInst.setMatrixAt(i, co.matrix);
      }
      coinInst.instanceMatrix.needsUpdate = true;
      tr.add(coinInst);

      // Hidden Brass Skeleton Key among Urns
      const keyPed = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.6, 0.72, 0.7, 8)), mats.sculptStone);
      keyPed.position.set(-8.5, 0.35, 7.5);
      tr.add(keyPed);
      this.addCircleCollider(tx - 8.5, tz + 7.5, 0.85);

      const keyGrp = new THREE.Group(); keyGrp.position.set(-8.5, 0.82, 7.5);
      const keyBow = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.16, 0.04, 8, 16)), mats.gold);
      const keyStem = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.032, 0.45, 8)), mats.gold);
      keyStem.rotation.z = Math.PI * 0.5; keyStem.position.x = 0.35;
      const keyBit = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.14, 0.16, 0.04)), mats.gold);
      keyBit.position.set(0.50, -0.07, 0);
      keyGrp.add(keyBow, keyStem, keyBit);
      tr.add(keyGrp);
      this.treasureState.keyMesh = keyGrp;

      // Detailed Oak-and-Bronze Bound Treasure Chest
      const dais = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(2.6, 3.1, 0.42, 10)), mats.stone);
      dais.position.set(3.5, 0.21, 0);
      tr.add(dais);

      const chestGrp = new THREE.Group(); chestGrp.position.set(3.5, 0.42, 0); chestGrp.rotation.y = -Math.PI * 0.5;
      const boxBody = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.1, 0.92, 1.32)), mats.wood);
      boxBody.position.y = 0.46; chestGrp.add(boxBody);
      for (const sx of [-0.95, 0, 0.95]) {
        const strap = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.12, 0.96, 1.36)), mats.bronze);
        strap.position.set(sx, 0.46, 0); chestGrp.add(strap);
      }
      const lockPlate = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.32, 0.36, 0.08)), mats.gold);
      lockPlate.position.set(0, 0.80, 0.68);
      const padlock = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12)), mats.iron);
      padlock.rotation.x = Math.PI * 0.5; padlock.position.set(0, 0.68, 0.74);
      chestGrp.add(lockPlate, padlock);
      this.treasureState.padlockMesh = padlock;

      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.92, -0.66);
      const lidCylG = this.trackGeom(new THREE.CylinderGeometry(0.66, 0.66, 2.12, 14, 1, false, 0, Math.PI));
      lidCylG.rotateZ(Math.PI * 0.5);
      const lidMesh = new THREE.Mesh(lidCylG, mats.wood); lidMesh.position.set(0, 0, 0.66); lidPivot.add(lidMesh);
      for (const sx of [-0.95, 0, 0.95]) {
        const bArc = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.67, 0.055, 8, 16, Math.PI)), mats.bronze);
        bArc.rotation.y = Math.PI * 0.5; bArc.position.set(sx, 0, 0.66); lidPivot.add(bArc);
      }
      chestGrp.add(lidPivot);
      this.treasureState.lidPivot = lidPivot;

      const artGrp = new THREE.Group(); artGrp.position.set(0, 0.55, 0); artGrp.visible = false;
      const cPed = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.16, 0.24, 0.36, 10)), mats.gold);
      const cRing1 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.32, 0.035, 8, 22)), mats.gold); cRing1.position.y = 0.45;
      const cRing2 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.22, 0.03, 8, 18)), mats.bronze); cRing2.rotation.y = Math.PI * 0.5; cRing2.position.y = 0.45;
      const cGem = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.14, 0)), mats.amberGlow); cGem.position.y = 0.45;
      artGrp.add(cPed, cRing1, cRing2, cGem);
      chestGrp.add(artGrp);
      this.treasureState.artefactGroup = artGrp;

      const cLight = new THREE.PointLight(0xfbbf24, 0, 14, 1.6); cLight.position.set(0, 1.4, 0); chestGrp.add(cLight);
      this.treasureState.chestLight = cLight;

      tr.add(chestGrp);
      this.cityGroup.add(tr);
      this.addCircleCollider(tx + 3.5, tz, 1.45);
    }

    // ------------------------------------------------------------------------
    // 10. LOCATION 6: THE SUNKEN BELL TOWER (Walkable Stairs, Upper Gallery & Bronze Bell)
    // ------------------------------------------------------------------------
    buildBellTower(mats) {
      const bx = 104, bz = 0;
      const bt = new THREE.Group();
      bt.position.set(bx, -1.20, bz);

      const tBase = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(12.2, 0.72, 12.2)), mats.stoneDark);
      tBase.position.y = 0.36; bt.add(tBase);

      // Four Corner Stone Masonry Belfry Piers
      const pierG = this.trackGeom(new THREE.BoxGeometry(2.2, 14.0, 2.2));
      for (const px of [-4.4, 4.4]) {
        for (const pz of [-4.4, 4.4]) {
          const pier = new THREE.Mesh(pierG, mats.stone); pier.position.set(px, 7.3, pz);
          bt.add(pier);
          this.addBoxCollider(bx + px - 1.25, bx + px + 1.25, bz + pz - 1.25, bz + pz + 1.25, true, true);
        }
      }

      // Upper Walkable Stone Belfry Balcony Platform (local y = +3.20m -> world y = +2.00m!)
      // South-side & Center Balcony Deck leaving North Stairs open for smooth climbing
      const balcMain = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(9.6, 0.55, 6.8)), mats.stone);
      balcMain.position.set(0, 2.95, 1.2);
      bt.add(balcMain);

      // Stepped Carved Stone Staircase climbing along West-North Bay (x: 99..107, z: -4.2..-2.2)
      const stepG = this.trackGeom(new THREE.BoxGeometry(1.05, 0.44, 2.4));
      for (let s = 0; s < 8; s++) {
        const st = new THREE.Mesh(stepG, mats.stoneDark);
        st.position.set(-4.2 + s * 0.92, 0.60 + s * 0.36, -3.4);
        bt.add(st);
      }
      // Upper Balcony Landing Stone Parapets keeping player safe on elevated deck
      this.addBoxCollider(bx + 3.6, bx + 5.0, bz - 4.4, bz + 4.4, true, false); // East drop rail
      this.addBoxCollider(bx - 4.8, bx + 4.8, bz + 4.2, bz + 5.2, true, false); // South drop rail

      // Upper Arched Cornice & Pyramidal Roof
      const upperRing = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(11.6, 2.0, 11.6)), mats.stoneDark);
      upperRing.position.y = 14.8;
      const roof = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(8.0, 4.2, 4)), mats.stone);
      roof.rotation.y = Math.PI * 0.25; roof.position.y = 17.8;
      const finial = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.65, 0)), mats.bronze);
      finial.position.y = 20.2;
      bt.add(upperRing, roof, finial);

      // Massive Crossbeam, Pulley Rope & Embossed Bronze Bell suspended over Balcony (local y = 9.2m)
      const beam = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.65, 0.75, 8.8)), mats.wood);
      beam.position.y = 9.2; bt.add(beam);

      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, 8.9, 0);
      const bellPts = [
        new THREE.Vector2(0.01, 0), new THREE.Vector2(0.60, 0.08),
        new THREE.Vector2(0.95, -0.60), new THREE.Vector2(1.15, -1.75),
        new THREE.Vector2(1.60, -2.50), new THREE.Vector2(1.32, -2.56),
        new THREE.Vector2(1.04, -1.80), new THREE.Vector2(0.44, -0.36)
      ];
      const bellMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(bellPts, 24)), mats.bronze);
      const clapper = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.30, 12, 10)), mats.iron);
      clapper.position.y = -2.42;
      const pullRope = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.045, 0.045, 4.4, 6)), mats.iron);
      pullRope.position.set(-2.0, 6.2, 1.2);
      bellPivot.add(bellMesh, clapper);
      bt.add(bellPivot, pullRope);
      this.bellState.bellPivot = bellPivot;

      // Balcony-Level Bell Pull Capstan Lever Mechanism (bx - 2.0, bz = 1.2, y = +3.2m local)
      const ped = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.2, 10)), mats.stoneDark);
      ped.position.set(-2.0, 3.80, 1.2);
      const lever = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.50, 0.08, 8, 20)), mats.bronze);
      lever.position.set(-2.0, 4.55, 1.2); lever.rotation.y = Math.PI * 0.5;
      bt.add(ped, lever);
      this.bellState.capstanMesh = lever;
      this.addCircleCollider(bx - 2.0, bz + 1.2, 0.85);

      const pulseMat = this.trackMat(new THREE.MeshBasicMaterial({
        color: 0xbae6fd, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
      }));
      const pulseRing = new THREE.Mesh(this.trackGeom(new THREE.RingGeometry(1.5, 2.2, 36)), pulseMat);
      pulseRing.rotation.x = Math.PI * 0.5; pulseRing.position.y = 6.5;
      bt.add(pulseRing);
      this.bellState.pulseRing = pulseRing;

      for (const lz of [-3.6, 3.6]) {
        const lm = this.trackMat(mats.cyanDim.clone());
        const lOrb = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.32, 10, 8)), lm);
        lOrb.position.set(-4.4, 5.2, lz);
        bt.add(lOrb);
        this.bellState.towerLanterns.push(lm);
      }
      this.cityGroup.add(bt);
    }

    // ------------------------------------------------------------------------
    // 11. FINAL ACTIVITY: CENTRAL ANCIENT SYMBOL PUZZLE (x = 64, z = 0)
    // ------------------------------------------------------------------------
    buildSymbolPuzzle(mats) {
      const px = 64, pz = 0;
      const puz = new THREE.Group();
      puz.position.set(px, -1.20, pz);

      const d1 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(7.2, 8.0, 0.38, 24)), mats.stoneDark); d1.position.y = 0.19;
      const d2 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(5.2, 5.8, 0.42, 24)), mats.stone); d2.position.y = 0.56;
      const ringInlay = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(4.5, 0.08, 8, 36)), mats.bronze);
      ringInlay.rotation.x = Math.PI * 0.5; ringInlay.position.y = 0.78;
      puz.add(d1, d2, ringInlay);

      const dialMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: mats.dialMap, roughness: 0.65, metalness: 0.18, envMapIntensity: 0.28
      }));
      const drumG = this.trackGeom(new THREE.CylinderGeometry(0.68, 0.68, 0.92, 24));
      const plinthG = this.trackGeom(new THREE.CylinderGeometry(0.54, 0.72, 1.35, 10));
      const capG = this.trackGeom(new THREE.ConeGeometry(0.45, 0.35, 8));

      for (let i = 0; i < 3; i++) {
        const dz = (i - 1) * 2.25;
        const ped = new THREE.Mesh(plinthG, mats.sculptStone); ped.position.set(0, 1.42, dz);
        const drum = new THREE.Mesh(drumG, dialMat); drum.position.set(0, 2.52, dz);
        drum.rotation.y = -Math.PI * 0.5 - (this.puzzleState.dialIndices[i] + 0.5) * (Math.PI * 0.5);
        const cap = new THREE.Mesh(capG, mats.bronze); cap.position.set(0, 3.16, dz);
        const ptr = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.14, 0.28, 4)), mats.gold);
        ptr.rotation.z = -Math.PI * 0.5; ptr.position.set(-0.82, 2.52, dz);
        puz.add(ped, drum, cap, ptr);
        this.addCircleCollider(px, pz + dz, 0.95);
        this.puzzleState.dialMeshes.push(drum);
      }

      const spireGrp = new THREE.Group(); spireGrp.position.set(1.8, 1.4, 0);
      const spOb = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.68, 0)), mats.cyanDim);
      const spRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.15, 0.06, 8, 28)), mats.bronze);
      spireGrp.add(spOb, spRing);
      puz.add(spireGrp);
      this.puzzleState.spireGroup = spireGrp; this.puzzleState.spireOrb = spOb;

      // Ground-Recessed Bronze Conduit Inlays (warm gold on awakening, zero blinding white!)
      const conduitPaths = [
        { len: 29, x: 49.5, z: 0, rotY: 0 },
        { len: 32, x: 64,   z: -16, rotY: Math.PI * 0.5 },
        { len: 28, x: 64,   z: 14, rotY: Math.PI * 0.5 },
        { len: 34, x: 83,   z: 0, rotY: 0 }
      ];
      for (const cp of conduitPaths) {
        const cm = this.trackMat(mats.cyanDim.clone());
        const strip = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(cp.len, 0.06, 0.28)), cm);
        strip.position.set(cp.x - px, 0.03, cp.z - pz); strip.rotation.y = cp.rotY;
        puz.add(strip);
        this.conduitMats.push(cm);
      }
      this.cityGroup.add(puz);
    }

    // ------------------------------------------------------------------------
    // 12. REALISTIC ARTICULATED EXPLORER CHARACTER + CONTACT SHADOW
    // ------------------------------------------------------------------------
    buildExplorerCharacter(mats) {
      const g = new THREE.Group(); g.visible = false;

      const coatMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x172b42, roughness: 0.64, metalness: 0.12, envMapIntensity: 0.28 }));
      const trouserMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x161f2c, roughness: 0.78, metalness: 0.06, envMapIntensity: 0.22 }));
      const leatherMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x52301b, roughness: 0.66, metalness: 0.10, envMapIntensity: 0.25 }));
      const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xdca582, roughness: 0.66, envMapIntensity: 0.22 }));
      const hairMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1513, roughness: 0.80, envMapIntensity: 0.20 }));

      // Grounded Contact Shadow Disc so boots NEVER look floating
      const shadMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x040b14, transparent: true, opacity: 0.42, depthWrite: false }));
      const shad = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.46, 16)), shadMat);
      shad.rotation.x = -Math.PI * 0.5; shad.position.y = 0.03;
      g.add(shad);

      const pelvis = new THREE.Group(); pelvis.position.y = 0.88;
      const hipMesh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.18, 0.19, 0.22, 12)), trouserMat);
      hipMesh.scale.set(1.18, 1, 0.85);
      const belt = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.195, 0.195, 0.07, 12)), leatherMat);
      belt.scale.set(1.18, 1, 0.86); belt.position.y = 0.10;
      const buckle = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.08, 0.06, 0.04)), mats.gold);
      buckle.position.set(0, 0.10, 0.16);
      pelvis.add(hipMesh, belt, buckle);

      const spine = new THREE.Group(); spine.position.y = 0.12;
      const torsoPts = [
        new THREE.Vector2(0.185, -0.08), new THREE.Vector2(0.165, 0.14),
        new THREE.Vector2(0.225, 0.42),  new THREE.Vector2(0.235, 0.52),
        new THREE.Vector2(0.115, 0.58)
      ];
      const torsoMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(torsoPts, 14)), coatMat);
      torsoMesh.scale.set(1.15, 1, 0.78);

      // Sculpted Crossbody Strap + Cylindrical Brass Rebreather Pack (NO square box block!)
      const collar = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.13, 0.032, 8, 16)), mats.bronze);
      collar.rotation.x = Math.PI * 0.5; collar.position.y = 0.57;
      const xStrap = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.24, 0.024, 6, 18)), leatherMat);
      xStrap.rotation.set(0.35, 0, 0.72); xStrap.position.set(0, 0.32, 0);
      const cylPack = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.085, 0.085, 0.36, 12)), mats.bronze);
      cylPack.position.set(0, 0.34, -0.17);
      const packValve = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8)), mats.iron);
      packValve.position.set(0, 0.54, -0.17);
      const lamp = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.042, 8, 8)), mats.amberGlow);
      lamp.position.set(0.16, 0.54, 0.13);
      spine.add(torsoMesh, collar, xStrap, cylPack, packValve, lamp);

      const headPivot = new THREE.Group(); headPivot.position.y = 0.60;
      const neck = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.065, 0.075, 0.10, 10)), skinMat); neck.position.y = 0.04;
      const cranium = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.142, 16, 14)), skinMat);
      cranium.scale.set(0.88, 1.08, 0.96); cranium.position.y = 0.19;
      const nose = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.028, 0.055, 0.045)), skinMat);
      nose.position.set(0, 0.18, 0.14);
      const hair = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.66)), hairMat);
      hair.scale.set(0.92, 1.05, 1.04); hair.rotation.x = -0.26; hair.position.set(0, 0.21, -0.02);
      headPivot.add(neck, cranium, nose, hair);
      spine.add(headPivot);

      const makeArm = (side) => {
        const shoulder = new THREE.Group(); shoulder.position.set(side * 0.25, 0.49, 0);
        const shCap = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.068, 10, 8)), coatMat);
        const upper = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.058, 0.050, 0.28, 10)), coatMat); upper.position.y = -0.14;
        const elbow = new THREE.Group(); elbow.position.y = -0.28;
        const forearm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.048, 0.040, 0.24, 10)), coatMat); forearm.position.y = -0.12;
        const cuff = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.046, 0.046, 0.05, 10)), leatherMat); cuff.position.y = -0.21;
        const hand = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.042, 8, 8)), skinMat);
        hand.scale.set(0.85, 1.2, 0.7); hand.position.y = -0.26;
        elbow.add(forearm, cuff, hand);
        shoulder.add(shCap, upper, elbow);
        spine.add(shoulder);
        return { shoulder, elbow };
      };
      const leftArm = makeArm(-1), rightArm = makeArm(1);
      pelvis.add(spine);

      const makeLeg = (side) => {
        const hip = new THREE.Group(); hip.position.set(side * 0.11, -0.04, 0);
        const thigh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.082, 0.066, 0.40, 10)), trouserMat); thigh.position.y = -0.20;
        const knee = new THREE.Group(); knee.position.y = -0.40;
        const shin = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.064, 0.052, 0.34, 10)), trouserMat); shin.position.y = -0.17;
        const boot = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.11, 0.11, 0.22)), leatherMat); boot.position.set(0, -0.39, 0.04);
        knee.add(shin, boot);
        hip.add(thigh, knee);
        pelvis.add(hip);
        return { hip, knee };
      };
      const leftLeg = makeLeg(-1), rightLeg = makeLeg(1);

      const heroLight = new THREE.PointLight(0x93c5fd, 0.85, 14, 1.6);
      heroLight.position.set(0, 1.65, 0.45);
      g.add(pelvis, heroLight);

      this.playerGroup = g;
      this.playerParts = { pelvis, spine, headPivot, leftArm, rightArm, leftLeg, rightLeg };
      this.cityGroup.add(g);
    }

    // ------------------------------------------------------------------------
    // 13. MARINE LIFE (Multi-Fin Fish, Jellyfish, Tapered Kelp & Marine Dust)
    // ------------------------------------------------------------------------
    buildAmbientOceanLife(mats) {
      const bladeG = this.createTaperedKelpGeometry(0.75, 4.4);
      for (const [kx, kz] of [[24, -22], [25, 18], [39, -35], [52, 37], [67, 26], [96, -18], [97, 20]]) {
        for (let b = 0; b < 3; b++) {
          const kb = new THREE.Mesh(bladeG, mats.kelp);
          kb.position.set(kx + (b - 1) * 0.85, -1.25, kz + ((b % 2) - 0.5) * 0.7);
          kb.scale.y = 0.75 + (b % 3) * 0.28; kb.userData = { phase: kx * 0.4 + b };
          this.cityGroup.add(kb);
          this.cityKelp.push(kb);
        }
      }

      const fPts = [
        new THREE.Vector2(0.01, -0.55), new THREE.Vector2(0.11, -0.35),
        new THREE.Vector2(0.22, -0.05), new THREE.Vector2(0.18, 0.25),
        new THREE.Vector2(0.04, 0.52),  new THREE.Vector2(0.01, 0.55)
      ];
      const fBodyG = this.trackGeom(new THREE.LatheGeometry(fPts, 10));
      fBodyG.rotateX(Math.PI * 0.5); fBodyG.scale(0.48, 0.85, 1.0);
      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0); tailShape.lineTo(0, 0.26); tailShape.lineTo(-0.34, 0.18);
      tailShape.lineTo(-0.18, 0); tailShape.lineTo(-0.34, -0.18); tailShape.lineTo(0, -0.26); tailShape.closePath();
      const fTailG = this.trackGeom(new THREE.ShapeGeometry(tailShape)); fTailG.rotateY(Math.PI * 0.5);

      const fColors = [0xd99b26, 0x38bdf8, 0xe05d72, 0x26b5a5];
      const fMats = fColors.map((c) => this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.40, metalness: 0.14 })));

      const fishTotal = this.isLowPerf ? 14 : 24;
      for (let i = 0; i < fishTotal; i++) {
        const fish = new THREE.Group();
        const m = fMats[i % fMats.length];
        const body = new THREE.Mesh(fBodyG, m);
        const tailPivot = new THREE.Group(); tailPivot.position.z = -0.50;
        tailPivot.add(new THREE.Mesh(fTailG, m));
        fish.add(body, tailPivot);

        const inCoral = i < 10;
        fish.userData = {
          tailPivot, cx: inCoral ? 47 : 56 + (i % 5) * 10, cz: inCoral ? 28 : ((i % 4) - 1.5) * 18,
          cy: inCoral ? 1.8 + (i % 4) * 1.1 : 4.2 + (i % 5) * 2.1,
          rx: inCoral ? 6 + (i % 3) * 2.5 : 11 + (i % 4) * 4, rz: inCoral ? 5 + (i % 3) * 2.2 : 9 + (i % 3) * 4,
          ang: i * 0.72, spd: 0.35 + (i % 4) * 0.08, phase: i * 1.1
        };
        this.cityGroup.add(fish);
        this.cityFish.push(fish);
      }

      const jfBellG = this.trackGeom(new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
      const jfTentG = this.trackGeom(new THREE.CylinderGeometry(0.02, 0.008, 1.8, 5));
      const jfMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xb084f5, emissive: 0x6d28d9, emissiveIntensity: 0.22, transparent: true, opacity: 0.45, side: THREE.DoubleSide
      }));
      for (let j = 0; j < 4; j++) {
        const jf = new THREE.Group(); jf.add(new THREE.Mesh(jfBellG, jfMat));
        for (let t = 0; t < 4; t++) {
          const ang = (t / 4) * Math.PI * 2;
          const tent = new THREE.Mesh(jfTentG, jfMat);
          tent.position.set(Math.cos(ang) * 0.4, -0.8, Math.sin(ang) * 0.4); jf.add(tent);
        }
        jf.position.set(38 + j * 18, 12.0 + (j % 2) * 3.0, (j % 2 === 0 ? -16 : 16));
        jf.userData = { baseY: jf.position.y, phase: j * 1.7 };
        this.cityGroup.add(jf); this.cityJellies.push(jf);
      }

      const pCount = this.isLowPerf ? 80 : 160;
      const pArr = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pArr[i * 3] = 14 + Math.random() * 96; pArr[i * 3 + 1] = Math.random() * 18; pArr[i * 3 + 2] = (Math.random() - 0.5) * 78;
      }
      const pGeo = this.trackGeom(new THREE.BufferGeometry()); pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
      const pMat = this.trackMat(new THREE.PointsMaterial({ color: 0xa5f3fc, size: 0.13, transparent: true, opacity: 0.30, depthWrite: false }));
      this.marineDust = new THREE.Points(pGeo, pMat);
      this.cityGroup.add(this.marineDust);
    }

    // ------------------------------------------------------------------------
    // 14. ENTER, EXIT, RESET, JOURNAL & CONTINUOUS OCEAN AUDIO
    // ------------------------------------------------------------------------
    startOceanAmbience() {
      if (this.ambienceNodes || this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext();
        if (!ctx) return;
        // Generate soft filtered noise buffer looped cleanly without restarting on location moves
        const bufSize = ctx.sampleRate * 2;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufSize; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.5;
        }
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 280;
        const gain = ctx.createGain(); gain.gain.value = 0.035;
        src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        src.start();
        this.ambienceNodes = { src, gain };
      } catch {}
    }

    stopOceanAmbience() {
      if (this.ambienceNodes) {
        try { this.ambienceNodes.src.stop(); } catch {}
        this.ambienceNodes = null;
      }
    }

    toggleAudioMute() {
      this.audioMuted = !this.audioMuted;
      const btn = document.getElementById('btnToggleAudio');
      if (btn) {
        btn.classList.toggle('muted', this.audioMuted);
        btn.textContent = this.audioMuted ? '🔇 Muted' : '🔊 Sound';
      }
      if (this.audioMuted) {
        this.stopOceanAmbience();
      } else if (this.active) {
        this.startOceanAmbience();
      }
    }

    enter() {
      this.active = true;
      this.cityGroup.visible = true;
      this.playerGroup.visible = true;
      this.playerPos.set(3.4, 0.72, -12.6);
      this.playerYaw = Math.PI * 0.5;
      this.camYaw = 0.0;
      this.camPitch = 0.22;

      const hud = document.getElementById('stationExploreHud');
      if (hud) hud.hidden = false;
      this.startOceanAmbience();
      this.updateExplorerHUD();
      this.snapExplorerCamera();
    }

    exit() {
      this.active = false;
      if (this.playerGroup) this.playerGroup.visible = false;
      this.keys = {}; this.joyVec = { x: 0, y: 0 };
      this.stopOceanAmbience();
      this.closeOverlays();
      const ids = ['stationExploreHud', 'explorePromptToast', 'btnStationInteract', 'exploreFeedbackPill', 'explorerJournalDrawer'];
      for (const id of ids) { const el = document.getElementById(id); if (el) el.hidden = true; }
    }

    closeOverlays() {
      for (const id of ['libraryMuralCard', 'symbolPuzzlePanel', 'explorerJournalDrawer']) {
        const el = document.getElementById(id); if (el) el.hidden = true;
      }
      this.puzzleState.panelOpen = false;
    }

    reset() {
      this.exit();
      for (const k of Object.keys(this.progress)) this.progress[k] = false;
      this.gateState.wheels = [false, false]; this.gateState.wheelAngles = [0, 0];
      this.gateState.openT = 0; this.gateState.opening = false;
      if (this.gateState.collider) this.gateState.collider.active = true;
      if (this.gateState.doorLeft) this.gateState.doorLeft.position.z = -14.95;
      if (this.gateState.doorRight) this.gateState.doorRight.position.z = -10.25;

      this.guardianState.activated = false; this.guardianState.playingSeq = false; this.guardianState.seqTimer = 0;
      for (const em of this.guardianState.eyes) em.emissiveIntensity = 0;
      if (this.guardianState.eyeLight) this.guardianState.eyeLight.intensity = 0;
      if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = false;
      if (this.guardianState.palmMat) this.guardianState.palmMat.emissiveIntensity = 0.18;

      this.libraryState.tabletsRead = [false, false, false]; this.libraryState.clueUnlocked = false;
      for (const tm of this.libraryState.tabletMeshes) tm.mat.emissiveIntensity = 0.16;

      this.coralState.coralsActivated = [false, false, false]; this.coralState.passageOpened = false; this.coralState.passageOpenT = 0;
      if (this.coralState.passageCollider) this.coralState.passageCollider.active = true;
      for (const cg of this.coralState.coralGroups) cg.mat.emissiveIntensity = 0.14;

      this.treasureState.hasKey = false; this.treasureState.unlocked = false; this.treasureState.chestOpenT = 0;
      if (this.treasureState.keyMesh) this.treasureState.keyMesh.visible = true;
      if (this.treasureState.padlockMesh) this.treasureState.padlockMesh.visible = true;
      if (this.treasureState.lidPivot) this.treasureState.lidPivot.rotation.x = 0;
      if (this.treasureState.artefactGroup) this.treasureState.artefactGroup.visible = false;
      if (this.treasureState.chestLight) this.treasureState.chestLight.intensity = 0;

      this.bellState.rung = false; this.bellState.amplitude = 0;
      if (this.bellState.bellPivot) this.bellState.bellPivot.rotation.z = 0;
      for (const lm of this.bellState.towerLanterns) lm.emissiveIntensity = 0.18;
      for (const bm of this.avenueBraziers) { bm.emissive.setHex(0x0c4a6e); bm.emissiveIntensity = 0.18; }

      this.puzzleState.dialIndices = [3, 0, 1]; this.puzzleState.solved = false; this.puzzleState.cityIllumT = 0;
      for (const cm of this.conduitMats) { cm.color.setHex(0x2a526e); cm.emissive.setHex(0x0c4a6e); cm.emissiveIntensity = 0.18; }
    }

    bindControls() {
      this._onKeyDown = (e) => {
        if (!this.active) return;
        const code = e.code || e.key;
        this.keys[code] = true;
        if (code === 'KeyE' || code === 'Enter') this.triggerNearbyAction();
        else if (code === 'Escape') this.closeOverlays();
      };
      this._onKeyUp = (e) => { this.keys[e.code || e.key] = false; };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);

      const canvas = this.engine.renderer && this.engine.renderer.domElement;
      if (canvas) {
        this._onCanvasDown = (e) => { if (!this.active) return; this.isDraggingLook = true; this.lookPointerId = e.pointerId; this.lastLook = { x: e.clientX, y: e.clientY }; };
        this._onCanvasMove = (e) => {
          if (!this.active || !this.isDraggingLook) return;
          if (this.lookPointerId !== null && e.pointerId !== this.lookPointerId) return;
          const dx = e.clientX - this.lastLook.x, dy = e.clientY - this.lastLook.y;
          this.lastLook = { x: e.clientX, y: e.clientY };
          this.camYaw -= dx * 0.0062;
          this.camPitch = Math.max(-0.08, Math.min(0.65, this.camPitch + dy * 0.0048));
        };
        this._onCanvasUp = (e) => { if (this.lookPointerId === e.pointerId) { this.isDraggingLook = false; this.lookPointerId = null; } };
        canvas.addEventListener('pointerdown', this._onCanvasDown);
        window.addEventListener('pointermove', this._onCanvasMove);
        window.addEventListener('pointerup', this._onCanvasUp);
      }

      const joyBase = document.getElementById('joystickBase'), joyKnob = document.getElementById('joystickKnob');
      if (joyBase && joyKnob) {
        const updateJoy = (cxIn, cyIn) => {
          const rect = joyBase.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5, cy = rect.top + rect.height * 0.5, maxR = rect.width * 0.38;
          let dx = cxIn - cx, dy = cyIn - cy, len = Math.hypot(dx, dy);
          if (len > maxR && len > 0) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
          this.joyVec.x = dx / maxR; this.joyVec.y = dy / maxR;
        };
        this._onJoyDown = (e) => { if (!this.active) return; e.stopPropagation(); this.joyPointerId = e.pointerId; updateJoy(e.clientX, e.clientY); };
        this._onJoyMove = (e) => { if (!this.active || this.joyPointerId !== e.pointerId) return; updateJoy(e.clientX, e.clientY); };
        this._onJoyUp = (e) => { if (this.joyPointerId !== e.pointerId) return; this.joyPointerId = null; joyKnob.style.transform = 'translate(0px, 0px)'; this.joyVec = { x: 0, y: 0 }; };
        joyBase.addEventListener('pointerdown', this._onJoyDown);
        window.addEventListener('pointermove', this._onJoyMove);
        window.addEventListener('pointerup', this._onJoyUp);
      }

      const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      on('btnStationInteract', () => this.triggerNearbyAction());
      on('explorePromptToast', () => this.triggerNearbyAction());
      on('btnReturnToTrain', () => this.engine.exitStationOne());
      on('btnCloseMural', () => { const m = document.getElementById('libraryMuralCard'); if (m) m.hidden = true; });
      on('btnClosePuzzle', () => { const p = document.getElementById('symbolPuzzlePanel'); if (p) p.hidden = true; this.puzzleState.panelOpen = false; });
      on('btnToggleAudio', () => this.toggleAudioMute());
      on('btnToggleJournal', () => {
        const j = document.getElementById('explorerJournalDrawer');
        if (j) { j.hidden = !j.hidden; this.renderJournal(); }
      });
      on('btnCloseJournal', () => { const j = document.getElementById('explorerJournalDrawer'); if (j) j.hidden = true; });

      document.querySelectorAll('.puzzle-wheel-btn').forEach((btn) => {
        btn.addEventListener('click', () => this.rotatePuzzleDial(parseInt(btn.getAttribute('data-dial'), 10)));
      });
    }

    // ------------------------------------------------------------------------
    // 15. FLOOR HEIGHT (Including Bridge & Bell Tower Stairs), COLLISION & CAMERA
    // ------------------------------------------------------------------------
    computeFloorHeight(x, z) {
      // Station Quay
      if (x <= 16.4) return 0.72;
      // Grand Stairway descending to Gate Forecourt
      if (x < 21.8 && z > -18.2 && z < -7.0) return 0.72 - ((x - 16.4) / 5.4) * 1.92;
      // Coral Garden Stone Bridge (x: 44.6..49.4, z: 9.0..18.0)
      if (x >= 44.4 && x <= 49.6 && z >= 9.0 && z <= 18.0) return -0.78;
      // Sunken Bell Tower Stairs (x: 99.5..107.0, z: -4.6..-2.2 -> -1.20 up to +2.00m world!)
      if (x >= 99.5 && x <= 107.2 && z >= -4.8 && z <= -2.0) {
        const stFrac = Math.max(0, Math.min(1, (x - 99.8) / 6.8));
        return -1.20 + stFrac * 3.20;
      }
      // Sunken Bell Tower Upper Balcony Deck (x: 99.5..108.5, z: -2.0..+4.2 -> +2.00m world)
      if (x >= 99.5 && x <= 108.5 && z > -2.0 && z <= 4.3 && this.playerPos.y > 0.4) return 2.00;
      return -1.20;
    }

    resolveCollisions(pos) {
      const r = this.playerRadius;
      pos.x = Math.max(2.6, Math.min(111.5, pos.x));
      pos.z = Math.max(-39.8, Math.min(39.8, pos.z));
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < this.colliders.length; i++) {
          const c = this.colliders[i]; if (!c.active) continue;
          if (c.type === 'circle') {
            const dx = pos.x - c.x, dz = pos.z - c.z, minD = c.r + r, dSq = dx * dx + dz * dz;
            if (dSq < minD * minD && dSq > 0.00001) {
              const d = Math.sqrt(dSq), push = minD - d;
              pos.x += (dx / d) * push; pos.z += (dz / d) * push;
            }
          } else if (c.type === 'box') {
            const cx = Math.max(c.minX, Math.min(c.maxX, pos.x));
            const cz = Math.max(c.minZ, Math.min(c.maxZ, pos.z));
            const dx = pos.x - cx, dz = pos.z - cz, dSq = dx * dx + dz * dz;
            if (dSq < r * r) {
              if (dSq > 0.00001) {
                const d = Math.sqrt(dSq), push = r - d;
                pos.x += (dx / d) * push; pos.z += (dz / d) * push;
              } else {
                const pL = pos.x - c.minX, pR = c.maxX - pos.x, pT = pos.z - c.minZ, pB = c.maxZ - pos.z;
                const m = Math.min(pL, pR, pT, pB);
                if (m === pL) pos.x = c.minX - r; else if (m === pR) pos.x = c.maxX + r;
                else if (m === pT) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
              }
            }
          }
        }
      }
    }

    clampCameraAgainstWalls(ax, ay, az, cx, cy, cz) {
      let bestT = 1.0;
      const dx = cx - ax, dz = cz - az;
      for (let i = 0; i < this.camBlockers.length; i++) {
        const b = this.camBlockers[i]; if (!b.active) continue;
        let tMin = 0.0, tMax = bestT;
        if (Math.abs(dx) < 1e-6) { if (ax < b.minX || ax > b.maxX) continue; }
        else {
          let t1 = (b.minX - 0.35 - ax) / dx, t2 = (b.maxX + 0.35 - ax) / dx;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tMin = Math.max(tMin, t1); tMax = Math.min(tMax, t2);
          if (tMin > tMax) continue;
        }
        if (Math.abs(dz) < 1e-6) { if (az < b.minZ || az > b.maxZ) continue; }
        else {
          let t1 = (b.minZ - 0.35 - az) / dz, t2 = (b.maxZ + 0.35 - az) / dz;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tMin = Math.max(tMin, t1); tMax = Math.min(tMax, t2);
          if (tMin > tMax) continue;
        }
        if (tMin > 0.12 && tMin < bestT) bestT = tMin * 0.92;
      }
      return { x: ax + dx * bestT, y: ay + (cy - ay) * bestT, z: az + dz * bestT };
    }

    // ------------------------------------------------------------------------
    // 16. CONTEXTUAL INTERACTION PROMPTS, TRIGGERS & JOURNAL
    // ------------------------------------------------------------------------
    showFeedback(msg) {
      const el = document.getElementById('exploreFeedbackPill');
      if (!el) return;
      el.textContent = msg; el.hidden = false;
      this.feedbackTimer = 4.2;
    }

    evaluateNearbyInteraction() {
      let act = null;
      const px = this.playerPos.x, pz = this.playerPos.z;

      for (let i = 0; i < 2; i++) {
        if (!this.gateState.wheels[i]) {
          const wx = 24.2, wz = i === 0 ? -17.6 : -7.6;
          if (Math.hypot(px - wx, pz - wz) < 3.4) {
            act = { type: 'gate_wheel', index: i, name: `Mechanical Gate Wheel ${i === 0 ? 'North' : 'South'}`, label: 'Rotate wheel to unlatch gate' };
            break;
          }
        }
      }
      if (!act && !this.guardianState.activated && Math.hypot(px - 47, pz - (-22.5)) < 3.6) {
        act = { type: 'guardian_hand', name: 'Ancient Guardian Seal', label: 'Place hand on carved palm print' };
      }
      if (!act) {
        for (const t of this.libraryState.tabletMeshes) {
          if (Math.hypot(px - t.wx, pz - t.wz) < 3.2) {
            act = { type: 'library_tablet', tablet: t, name: t.title, label: this.libraryState.tabletsRead[t.id] ? 'Inspect tablet mural again' : 'Inspect ancient tablet' };
            break;
          }
        }
      }
      if (!act) {
        for (const c of this.coralState.coralGroups) {
          if (!c.activated && Math.hypot(px - c.wx, pz - c.wz) < 3.5) {
            act = { type: 'coral_seal', coral: c, name: c.name, label: 'Touch & awaken living coral' };
            break;
          }
        }
      }
      if (!act && !this.treasureState.hasKey && Math.hypot(px - 79.5, pz - 35.5) < 3.2) {
        act = { type: 'treasure_key', name: 'Ornate Brass Key', label: 'Pick up key from ruined urns' };
      }
      if (!act && !this.treasureState.unlocked && Math.hypot(px - 91.5, pz - 28.0) < 3.6) {
        act = {
          type: 'treasure_chest', name: 'Ancient Sunken Chest',
          label: this.treasureState.hasKey ? 'Unlock chest with brass key' : 'Locked — search ruins for a key'
        };
      }
      // Sunken Bell Tower balcony lever at (102.0, 1.2)
      if (!act && Math.hypot(px - 102.0, pz - 1.2) < 3.6) {
        act = { type: 'bell_tower', name: 'Sunken Bronze Bell', label: this.bellState.rung ? 'Toll the bronze bell again' : 'Pull chain to toll bronze bell' };
      }
      if (!act && !this.puzzleState.solved && Math.hypot(px - 64.0, pz - 0.0) < 5.2) {
        act = { type: 'symbol_puzzle', name: 'Central Symbol Mechanism', label: 'Align the three rotating seals' };
      }
      if (!act && Math.hypot(px - 3.4, pz - (-12.6)) < 3.8) {
        act = { type: 'board_train', name: 'Starlight Express', label: 'Board train & continue journey' };
      }

      this.nearbyAction = act;
      const toast = document.getElementById('explorePromptToast');
      const pName = document.getElementById('explorePromptName'), pText = document.getElementById('explorePromptText');
      const btn = document.getElementById('btnStationInteract');
      if (act && !this.guardianState.playingSeq) {
        if (toast) toast.hidden = false;
        if (pName) pName.textContent = act.name;
        if (pText) pText.textContent = act.label;
        if (btn) { btn.hidden = false; btn.textContent = `✦ ${act.name}`; }
      } else {
        if (toast) toast.hidden = true;
        if (btn) btn.hidden = true;
      }
    }

    triggerNearbyAction() {
      if (!this.active || this.guardianState.playingSeq || !this.nearbyAction) return;
      const a = this.nearbyAction;
      if (a.type === 'gate_wheel') this.activateGateWheel(a.index);
      else if (a.type === 'guardian_hand') this.activateGuardianSeal();
      else if (a.type === 'library_tablet') this.inspectLibraryTablet(a.tablet);
      else if (a.type === 'coral_seal') this.activateCoralFormation(a.coral);
      else if (a.type === 'treasure_key') this.collectTreasureKey();
      else if (a.type === 'treasure_chest') this.unlockTreasureChest();
      else if (a.type === 'bell_tower') this.ringBellTower();
      else if (a.type === 'symbol_puzzle') this.openSymbolPuzzlePanel();
      else if (a.type === 'board_train') this.engine.exitStationOne();
    }

    startInteractAnim(type, duration = 0.85) { this.interactAnim = { type, timer: 0, duration }; }

    activateGateWheel(idx) {
      if (this.gateState.wheels[idx]) return;
      this.gateState.wheels[idx] = true;
      this.startInteractAnim('wheel_turn', 0.9);
      this.playStoneTurnSound(160 + idx * 35);
      if (this.gateState.wheels[0] && this.gateState.wheels[1]) {
        this.gateState.opening = true; this.progress.gate = true; this.playDeepRumble();
        this.showFeedback('Ancient Gate gears engaged — massive stone doors parting!');
      } else {
        this.showFeedback('Wheel locked into place — turn the opposite mechanical wheel!');
      }
      this.updateExplorerHUD();
    }

    activateGuardianSeal() {
      if (this.guardianState.activated) return;
      this.guardianState.activated = true; this.guardianState.playingSeq = true; this.guardianState.seqTimer = 0;
      this.startInteractAnim('hand_seal', 1.2);
      if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = true;
      if (this.guardianState.palmMat) this.guardianState.palmMat.emissiveIntensity = 1.4;
      this.playHarmonicChord([220, 329.6, 440, 659.2]);
      this.showFeedback('The Guardian awakens an ancient cosmic memory...');
    }

    inspectLibraryTablet(tab) {
      this.startInteractAnim('inspect', 0.75);
      this.libraryState.tabletsRead[tab.id] = true;
      tab.mat.emissiveIntensity = 1.05;
      this.playStoneTurnSound(340 + tab.id * 50);
      if (this.libraryState.tabletsRead.every(Boolean) && !this.progress.library) {
        this.libraryState.clueUnlocked = true; this.progress.library = true;
        this.showFeedback('All 3 Tablets studied! Alignment Clue: ☽ Moon · ☀ Solar Eye · 〰 Tidal Wave');
      }
      this.renderMuralCard(tab);
      this.updateExplorerHUD();
    }

    renderMuralCard(tab) {
      const card = document.getElementById('libraryMuralCard'), cvs = document.getElementById('muralCanvas');
      if (!card || !cvs) return;
      document.getElementById('muralTag').textContent = `Ancient Tablet ${tab.id + 1} of 3`;
      document.getElementById('muralTitle').textContent = tab.title;
      document.getElementById('muralCaption').textContent = tab.sub;
      card.hidden = false;

      const ctx = cvs.getContext('2d'), w = cvs.width, h = cvs.height;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0a192f'); g.addColorStop(1, '#102a43');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fbbf24'; ctx.fillStyle = 'rgba(251, 191, 36, 0.22)'; ctx.lineWidth = 2;
      if (tab.id === 0) {
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 3.5; a += 0.2) {
          const r = 4 + a * 3.5, x = 85 + Math.cos(a) * r, y = 66 + Math.sin(a) * r * 0.65;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(140, 72); ctx.quadraticCurveTo(235, 34, 330, 96); ctx.stroke();
        ctx.fillRect(212, 46, 48, 16);
      } else if (tab.id === 1) {
        for (let c = 0; c < 5; c++) ctx.fillRect(68 + c * 56, 46, 12, 74);
        ctx.beginPath(); ctx.moveTo(54, 46); ctx.lineTo(190, 18); ctx.lineTo(326, 46); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(190, 82, 20, 0, Math.PI * 2); ctx.stroke();
      } else {
        const labels = ['I. ☽', 'II. ☀', 'III. 〰'];
        ctx.font = '600 22px serif'; ctx.textAlign = 'center';
        for (let k = 0; k < 3; k++) {
          const cx = 86 + k * 104;
          ctx.beginPath(); ctx.arc(cx, 68, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef3c7'; ctx.fillText(labels[k], cx, 76);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        }
      }
    }

    activateCoralFormation(c) {
      if (this.coralState.coralsActivated[c.id]) return;
      this.coralState.coralsActivated[c.id] = true; c.activated = true; c.mat.emissiveIntensity = 0.72;
      this.startInteractAnim('inspect', 0.8);
      this.coralState.fishAttractTarget = new THREE.Vector3(c.wx, 1.5, c.wz);
      this.coralState.fishAttractTimer = 6.0;
      this.playHarmonicChord([392, 493.9, 587.3]);
      const count = this.coralState.coralsActivated.filter(Boolean).length;
      if (count >= 3) {
        this.coralState.passageOpened = true; this.progress.coral = true;
        if (this.coralState.passageCollider) this.coralState.passageCollider.active = false;
        this.showFeedback('The Coral Garden sings — kelp parts to open the Hidden Passage east!');
      } else {
        this.showFeedback(`${c.name} awakened (${count}/3) — nearby fish gather around it!`);
      }
      this.updateExplorerHUD();
    }

    collectTreasureKey() {
      if (this.treasureState.hasKey) return;
      this.treasureState.hasKey = true; this.startInteractAnim('pickup', 0.85);
      if (this.treasureState.keyMesh) this.treasureState.keyMesh.visible = false;
      this.playHarmonicChord([523.25, 659.25, 783.99]);
      this.showFeedback('Picked up the Ornate Brass Key — unlock the sunken treasure chest!');
      this.updateExplorerHUD();
    }

    unlockTreasureChest() {
      if (this.treasureState.unlocked) return;
      if (!this.treasureState.hasKey) { this.showFeedback('Chest locked — explore the nearby ruins for a brass key!'); return; }
      this.treasureState.unlocked = true; this.progress.treasure = true; this.startInteractAnim('pickup', 0.9);
      if (this.treasureState.padlockMesh) this.treasureState.padlockMesh.visible = false;
      if (this.treasureState.artefactGroup) this.treasureState.artefactGroup.visible = true;
      this.playHarmonicChord([261.6, 392.0, 523.2, 784.0]);
      this.showFeedback('Chest unlocked — the Antique Brass Chronometer rises!');
      this.updateExplorerHUD();
    }

    ringBellTower() {
      this.startInteractAnim('pull_bell', 0.95);
      this.bellState.amplitude = 0.44; this.bellState.swingTimer = 0;
      this.bellState.pulseTimer = 0.001; this.bellState.fishScatterTimer = 4.0;
      this.playUnderwaterBellSound();
      if (!this.bellState.rung) {
        this.bellState.rung = true; this.progress.bell = true;
        for (const lm of this.bellState.towerLanterns) lm.emissiveIntensity = 1.2;
        for (const bm of this.avenueBraziers) { bm.emissive.setHex(0xd97706); bm.emissiveIntensity = 1.15; }
        this.showFeedback('Deep bell toll echoes across the sea — city avenue braziers ignite!');
      } else {
        this.showFeedback('The great bronze bell resonates through the ocean sanctuary.');
      }
      this.updateExplorerHUD();
    }

    openSymbolPuzzlePanel() {
      if (this.puzzleState.solved) return;
      const p = document.getElementById('symbolPuzzlePanel'); if (p) p.hidden = false;
      this.puzzleState.panelOpen = true;
      this.syncPuzzleUI();
    }

    rotatePuzzleDial(idx) {
      if (this.puzzleState.solved || idx < 0 || idx > 2) return;
      this.puzzleState.dialIndices[idx] = (this.puzzleState.dialIndices[idx] + 1) % SYMBOLS.length;
      this.playStoneTurnSound(190 + idx * 30);
      this.syncPuzzleUI();
      if (this.puzzleState.dialIndices.every((v, i) => v === PUZZLE_TARGET[i])) {
        this.puzzleState.solved = true; this.progress.puzzle = true; this.puzzleState.panelOpen = false;
        const p = document.getElementById('symbolPuzzlePanel'); if (p) p.hidden = true;
        this.playHarmonicChord([196, 293.66, 392, 493.88, 587.33, 783.99]);
        this.showFeedback('Three Seals Aligned — The Lost Underwater City awakens in splendor!');
        this.updateExplorerHUD();
      }
    }

    syncPuzzleUI() {
      for (let i = 0; i < 3; i++) {
        const el = document.getElementById(`dialGlyph${i}`);
        if (el) el.textContent = SYMBOLS[this.puzzleState.dialIndices[i]].glyph;
      }
      const clueEl = document.getElementById('puzzleClueHint');
      if (clueEl) {
        clueEl.textContent = this.libraryState.clueUnlocked
          ? 'Clue: ☽ Moon · ☀ Solar · 〰 Wave'
          : 'Clue: Study 3 Library Tablets';
      }
    }

    renderJournal() {
      const list = document.getElementById('journalList');
      if (!list) return;
      const items = [
        { done: this.progress.gate,     txt: 'The Ancient Gate — Rotate both mechanical wheels to enter the city.' },
        { done: this.progress.guardian, txt: 'Guardian Statue — Place hand on seal to claim the Guardian Crest.' },
        { done: this.progress.library,  txt: `The Lost Library — Study 3 tablets (${this.libraryState.tabletsRead.filter(Boolean).length}/3) for the seal clue.` },
        { done: this.progress.coral,    txt: `The Coral Garden — Awaken 3 corals (${this.coralState.coralsActivated.filter(Boolean).length}/3) to reveal the passage.` },
        { done: this.progress.treasure, txt: `Forgotten Treasure — ${this.treasureState.hasKey ? 'Brass key found!' : 'Seek a hidden key'} & open the sunken chest.` },
        { done: this.progress.bell,     txt: 'Sunken Bell Tower — Climb the tower stairs and toll the bronze bell.' },
        { done: this.progress.puzzle,   txt: 'Central Symbol Puzzle — Align the 3 stone drums using the Library clue.' }
      ];
      list.innerHTML = items.map(it => `<li class="journal-item${it.done ? ' done' : ''}">${it.done ? '✓ ' : '○ '}${it.txt}</li>`).join('');
    }

    updateExplorerHUD() {
      const doneCount = Object.values(this.progress).filter(Boolean).length;
      const countEl = document.getElementById('sealCountText');
      if (countEl) countEl.textContent = `${doneCount} / 7`;
      document.querySelectorAll('#cityMilestoneDots .seal-dot').forEach((d) => {
        d.classList.toggle('awakened', !!this.progress[d.getAttribute('data-task')]);
      });

      const strip = document.getElementById('exploreRelicStrip');
      const cSeal = document.getElementById('chipSeal'), cKey = document.getElementById('chipKey'), cClue = document.getElementById('chipClue');
      if (cSeal) cSeal.hidden = !this.progress.guardian;
      if (cKey) cKey.hidden = !this.treasureState.hasKey;
      if (cClue) cClue.hidden = !this.libraryState.clueUnlocked;
      if (strip) strip.hidden = !(this.progress.guardian || this.treasureState.hasKey || this.libraryState.clueUnlocked);

      const obj = document.getElementById('exploreObjective');
      if (obj) {
        if (!this.progress.gate) obj.textContent = 'Rotate both mechanical wheels to unseal the Ancient Gate';
        else if (this.progress.puzzle) obj.textContent = 'City Awakened! Explore freely or return to Coach 0 to continue';
        else obj.textContent = `Explore the Sanctuary (${doneCount}/7 milestones) & align the Central Mechanism`;
      }
      this.renderJournal();
    }

    // ------------------------------------------------------------------------
    // 17. FRAME UPDATE: ANIMATIONS, PHYSICS & WALL-SAFE CAMERA
    // ------------------------------------------------------------------------
    updateAmbient(delta, elapsed) {
      if (this.rayMat) this.rayMat.uniforms.uTime.value = elapsed;
      if (this.feedbackTimer > 0) {
        this.feedbackTimer -= delta;
        if (this.feedbackTimer <= 0) { const el = document.getElementById('exploreFeedbackPill'); if (el) el.hidden = true; }
      }

      if (this.gateState.wheels[0] && this.gateState.wheelAngles[0] < Math.PI * 2) {
        this.gateState.wheelAngles[0] += delta * 2.8;
        this.gateState.wheelMeshes[0].rotation.z = this.gateState.wheelAngles[0];
      }
      if (this.gateState.wheels[1] && this.gateState.wheelAngles[1] < Math.PI * 2) {
        this.gateState.wheelAngles[1] += delta * 2.8;
        this.gateState.wheelMeshes[1].rotation.z = -this.gateState.wheelAngles[1];
      }
      if (this.gateState.opening && this.gateState.openT < 1.0) {
        this.gateState.openT = Math.min(1.0, this.gateState.openT + delta * 0.42);
        const s = this.gateState.openT * this.gateState.openT * (3 - 2 * this.gateState.openT);
        this.gateState.doorLeft.position.z = -14.95 - s * 4.5;
        this.gateState.doorRight.position.z = -10.25 + s * 4.5;
        for (let g of this.gateState.gears) g.rotation.x += delta * 1.8;
        if (this.gateState.openT >= 1.0 && this.gateState.collider) this.gateState.collider.active = false;
      }

      if (this.guardianState.activated) {
        for (const em of this.guardianState.eyes) em.emissiveIntensity += (1.6 - em.emissiveIntensity) * Math.min(1, delta * 1.5);
        if (this.guardianState.eyeLight) this.guardianState.eyeLight.intensity += (1.9 - this.guardianState.eyeLight.intensity) * Math.min(1, delta * 1.5);
        if (this.guardianState.holoGroup) {
          this.guardianState.holoGroup.rotation.y += delta * 0.9;
          this.guardianState.holoGroup.children[0].rotation.x += delta * 1.2;
          this.guardianState.holoGroup.children[1].rotation.z -= delta * 1.0;
        }
        if (this.guardianState.playingSeq) {
          this.guardianState.seqTimer += delta;
          if (this.guardianState.seqTimer >= 3.8) {
            this.guardianState.playingSeq = false; this.progress.guardian = true;
            this.showFeedback('Guardian Memory Awakened — Guardian Crest granted!');
            this.updateExplorerHUD();
          }
        }
      }

      if (this.coralState.passageOpened && this.coralState.passageOpenT < 1.0) {
        this.coralState.passageOpenT = Math.min(1.0, this.coralState.passageOpenT + delta * 0.65);
      }
      for (const kb of this.coralState.kelpCurtain) {
        const s = this.coralState.passageOpenT;
        kb.position.z = kb.userData.baseZ + kb.userData.side * s * 3.2;
        kb.rotation.x = kb.userData.side * s * 0.5 + Math.sin(elapsed * 1.4 + kb.userData.phase) * 0.08;
      }
      if (this.coralState.fishAttractTimer > 0) this.coralState.fishAttractTimer -= delta;
      if (this.bellState.fishScatterTimer > 0) this.bellState.fishScatterTimer -= delta;

      if (this.treasureState.unlocked) {
        if (this.treasureState.chestOpenT < 1.0) {
          this.treasureState.chestOpenT = Math.min(1.0, this.treasureState.chestOpenT + delta * 1.15);
          const s = this.treasureState.chestOpenT * this.treasureState.chestOpenT * (3 - 2 * this.treasureState.chestOpenT);
          this.treasureState.lidPivot.rotation.x = -s * 1.65;
          this.treasureState.chestLight.intensity = s * 1.5;
        }
        if (this.treasureState.artefactGroup) {
          this.treasureState.artefactGroup.position.y = 0.55 + this.treasureState.chestOpenT * 0.72 + Math.sin(elapsed * 2.0) * 0.06;
          this.treasureState.artefactGroup.rotation.y += delta * 0.9;
        }
      } else if (this.treasureState.keyMesh && this.treasureState.keyMesh.visible) {
        this.treasureState.keyMesh.rotation.y += delta * 1.1;
      }

      if (this.bellState.amplitude > 0.002 && this.bellState.bellPivot) {
        this.bellState.swingTimer += delta;
        this.bellState.amplitude *= Math.exp(-delta * 0.42);
        this.bellState.bellPivot.rotation.z = Math.sin(this.bellState.swingTimer * 3.2) * this.bellState.amplitude;
      }
      if (this.bellState.pulseTimer > 0 && this.bellState.pulseRing) {
        this.bellState.pulseTimer += delta;
        const pt = this.bellState.pulseTimer / 2.2;
        if (pt >= 1.0) { this.bellState.pulseTimer = 0; this.bellState.pulseRing.material.opacity = 0; }
        else { this.bellState.pulseRing.scale.setScalar(1 + pt * 14); this.bellState.pulseRing.material.opacity = (1 - pt) * 0.42; }
      }

      for (let i = 0; i < 3; i++) {
        const target = -Math.PI * 0.5 - (this.puzzleState.dialIndices[i] + 0.5) * (Math.PI * 0.5);
        this.puzzleState.dialCurrentAngles[i] += (target - this.puzzleState.dialCurrentAngles[i]) * Math.min(1, delta * 9.0);
        if (this.puzzleState.dialMeshes[i]) this.puzzleState.dialMeshes[i].rotation.y = this.puzzleState.dialCurrentAngles[i];
      }
      if (this.puzzleState.solved && this.puzzleState.cityIllumT < 1.0) {
        this.puzzleState.cityIllumT = Math.min(1.0, this.puzzleState.cityIllumT + delta * 0.5);
        const t = this.puzzleState.cityIllumT;
        for (const cm of this.conduitMats) { cm.color.setHex(0xd99b26); cm.emissive.setHex(0xb45309); cm.emissiveIntensity = 0.20 + t * 0.52; }
        for (const bm of this.avenueBraziers) { bm.emissive.setHex(0xfbbf24); bm.emissiveIntensity = Math.max(bm.emissiveIntensity, 0.25 + t * 0.95); }
        if (this.puzzleState.spireGroup) { this.puzzleState.spireGroup.position.y = 1.4 + t * 1.9; this.puzzleState.spireGroup.rotation.y += delta * 1.2; }
        if (this.puzzleState.spireOrb) { this.puzzleState.spireOrb.material.emissive.setHex(0xfbbf24); this.puzzleState.spireOrb.material.emissiveIntensity = 0.4 + t * 1.1; }
      }

      for (const kb of this.cityKelp) kb.rotation.z = Math.sin(elapsed * 1.2 + kb.userData.phase) * 0.16;
      for (const fish of this.cityFish) {
        const fd = fish.userData;
        let speedBoost = 1.0;
        let tx = fd.cx + Math.cos(fd.ang) * fd.rx, tz = fd.cz + Math.sin(fd.ang) * fd.rz;
        if (this.bellState.fishScatterTimer > 0) speedBoost = 2.6;
        else if (this.coralState.fishAttractTimer > 0 && this.coralState.fishAttractTarget) {
          tx = THREE.MathUtils.lerp(tx, this.coralState.fishAttractTarget.x + Math.cos(fd.ang * 2) * 3.5, 0.45);
          tz = THREE.MathUtils.lerp(tz, this.coralState.fishAttractTarget.z + Math.sin(fd.ang * 2) * 3.5, 0.45);
        }
        fd.ang += fd.spd * speedBoost * delta;
        const ny = fd.cy + Math.sin(elapsed * 1.2 + fd.phase) * 0.7;
        const dx = tx - fish.position.x, dz = tz - fish.position.z;
        fish.position.set(tx, ny, tz);
        if (dx * dx + dz * dz > 0.0001) fish.rotation.y = Math.atan2(dx, dz);
        fd.tailPivot.rotation.y = Math.sin(elapsed * 8.5 * speedBoost + fd.phase) * 0.45;
      }
      for (const jf of this.cityJellies) {
        const jd = jf.userData, p = Math.max(0, Math.sin(elapsed * 1.4 + jd.phase));
        jf.scale.set(1 - p * 0.14, 1 + p * 0.2, 1 - p * 0.14);
        jf.position.y = jd.baseY + Math.sin(elapsed * 0.55 + jd.phase) * 1.4;
      }
    }

    snapExplorerCamera() {
      const fwdX = Math.cos(this.camYaw), fwdZ = Math.sin(this.camYaw);
      const ax = this.playerPos.x, ay = this.playerPos.y + 1.55, az = this.playerPos.z;
      const safe = this.clampCameraAgainstWalls(ax, ay, az, ax - fwdX * this.camDist, this.playerPos.y + 2.0 + Math.sin(this.camPitch) * this.camDist * 0.72, az - fwdZ * this.camDist);
      this.camCurrentWorld.set(safe.x, safe.y, safe.z).applyMatrix4(this.cityMatrix);
      this.camLookWorld.set(ax + fwdX * 1.6, ay, az + fwdZ * 1.6).applyMatrix4(this.cityMatrix);
      this.camera.position.copy(this.camCurrentWorld);
      this.camera.lookAt(this.camLookWorld);
    }

    updatePlayerAndCamera(delta, elapsed) {
      if (!this.active) return;

      if (this.guardianState.playingSeq) {
        this._vCamTarget.set(42.0, 4.4, -15.5).applyMatrix4(this.cityMatrix);
        this._vLookTarget.set(47.0, 5.8, -28.0).applyMatrix4(this.cityMatrix);
        const d = 1.0 - Math.exp(-3.4 * delta);
        this.camCurrentWorld.lerp(this._vCamTarget, d); this.camLookWorld.lerp(this._vLookTarget, d);
        this.camera.position.copy(this.camCurrentWorld); this.camera.lookAt(this.camLookWorld);
        this.evaluateNearbyInteraction();
        return;
      }

      let inFwd = 0, inStrafe = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) inFwd += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) inFwd -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) inStrafe += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) inStrafe -= 1;
      if (this.keys['KeyQ']) this.camYaw -= delta * 1.8;
      if (this.keys['KeyC']) this.camYaw += delta * 1.8;
      if (Math.abs(this.joyVec.x) > 0.08 || Math.abs(this.joyVec.y) > 0.08) { inStrafe += this.joyVec.x; inFwd -= this.joyVec.y; }

      const len = Math.hypot(inFwd, inStrafe);
      const isRun = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
      const targetSpd = len > 0.08 ? (isRun ? 11.0 : 6.6) : 0.0;
      this.moveSpeedCurrent += (targetSpd - this.moveSpeedCurrent) * Math.min(1, delta * 9.5);

      if (len > 0.08) {
        const nf = inFwd / Math.max(1, len), ns = inStrafe / Math.max(1, len);
        const fX = Math.cos(this.camYaw), fZ = Math.sin(this.camYaw);
        const vx = fX * nf + (-fZ) * ns, vz = fZ * nf + fX * ns;
        this.playerPos.x += vx * this.moveSpeedCurrent * delta;
        this.playerPos.z += vz * this.moveSpeedCurrent * delta;
        this.resolveCollisions(this.playerPos);

        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, delta * 11.0);
        this.walkCycle += delta * this.moveSpeedCurrent * 1.38;
      }

      const floorY = this.computeFloorHeight(this.playerPos.x, this.playerPos.z);
      this.playerPos.y += (floorY - this.playerPos.y) * Math.min(1, delta * 14.0);
      this.playerGroup.position.copy(this.playerPos);
      this.playerGroup.rotation.y = this.playerYaw;

      const p = this.playerParts;
      const moveRatio = Math.min(1.0, this.moveSpeedCurrent / 6.6);
      const runRatio = Math.max(0.0, (this.moveSpeedCurrent - 6.6) / 4.4);
      const swingAmp = 0.52 + runRatio * 0.34, sWave = Math.sin(this.walkCycle), cWave = Math.cos(this.walkCycle);
      const breath = Math.sin(elapsed * 2.1) * 0.025;
      p.spine.rotation.x = THREE.MathUtils.lerp(breath, 0.08 + runRatio * 0.14, moveRatio);
      p.pelvis.position.y = 0.88 + Math.abs(cWave) * 0.04 * moveRatio;
      p.headPivot.rotation.y = Math.sin(elapsed * 0.7) * 0.06 * (1 - moveRatio);

      p.leftLeg.hip.rotation.x = sWave * swingAmp * moveRatio;
      p.rightLeg.hip.rotation.x = -sWave * swingAmp * moveRatio;
      p.leftLeg.knee.rotation.x = Math.max(0, -cWave) * (0.65 + runRatio * 0.4) * moveRatio;
      p.rightLeg.knee.rotation.x = Math.max(0, cWave) * (0.65 + runRatio * 0.4) * moveRatio;

      if (this.interactAnim.type && this.interactAnim.timer < this.interactAnim.duration) {
        this.interactAnim.timer += delta;
        const it = Math.sin((this.interactAnim.timer / this.interactAnim.duration) * Math.PI);
        if (this.interactAnim.type === 'pickup') { p.spine.rotation.x = it * 0.55; p.rightArm.shoulder.rotation.x = -it * 1.15; p.rightArm.elbow.rotation.x = -it * 0.35; }
        else if (this.interactAnim.type === 'hand_seal' || this.interactAnim.type === 'inspect') { p.rightArm.shoulder.rotation.x = -it * 1.35; p.rightArm.elbow.rotation.x = -it * 0.30; }
        else if (this.interactAnim.type === 'wheel_turn') { p.leftArm.shoulder.rotation.x = -it * 1.2; p.rightArm.shoulder.rotation.x = -it * 1.2; p.spine.rotation.y = Math.sin(it * 4.0) * 0.22; }
        else if (this.interactAnim.type === 'pull_bell') { p.rightArm.shoulder.rotation.x = -it * 2.2; p.leftArm.shoulder.rotation.x = -it * 1.8; }
      } else {
        this.interactAnim.type = null; p.spine.rotation.y = 0;
        p.leftArm.shoulder.rotation.x = -sWave * swingAmp * 0.72 * moveRatio;
        p.rightArm.shoulder.rotation.x = sWave * swingAmp * 0.72 * moveRatio;
        p.leftArm.elbow.rotation.x = -0.18 - Math.max(0, sWave) * 0.35 * moveRatio;
        p.rightArm.elbow.rotation.x = -0.18 - Math.max(0, -sWave) * 0.35 * moveRatio;
      }

      const fwdX = Math.cos(this.camYaw), fwdZ = Math.sin(this.camYaw);
      const ax = this.playerPos.x, ay = this.playerPos.y + 1.55, az = this.playerPos.z;
      const safe = this.clampCameraAgainstWalls(ax, ay, az, ax - fwdX * this.camDist, this.playerPos.y + 2.0 + Math.sin(this.camPitch) * this.camDist * 0.72, az - fwdZ * this.camDist);
      this._vCamTarget.set(safe.x, safe.y, safe.z).applyMatrix4(this.cityMatrix);
      this._vLookTarget.set(ax + fwdX * 1.6, ay, az + fwdZ * 1.6).applyMatrix4(this.cityMatrix);

      const damp = 1.0 - Math.exp(-9.0 * delta);
      this.camCurrentWorld.lerp(this._vCamTarget, damp); this.camLookWorld.lerp(this._vLookTarget, damp);
      this.camera.position.copy(this.camCurrentWorld); this.camera.lookAt(this.camLookWorld);
      this.evaluateNearbyInteraction();
    }

    // ------------------------------------------------------------------------
    // 18. WEB AUDIO SOUND DESIGN
    // ------------------------------------------------------------------------
    playStoneTurnSound(freq = 180) {
      if (this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now); osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.28);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + 0.32);
      } catch {}
    }

    playDeepRumble() {
      if (this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(72, now); osc.frequency.linearRampToValueAtTime(52, now + 1.8);
        g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
        osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + 2.05);
      } catch {}
    }

    playUnderwaterBellSound() {
      if (this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime, lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 920; lp.connect(ctx.destination);
        for (const [f, amp, dur] of [[146.8, 0.14, 4.8], [293.6, 0.08, 3.6], [352.0, 0.05, 2.8], [440.0, 0.04, 2.2]]) {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'sine'; osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(amp, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(g); g.connect(lp); osc.start(now); osc.stop(now + dur + 0.05);
        }
      } catch {}
    }

    playHarmonicChord(freqs) {
      if (this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime;
        freqs.forEach((f, i) => {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'sine'; osc.frequency.setValueAtTime(f, now + i * 0.09);
          g.gain.setValueAtTime(0.001, now + i * 0.09);
          g.gain.linearRampToValueAtTime(0.065, now + i * 0.09 + 0.12);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
          osc.connect(g); g.connect(ctx.destination); osc.start(now + i * 0.09); osc.stop(now + 2.7);
        });
      } catch {}
    }

    dispose() {
      this.disposed = true;
      this.stopOceanAmbience();
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      const canvas = this.engine.renderer && this.engine.renderer.domElement;
      if (canvas && this._onCanvasDown) canvas.removeEventListener('pointerdown', this._onCanvasDown);
      if (this._onCanvasMove) window.removeEventListener('pointermove', this._onCanvasMove);
      if (this._onCanvasUp) window.removeEventListener('pointerup', this._onCanvasUp);
      const joyBase = document.getElementById('joystickBase');
      if (joyBase && this._onJoyDown) joyBase.removeEventListener('pointerdown', this._onJoyDown);
      if (this._onJoyMove) window.removeEventListener('pointermove', this._onJoyMove);
      if (this._onJoyUp) window.removeEventListener('pointerup', this._onJoyUp);

      for (const g of this.disposables.geoms) g.dispose();
      for (const m of this.disposables.mats) m.dispose();
      for (const t of this.disposables.texs) t.dispose();
      if (this.cityGroup && this.cityGroup.parent) this.cityGroup.parent.remove(this.cityGroup);
    }
  }

  window.LostCityStation = LostCityStation;
})();
