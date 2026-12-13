/**
 * STATION 1 — THE LOST UNDERWATER CITY (Dedicated to Estelle)
 * Unified, Realistic Underwater Exploration Sanctuary anchored at stationHooks.stationOneU.
 *
 * Connected World & Progression (No Secret Chamber):
 *  - Female Explorer Character ("Estelle") with natural proportions, flowing ponytail, contact shadow,
 *    idle/walk/run/turn/interaction animations & wall-safe third-person camera.
 *  - Location 1: The Living Gate (3 forecourt hydraulic valves + E-S-T-E-L-L-E channel reliefs + twin multi-turn geared capstan wheels & stone counterweights)
 *  - Location 2: The Awakening Guardian (Sculpted multi-part colossus awakened step-by-step via 6 spatial shrines)
 *  - Location 3: The Memory Explorer (2-level vaulted scriptorium with walkable stairs & 6 physical 3D openable hardcover books grounded in shared.js)
 *  - Location 4: The Living Coral Symphony (3-tier reef, curved 3D kelp ribbons, 5 harmonic coral colonies, boid schooling fish, extending stone bridge)
 *  - Location 5: The Personal Treasure (3D seal pillars -> Main Letter Vault; Dual crystal light prisms -> Photo Keepsake Casket)
 *  - Location 6: The Bell of a Thousand Stars (2-tier walkable belfry, twin anchor chains, mid-landing windlass, physical clapper strike, acoustic waves & ESTELLE constellation)
 */
(function () {
  'use strict';

  const VAULT_GLYPHS = [
    { key: 'moon', glyph: '☽', name: 'Moon Seal' },
    { key: 'star', glyph: '✦', name: 'Star Seal' },
    { key: 'tide', glyph: '〰', name: 'Tide Seal' }
  ];
  const MAIN_SEAL_TARGET = [0, 1, 2]; // Pillar I: Moon, Pillar II: Star, Pillar III: Tide

  class LostCityStation {
    constructor(engine) {
      this.engine = engine;
      this.scene = engine.scene;
      this.camera = engine.camera;
      this.isMobile = !!engine.isMobile;
      this.isLowPerf = this.isMobile || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
      this.disposed = false;
      this.active = false;

      const anchorU = (engine.stationHooks && typeof engine.stationHooks.stationOneU === 'number')
        ? engine.stationHooks.stationOneU : 0.878;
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

      // Female Explorer State & Third-Person Camera
      this.playerGroup = null;
      this.playerParts = {};
      this.playerPos = new THREE.Vector3(3.4, 0.72, -12.6);
      this.playerYaw = Math.PI * 0.5;
      this.camYaw = 0.0;
      this.camPitch = 0.22;
      this.camDist = 6.6;
      this.camCurrentWorld = new THREE.Vector3();
      this.camLookWorld = new THREE.Vector3();
      this.playerRadius = 0.54;
      this.moveSpeedCurrent = 0;
      this.walkCycle = 0;
      this.interactAnim = { type: null, timer: 0, duration: 0.9 };

      this.keys = {};
      this.joyVec = { x: 0, y: 0 };
      this.isDraggingLook = false;
      this.lookPointerId = null;
      this.joyPointerId = null;
      this.lastLook = { x: 0, y: 0 };

      this.audioMuted = false;
      this.ambienceNodes = null;

      this.progress = {
        gate: false,
        guardian: false,
        library: false,
        coral: false,
        treasure: false,
        bell: false
      };

      // Location 1: The Living Gate (3 Sluice Valves + Twin Multi-Turn Capstans & Counterweights)
      this.gateState = {
        valves: [false, false, false],
        valveNodes: [],
        valveAngles: [0, 0, 0],
        channelMats: [],
        reliefMats: [],
        nameBannerMat: null,
        wheelProgress: [0, 0],     // 0 -> 1 over 3 turns/winds each
        wheelMeshes: [],
        wheelAngles: [0, 0],
        counterweights: [],
        gearMeshes: [],
        lockBars: [],
        doorLeft: null,
        doorRight: null,
        openT: 0,
        opening: false,
        bubblePts: null,
        bubbleTimer: 0,
        collider: null
      };

      // Location 2: The Awakening Guardian (Multi-part Sculpted Colossus + 6 Shrines)
      this.guardianState = {
        qualitiesFound: [false, false, false, false, false, false],
        qualityNodes: [],
        heartMat: null,
        heartCrystal: null,
        rightArmPivot: null,
        shieldMat: null,
        leftArmPivot: null,
        lanternOrb: null,
        lanternMat: null,
        mantleMats: [],
        laurelPetals: [],
        crownMat: null,
        headPivot: null,
        eyes: [],
        eyeLight: null,
        haloGroup: null,
        holoGroup: null,
        seqTimer: 0,
        playingSeq: false,
        awakened: false
      };

      // Location 3: The Memory Explorer (Multi-Level Library + 6 Hinged 3D Openable Tomes)
      this.libraryState = {
        tomesRead: [false, false, false, false, false, false],
        tomeNodes: [],
        activeTomeIdx: -1,
        clueUnlocked: false
      };

      // Location 4: The Living Coral Symphony (5 Harmonic Corals + Kelp Veil + Retracting East Bridge)
      this.coralState = {
        coralsActivated: [false, false, false, false, false],
        coralGroups: [],
        kelpCurtain: [],
        bridgeDeck: null,
        bridgeSlideT: 0,
        passageCollider: null,
        passageOpenT: 0,
        passageOpened: false,
        gardenBloomT: 0,
        gardenLight: null,
        fishAttractTarget: null,
        fishAttractTimer: 0
      };

      // Location 5: The Personal Treasure (3D Seal Pillars + Dual Light Prisms + 2 Treasure Chests)
      this.treasureState = {
        sealPillars: [1, 2, 0], // Starts unaligned from MAIN_SEAL_TARGET [0,1,2]
        sealMeshes: [],
        sealAngles: [0, 0, 0],
        sealUnlocked: false,
        mainClaspSlide: null,
        mainClaspT: 0,
        mainChestLid: null,
        mainScrollMesh: null,
        mainPadlock: null,
        mainOpenT: 0,

        prisms: [0, 2], // Each 0..2; Target [1, 1] focuses both beams onto Small Casket clasp!
        prismMeshes: [],
        prismAngles: [0, 0],
        beamMeshes: [],
        prismUnlocked: false,
        smallClaspSlide: null,
        smallClaspT: 0,
        smallChestLid: null,
        smallCasketCore: null,
        smallPadlock: null,
        smallOpenT: 0,

        vaultLight: null
      };
      this.puzzles = (typeof window.StationTreasurePuzzles !== 'undefined')
        ? new window.StationTreasurePuzzles(this) : null;

      // Location 6: The Bell of a Thousand Stars (3-Stage Belfry + Acoustic Waves + ESTELLE Sky)
      this.bellState = {
        chainsReleased: [false, false],
        chainMeshes: [],
        windlassDone: false,
        windlassMesh: null,
        windlassSpin: 0,
        hoistRopeMat: null,
        rung: false,
        bellPivot: null,
        clapperPivot: null,
        bellLight: null,
        swingTimer: 0,
        amplitude: 0,
        lastHitSide: 0,
        cinematicTimer: 0,
        pulseRings: [],
        waveTimer: 0,
        fishScatterTimer: 0,
        towerLanterns: [],
        cityWaveTimer: 0,
        constellationGroup: null,
        constellationMat: null,
        constellationLineMat: null,
        constellationAlpha: 0
      };

      // Central Plaza Sanctuary Convergence Hub (Responds to 0/6 city progress — No 7th puzzle)
      this.hubState = {
        pillarOrbs: [],
        astrolabeGroup: null,
        spireOrb: null,
        orbitSymbolsGroup: null,
        cityIllumT: 0
      };

      // Environmental Pathway Inscriptions (gentle indirect romantic reflections)
      this.storyPlaques = [];

      this.cityFish = [];
      this.cityJellies = [];
      this.cityKelp = [];
      this.sunRays = [];
      this.avenueBraziers = [];
      this.conduitMats = [];
      this.marineDust = null;
      this.nearbyAction = null;
      this.feedbackTimer = 0;
      this.quoteTimer = 0;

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
    // 1. PROCEDURAL PBR & CARVED RELIEF TEXTURES
    // ------------------------------------------------------------------------
    createProceduralTextures() {
      const sz = 512;

      // Limestone Ashlar + Bump
      const colC = document.createElement('canvas'), bmpC = document.createElement('canvas');
      colC.width = bmpC.width = sz; colC.height = bmpC.height = sz;
      const cCtx = colC.getContext('2d'), bCtx = bmpC.getContext('2d');
      cCtx.fillStyle = '#334656'; cCtx.fillRect(0, 0, sz, sz);
      bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, sz, sz);
      const rows = 8, rowH = sz / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH, off = (r % 2) * 64;
        for (let col = 0; col < 5; col++) {
          const x = col * 128 + off - 64, s = ((r * 19 + col * 37) % 22) - 11;
          cCtx.fillStyle = `rgb(${50 + s},${68 + s},${82 + s})`; cCtx.fillRect(x + 2, y + 2, 124, rowH - 4);
          const bv = 152 + s * 2; bCtx.fillStyle = `rgb(${bv},${bv},${bv})`; bCtx.fillRect(x + 3, y + 3, 122, rowH - 6);
        }
        cCtx.fillStyle = '#19232c'; cCtx.fillRect(0, y, sz, 3);
        bCtx.fillStyle = '#222222'; bCtx.fillRect(0, y, sz, 4);
      }
      for (let i = 0; i < 1100; i++) {
        const px = (i * 197) % sz, py = (i * 313) % sz, rad = 1 + (i % 5);
        cCtx.fillStyle = i % 6 === 0 ? 'rgba(22,68,62,0.28)' : 'rgba(18,28,36,0.22)';
        cCtx.beginPath(); cCtx.arc(px, py, rad * 1.4, 0, Math.PI * 2); cCtx.fill();
        bCtx.fillStyle = i % 2 === 0 ? 'rgba(38,38,38,0.25)' : 'rgba(210,210,210,0.14)';
        bCtx.fillRect(px, py, rad, rad);
      }
      const stoneMap = this.trackTex(new THREE.CanvasTexture(colC));
      stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping; stoneMap.repeat.set(2, 2); stoneMap.encoding = THREE.sRGBEncoding;
      const stoneBump = this.trackTex(new THREE.CanvasTexture(bmpC));
      stoneBump.wrapS = stoneBump.wrapT = THREE.RepeatWrapping; stoneBump.repeat.set(2, 2);

      // Sculpted Basalt/Granite (vertical weathering for statues)
      const gC = document.createElement('canvas'); gC.width = gC.height = 256;
      const gCtx = gC.getContext('2d'); gCtx.fillStyle = '#364b5c'; gCtx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 4) {
        const v = ((x * 29) % 18) - 9;
        gCtx.fillStyle = `rgb(${50 + v},${70 + v},${86 + v})`; gCtx.fillRect(x, 0, 4, 256);
      }
      for (let i = 0; i < 850; i++) {
        gCtx.fillStyle = i % 5 === 0 ? 'rgba(26,74,68,0.22)' : 'rgba(16,26,34,0.18)';
        gCtx.beginPath(); gCtx.arc((i * 149) % 256, (i * 223) % 256, 2 + (i % 4), 0, Math.PI * 2); gCtx.fill();
      }
      const sculptMap = this.trackTex(new THREE.CanvasTexture(gC));
      sculptMap.wrapS = sculptMap.wrapT = THREE.RepeatWrapping; sculptMap.encoding = THREE.sRGBEncoding;

      // Plaza Wet Limestone Mosaic
      const pC = document.createElement('canvas'); pC.width = pC.height = sz;
      const pCtx = pC.getContext('2d'); pCtx.fillStyle = '#1a2d3d'; pCtx.fillRect(0, 0, sz, sz);
      for (let ty = 0; ty < 8; ty++) {
        for (let tx = 0; tx < 8; tx++) {
          const jit = ((tx * 31 + ty * 53) % 16) - 8;
          pCtx.fillStyle = `rgb(${24 + jit},${43 + jit},${59 + jit})`; pCtx.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
        }
      }
      for (let i = 0; i < 1500; i++) {
        pCtx.fillStyle = i % 5 === 0 ? 'rgba(24,66,72,0.20)' : 'rgba(72,102,122,0.10)';
        pCtx.fillRect((i * 151) % sz, (i * 271) % sz, 2 + (i % 4), 2 + (i % 3));
      }
      pCtx.strokeStyle = 'rgba(162,128,68,0.16)'; pCtx.lineWidth = 2;
      pCtx.beginPath(); pCtx.arc(256, 256, 180, 0, Math.PI * 2); pCtx.stroke();
      const plazaMap = this.trackTex(new THREE.CanvasTexture(pC));
      plazaMap.wrapS = plazaMap.wrapT = THREE.RepeatWrapping; plazaMap.repeat.set(6, 6); plazaMap.encoding = THREE.sRGBEncoding;

      // Meandering Coral Bump
      const brC = document.createElement('canvas'); brC.width = brC.height = 256;
      const brCtx = brC.getContext('2d'); brCtx.fillStyle = '#707070'; brCtx.fillRect(0, 0, 256, 256);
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

      // Aged Mahogany Chest Timber
      const wC = document.createElement('canvas'); wC.width = wC.height = 256;
      const wCtx = wC.getContext('2d'); wCtx.fillStyle = '#3b2416'; wCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 2) {
        wCtx.fillStyle = y % 32 < 2 ? '#1a0e07' : (y % 6 === 0 ? 'rgba(20,10,4,0.42)' : 'rgba(92,58,34,0.24)');
        wCtx.fillRect(0, y, 256, 2);
      }
      const woodMap = this.trackTex(new THREE.CanvasTexture(wC));
      woodMap.encoding = THREE.sRGBEncoding;

      // Engraved Gate Lintel Crest Texture ("E · S · T · E · L · L · E")
      const nC = document.createElement('canvas'); nC.width = 1024; nC.height = 192;
      const nCtx = nC.getContext('2d');
      nCtx.fillStyle = '#253545'; nCtx.fillRect(0, 0, 1024, 192);
      nCtx.strokeStyle = '#b48a3e'; nCtx.lineWidth = 4; nCtx.strokeRect(14, 14, 996, 164);
      nCtx.fillStyle = '#f3d07a';
      nCtx.font = '600 74px Georgia, serif';
      nCtx.textAlign = 'center'; nCtx.textBaseline = 'middle';
      nCtx.fillText('E  ·  S  ·  T  ·  E  ·  L  ·  L  ·  E', 512, 98);
      const namePlaqueMap = this.trackTex(new THREE.CanvasTexture(nC));
      namePlaqueMap.encoding = THREE.sRGBEncoding;

      // 4-Quadrant Symbol Dial Texture
      const dC = document.createElement('canvas'); dC.width = 512; dC.height = 128;
      const dCtx = dC.getContext('2d'); dCtx.fillStyle = '#364758'; dCtx.fillRect(0, 0, 512, 128);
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
            dCtx.beginPath(); dCtx.moveTo(cx + Math.cos(ang) * 20, 64 + Math.sin(ang) * 20); dCtx.lineTo(cx + Math.cos(ang) * 30, 64 + Math.sin(ang) * 30); dCtx.stroke();
          }
        } else if (q === 2) {
          for (const oy of [-12, 4, 20]) {
            dCtx.beginPath();
            for (let sx = -26; sx <= 26; sx += 4) { const wy = 64 + oy + Math.sin(sx * 0.22) * 6; if (sx === -26) dCtx.moveTo(cx + sx, wy); else dCtx.lineTo(cx + sx, wy); }
            dCtx.stroke();
          }
        } else {
          dCtx.beginPath(); dCtx.moveTo(cx, 34); dCtx.lineTo(cx, 96); dCtx.stroke();
          dCtx.beginPath(); dCtx.moveTo(cx - 18, 42); dCtx.lineTo(cx - 18, 66); dCtx.lineTo(cx + 18, 66); dCtx.lineTo(cx + 18, 42); dCtx.stroke();
        }
      }
      const dialMap = this.trackTex(new THREE.CanvasTexture(dC));
      dialMap.encoding = THREE.sRGBEncoding;

      return { stoneMap, stoneBump, sculptMap, plazaMap, coralBump, woodMap, namePlaqueMap, dialMap };
    }

    // ------------------------------------------------------------------------
    // 2. MASTER CONNECTED SANCTUARY BUILDER
    // ------------------------------------------------------------------------
    buildCityWorld() {
      const tex = this.createProceduralTextures();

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
        namePlaqueMap: tex.namePlaqueMap,
        dialMap: tex.dialMap
      };
      this.mats = mats;

      const rimKey = new THREE.DirectionalLight(0x7fd4ed, 0.34);
      rimKey.position.set(24, 68, -22);
      this.cityGroup.add(rimKey);

      this.buildTerrainPathsAndStoryPlaques(mats);
      this.buildRailwayStationArchitecture(mats);
      this.buildAncientGate(mats);          // Location 1: The Living Gate (E-S-T-E-L-L-E)
      this.buildGuardianStatue(mats);       // Location 2: The Awakening Guardian (6 Shrines)
      this.buildLostLibrary(mats);          // Location 3: The Memory Explorer (2-Tier Library + 6 3D Books)
      this.buildCoralGarden(mats);          // Location 4: The Living Coral Symphony (5 Corals + Extending Bridge)
      this.buildForgottenTreasure(mats);    // Location 5: The Personal Treasure (3D Seal Pillars + Crystal Prisms)
      this.buildBellTower(mats);            // Location 6: The Bell of a Thousand Stars (3-Stage Belfry)
      this.buildSanctuaryHub(mats);         // Central Convergence Forum (0/6 City Progress Hub)
      this.buildFemaleExplorerCharacter(mats);
      this.buildAmbientOceanLife(mats);
    }

    // ------------------------------------------------------------------------
    // 3. CONNECTED PATHWAYS, BRIDGES, PATH INSCRIPTIONS & DISTANT RUINS
    // ------------------------------------------------------------------------
    buildTerrainPathsAndStoryPlaques(mats) {
      const plaza = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(95.0, 1.4, 84.0)), mats.plaza);
      plaza.position.set(68.0, -1.90, 0);
      this.cityGroup.add(plaza);

      const shelf = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(146, 168, 20, 20)), mats.sand);
      shelf.rotation.x = -Math.PI * 0.5; shelf.position.set(93, -2.05, 0);
      const posAttr = shelf.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const lx = posAttr.getX(i), lz = posAttr.getY(i), wx = lx + 93;
        if (!(wx >= 21 && wx <= 115 && Math.abs(lz) <= 42)) {
          posAttr.setZ(i, Math.sin(wx * 0.10) * 1.15 + Math.cos(lz * 0.10) * 0.95);
        }
      }
      shelf.geometry.computeVertexNormals();
      this.cityGroup.add(shelf);

      // Connected Bronze-Curbed Stone Causeways
      const walkways = [
        [36.5, -6.3, 18.0, 4.4, -0.58],
        [64.0, -14.0, 4.6, 18.0, 0.0],
        [64.0,  14.0, 4.6, 18.0, 0.0],
        [83.5,   0.0, 29.0, 5.2, 0.0]
      ];
      for (const [wx, wz, wl, ww, rotY] of walkways) {
        const curb = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(wl, 0.14, ww)), mats.stone);
        curb.position.set(wx, -1.16, wz); curb.rotation.y = rotY;
        this.cityGroup.add(curb);
      }

      // Stepped Stone Bridge to Coral Garden
      const bridgeDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(5.2, 0.36, 9.0)), mats.stone);
      bridgeDeck.position.set(47.0, -0.96, 13.5);
      const brL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 0.72, 9.0)), mats.stoneDark); brL.position.set(44.6, -0.45, 13.5);
      const brR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 0.72, 9.0)), mats.stoneDark); brR.position.set(49.4, -0.45, 13.5);
      this.cityGroup.add(bridgeDeck, brL, brR);

      // Quiet Pathway Stone Inscription Pillars (optional gentle discoveries along walkways)
      const plaqueSpecs = [
        { x: 40.5, z: -2.5, title: 'Causeway Inscription', msg: 'Some people make even the quietest moments feel special.' },
        { x: 64.0, z: -13.5, title: 'Northern Promontory', msg: 'Not every star needs the sky to shine.' },
        { x: 77.5, z: 3.6, title: 'Avenue Marker', msg: 'Some moments become beautiful simply because of who is part of them.' }
      ];
      const plG = this.trackGeom(new THREE.CylinderGeometry(0.28, 0.36, 1.35, 8));
      const capG = this.trackGeom(new THREE.BoxGeometry(0.65, 0.12, 0.55));
      for (const pl of plaqueSpecs) {
        const st = new THREE.Mesh(plG, mats.sculptStone); st.position.set(pl.x, -0.52, pl.z);
        const top = new THREE.Mesh(capG, mats.bronze); top.position.set(pl.x, 0.20, pl.z); top.rotation.x = 0.25;
        this.cityGroup.add(st, top);
        this.addCircleCollider(pl.x, pl.z, 0.65);
        this.storyPlaques.push(pl);
      }

      // Boundaries
      this.addBoxCollider(-4.0, 2.2, -32.0, 6.0);
      this.addBoxCollider(1.5, 22.0, -31.5, -28.0);
      this.addBoxCollider(1.5, 22.0, 2.2, 6.0);
      this.addBoxCollider(20.0, 115.0, -42.5, -40.2);
      this.addBoxCollider(20.0, 115.0, 40.2, 42.5);
      this.addBoxCollider(112.5, 116.5, -42.0, 42.0);
      this.addBoxCollider(20.0, 22.6, -42.0, -21.0);
      this.addBoxCollider(20.0, 22.6, -3.5, 42.0);

      // Colonnade Ruins (InstancedMesh)
      const colCoords = [
        [33, -34], [33, -23], [33, -2], [33, 10], [33, 22], [33, 34],
        [44, -37], [62, -37], [73, -37], [44, 37], [64, 37], [75, 37], [97, -14], [97, 14]
      ];
      const shaftG = this.trackGeom(new THREE.CylinderGeometry(0.82, 1.02, 9.6, 14));
      const plinthG = this.trackGeom(new THREE.BoxGeometry(2.5, 0.9, 2.5));
      const cCapG = this.trackGeom(new THREE.CylinderGeometry(1.35, 0.88, 0.85, 14));
      const shaftInst = new THREE.InstancedMesh(shaftG, mats.stone, colCoords.length);
      const plInst = new THREE.InstancedMesh(plinthG, mats.stoneDark, colCoords.length);
      const capInst = new THREE.InstancedMesh(cCapG, mats.stoneDark, colCoords.length);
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

      // Distant Viaduct Silhouettes
      const distPierG = this.trackGeom(new THREE.BoxGeometry(3.8, 28, 3.8)), distArchG = this.trackGeom(new THREE.BoxGeometry(3.5, 3.4, 24));
      for (let i = 0; i < 8; i++) {
        const dx = 126 + (i % 3) * 18, dz = -76 + i * 22;
        const pier = new THREE.Mesh(distPierG, mats.stoneDark); pier.position.set(dx, 10, dz);
        this.cityGroup.add(pier);
        if (i < 7 && i % 2 === 0) { const arch = new THREE.Mesh(distArchG, mats.stoneDark); arch.position.set(dx, 22.0, dz + 11); this.cityGroup.add(arch); }
      }

      // Soft Underwater Sun Rays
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
        const ray = new THREE.Mesh(rayG, rayMat); ray.position.set(rx, 21, rz); ray.rotation.set(0.18, ryRot, 0.22);
        this.cityGroup.add(ray); this.sunRays.push(ray);
      }

      // Avenue Braziers
      const brBaseG = this.trackGeom(new THREE.CylinderGeometry(0.32, 0.48, 2.5, 10));
      const brBowlG = this.trackGeom(new THREE.CylinderGeometry(0.55, 0.25, 0.38, 12));
      const brOrbG = this.trackGeom(new THREE.SphereGeometry(0.28, 10, 8));
      for (const bx of [37, 50, 78, 91]) {
        for (const bz of [-6.0, 6.0]) {
          const st = new THREE.Mesh(brBaseG, mats.stoneDark); st.position.set(bx, 0.05, bz);
          const bowl = new THREE.Mesh(brBowlG, mats.bronze); bowl.position.set(bx, 1.42, bz);
          const flameMat = this.trackMat(mats.cyanDim.clone());
          const orb = new THREE.Mesh(brOrbG, flameMat); orb.position.set(bx, 1.72, bz);
          this.cityGroup.add(st, bowl, orb); this.avenueBraziers.push(flameMat);
        }
      }
    }

    // ------------------------------------------------------------------------
    // 4. STATION PLATFORM & VAULTED CANOPY
    // ------------------------------------------------------------------------
    buildRailwayStationArchitecture(mats) {
      const plat = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(14.5, 2.2, 32.0)), mats.stoneDark); plat.position.set(9.25, -0.38, -13.0);
      const deckTop = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(14.2, 0.14, 31.6)), mats.plaza); deckTop.position.set(9.25, 0.68, -13.0);
      const brassCurb = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.36, 0.16, 31.8)), mats.bronze); brassCurb.position.set(2.15, 0.72, -13.0);
      this.cityGroup.add(plat, deckTop, brassCurb);

      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.4, 0.8, 0), new THREE.Vector3(4.5, 6.2, 0),
        new THREE.Vector3(9.5, 8.1, 0), new THREE.Vector3(14.5, 6.2, 0), new THREE.Vector3(16.0, 0.8, 0)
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
        const gRoof = new THREE.Mesh(glassRoofG, mats.glass); gRoof.position.set(9.2, 2.2, gz); this.cityGroup.add(gRoof);
      }

      const benchSeatG = this.trackGeom(new THREE.BoxGeometry(1.1, 0.18, 3.2)), benchLegG = this.trackGeom(new THREE.BoxGeometry(0.9, 0.45, 0.35));
      for (const bz of [-22.5, -3.5]) {
        const seat = new THREE.Mesh(benchSeatG, mats.stone); seat.position.set(11.8, 1.22, bz);
        const l1 = new THREE.Mesh(benchLegG, mats.stoneDark); l1.position.set(11.8, 0.94, bz - 1.2);
        const l2 = new THREE.Mesh(benchLegG, mats.stoneDark); l2.position.set(11.8, 0.94, bz + 1.2);
        this.cityGroup.add(seat, l1, l2);
        this.addBoxCollider(11.0, 12.6, bz - 1.7, bz + 1.7);
      }

      const postG = this.trackGeom(new THREE.CylinderGeometry(0.08, 0.14, 3.1, 10)), cageG = this.trackGeom(new THREE.CylinderGeometry(0.24, 0.18, 0.46, 6));
      for (const lz of [-25.5, -18.5, -7.2, 0.2]) {
        const p = new THREE.Mesh(postG, mats.bronze); p.position.set(5.2, 2.2, lz);
        const c = new THREE.Mesh(cageG, mats.amberGlow); c.position.set(5.2, 3.9, lz);
        this.cityGroup.add(p, c);
      }
      const platLight = new THREE.PointLight(0xfbbf24, 1.25, 24, 1.5); platLight.position.set(8.5, 5.2, -13.0); this.cityGroup.add(platLight);

      const paraG = this.trackGeom(new THREE.BoxGeometry(0.65, 1.2, 10.6));
      const paraN = new THREE.Mesh(paraG, mats.stone); paraN.position.set(16.1, 1.32, -23.0);
      const paraS = new THREE.Mesh(paraG, mats.stone); paraS.position.set(16.1, 1.32, -2.2);
      this.cityGroup.add(paraN, paraS);
      this.addBoxCollider(15.5, 16.8, -29.0, -17.8, true, true);
      this.addBoxCollider(15.5, 16.8, -7.4, 3.2, true, true);

      const stepG = this.trackGeom(new THREE.BoxGeometry(0.96, 0.40, 9.6));
      for (let s = 0; s < 6; s++) {
        const st = new THREE.Mesh(stepG, mats.stone); st.position.set(16.8 + s * 0.88, 0.56 - s * 0.32, -12.6); this.cityGroup.add(st);
      }
      const strG = this.trackGeom(new THREE.BoxGeometry(5.8, 1.6, 0.7));
      const strN = new THREE.Mesh(strG, mats.stoneDark); strN.position.set(19.0, 0.25, -17.7); strN.rotation.z = -0.34;
      const strS = new THREE.Mesh(strG, mats.stoneDark); strS.position.set(19.0, 0.25, -7.5); strS.rotation.z = -0.34;
      this.cityGroup.add(strN, strS);
    }

    // ------------------------------------------------------------------------
    // 5. LOCATION 1: THE LIVING GATE OF ESTELLE (3 Valves + Twin Geared Capstans)
    // ------------------------------------------------------------------------
    buildToothedGearMesh(radius, thickness, teeth, mat) {
      const grp = new THREE.Group();
      const rim = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(radius, radius, thickness, 20)), mat);
      const axle = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 1.6, 12)), this.mats.iron);
      grp.add(rim, axle);
      const cogG = this.trackGeom(new THREE.BoxGeometry(radius * 0.22, thickness * 0.92, radius * 0.24));
      for (let t = 0; t < teeth; t++) {
        const a = (t / teeth) * Math.PI * 2;
        const cog = new THREE.Mesh(cogG, mat);
        cog.position.set(Math.cos(a) * (radius + radius * 0.08), 0, Math.sin(a) * (radius + radius * 0.08));
        cog.rotation.y = -a;
        grp.add(cog);
      }
      return grp;
    }

    buildAncientGate(mats) {
      this.addBoxCollider(21.0, 28.5, -22.8, -21.2, true, true);
      this.addBoxCollider(21.0, 28.5, -3.8, -2.2, true, true);

      const pylonG = this.trackGeom(new THREE.BoxGeometry(3.8, 12.6, 4.4)), wingG = this.trackGeom(new THREE.BoxGeometry(3.4, 10.6, 5.2));
      for (const zSign of [-1, 1]) {
        const pz = -12.6 + zSign * 6.6;
        const pylon = new THREE.Mesh(pylonG, mats.stoneDark); pylon.position.set(27.5, 5.1, pz);
        const cap = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.4, 0.85, 5.0)), mats.stone); cap.position.set(27.5, 11.5, pz);
        const wing = new THREE.Mesh(wingG, mats.stone); wing.position.set(27.5, 4.0, -12.6 + zSign * 10.2);
        this.cityGroup.add(pylon, cap, wing);
        this.addBoxCollider(25.3, 29.6, pz - 2.3, pz + 2.3, true, true);
      }
      this.addBoxCollider(26.4, 28.8, -40.5, -18.0, true, true);
      this.addBoxCollider(26.4, 28.8, -7.2, 40.5, true, true);

      const lintel = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.2, 2.8, 18.8)), mats.stoneDark); lintel.position.set(27.5, 10.4, -12.6);
      const cornice = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.6, 0.55, 19.6)), mats.bronze); cornice.position.set(27.5, 8.95, -12.6);

      // Engraved "E · S · T · E · L · L · E" Relief Plaque (illuminates dynamically by stage!)
      const bannerPlate = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 1.85, 11.6)), mats.stoneDark);
      bannerPlate.position.set(25.45, 5.35, -12.6);
      const bannerMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: mats.namePlaqueMap, emissive: 0xd97706, emissiveMap: mats.namePlaqueMap, emissiveIntensity: 0.14, roughness: 0.42, metalness: 0.35
      }));
      const banner = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(11.2, 1.6)), bannerMat);
      banner.rotation.y = -Math.PI * 0.5; banner.position.set(25.18, 5.35, -12.6);
      this.gateState.nameBannerMat = bannerMat;
      this.cityGroup.add(lintel, cornice, bannerPlate, banner);

      // Three Progressive Relief Inscription Tablets on Archway Face ('E·S', 'T·E·L', 'L·E')
      const relTexts = ['E · S', 'T · E · L', 'L · E'];
      for (let i = 0; i < 3; i++) {
        const rz = -15.6 + i * 3.0;
        const rc = document.createElement('canvas'); rc.width = 256; rc.height = 96;
        const rctx = rc.getContext('2d');
        rctx.fillStyle = '#1e2c3a'; rctx.fillRect(0, 0, 256, 96);
        rctx.strokeStyle = '#9b793e'; rctx.lineWidth = 4; rctx.strokeRect(8, 8, 240, 80);
        rctx.fillStyle = '#fde68a'; rctx.font = '600 40px Georgia, serif';
        rctx.textAlign = 'center'; rctx.textBaseline = 'middle';
        rctx.fillText(relTexts[i], 128, 50);
        const rTex = this.trackTex(new THREE.CanvasTexture(rc)); rTex.encoding = THREE.sRGBEncoding;
        const rMat = this.trackMat(new THREE.MeshStandardMaterial({
          map: rTex, emissive: 0xd97706, emissiveMap: rTex, emissiveIntensity: 0.08, roughness: 0.50
        }));
        const rMesh = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(2.1, 0.78)), rMat);
        rMesh.rotation.y = -Math.PI * 0.5; rMesh.position.set(25.18, 7.25, rz);
        this.cityGroup.add(rMesh);
        this.gateState.reliefMats.push(rMat);
      }

      // Heavy Mechanical Gate Leaves + Retracting Cross-Locking Bronze Bolts
      const doorLeafG = this.trackGeom(new THREE.BoxGeometry(1.3, 9.2, 4.6)), braceG = this.trackGeom(new THREE.BoxGeometry(1.48, 0.35, 4.5));
      const dl = new THREE.Mesh(doorLeafG, mats.stone); dl.position.set(27.5, 3.4, -14.95);
      const brL1 = new THREE.Mesh(braceG, mats.bronze); brL1.position.y = 1.2; dl.add(brL1);
      const brL2 = new THREE.Mesh(braceG, mats.bronze); brL2.position.y = -1.6; dl.add(brL2);

      const dr = new THREE.Mesh(doorLeafG, mats.stone); dr.position.set(27.5, 3.4, -10.25);
      const brR1 = new THREE.Mesh(braceG, mats.bronze); brR1.position.y = 1.2; dr.add(brR1);
      const brR2 = new THREE.Mesh(braceG, mats.bronze); brR2.position.y = -1.6; dr.add(brR2);

      const lockBarG = this.trackGeom(new THREE.BoxGeometry(0.45, 0.32, 3.2));
      const lockL = new THREE.Mesh(lockBarG, mats.gold); lockL.position.set(26.55, 1.4, -14.2);
      const lockR = new THREE.Mesh(lockBarG, mats.gold); lockR.position.set(26.55, 1.4, -11.0);
      this.gateState.lockBars.push(lockL, lockR);
      this.cityGroup.add(dl, dr, lockL, lockR);
      this.gateState.doorLeft = dl; this.gateState.doorRight = dr;
      this.gateState.collider = this.addBoxCollider(26.5, 28.6, -17.6, -7.6, true, true);

      // Meshing Toothed Gears & Vertical Descending Basalt Counterweights
      for (const gz of [-16.6, -8.6]) {
        const g1 = this.buildToothedGearMesh(1.05, 0.26, 12, mats.bronze);
        g1.rotation.z = Math.PI * 0.5; g1.position.set(25.45, 8.2, gz);
        const g2 = this.buildToothedGearMesh(0.68, 0.24, 9, mats.gold);
        g2.rotation.z = Math.PI * 0.5; g2.position.set(25.45, 6.45, gz + (gz < -12 ? -0.45 : 0.45));
        const cw = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.75, 1.4, 0.75)), mats.stoneDark);
        cw.position.set(25.75, 6.2, gz + (gz < -12 ? -1.4 : 1.4));
        const cwBand = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.82, 0.16, 0.82)), mats.bronze);
        cw.add(cwBand);
        this.cityGroup.add(g1, g2, cw);
        this.gateState.gearMeshes.push(g1, g2);
        this.gateState.counterweights.push(cw);
      }

      // STAGE 1: Three Hydraulic Sluice Valves with Glowing Floor Conduits to the Gate
      const valveSpecs = [
        { wx: 22.8, wz: -16.8, title: 'Sluice Valve I · E · S', msg: '“Some names feel familiar before a single word is even spoken.”' },
        { wx: 22.2, wz: -12.6, title: 'Sluice Valve II · T · E · L', msg: '“You gently brighten every room and quiet channel you pass through.”' },
        { wx: 22.8, wz: -8.4,  title: 'Sluice Valve III · L · E', msg: '“Aqueduct pressure full — the twin bronze capstans are now unlatched!”' }
      ];
      const pedG = this.trackGeom(new THREE.CylinderGeometry(0.36, 0.48, 1.08, 8));
      const vRingG = this.trackGeom(new THREE.TorusGeometry(0.38, 0.06, 8, 18));
      const vSpokeG = this.trackGeom(new THREE.CylinderGeometry(0.035, 0.035, 0.74, 6));
      for (let i = 0; i < valveSpecs.length; i++) {
        const vs = valveSpecs[i];
        const ped = new THREE.Mesh(pedG, mats.sculptStone); ped.position.set(vs.wx, -0.66, vs.wz);
        const vGrp = new THREE.Group(); vGrp.position.set(vs.wx, -0.02, vs.wz);
        const vm = this.trackMat(mats.cyanDim.clone());
        vGrp.add(new THREE.Mesh(vRingG, mats.bronze));
        for (let k = 0; k < 2; k++) { const sp = new THREE.Mesh(vSpokeG, vm); sp.rotation.z = k * Math.PI * 0.5; vGrp.add(sp); }
        vGrp.rotation.x = Math.PI * 0.36; vGrp.rotation.y = Math.PI * 0.5;
        const chMat = this.trackMat(mats.cyanDim.clone());
        const chLen = Math.max(2.2, 26.2 - vs.wx);
        const ch = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(chLen, 0.05, 0.24)), chMat);
        ch.position.set((vs.wx + 26.2) * 0.5, -1.16, vs.wz);
        this.cityGroup.add(ped, vGrp, ch);
        this.addCircleCollider(vs.wx, vs.wz, 0.62);
        this.gateState.valveNodes.push({ id: i, ...vs, group: vGrp, mat: vm });
        this.gateState.channelMats.push(chMat);
      }

      // STAGE 2: Twin Multi-Turn Mechanical Capstan Wheels (3 turns each to hoist counterweights)
      const wheelRimG = this.trackGeom(new THREE.TorusGeometry(0.72, 0.10, 10, 24));
      const wheelHubG = this.trackGeom(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 12));
      const spokeG = this.trackGeom(new THREE.CylinderGeometry(0.05, 0.05, 1.38, 8));
      const capPedG = this.trackGeom(new THREE.CylinderGeometry(0.46, 0.62, 1.38, 10));
      for (let i = 0; i < 2; i++) {
        const wx = 24.8, wz = i === 0 ? -18.2 : -7.0;
        const ped = new THREE.Mesh(capPedG, mats.stoneDark); ped.position.set(wx, -0.50, wz);
        const wGrp = new THREE.Group(); wGrp.position.set(wx, 0.34, wz); wGrp.rotation.y = Math.PI * 0.5;
        const hub = new THREE.Mesh(wheelHubG, mats.stone); hub.rotation.x = Math.PI * 0.5;
        wGrp.add(new THREE.Mesh(wheelRimG, mats.bronze), hub);
        for (let s = 0; s < 4; s++) { const sp = new THREE.Mesh(spokeG, mats.gold); sp.rotation.z = (s / 4) * Math.PI; wGrp.add(sp); }
        this.cityGroup.add(ped, wGrp);
        this.addCircleCollider(wx, wz, 0.85);
        this.gateState.wheelMeshes.push(wGrp);
      }

      // Gate Sea-Floor Rising Bubble Plumes (bursts when gate unseals)
      const bCnt = 48, bArr = new Float32Array(bCnt * 3);
      for (let i = 0; i < bCnt; i++) {
        bArr[i * 3] = 26.8 + (Math.random() - 0.5) * 1.4;
        bArr[i * 3 + 1] = -0.8 + Math.random() * 5.5;
        bArr[i * 3 + 2] = -16.8 + Math.random() * 8.4;
      }
      const bGeo = this.trackGeom(new THREE.BufferGeometry()); bGeo.setAttribute('position', new THREE.BufferAttribute(bArr, 3));
      const bMat = this.trackMat(new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.24, transparent: true, opacity: 0, depthWrite: false }));
      this.gateState.bubblePts = new THREE.Points(bGeo, bMat);
      this.cityGroup.add(this.gateState.bubblePts);
    }

    // ------------------------------------------------------------------------
    // 6. LOCATION 2: THE AWAKENING GUARDIAN (Sculpted Multi-Part Colossus + 6 Shrines)
    // ------------------------------------------------------------------------
    buildGuardianStatue(mats) {
      const gx = 47, gz = -30;
      const grp = new THREE.Group(); grp.position.set(gx, -1.20, gz);

      const step1 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(5.2, 5.8, 0.72, 12)), mats.stoneDark); step1.position.y = 0.36;
      const step2 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(4.0, 4.5, 0.95, 12)), mats.stone); step2.position.y = 1.18;
      grp.add(step1, step2);

      // Sculpted Pleated Lower Robe (radial wave in vertex radius for cloth drapery)
      const robePts = [new THREE.Vector2(2.32, 0), new THREE.Vector2(2.08, 1.3), new THREE.Vector2(1.82, 2.7), new THREE.Vector2(1.48, 4.0), new THREE.Vector2(1.64, 4.5)];
      const robeGeo = this.trackGeom(new THREE.LatheGeometry(robePts, 28));
      const rPos = robeGeo.attributes.position;
      for (let i = 0; i < rPos.count; i++) {
        const vx = rPos.getX(i), vz = rPos.getZ(i), vy = rPos.getY(i);
        const ang = Math.atan2(vz, vx), fold = 1.0 + Math.sin(ang * 10.0) * 0.045 * (1.0 - vy / 5.0);
        rPos.setX(i, vx * fold); rPos.setZ(i, vz * fold);
      }
      robeGeo.computeVertexNormals();
      const robe = new THREE.Mesh(robeGeo, mats.sculptStone); robe.position.y = 1.66; grp.add(robe);

      // Sculpted Upper Cuirass Torso + Draped Diagonal Mantle Veins (Creativity = #3)
      const torso = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(1.56, 1.34, 2.55, 20)), mats.stoneDark);
      torso.scale.set(1.26, 1, 0.82); torso.position.y = 6.90;
      grp.add(torso);

      const veinCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.32, 7.8, 0.72), new THREE.Vector3(-0.32, 7.1, 1.18),
        new THREE.Vector3(0.55, 6.2, 1.14), new THREE.Vector3(1.22, 5.5, 0.72)
      ]);
      const veinMat = this.trackMat(mats.cyanDim.clone());
      const sash = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(veinCurve, 22, 0.10, 8, false)), veinMat);
      grp.add(sash);
      this.guardianState.mantleMats.push(veinMat);

      // 1) Kindness -> Chest Heart Chamber (#0)
      const heartMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xf43f5e, emissiveIntensity: 0.06, roughness: 0.35 }));
      const heartCrystal = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.46, 0)), heartMat);
      heartCrystal.scale.set(0.85, 1.15, 0.65); heartCrystal.position.set(0, 7.25, 1.30);
      const heartRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.56, 0.07, 8, 22)), mats.bronze);
      heartRing.position.set(0, 7.25, 1.26);
      grp.add(heartCrystal, heartRing);
      this.guardianState.heartMat = heartMat; this.guardianState.heartCrystal = heartCrystal;

      // 2) Courage -> Right Arm & Sculpted Bronze Shield (#1)
      const rPivot = new THREE.Group(); rPivot.position.set(-2.05, 7.85, 0.0);
      const paulR = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.86, 14, 12)), mats.stoneDark); paulR.scale.set(1.12, 0.78, 1.0);
      const armR = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.44, 0.36, 2.55, 12)), mats.sculptStone); armR.position.set(-0.18, -1.35, 0.2);
      const shieldMat = this.trackMat(mats.bronze.clone());
      const shield = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(1.15, 1.15, 0.18, 20)), shieldMat);
      shield.rotation.z = Math.PI * 0.5; shield.position.set(-0.55, -2.05, 0.45);
      const shBoss = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.28, 10, 8)), mats.gold); shBoss.position.set(-0.66, -2.05, 0.45);
      rPivot.add(paulR, armR, shield, shBoss);
      rPivot.rotation.x = 0.15; rPivot.rotation.z = 0.08;
      grp.add(rPivot);
      this.guardianState.rightArmPivot = rPivot; this.guardianState.shieldMat = shieldMat;

      // 3) Curiosity -> Left Arm & Hanging Filigree Lantern (#2)
      const lPivot = new THREE.Group(); lPivot.position.set(2.05, 7.85, 0.0);
      const paulL = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.86, 14, 12)), mats.stoneDark); paulL.scale.set(1.12, 0.78, 1.0);
      const armL = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.44, 0.36, 2.55, 12)), mats.sculptStone); armL.position.set(0.18, -1.35, 0.2);
      const lanMat = this.trackMat(mats.cyanDim.clone());
      const lanternOrb = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.40, 0)), lanMat); lanternOrb.position.set(0.25, -2.75, 0.35);
      const lanCage = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.46, 0.04, 6, 14)), mats.bronze); lanCage.position.set(0.25, -2.75, 0.35);
      lPivot.add(paulL, armL, lanternOrb, lanCage);
      lPivot.rotation.x = -0.10;
      grp.add(lPivot);
      this.guardianState.leftArmPivot = lPivot; this.guardianState.lanternOrb = lanternOrb; this.guardianState.lanternMat = lanMat;

      // 5 & 6) Sculpted Articulated Head Pivot + Blooming Laughter Laurel Crown + Celestial Halo (#4, #5)
      const hPivot = new THREE.Group(); hPivot.position.set(0, 8.35, 0.05);
      const head = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.84, 18, 16)), mats.sculptStone); head.scale.set(0.86, 1.16, 0.96); head.position.set(0, 0.85, 0.08);
      const brow = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.95, 0.16, 0.32)), mats.stoneDark); brow.position.set(0, 1.10, 0.72);
      const nose = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.14, 0.36, 0.22)), mats.sculptStone); nose.position.set(0, 0.85, 0.88);
      const chin = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.36, 10, 8)), mats.sculptStone); chin.position.set(0, 0.38, 0.62);
      const crownMat = this.trackMat(mats.bronze.clone());
      const crownRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.76, 0.10, 8, 20)), crownMat); crownRing.rotation.x = Math.PI * 0.5; crownRing.position.set(0, 1.52, 0.08);
      hPivot.add(head, brow, nose, chin, crownRing);

      // Laurel Petals around Crown (bloom outward when Laughter #4 activates!)
      const petalG = this.trackGeom(new THREE.ConeGeometry(0.14, 0.58, 6));
      for (let p = 0; p < 10; p++) {
        const ang = (p / 10) * Math.PI * 2;
        const pPivot = new THREE.Group();
        pPivot.position.set(Math.cos(ang) * 0.76, 1.52, 0.08 + Math.sin(ang) * 0.76);
        pPivot.rotation.y = -ang;
        const pMesh = new THREE.Mesh(petalG, crownMat); pMesh.position.y = 0.26;
        pPivot.add(pMesh); pPivot.rotation.z = -0.15;
        hPivot.add(pPivot);
        this.guardianState.laurelPetals.push(pPivot);
      }

      const eyeG = this.trackGeom(new THREE.BoxGeometry(0.22, 0.10, 0.10));
      for (const ex of [-0.26, 0.26]) {
        const eMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xf59e0b, emissiveIntensity: 0.0, roughness: 0.30 }));
        const eye = new THREE.Mesh(eyeG, eMat); eye.position.set(ex, 0.98, 0.82); hPivot.add(eye); this.guardianState.eyes.push(eMat);
      }
      grp.add(hPivot);
      this.guardianState.headPivot = hPivot;
      this.guardianState.crownMat = crownMat;

      const eyeLight = new THREE.PointLight(0xfbbf24, 0.0, 24, 1.5); eyeLight.position.set(0, 9.2, 2.6); grp.add(eyeLight);
      this.guardianState.eyeLight = eyeLight;

      // Six Spatially Spread Quality Shrines Across Northern Ruins
      const qualities = [
        { name: 'Kindness',   dx: -9.5, dz: 4.0,  msg: 'Kindness awakens the Guardian Heart — “A little kindness makes the whole world gentler.”' },
        { name: 'Courage',    dx: -7.8, dz: 9.8,  msg: 'Courage raises the Guardian Shield — “Calm and brave through whatever lies ahead.”' },
        { name: 'Curiosity',  dx: -3.2, dz: 11.4, msg: 'Curiosity kindles the Lantern — “Notice the quiet details that bring small wonders to life.”' },
        { name: 'Creativity', dx:  3.2, dz: 11.4, msg: 'Creativity lights the Golden Mantle — “Every thought adds warmth where none existed.”' },
        { name: 'Laughter',   dx:  7.8, dz: 9.8,  msg: 'Laughter blooms the Laurel Crown — “Unexpected laughs turning ordinary days brighter.”' },
        { name: 'Uniqueness', dx:  9.5, dz: 4.0,  msg: 'Uniqueness wakes the Guardian Gaze — “Completely, unapologetically yourself.”' }
      ];
      const shrinePedG = this.trackGeom(new THREE.CylinderGeometry(0.46, 0.64, 1.32, 10));
      const prismG = this.trackGeom(new THREE.OctahedronGeometry(0.32, 0));
      for (let i = 0; i < qualities.length; i++) {
        const q = qualities[i];
        const ped = new THREE.Mesh(shrinePedG, mats.sculptStone); ped.position.set(q.dx, 0.66, q.dz);
        const pm = this.trackMat(mats.cyanDim.clone());
        const prism = new THREE.Mesh(prismG, pm); prism.position.set(q.dx, 1.72, q.dz);
        grp.add(ped, prism);
        this.addCircleCollider(gx + q.dx, gz + q.dz, 0.74);
        this.guardianState.qualityNodes.push({ id: i, ...q, wx: gx + q.dx, wz: gz + q.dz, mesh: prism, mat: pm });
      }

      // Celestial Halo & Holographic Quality Projection Group
      const holo = new THREE.Group(); holo.position.set(0, 4.4, 5.8); holo.visible = false;
      const holoMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.72 }));
      const hr1 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.35, 0.05, 8, 32)), holoMat);
      const hr2 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.92, 0.04, 8, 28)), holoMat); hr2.rotation.y = Math.PI * 0.5;
      const hCore = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.42, 0)), holoMat);
      holo.add(hr1, hr2, hCore); grp.add(holo);
      this.guardianState.holoGroup = holo;

      const haloGrp = new THREE.Group(); haloGrp.position.set(0, 9.65, -0.45); haloGrp.visible = false;
      const haloRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(2.1, 0.06, 8, 36)), mats.gold);
      haloGrp.add(haloRing); grp.add(haloGrp);
      this.guardianState.haloGroup = haloGrp;

      this.cityGroup.add(grp);
      this.addBoxCollider(gx - 4.4, gx + 4.4, gz - 4.4, gz + 4.4, true, true);
    }

    // ------------------------------------------------------------------------
    // 7. LOCATION 3: THE MEMORY EXPLORER (2-Level Scriptorium + 6 3D Hinged Tomes)
    // ------------------------------------------------------------------------
    buildOpenable3DBookMesh(mats, coverHex) {
      const grp = new THREE.Group();
      const covMat = this.trackMat(new THREE.MeshStandardMaterial({ color: coverHex, roughness: 0.62, metalness: 0.14 }));
      const pageMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf7edd4, roughness: 0.85, emissive: 0xd97706, emissiveIntensity: 0.08 }));
      const glowMat = this.trackMat(mats.cyanDim.clone());

      // Back Cover & Spine Base (sits hinged on the lectern)
      const backCov = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.68, 0.05, 0.88)), covMat);
      const spine = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.08, 0.14, 0.90)), mats.gold);
      spine.position.set(-0.34, 0.05, 0);
      const basePages = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.62, 0.08, 0.82)), pageMat);
      basePages.position.set(0.01, 0.06, 0);
      grp.add(backCov, spine, basePages);

      // Articulated Front Cover Pivot (rotates open -1.95 rad when Estelle reads it!)
      const frontPivot = new THREE.Group(); frontPivot.position.set(-0.32, 0.10, 0);
      const frontCov = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.68, 0.05, 0.88)), covMat);
      frontCov.position.set(0.32, 0.02, 0);
      const claspGem = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.08, 0)), glowMat);
      claspGem.position.set(0.62, 0.05, 0);
      const coverPages = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.60, 0.04, 0.80)), pageMat);
      coverPages.position.set(0.32, -0.02, 0);
      frontPivot.add(frontCov, claspGem, coverPages);

      // Floating arched paper leaf that fans open smoothly
      const leafPivot = new THREE.Group(); leafPivot.position.set(-0.30, 0.10, 0);
      const leafPage = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.58, 0.014, 0.78)), pageMat);
      leafPage.position.set(0.30, 0.01, 0);
      leafPivot.add(leafPage);

      grp.add(frontPivot, leafPivot);
      return { grp, frontPivot, leafPivot, pageMat, glowMat };
    }

    buildLostLibrary(mats) {
      const lx = 86, lz = -30;
      const libGrp = new THREE.Group(); libGrp.position.set(lx, -1.20, lz);
      const dais = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(25.0, 0.48, 19.0)), mats.stoneDark); dais.position.y = 0.24; libGrp.add(dais);

      const backWall = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(24.4, 9.6, 1.4)), mats.stone); backWall.position.set(0, 4.9, -8.8);
      const sideW = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.4, 9.0, 16.0)), mats.stone); sideW.position.set(-11.8, 4.6, -1.4);
      const sideE = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.4, 9.0, 16.0)), mats.stone); sideE.position.set(11.8, 4.6, -1.4);
      const roofBeam = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(25.2, 1.2, 5.2)), mats.stoneDark); roofBeam.position.set(0, 9.4, -7.0);
      libGrp.add(backWall, sideW, sideE, roofBeam);

      this.addBoxCollider(lx - 12.6, lx + 12.6, lz - 9.8, lz - 7.8, true, true);
      this.addBoxCollider(lx - 12.6, lx - 10.8, lz - 9.0, lz + 6.6, true, true);
      this.addBoxCollider(lx + 10.8, lx + 12.6, lz - 9.0, lz + 6.6, true, true);

      // Upper Mezzanine Scriptorium Deck + Walkable East Stone Staircase
      const mezzDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(18.6, 0.55, 5.2)), mats.stone);
      mezzDeck.position.set(-1.6, 3.60, -5.6); // world y = -1.20 + 3.60 + 0.275 = 2.675
      const railBar = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(15.2, 0.16, 0.24)), mats.bronze);
      railBar.position.set(-2.0, 4.72, -3.15);
      const postG = this.trackGeom(new THREE.CylinderGeometry(0.10, 0.12, 0.92, 8));
      for (let rx = -9.2; rx <= 5.2; rx += 2.4) {
        const post = new THREE.Mesh(postG, mats.stoneDark); post.position.set(rx, 4.25, -3.15); libGrp.add(post);
      }
      libGrp.add(mezzDeck, railBar);

      // Walkable Tiered Staircase on East side (x = 7.4..10.4, z = 4.2 -> -3.0 climbing -1.20 -> 2.65)
      const stairStepG = this.trackGeom(new THREE.BoxGeometry(3.0, 0.44, 0.95));
      for (let s = 0; s < 9; s++) {
        const st = new THREE.Mesh(stairStepG, mats.stoneDark);
        st.position.set(8.9, 0.65 + s * 0.40, 4.2 - s * 0.88);
        libGrp.add(st);
      }
      this.addBoxCollider(lx - 10.8, lx + 6.8, lz - 3.3, lz - 2.9, true, false); // Mezzanine rail guard

      // Instanced Bookshelves & Carved Leather Tomes (Zero Per-Book Draw Call Overhead)
      const shelfG = this.trackGeom(new THREE.BoxGeometry(4.2, 5.8, 1.0)), plankG = this.trackGeom(new THREE.BoxGeometry(4.3, 0.20, 1.15));
      const bookG = this.trackGeom(new THREE.BoxGeometry(0.20, 0.62, 0.46));
      const bookMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, envMapIntensity: 0.22 }));
      const bookPalette = [new THREE.Color(0xb88658), new THREE.Color(0x8e4231), new THREE.Color(0xcba87a), new THREE.Color(0x41685a), new THREE.Color(0x70492f)];
      const bookTransforms = [];
      for (const sx of [-7.5, -2.5, 2.5]) {
        const cb = new THREE.Mesh(shelfG, mats.stoneDark); cb.position.set(sx, 5.4, -7.6); libGrp.add(cb);
        for (const py of [4.2, 5.4, 6.6, 7.8]) {
          const pl = new THREE.Mesh(plankG, mats.stone); pl.position.set(sx, py, -7.45); libGrp.add(pl);
          if (py < 7.7) {
            for (let b = -6; b <= 6; b++) {
              if ((Math.abs(b) + Math.floor(sx)) % 4 === 0) continue;
              bookTransforms.push([sx + b * 0.29, py + 0.40, -7.28, ((b * 7) % 5) * 0.05]);
            }
          }
        }
      }
      const bookInst = new THREE.InstancedMesh(bookG, bookMat, bookTransforms.length), bo = new THREE.Object3D();
      for (let i = 0; i < bookTransforms.length; i++) {
        const [bx, by, bz, tilt] = bookTransforms[i];
        bo.position.set(bx, by, bz); bo.rotation.set(0, 0, tilt); bo.updateMatrix();
        bookInst.setMatrixAt(i, bo.matrix); bookInst.setColorAt(i, bookPalette[i % bookPalette.length]);
      }
      bookInst.instanceMatrix.needsUpdate = true;
      if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
      libGrp.add(bookInst);

      const libLight = new THREE.PointLight(0xfbbf24, 1.15, 25, 1.5); libLight.position.set(-1.0, 6.6, -3.0); libGrp.add(libLight);

      // Six Interactive Physical 3D Openable Memory Books (3 Ground Floor + 3 Upper Mezzanine Gallery)
      // Strictly grounded in shared.js / authentic farewell sentiments (NO invented events!)
      const tomeSpecs = [
        { id: 0, dx: -7.6, dy: 0.48, dz:  2.2, col: 0x7c2d12, title: 'Tome I · Commander',
          sub: 'Hey, Commander — unlike anyone else, you were always just completely, unapologetically yourself.' },
        { id: 1, dx: -2.0, dy: 0.48, dz:  3.0, col: 0x1e3a5f, title: 'Tome II · Honest Conversations',
          sub: 'All the stories shared, random check-ins, and all your silly, wonderful jokes made ordinary days warmer.' },
        { id: 2, dx:  3.2, dy: 0.48, dz:  2.0, col: 0x14532d, title: 'Tome III · Unspoken Understanding',
          sub: 'Honest feelings spoken without fear — a bond felt like two souls quietly understanding each other.' },
        { id: 3, dx: -7.5, dy: 3.85, dz: -5.4, col: 0x581c87, title: 'Tome IV · Quiet Sincerity',
          sub: 'Even across different worlds and paths, your happiness has always meant more than anything else.' },
        { id: 4, dx: -2.0, dy: 3.85, dz: -5.4, col: 0x831843, title: 'Tome V · Wishes for Peace',
          sub: 'May you and your family always share good health, peaceful hearts, and a thousand reasons to smile.' },
        { id: 5, dx:  3.5, dy: 3.85, dz: -5.4, col: 0x78350f, title: 'Tome VI · The Three Sanctuary Seals',
          sub: 'Scriptorium Secret for Location 5 Vault Pillars: Align Moon Seal (☽) · Star Seal (✦) · Tide Seal (〰).' }
      ];
      const lectG = this.trackGeom(new THREE.CylinderGeometry(0.38, 0.52, 1.18, 8));
      for (const tCfg of tomeSpecs) {
        const lect = new THREE.Mesh(lectG, mats.sculptStone); lect.position.set(tCfg.dx, tCfg.dy + 0.59, tCfg.dz);
        const book3D = this.buildOpenable3DBookMesh(mats, tCfg.col);
        book3D.grp.position.set(tCfg.dx, tCfg.dy + 1.24, tCfg.dz);
        book3D.grp.rotation.x = 0.38;
        libGrp.add(lect, book3D.grp);
        this.addCircleCollider(lx + tCfg.dx, lz + tCfg.dz, 0.78);
        this.libraryState.tomeNodes.push({
          ...tCfg,
          wx: lx + tCfg.dx,
          wy: -1.20 + tCfg.dy,
          wz: lz + tCfg.dz,
          baseY: tCfg.dy + 1.24,
          openT: 0,
          isOpen: false,
          book: book3D
        });
      }
      this.cityGroup.add(libGrp);
    }

    // ------------------------------------------------------------------------
    // 8. LOCATION 4: THE LIVING CORAL SYMPHONY (5 Corals, Extruded Kelp & Extending Bridge)
    // ------------------------------------------------------------------------
    createExtrudedKelpGeometry(width, height) {
      const segs = 10;
      const g = new THREE.BoxGeometry(width, height, 0.09, 1, segs, 1);
      g.translate(0, height * 0.5, 0);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i), t = Math.max(0, y / height);
        const taper = 1.0 - t * 0.85;
        pos.setX(i, pos.getX(i) * taper + Math.sin(t * Math.PI * 2.2) * 0.22 * t);
        pos.setZ(i, pos.getZ(i) + Math.cos(t * Math.PI * 1.8) * 0.16 * t);
      }
      g.computeVertexNormals();
      return this.trackGeom(g);
    }

    buildCoralGarden(mats) {
      const cgX = 47, cgZ = 28;
      const cg = new THREE.Group(); cg.position.set(cgX, -1.20, cgZ);

      // Continuous 3-Tier Reef Terraces
      const tLow = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(13.0, 14.8, 0.45, 24)), mats.sand); tLow.position.y = 0.08;
      const tMid = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(7.2, 8.6, 0.55, 18)), mats.stoneDark); tMid.position.set(-2.5, 0.42, -1.5);
      const tHigh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(4.2, 5.2, 0.50, 16)), mats.stone); tHigh.position.set(2.2, 0.72, 2.2);
      cg.add(tLow, tMid, tHigh);

      const gLight = new THREE.PointLight(0x2dd4bf, 0.45, 26, 1.5); gLight.position.set(0, 6.0, 0); cg.add(gLight);
      this.coralState.gardenLight = gLight;

      const brainG = this.trackGeom(new THREE.SphereGeometry(1.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58));
      const plateTierG = this.trackGeom(new THREE.CylinderGeometry(1.45, 0.35, 0.14, 12));
      const coralPal = [0xd45b6d, 0x1e9e92, 0xd49635, 0x825ab8, 0xc084fc];
      const coralMatList = coralPal.map((hex) => this.trackMat(new THREE.MeshStandardMaterial({
        color: hex, bumpMap: mats.coralBump, bumpScale: 0.18, roughness: 0.62, emissive: hex, emissiveIntensity: 0.10, envMapIntensity: 0.24
      })));

      const branchA = this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.18, 0.95, 0.1), new THREE.Vector3(0.58, 1.85, -0.15)
      ]), 10, 0.11, 7, false));
      const branchB = this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.08, 0.75, 0), new THREE.Vector3(-0.38, 1.45, 0.28), new THREE.Vector3(-0.68, 1.95, 0.35)
      ]), 10, 0.09, 7, false));
      const polypG = this.trackGeom(new THREE.SphereGeometry(0.16, 10, 8));

      const ambSpots = [[-10.2, -5.8], [-9.2, 6.8], [0.5, -10.2], [7.2, -9.2], [-4.5, 10.2], [9.2, 7.0]];
      for (let i = 0; i < ambSpots.length; i++) {
        const [ax, az] = ambSpots[i], m = coralMatList[i % coralMatList.length];
        const br = new THREE.Mesh(brainG, m); br.position.set(ax, 0.25, az); br.scale.setScalar(0.85 + (i % 3) * 0.22); cg.add(br);
        const pl = new THREE.Mesh(plateTierG, m); pl.position.set(ax + 0.8, 0.72, az - 0.5); cg.add(pl);
      }

      // Five Harmonic Coral Colonies (Multi-Branch + Expanding Blooming Polyps + Musical Arpeggio)
      const coralSpots = [
        { id: 0, dx: -7.2, dy: 0.35, dz: -2.8, name: 'Crimson Sea Fan',       hex: 0xe14964, notes: [329.6, 392.0, 493.9], msg: 'Not every bloom needs sunlight above the surface to come alive.' },
        { id: 1, dx: -2.4, dy: 0.70, dz: -1.4, name: 'Azure Staghorn Crown',  hex: 0x26b5a5, notes: [392.0, 493.9, 587.3], msg: 'Even ocean currents seem gentler when they pass by here.' },
        { id: 2, dx:  2.2, dy: 0.96, dz:  2.2, name: 'Golden Tide Anemone',   hex: 0xd9922b, notes: [440.0, 523.2, 659.2], msg: 'Beauty is rarely loud — sometimes it settles softly like light in water.' },
        { id: 3, dx:  6.4, dy: 0.35, dz: -3.8, name: 'Starlight Plate Coral', hex: 0xa78bfa, notes: [493.9, 587.3, 739.9], msg: 'An ordinary place becomes extraordinary because of who walks through it.' },
        { id: 4, dx:  0.8, dy: 0.35, dz:  7.8, name: 'Violet Organ-Pipe Reef', hex: 0xec4899, notes: [523.2, 659.2, 783.9], msg: 'Garden Symphony complete — the Living Kelp veil parts and the East Causeway extends!' }
      ];
      for (const cs of coralSpots) {
        const node = new THREE.Group(); node.position.set(cs.dx, cs.dy, cs.dz);
        const cMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: cs.hex, bumpMap: mats.coralBump, bumpScale: 0.16, roughness: 0.52, emissive: cs.hex, emissiveIntensity: 0.14, envMapIntensity: 0.24
        }));
        const baseRock = new THREE.Mesh(this.trackGeom(new THREE.DodecahedronGeometry(1.15, 1)), mats.stoneDark);
        baseRock.scale.set(1.2, 0.52, 1.2); baseRock.position.y = 0.15;
        const meshA = new THREE.Mesh(branchA, cMat), meshB = new THREE.Mesh(branchB, cMat);
        const crownPolyp = new THREE.Mesh(polypG, mats.amberGlow); crownPolyp.position.set(0.58, 1.92, -0.15); crownPolyp.scale.setScalar(0.35);
        const secondPolyp = new THREE.Mesh(polypG, mats.amberGlow); secondPolyp.position.set(-0.68, 2.02, 0.35); secondPolyp.scale.setScalar(0.35);
        node.add(baseRock, meshA, meshB, crownPolyp, secondPolyp);
        cg.add(node);
        this.addCircleCollider(cgX + cs.dx, cgZ + cs.dz, 1.28);
        this.coralState.coralGroups.push({
          ...cs, wx: cgX + cs.dx, wz: cgZ + cs.dz, group: node, mat: cMat,
          polypA: crownPolyp, polypB: secondPolyp, bloomT: 0
        });
      }

      // Grotto Passage East + Living Extruded 3D Kelp Barrier + Extending East Causeway Bridge!
      const archL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.4, 2.6)), mats.stoneDark); archL.position.set(16.0, 4.1, -5.0);
      const archR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.4, 2.6)), mats.stoneDark); archR.position.set(16.0, 4.1, 5.0);
      const archTop = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(3.2, 2.2, 13.4)), mats.stone); archTop.position.set(16.0, 8.4, 0);
      cg.add(archL, archR, archTop);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ - 12.0, cgZ - 3.6, true, true);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ + 3.6, cgZ + 12.0, true, true);

      // Articulated Extending Stone & Bronze Causeway Bridge beyond the East Arch
      const bridgeDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(9.5, 0.45, 5.4)), mats.stone);
      bridgeDeck.position.set(21.2, -1.85, 0); // Starts submerged; rises smoothly to y = 0.08 when all 5 corals sing!
      const bTrim = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(9.6, 0.16, 5.7)), mats.bronze);
      bTrim.position.y = 0.24; bridgeDeck.add(bTrim);
      cg.add(bridgeDeck);
      this.coralState.bridgeDeck = bridgeDeck;

      const bladeG = this.createExtrudedKelpGeometry(0.95, 6.4);
      for (let k = -3; k <= 3; k++) {
        const kb = new THREE.Mesh(bladeG, mats.kelp); kb.position.set(16.0, 0.0, k * 1.05);
        kb.userData = { baseZ: k * 1.05, side: k <= 0 ? -1 : 1, phase: k * 0.7 };
        cg.add(kb); this.coralState.kelpCurtain.push(kb);
      }
      this.coralState.passageCollider = this.addBoxCollider(cgX + 14.8, cgX + 17.2, cgZ - 3.8, cgZ + 3.8, true);
      this.cityGroup.add(cg);
    }

    // ------------------------------------------------------------------------
    // 9. LOCATION 5: THE PERSONAL TREASURE (3D Seal Pillars + Dual Light Prisms)
    // ------------------------------------------------------------------------
    createVaultSealDrumTexture() {
      const c = document.createElement('canvas'); c.width = 512; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#253545'; ctx.fillRect(0, 0, 512, 128);
      for (let q = 0; q < 4; q++) {
        const cx = q * 128 + 64;
        ctx.strokeStyle = '#9b793e'; ctx.lineWidth = 4; ctx.strokeRect(q * 128 + 6, 8, 116, 112);
        ctx.strokeStyle = '#fde68a'; ctx.fillStyle = '#fde68a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        if (q === 0) {
          // Crescent Moon
          ctx.beginPath(); ctx.arc(cx - 4, 64, 24, 0.35, Math.PI * 1.65); ctx.stroke();
          ctx.beginPath(); ctx.arc(cx + 8, 64, 19, 0.45, Math.PI * 1.55); ctx.stroke();
        } else if (q === 1) {
          // Four-Point Celestial Star
          ctx.beginPath();
          ctx.moveTo(cx, 32); ctx.lineTo(cx + 9, 55); ctx.lineTo(cx + 32, 64);
          ctx.lineTo(cx + 9, 73); ctx.lineTo(cx, 96); ctx.lineTo(cx - 9, 73);
          ctx.lineTo(cx - 32, 64); ctx.lineTo(cx - 9, 55); ctx.closePath();
          ctx.fill();
        } else if (q === 2) {
          // Crisp Triple Ocean Tide Waves
          for (const oy of [-14, 2, 18]) {
            ctx.beginPath();
            for (let sx = -26; sx <= 26; sx += 4) {
              const wy = 64 + oy + Math.sin(sx * 0.22) * 6;
              if (sx === -26) ctx.moveTo(cx + sx, wy); else ctx.lineTo(cx + sx, wy);
            }
            ctx.stroke();
          }
        } else {
          // Royal Trident Crest
          ctx.beginPath(); ctx.moveTo(cx, 32); ctx.lineTo(cx, 94); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx - 18, 40); ctx.lineTo(cx - 18, 66); ctx.lineTo(cx + 18, 66); ctx.lineTo(cx + 18, 40); ctx.stroke();
        }
      }
      const tex = this.trackTex(new THREE.CanvasTexture(c));
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    buildForgottenTreasure(mats) {
      const tx = 88, tz = 28;
      const tr = new THREE.Group(); tr.position.set(tx, -1.20, tz);

      // Arched Ruin Vault Framing Both Treasure Boxes
      const wallBack = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.0, 6.4, 18.0)), mats.stoneDark); wallBack.position.set(10.5, 3.1, 0);
      const wallN = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(10.0, 4.8, 1.6)), mats.stone); wallN.position.set(5.5, 2.3, -9.0);
      const wallS = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(10.0, 4.8, 1.6)), mats.stone); wallS.position.set(5.5, 2.3, 9.0);
      tr.add(wallBack, wallN, wallS);
      this.addBoxCollider(tx + 9.2, tx + 11.8, tz - 10.0, tz + 10.0, true, true);
      this.addBoxCollider(tx + 0.5, tx + 10.5, tz - 10.0, tz - 8.0, true, true);
      this.addBoxCollider(tx + 0.5, tx + 10.5, tz + 8.0, tz + 10.0, true, true);

      // Single Shared Vault PointLight (keeps PointLight count well within Ryzen 7320U budget!)
      const vaultLight = new THREE.PointLight(0xfbbf24, 0.35, 18, 1.5);
      vaultLight.position.set(2.8, 3.6, 0.8);
      tr.add(vaultLight);
      this.treasureState.vaultLight = vaultLight;

      // Weathered Urns & Ancient Gold Coins Surrounding the Vault
      const urnPts = [new THREE.Vector2(0.2, 0), new THREE.Vector2(0.45, 0.55), new THREE.Vector2(0.28, 1.05)];
      const urnG = this.trackGeom(new THREE.LatheGeometry(urnPts, 10));
      const u1 = new THREE.Mesh(urnG, mats.stone); u1.position.set(-4.5, 0, -6.8);
      const u2 = new THREE.Mesh(urnG, mats.stone); u2.position.set(6.8, 0, -6.5);
      tr.add(u1, u2);

      const coinG = this.trackGeom(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 10));
      const coinInst = new THREE.InstancedMesh(coinG, mats.gold, 28);
      const co = new THREE.Object3D();
      for (let i = 0; i < 28; i++) {
        const ang = (i * 2.39) % (Math.PI * 2), rad = 1.6 + (i % 5) * 0.34;
        co.position.set(3.2 + Math.cos(ang) * rad, 0.44 + (i % 3) * 0.02, -1.8 + Math.sin(ang) * rad);
        co.rotation.set((i % 3) * 0.12, ang, (i % 2) * 0.08); co.updateMatrix(); coinInst.setMatrixAt(i, co.matrix);
      }
      coinInst.instanceMatrix.needsUpdate = true; tr.add(coinInst);

      // --- A. MAIN TREASURE BOX (x = 91.5, z = 26.2) -> Stage 1 Triple 3D Seal Pillars + Stage 2 Original Letter ---
      const mainDais = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(2.6, 3.1, 0.42, 12)), mats.stone);
      mainDais.position.set(3.5, 0.21, -1.8); tr.add(mainDais);
      const mainBuilt = this.buildChestMesh(mats, 1.0);
      mainBuilt.group.position.set(3.5, 0.42, -1.8);
      mainBuilt.group.rotation.y = -Math.PI * 0.5;
      tr.add(mainBuilt.group);
      this.treasureState.mainChestLid = mainBuilt.lidPivot;
      this.treasureState.mainPadlock = mainBuilt.padlock;
      this.treasureState.mainClaspSlide = mainBuilt.claspSlide;

      const scrollGrp = new THREE.Group(); scrollGrp.position.set(0, 0.55, 0); scrollGrp.visible = false;
      const scrBody = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.16, 0.16, 0.95, 14)), mats.gold);
      scrBody.rotation.z = Math.PI * 0.5;
      scrollGrp.add(scrBody);
      mainBuilt.group.add(scrollGrp);
      this.treasureState.mainScrollMesh = scrollGrp;
      this.addCircleCollider(tx + 3.5, tz - 1.8, 1.45);

      // Three Physical Rotatable Carved Stone Seal Pillars (align to ☽ · ✦ · 〰 to unlatch Main Chest!)
      const sealTex = this.createVaultSealDrumTexture();
      const sealDrumG = this.trackGeom(new THREE.CylinderGeometry(0.52, 0.52, 0.78, 20));
      const sealPlinthG = this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.15, 10));
      const sealPts = [
        { dx: -0.4, dz: -4.4, label: 'Pillar I (Moon)' },
        { dx: -0.8, dz: -1.8, label: 'Pillar II (Star)' },
        { dx: -0.4, dz:  0.6, label: 'Pillar III (Tide)' }
      ];
      for (let i = 0; i < 3; i++) {
        const sp = sealPts[i];
        const ped = new THREE.Mesh(sealPlinthG, mats.sculptStone); ped.position.set(sp.dx, 0.58, sp.dz);
        const drumMat = this.trackMat(new THREE.MeshStandardMaterial({
          map: sealTex, roughness: 0.55, metalness: 0.22, emissive: 0xd97706, emissiveIntensity: 0.08
        }));
        const drum = new THREE.Mesh(sealDrumG, drumMat); drum.position.set(sp.dx, 1.54, sp.dz);
        const startAngle = -Math.PI * 0.5 - (this.treasureState.sealPillars[i] + 0.5) * (Math.PI * 0.5);
        drum.rotation.y = startAngle;
        const ptr = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.11, 0.22, 4)), mats.gold);
        ptr.rotation.z = -Math.PI * 0.5; ptr.position.set(sp.dx - 0.62, 1.54, sp.dz);
        tr.add(ped, drum, ptr);
        this.addCircleCollider(tx + sp.dx, tz + sp.dz, 0.78);
        this.treasureState.sealAngles[i] = startAngle;
        this.treasureState.sealMeshes.push({ id: i, wx: tx + sp.dx, wz: tz + sp.dz, label: sp.label, drum, mat: drumMat });
      }

      // --- B. SMALL TREASURE BOX (x = 90.0, z = 31.8) -> Dual Optical Crystal Prisms + Photo Puzzle ---
      const smallDais = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(1.75, 2.1, 0.52, 10)), mats.sculptStone);
      smallDais.position.set(2.0, 0.26, 3.8); tr.add(smallDais);
      const smallBuilt = this.buildChestMesh(mats, 0.62);
      smallBuilt.group.position.set(2.0, 0.52, 3.8);
      smallBuilt.group.rotation.y = -Math.PI * 0.58;
      tr.add(smallBuilt.group);
      this.treasureState.smallChestLid = smallBuilt.lidPivot;
      this.treasureState.smallPadlock = smallBuilt.padlock;
      this.treasureState.smallClaspSlide = smallBuilt.claspSlide;

      const photoFrameGrp = new THREE.Group(); photoFrameGrp.position.set(0, 0.4, 0); photoFrameGrp.visible = false;
      const locket = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 0.58, 0.08)), mats.gold);
      photoFrameGrp.add(locket);
      smallBuilt.group.add(photoFrameGrp);
      this.treasureState.smallCasketCore = photoFrameGrp;
      this.addCircleCollider(tx + 2.0, tz + 3.8, 1.15);

      // Two Rotatable Crystal Reflector Prisms casting real 3D golden light beams toward Small Casket!
      const prismPedG = this.trackGeom(new THREE.CylinderGeometry(0.36, 0.48, 0.88, 8));
      const crystalG = this.trackGeom(new THREE.OctahedronGeometry(0.28, 0));
      const beamG = this.trackGeom(new THREE.CylinderGeometry(0.035, 0.065, 3.85, 8));
      beamG.translate(0, 1.925, 0); beamG.rotateX(Math.PI * 0.5);
      const prismPts = [
        { dx: -1.6, dz: 2.2, name: 'Optical Crystal North' },
        { dx: -1.6, dz: 5.8, name: 'Optical Crystal South' }
      ];
      for (let i = 0; i < 2; i++) {
        const pp = prismPts[i];
        const ped = new THREE.Mesh(prismPedG, mats.stoneDark); ped.position.set(pp.dx, 0.44, pp.dz);
        const pivot = new THREE.Group(); pivot.position.set(pp.dx, 1.04, pp.dz);
        const pMat = this.trackMat(mats.cyanDim.clone());
        const cryst = new THREE.Mesh(crystalG, pMat);
        const beamMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.42 }));
        const beam = new THREE.Mesh(beamG, beamMat);
        pivot.add(cryst, beam);
        // Base aim angle toward Small Casket (dx: 2.0, dz: 3.8)
        const baseAim = Math.atan2(2.0 - pp.dx, 3.8 - pp.dz);
        const initOffset = (this.treasureState.prisms[i] - 1) * 0.55;
        pivot.rotation.y = baseAim + initOffset;
        tr.add(ped, pivot);
        this.addCircleCollider(tx + pp.dx, tz + pp.dz, 0.72);
        this.treasureState.prismAngles[i] = pivot.rotation.y;
        this.treasureState.prismMeshes.push({ id: i, wx: tx + pp.dx, wz: tz + pp.dz, name: pp.name, baseAim, pivot, mat: pMat });
        this.treasureState.beamMeshes.push(beam);
      }

      this.cityGroup.add(tr);
    }

    buildChestMesh(mats, sc = 1.0) {
      const group = new THREE.Group(); group.scale.setScalar(sc);
      const body = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.1, 0.92, 1.32)), mats.wood); body.position.y = 0.46; group.add(body);
      for (const sx of [-0.95, 0, 0.95]) {
        const strap = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.12, 0.96, 1.36)), mats.bronze); strap.position.set(sx, 0.46, 0); group.add(strap);
      }
      const lockPlate = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.32, 0.36, 0.08)), mats.gold); lockPlate.position.set(0, 0.80, 0.68);
      const claspSlide = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.92, 0.12, 0.10)), mats.bronze);
      claspSlide.position.set(0, 0.94, 0.69);
      const padlock = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12)), mats.iron);
      padlock.rotation.x = Math.PI * 0.5; padlock.position.set(0, 0.68, 0.74);
      group.add(lockPlate, claspSlide, padlock);

      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.92, -0.66);
      const lidCylG = this.trackGeom(new THREE.CylinderGeometry(0.66, 0.66, 2.12, 14, 1, false, 0, Math.PI)); lidCylG.rotateZ(Math.PI * 0.5);
      const lidMesh = new THREE.Mesh(lidCylG, mats.wood); lidMesh.position.set(0, 0, 0.66); lidPivot.add(lidMesh);
      for (const sx of [-0.95, 0, 0.95]) {
        const bArc = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.67, 0.055, 8, 16, Math.PI)), mats.bronze);
        bArc.rotation.y = Math.PI * 0.5; bArc.position.set(sx, 0, 0.66); lidPivot.add(bArc);
      }
      group.add(lidPivot);
      return { group, lidPivot, claspSlide, padlock };
    }

    // ------------------------------------------------------------------------
    // 10. LOCATION 6: THE BELL OF A THOUSAND STARS (3-Stage Belfry + ESTELLE Sky)
    // ------------------------------------------------------------------------
    buildBellTower(mats) {
      const bx = 104, bz = 0;
      const bt = new THREE.Group(); bt.position.set(bx, -1.20, bz);
      const tBase = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(12.8, 0.72, 12.8)), mats.stoneDark); tBase.position.y = 0.36; bt.add(tBase);

      const pierG = this.trackGeom(new THREE.BoxGeometry(2.2, 14.5, 2.2));
      for (const px of [-4.4, 4.4]) {
        for (const pz of [-4.4, 4.4]) {
          const pier = new THREE.Mesh(pierG, mats.stone); pier.position.set(px, 7.5, pz); bt.add(pier);
          this.addBoxCollider(bx + px - 1.25, bx + px + 1.25, bz + pz - 1.25, bz + pz + 1.25, true, true);
        }
      }

      // 2-Level Walkable Galleries: Mid-Landing Windlass Deck (y = 0.85) + Upper Bell Deck (y = 2.85)
      const midDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.8, 0.45, 3.6)), mats.stone);
      midDeck.position.set(1.6, 1.85, -2.4); bt.add(midDeck);
      const upperDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(8.8, 0.52, 4.8)), mats.stone);
      upperDeck.position.set(-0.4, 3.80, 1.8); bt.add(upperDeck);

      // Flight 1 Steps: Ground (-4.0, -2.4) -> Mid Landing (0.5, -2.4)
      const stepG = this.trackGeom(new THREE.BoxGeometry(0.92, 0.42, 2.4));
      for (let s = 0; s < 5; s++) {
        const st = new THREE.Mesh(stepG, mats.stoneDark);
        st.position.set(-4.0 + s * 0.90, 0.55 + s * 0.34, -2.4); bt.add(st);
      }
      // Flight 2 Steps: Mid Landing (1.8, -1.2) -> Upper Bell Deck (1.8, 1.8)
      const stepG2 = this.trackGeom(new THREE.BoxGeometry(2.6, 0.42, 0.92));
      for (let s = 0; s < 5; s++) {
        const st = new THREE.Mesh(stepG2, mats.stoneDark);
        st.position.set(1.8, 2.15 + s * 0.34, -1.2 + s * 0.72); bt.add(st);
      }
      this.addBoxCollider(bx + 3.6, bx + 5.2, bz - 4.4, bz + 4.4, true, false);
      this.addBoxCollider(bx - 4.8, bx + 4.8, bz + 4.2, bz + 5.2, true, false);

      const upperRing = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(11.6, 2.0, 11.6)), mats.stoneDark); upperRing.position.y = 15.2;
      const roof = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(8.0, 4.2, 4)), mats.stone); roof.rotation.y = Math.PI * 0.25; roof.position.y = 18.2;
      const finial = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.65, 0)), mats.bronze); finial.position.y = 20.6;
      bt.add(upperRing, roof, finial);

      const beam = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.65, 0.75, 8.8)), mats.wood); beam.position.y = 9.8; bt.add(beam);

      // Detailed Lathe Bronze Bell + Separately Articulated Internal Iron Clapper
      const bellPivot = new THREE.Group(); bellPivot.position.set(-1.2, 9.5, 0);
      const bellPts = [
        new THREE.Vector2(0.01, 0), new THREE.Vector2(0.62, 0.08),
        new THREE.Vector2(0.98, -0.60), new THREE.Vector2(1.18, -1.80),
        new THREE.Vector2(1.66, -2.55), new THREE.Vector2(1.36, -2.62),
        new THREE.Vector2(1.06, -1.85), new THREE.Vector2(0.44, -0.36)
      ];
      const bellMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(bellPts, 24)), mats.bronze);
      const bellBand = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.20, 0.06, 8, 24)), mats.gold);
      bellBand.rotation.x = Math.PI * 0.5; bellBand.position.y = -1.80;

      const clapperPivot = new THREE.Group(); clapperPivot.position.y = -0.38;
      const clapStem = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8)), mats.iron); clapStem.position.y = -1.0;
      const clapperBall = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.32, 12, 10)), mats.iron); clapperBall.position.y = -2.10;
      clapperPivot.add(clapStem, clapperBall);
      bellPivot.add(bellMesh, bellBand, clapperPivot);

      const ropeMat = this.trackMat(mats.cyanDim.clone());
      const pullRope = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.045, 0.045, 4.4, 6)), ropeMat); pullRope.position.set(-2.2, 6.8, 1.6);
      bt.add(bellPivot, pullRope);
      this.bellState.bellPivot = bellPivot; this.bellState.clapperPivot = clapperPivot; this.bellState.hoistRopeMat = ropeMat;

      // Single Bell Light on Upper Belfry
      const bellLight = new THREE.PointLight(0xfbbf24, 0.45, 24, 1.5); bellLight.position.set(-1.2, 8.2, 0); bt.add(bellLight);
      this.bellState.bellLight = bellLight;

      // STAGE 1: Twin Ground Pier Anchor Chain Locks (North & South piers)
      for (let i = 0; i < 2; i++) {
        const cz = i === 0 ? -3.8 : 3.8;
        const cGroup = new THREE.Group(); cGroup.position.set(-5.4, 1.0, cz);
        const cm = this.trackMat(mats.cyanDim.clone());
        const lockCyl = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.32, 0.40, 1.35, 10)), mats.sculptStone);
        const chainRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.38, 0.07, 8, 18)), cm);
        chainRing.position.y = 0.85;
        cGroup.add(lockCyl, chainRing);
        bt.add(cGroup);
        this.addCircleCollider(bx - 5.4, bz + cz, 0.72);
        this.bellState.chainMeshes.push({ id: i, wx: bx - 5.4, wz: bz + cz, ring: chainRing, mat: cm });
      }

      // STAGE 2: Mid-Landing Tension Windlass (y = 0.85 deck)
      const wPed = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.38, 0.48, 1.1, 8)), mats.stoneDark); wPed.position.set(1.6, 2.55, -2.8);
      const wWheel = this.buildToothedGearMesh(0.55, 0.16, 10, mats.gold); wWheel.rotation.x = Math.PI * 0.5; wWheel.position.set(1.6, 3.15, -2.8);
      bt.add(wPed, wWheel);
      this.bellState.windlassMesh = wWheel;
      this.addCircleCollider(bx + 1.6, bz - 2.8, 0.72);

      // STAGE 3: Upper Sanctuary Bell Pull Pedestal (y = 2.85 upper deck)
      const ped = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.2, 10)), mats.stoneDark); ped.position.set(-2.2, 4.65, 1.6);
      const lever = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.50, 0.08, 8, 20)), mats.bronze); lever.position.set(-2.2, 5.42, 1.6); lever.rotation.y = Math.PI * 0.5;
      bt.add(ped, lever);
      this.addCircleCollider(bx - 2.2, bz + 1.6, 0.85);

      // Multi-Ring 3D Torus Acoustic Shockwaves emitted when clapper strikes bell lip!
      for (let r = 0; r < 2; r++) {
        const pMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
        const pRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.8, 0.08, 8, 40)), pMat);
        pRing.rotation.x = Math.PI * 0.5; pRing.position.set(-1.2, 7.2, 0);
        bt.add(pRing);
        this.bellState.pulseRings.push({ mesh: pRing, mat: pMat, active: false, t: 0 });
      }

      for (const lz of [-3.6, 3.6]) {
        const lm = this.trackMat(mats.cyanDim.clone());
        const lOrb = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.32, 10, 8)), lm); lOrb.position.set(-4.4, 5.4, lz);
        bt.add(lOrb); this.bellState.towerLanterns.push(lm);
      }

      // E-S-T-E-L-L-E Sky Constellation high above Bell Tower facing West (-X)
      if (typeof window.buildEstelleConstellationGeometry === 'function') {
        const cData = window.buildEstelleConstellationGeometry(2.6, 2.75);
        const starGeo = this.trackGeom(new THREE.BufferGeometry());
        starGeo.setAttribute('position', new THREE.Float32BufferAttribute(cData.starVertices, 3));

        const sC = document.createElement('canvas'); sC.width = 64; sC.height = 64;
        const sCtx = sC.getContext('2d');
        const sg = sCtx.createRadialGradient(32, 32, 1, 32, 32, 30);
        sg.addColorStop(0.0, 'rgba(255,255,255,1.0)');
        sg.addColorStop(0.28, 'rgba(254,243,199,0.92)');
        sg.addColorStop(0.62, 'rgba(251,191,36,0.35)');
        sg.addColorStop(1.0, 'rgba(251,191,36,0.0)');
        sCtx.fillStyle = sg; sCtx.fillRect(0, 0, 64, 64);
        const starTex = this.trackTex(new THREE.CanvasTexture(sC));

        const starMat = this.trackMat(new THREE.PointsMaterial({
          color: 0xffffff, map: starTex, size: 1.25, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        const lineGeo = this.trackGeom(new THREE.BufferGeometry());
        lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(cData.lineVertices, 3));
        const lineMat = this.trackMat(new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.0 }));

        const cGrp = new THREE.Group();
        cGrp.position.set(-6, 22.8, 0);
        cGrp.rotation.y = -Math.PI * 0.5;
        cGrp.visible = false;
        cGrp.add(new THREE.LineSegments(lineGeo, lineMat), new THREE.Points(starGeo, starMat));
        bt.add(cGrp);
        this.bellState.constellationGroup = cGrp;
        this.bellState.constellationMat = starMat;
        this.bellState.constellationLineMat = lineMat;
      }

      this.cityGroup.add(bt);
    }

    // ------------------------------------------------------------------------
    // 11. CENTRAL SANCTUARY CONVERGENCE HUB (x = 64, z = 0 — Reflects 0/6 City Progress)
    // ------------------------------------------------------------------------
    buildSanctuaryHub(mats) {
      const px = 64, pz = 0;
      const hub = new THREE.Group(); hub.position.set(px, -1.20, pz);

      const d1 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(7.2, 8.0, 0.38, 24)), mats.stoneDark); d1.position.y = 0.19;
      const d2 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(5.2, 5.8, 0.42, 24)), mats.stone); d2.position.y = 0.56;
      const ringInlay = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(4.5, 0.08, 8, 36)), mats.bronze);
      ringInlay.rotation.x = Math.PI * 0.5; ringInlay.position.y = 0.78;
      hub.add(d1, d2, ringInlay);

      // Six Sanctuary Convergence Pillars encircling the Center (light up as each Location completes)
      const pedG = this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.55, 10));
      const orbG = this.trackGeom(new THREE.OctahedronGeometry(0.32, 0));
      const taskKeys = ['gate', 'guardian', 'library', 'coral', 'treasure', 'bell'];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const cx = Math.cos(ang) * 3.8, cz = Math.sin(ang) * 3.8;
        const ped = new THREE.Mesh(pedG, mats.sculptStone); ped.position.set(cx, 1.35, cz);
        const om = this.trackMat(mats.cyanDim.clone());
        const orb = new THREE.Mesh(orbG, om); orb.position.set(cx, 2.48, cz);
        hub.add(ped, orb);
        this.addCircleCollider(px + cx, pz + cz, 0.72);
        this.hubState.pillarOrbs.push({ task: taskKeys[i], orb, mat: om, baseY: 2.48 });
      }

      // Central Celestial Astrolabe Armillary Sphere (rotates dynamically with Sanctuary awakening!)
      const astro = new THREE.Group(); astro.position.set(0, 3.2, 0);
      const r1 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.45, 0.06, 8, 32)), mats.bronze);
      const r2 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.10, 0.05, 8, 28)), mats.gold); r2.rotation.x = Math.PI * 0.35;
      const spOb = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.56, 0)), this.trackMat(mats.cyanDim.clone()));
      astro.add(r1, r2, spOb);
      hub.add(astro);
      this.hubState.astrolabeGroup = astro;
      this.hubState.spireOrb = spOb;

      const orbitGrp = new THREE.Group(); orbitGrp.position.set(0, 3.8, 0); orbitGrp.visible = false;
      const orbPrismG = this.trackGeom(new THREE.OctahedronGeometry(0.24, 0));
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const m = new THREE.Mesh(orbPrismG, mats.gold);
        m.position.set(Math.cos(ang) * 2.2, Math.sin(k * 1.1) * 0.35, Math.sin(ang) * 2.2);
        orbitGrp.add(m);
      }
      hub.add(orbitGrp);
      this.hubState.orbitSymbolsGroup = orbitGrp;

      const conduitPaths = [
        { len: 29, x: 49.5, z: 0, rotY: 0 }, { len: 32, x: 64, z: -16, rotY: Math.PI * 0.5 },
        { len: 28, x: 64, z: 14, rotY: Math.PI * 0.5 }, { len: 34, x: 83, z: 0, rotY: 0 }
      ];
      for (const cp of conduitPaths) {
        const cm = this.trackMat(mats.cyanDim.clone());
        const strip = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(cp.len, 0.06, 0.28)), cm);
        strip.position.set(cp.x - px, 0.03, cp.z - pz); strip.rotation.y = cp.rotY;
        hub.add(strip); this.conduitMats.push(cm);
      }
      this.cityGroup.add(hub);
    }

    // ------------------------------------------------------------------------
    // 12. FEMALE EXPLORER CHARACTER (Natural Female Proportions + Pony Tail)
    // ------------------------------------------------------------------------
    // ------------------------------------------------------------------------
    // 12. REALISTIC FEMALE EXPLORER CHARACTER ("Estelle")
    // ------------------------------------------------------------------------
    buildFemaleExplorerCharacter(mats) {
      const g = new THREE.Group(); g.visible = false;

      // Procedural High-Detail Character Textures (warm natural skin, crisp iris, silky hair, tailored wool coat)
      const skinC = document.createElement('canvas'); skinC.width = 256; skinC.height = 256;
      const skCtx = skinC.getContext('2d');
      skCtx.fillStyle = '#d69878'; skCtx.fillRect(0, 0, 256, 256);
      const blushL = skCtx.createRadialGradient(84, 152, 4, 84, 152, 34);
      blushL.addColorStop(0, 'rgba(210, 112, 108, 0.28)'); blushL.addColorStop(1, 'rgba(210, 112, 108, 0)');
      skCtx.fillStyle = blushL; skCtx.fillRect(46, 114, 76, 76);
      const blushR = skCtx.createRadialGradient(172, 152, 4, 172, 152, 34);
      blushR.addColorStop(0, 'rgba(210, 112, 108, 0.28)'); blushR.addColorStop(1, 'rgba(210, 112, 108, 0)');
      skCtx.fillStyle = blushR; skCtx.fillRect(134, 114, 76, 76);
      const skinTex = this.trackTex(new THREE.CanvasTexture(skinC)); skinTex.encoding = THREE.sRGBEncoding;

      // Full-disc iris texture for flat/convex iris disc (sclera is separate clean mesh!)
      const eyeC = document.createElement('canvas'); eyeC.width = 128; eyeC.height = 128;
      const eCtx = eyeC.getContext('2d');
      eCtx.clearRect(0, 0, 128, 128);
      const irisG = eCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
      irisG.addColorStop(0.0, '#120a07');
      irisG.addColorStop(0.36, '#180e0a');
      irisG.addColorStop(0.40, '#6a4028');
      irisG.addColorStop(0.76, '#432515');
      irisG.addColorStop(0.96, '#1f1009');
      irisG.addColorStop(1.0, '#180c06');
      eCtx.fillStyle = irisG; eCtx.beginPath(); eCtx.arc(64, 64, 62, 0, Math.PI * 2); eCtx.fill();
      eCtx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      eCtx.beginPath(); eCtx.arc(46, 44, 11, 0, Math.PI * 2); eCtx.fill();
      eCtx.beginPath(); eCtx.arc(80, 78, 4.5, 0, Math.PI * 2); eCtx.fill();
      const eyeTex = this.trackTex(new THREE.CanvasTexture(eyeC)); eyeTex.encoding = THREE.sRGBEncoding;

      const hairC = document.createElement('canvas'); hairC.width = 256; hairC.height = 256;
      const hCtx = hairC.getContext('2d');
      hCtx.fillStyle = '#22140f'; hCtx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 420; i++) {
        const hx = (i * 53) % 256;
        hCtx.strokeStyle = (i % 3 === 0) ? 'rgba(78, 50, 35, 0.42)' : 'rgba(22, 12, 9, 0.55)';
        hCtx.lineWidth = 1.2 + (i % 3) * 0.5;
        hCtx.beginPath(); hCtx.moveTo(hx, 0);
        hCtx.bezierCurveTo(hx + ((i % 2) ? 6 : -6), 85, hx - ((i % 2) ? 5 : -5), 170, hx, 256);
        hCtx.stroke();
      }
      const hairTex = this.trackTex(new THREE.CanvasTexture(hairC)); hairTex.encoding = THREE.sRGBEncoding;

      const coatC = document.createElement('canvas'); coatC.width = 256; coatC.height = 256;
      const cCtx = coatC.getContext('2d');
      cCtx.fillStyle = '#1b3d5c'; cCtx.fillRect(0, 0, 256, 256);
      cCtx.strokeStyle = 'rgba(13, 30, 48, 0.42)'; cCtx.lineWidth = 1.2;
      for (let i = -256; i < 512; i += 6) {
        cCtx.beginPath(); cCtx.moveTo(i, 0); cCtx.lineTo(i + 256, 256); cCtx.stroke();
      }
      cCtx.strokeStyle = 'rgba(218, 178, 96, 0.35)'; cCtx.lineWidth = 2;
      cCtx.strokeRect(124, 6, 8, 244);
      const coatTex = this.trackTex(new THREE.CanvasTexture(coatC)); coatTex.encoding = THREE.sRGBEncoding;

      const coatMat = this.trackMat(new THREE.MeshStandardMaterial({ map: coatTex, roughness: 0.58, metalness: 0.08, envMapIntensity: 0.24 }));
      const skirtMat = this.trackMat(new THREE.MeshStandardMaterial({ map: coatTex, color: 0x20476b, roughness: 0.58, metalness: 0.08, envMapIntensity: 0.24 }));
      const scarfMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf1e8d8, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.14 }));
      const trouserMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x16202e, roughness: 0.78, metalness: 0.04, envMapIntensity: 0.18 }));
      const leatherMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.48, metalness: 0.12, envMapIntensity: 0.26 }));
      const soleMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1310, roughness: 0.85, metalness: 0.04 }));
      const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ map: skinTex, roughness: 0.66, metalness: 0.0, envMapIntensity: 0.08 }));
      const facePlainMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xd69878, roughness: 0.66, metalness: 0.0, envMapIntensity: 0.08 }));
      const lipMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xa64d56, roughness: 0.42, metalness: 0.02, envMapIntensity: 0.12 }));
      const hairMat = this.trackMat(new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.44, metalness: 0.07, envMapIntensity: 0.22 }));
      const scleraMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf5f1ed, roughness: 0.24, metalness: 0.01, envMapIntensity: 0.14 }));
      const irisMat = this.trackMat(new THREE.MeshStandardMaterial({ map: eyeTex, roughness: 0.12, metalness: 0.02, envMapIntensity: 0.30 }));
      const lashMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1c120d, roughness: 0.65 }));

      // Ground Contact Shadow Disc
      const shadMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x040b14, transparent: true, opacity: 0.44, depthWrite: false }));
      const shad = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.42, 18)), shadMat);
      shad.rotation.x = -Math.PI * 0.5; shad.position.y = 0.03;
      g.add(shad);

      // Anatomically Proportioned Female Pelvis & Pleated Coat Skirt Hem (y = 0.87)
      const pelvis = new THREE.Group(); pelvis.position.y = 0.87;
      const hipPts = [
        new THREE.Vector2(0.162, -0.10),
        new THREE.Vector2(0.145, -0.02),
        new THREE.Vector2(0.122, 0.06),
        new THREE.Vector2(0.112, 0.11)
      ];
      const hipMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(hipPts, 22)), trouserMat);
      hipMesh.scale.set(1.12, 1, 0.86);
      const skirtPts = [
        new THREE.Vector2(0.228, -0.18),
        new THREE.Vector2(0.204, -0.07),
        new THREE.Vector2(0.162, 0.04),
        new THREE.Vector2(0.132, 0.11)
      ];
      const skirtMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(skirtPts, 24)), skirtMat);
      skirtMesh.scale.set(1.10, 1, 0.84);
      const belt = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.136, 0.142, 0.052, 22)), leatherMat);
      belt.scale.set(1.08, 1, 0.82); belt.position.y = 0.11;
      const buckle = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.028, 0.008, 8, 16)), mats.gold);
      buckle.position.set(0, 0.11, 0.122);
      pelvis.add(hipMesh, skirtMesh, belt, buckle);

      // Contoured Feminine Upper Torso, Silk Collar Scarf & Delicate Coat Details
      const spine = new THREE.Group(); spine.position.y = 0.11;
      const torsoPts = [
        new THREE.Vector2(0.134, 0.00),  // Slender fitted waist
        new THREE.Vector2(0.142, 0.12),  // Midrib curve
        new THREE.Vector2(0.174, 0.27),  // Natural bust contour
        new THREE.Vector2(0.172, 0.40),  // Upper chest & collarbone
        new THREE.Vector2(0.154, 0.47),  // Graceful sloped feminine shoulders
        new THREE.Vector2(0.074, 0.54)   // Neck collar blend
      ];
      const torsoMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(torsoPts, 26)), coatMat);
      torsoMesh.scale.set(1.06, 1, 0.78);

      // Smooth Tailored Peacoat Buttons & Lapel Framing (no separate bolted chest spheres)
      for (const side of [-1, 1]) {
        for (let bi = 0; bi < 3; bi++) {
          const btn = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.011, 8, 6)), mats.gold);
          btn.position.set(side * 0.038, 0.09 + bi * 0.105, 0.122 + (bi === 2 ? 0.014 : 0));
          spine.add(btn);
        }
      }

      // Soft Ivory Silk Collar Cowl + Graceful Gold Crescent Pin (flush with coat chest)
      const scarfCowl = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.086, 0.022, 10, 22)), scarfMat);
      scarfCowl.rotation.x = Math.PI * 0.48; scarfCowl.scale.set(1.06, 1.0, 0.92); scarfCowl.position.set(0, 0.505, 0.012);
      const lapelPin = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.015, 0.0038, 6, 14, Math.PI * 1.35)), mats.gold);
      lapelPin.position.set(-0.046, 0.425, 0.132); lapelPin.rotation.z = 0.65;

      // Crossbody Explorer Satchel Strap + Compact Brass Breather Cylinder on Back (-Z)
      const xStrap = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.184, 0.013, 8, 22)), leatherMat);
      xStrap.rotation.set(0.32, 0, 0.72); xStrap.scale.set(1.04, 1.0, 0.78); xStrap.position.set(0, 0.27, 0);
      for (const side of [-1, 1]) {
        const vial = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.024, 0.024, 0.19, 12)), mats.bronze);
        vial.position.set(side * 0.034, 0.29, -0.132);
        const cap = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.024, 10, 8)), mats.gold);
        cap.position.set(side * 0.034, 0.385, -0.132);
        spine.add(vial, cap);
      }
      spine.add(torsoMesh, scarfCowl, lapelPin, xStrap);

      // Sculpted Head, Delicate Jawline, Expressive Natural Eyes, Nose, Lips & Flush Hair Waves
      const headPivot = new THREE.Group(); headPivot.position.y = 0.515;
      const neck = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.041, 0.049, 0.098, 14)), facePlainMat);
      neck.position.y = 0.042;

      // Anatomical Skull -> Temple -> Cheek -> Delicate Tapered Chin Profile (LatheGeometry)
      const headPts = [
        new THREE.Vector2(0.002, 0.068), // Delicate chin point
        new THREE.Vector2(0.048, 0.082), // Soft jawline curve
        new THREE.Vector2(0.088, 0.122), // Lower cheeks
        new THREE.Vector2(0.108, 0.172), // Cheekbones & eye line
        new THREE.Vector2(0.112, 0.225), // Temples & forehead
        new THREE.Vector2(0.092, 0.272), // Upper crown curve
        new THREE.Vector2(0.002, 0.296)  // Crown apex
      ];
      const cranium = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(headPts, 24)), skinMat);
      cranium.scale.set(0.84, 1.0, 0.94);

      // Refined Nose Bridge + Soft Tip (+Z)
      const noseBridge = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.006, 0.010, 0.032, 8)), facePlainMat);
      noseBridge.rotation.x = -0.32; noseBridge.position.set(0, 0.163, 0.101);
      const noseTip = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.010, 10, 8)), facePlainMat);
      noseTip.scale.set(1.05, 0.85, 0.95); noseTip.position.set(0, 0.148, 0.109);

      // Natural Rose-Satin Upper & Lower Lips (+Z)
      const upperLip = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.018, 10, 8)), lipMat);
      upperLip.scale.set(1.28, 0.34, 0.56); upperLip.position.set(0, 0.119, 0.096);
      const lowerLip = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.016, 10, 8)), lipMat);
      lowerLip.scale.set(1.12, 0.36, 0.56); lowerLip.position.set(0, 0.112, 0.095);

      // Calm Expressive Human Eyes: Natural White Sclera + Larger Hazel Iris + Relaxed Upper Lid + Delicate Lash Line
      const eyelids = [];
      for (const side of [-1, 1]) {
        const sclera = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.0145, 14, 12)), scleraMat);
        sclera.scale.set(1.18, 0.72, 0.72);
        sclera.position.set(side * 0.034, 0.178, 0.090);
        headPivot.add(sclera);

        const iris = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.0082, 16)), irisMat);
        iris.position.set(side * 0.034, 0.177, 0.1008);
        iris.rotation.y = side * 0.12;
        headPivot.add(iris);

        // Relaxed natural upper eyelid overlapping top ~25% of iris for a warm gentle gaze
        const lid = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.0156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.46)), facePlainMat);
        lid.scale.set(1.19, 0.82, 0.78);
        lid.rotation.x = -0.14;
        lid.position.set(side * 0.034, 0.180, 0.090);
        headPivot.add(lid);
        eyelids.push(lid);

        // Subtle delicate dark lash curve hugging the lid margin
        const lashCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.022, 0.181, 0.097),
          new THREE.Vector3(side * 0.034, 0.184, 0.101),
          new THREE.Vector3(side * 0.046, 0.180, 0.095)
        ]);
        const lashRim = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(lashCurve, 8, 0.0014, 5, false)), lashMat);
        headPivot.add(lashRim);

        // Delicate Arched Eyebrow cleanly above eye socket
        const browCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.019, 0.195, 0.096),
          new THREE.Vector3(side * 0.035, 0.201, 0.094),
          new THREE.Vector3(side * 0.052, 0.195, 0.085)
        ]);
        const brow = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(browCurve, 10, 0.0022, 6, false)), lashMat);
        headPivot.add(brow);

        // Soft Ear
        const ear = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.018, 8, 8)), facePlainMat);
        ear.scale.set(0.45, 1.15, 0.75); ear.position.set(side * 0.090, 0.165, -0.005);
        headPivot.add(ear);

        // Forehead Swept Bangs + Temple Waves hugging the scalp/temples seamlessly with zero bald strip
        const bangCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.004, 0.268, 0.072),
          new THREE.Vector3(side * 0.048, 0.246, 0.084),
          new THREE.Vector3(side * 0.078, 0.212, 0.056),
          new THREE.Vector3(side * 0.080, 0.155, -0.015),
          new THREE.Vector3(side * 0.025, 0.152, -0.102)
        ]);
        const bangWave = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(bangCurve, 16, 0.018, 8, false)), hairMat);
        headPivot.add(bangWave);
      }

      // Sculpted Hair Crown + Smooth Back Occiput covering upper temples seamlessly above forehead hairline
      const hairCap = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.121, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)), hairMat);
      hairCap.scale.set(0.89, 1.03, 0.98); hairCap.rotation.x = -0.19; hairCap.position.set(0, 0.195, -0.008);
      const hairBack = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.108, 16, 12)), hairMat);
      hairBack.scale.set(0.86, 0.98, 0.88); hairBack.position.set(0, 0.175, -0.032);

      // Two-Joint Articulated Sculpted Wavy Ponytail (-Z) with seamless upper->lower overlap
      const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.155, -0.112);
      const hairClasp = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.032, 0.0085, 8, 16)), mats.gold);
      const upperTailPts = [
        new THREE.Vector2(0.026, 0.00),
        new THREE.Vector2(0.046, -0.05),
        new THREE.Vector2(0.052, -0.13),
        new THREE.Vector2(0.041, -0.21)
      ];
      const upperTail = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(upperTailPts, 14)), hairMat);
      upperTail.scale.set(1.04, 1.0, 0.78); upperTail.rotation.x = -0.26; upperTail.position.set(0, -0.01, -0.02);

      const tailMidPivot = new THREE.Group(); tailMidPivot.position.set(0, -0.195, -0.068);
      const lowerTailPts = [
        new THREE.Vector2(0.040, 0.01),
        new THREE.Vector2(0.036, -0.09),
        new THREE.Vector2(0.022, -0.18),
        new THREE.Vector2(0.004, -0.25)
      ];
      const lowerTail = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(lowerTailPts, 12)), hairMat);
      lowerTail.scale.set(1.0, 1.0, 0.72); lowerTail.rotation.x = -0.18;
      tailMidPivot.add(lowerTail);
      tailPivot.add(hairClasp, upperTail, tailMidPivot);

      headPivot.add(neck, cranium, noseBridge, noseTip, upperLip, lowerLip, hairCap, hairBack, tailPivot);
      spine.add(headPivot);

      // Jointed Contoured Arms & Sculpted Feminine Hands (palm + tapered fingers + thumb)
      const makeArm = (side) => {
        const shoulder = new THREE.Group(); shoulder.position.set(side * 0.172, 0.455, 0);
        shoulder.rotation.z = side * 0.075;
        shoulder.add(new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.044, 12, 10)), coatMat));
        const upper = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.040, 0.033, 0.25, 12)), coatMat); upper.position.y = -0.125;
        const elbowJoint = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.033, 10, 8)), coatMat); elbowJoint.position.y = -0.25;
        const elbow = new THREE.Group(); elbow.position.y = -0.25;
        const forearm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.027, 0.21, 12)), coatMat); forearm.position.y = -0.105;
        const cuff = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.034, 0.036, 12)), scarfMat); cuff.position.y = -0.195;

        const handGrp = new THREE.Group(); handGrp.position.y = -0.228;
        const wrist = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.021, 0.024, 0.026, 8)), facePlainMat);
        const palm = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.027, 10, 8)), facePlainMat);
        palm.scale.set(0.65, 1.15, 0.95); palm.position.y = -0.024;
        const fingers = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.018, 0.011, 0.052, 8)), facePlainMat);
        fingers.scale.set(0.68, 1.0, 0.92); fingers.position.y = -0.058;
        const thumb = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.008, 0.006, 0.032, 6)), facePlainMat);
        thumb.position.set(0, -0.025, 0.022); thumb.rotation.x = 0.55;
        handGrp.add(wrist, palm, fingers, thumb);

        elbow.add(forearm, cuff, handGrp); shoulder.add(upper, elbowJoint, elbow); spine.add(shoulder);
        return { shoulder, elbow };
      };
      const leftArm = makeArm(-1), rightArm = makeArm(1);
      pelvis.add(spine);

      // Anatomically Contoured Legs (Thigh -> Knee -> Calf -> Fitted Knee-High Leather Boots)
      const thighPts = [
        new THREE.Vector2(0.047, -0.39),
        new THREE.Vector2(0.056, -0.20),
        new THREE.Vector2(0.070, 0.00)
      ];
      const thighGeo = this.trackGeom(new THREE.LatheGeometry(thighPts, 14));
      const calfPts = [
        new THREE.Vector2(0.034, -0.34),
        new THREE.Vector2(0.049, -0.16),
        new THREE.Vector2(0.046, 0.00)
      ];
      const calfGeo = this.trackGeom(new THREE.LatheGeometry(calfPts, 14));

      const makeLeg = (side) => {
        const hip = new THREE.Group(); hip.position.set(side * 0.088, -0.04, 0);
        const thigh = new THREE.Mesh(thighGeo, trouserMat);
        const kneeJoint = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.047, 10, 8)), trouserMat); kneeJoint.position.y = -0.39;
        const knee = new THREE.Group(); knee.position.y = -0.39;
        const shin = new THREE.Mesh(calfGeo, trouserMat);

        // Sleek Fitted Mid-Calf Riding Boot (+Z toe, modest block heel)
        const bootShaft = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.048, 0.040, 0.24, 14)), leatherMat);
        bootShaft.position.y = -0.26;
        const bootCuff = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.048, 0.008, 6, 14)), leatherMat);
        bootCuff.rotation.x = Math.PI * 0.5; bootCuff.position.y = -0.142;
        const vamp = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.044, 12, 10)), leatherMat);
        vamp.scale.set(0.92, 0.80, 1.85); vamp.position.set(0, -0.395, 0.038);
        const heel = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.034, 0.032, 0.032, 10)), soleMat);
        heel.position.set(0, -0.415, -0.015);
        const sole = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 12)), soleMat);
        sole.scale.set(0.95, 1, 2.05); sole.position.set(0, -0.422, 0.038);

        knee.add(shin, bootShaft, bootCuff, vamp, heel, sole);
        hip.add(thigh, kneeJoint, knee); pelvis.add(hip);
        return { hip, knee };
      };
      const leftLeg = makeLeg(-1), rightLeg = makeLeg(1);

      const heroLight = new THREE.PointLight(0xfff1e0, 0.24, 10, 1.5); heroLight.position.set(0.55, 1.98, 1.05);
      g.add(pelvis, heroLight);

      this.playerGroup = g;
      this.playerParts = { pelvis, spine, headPivot, tailPivot, tailMidPivot, eyelids, leftArm, rightArm, leftLeg, rightLeg };
      this.cityGroup.add(g);
    }

    // ------------------------------------------------------------------------
    // 13. STREAMLINED MULTI-FIN REEF FISH, JELLYFISH, EXTRUDED KELP & DUST
    // ------------------------------------------------------------------------
    buildAmbientOceanLife(mats) {
      const bladeG = this.createExtrudedKelpGeometry(0.75, 4.4);
      for (const [kx, kz] of [[24, -22], [25, 18], [39, -35], [52, 37], [67, 26], [96, -18], [97, 20]]) {
        for (let b = 0; b < 3; b++) {
          const kb = new THREE.Mesh(bladeG, mats.kelp);
          kb.position.set(kx + (b - 1) * 0.85, -1.25, kz + ((b % 2) - 0.5) * 0.7);
          kb.scale.y = 0.75 + (b % 3) * 0.28; kb.userData = { phase: kx * 0.4 + b };
          this.cityGroup.add(kb); this.cityKelp.push(kb);
        }
      }

      const fPts = [new THREE.Vector2(0.01, -0.55), new THREE.Vector2(0.11, -0.35), new THREE.Vector2(0.22, -0.05), new THREE.Vector2(0.18, 0.25), new THREE.Vector2(0.04, 0.52), new THREE.Vector2(0.01, 0.55)];
      const fBodyG = this.trackGeom(new THREE.LatheGeometry(fPts, 10)); fBodyG.rotateX(Math.PI * 0.5); fBodyG.scale(0.48, 0.85, 1.0);
      const ts = new THREE.Shape(); ts.moveTo(0, 0); ts.lineTo(0, 0.26); ts.lineTo(-0.34, 0.18); ts.lineTo(-0.18, 0); ts.lineTo(-0.34, -0.18); ts.lineTo(0, -0.26); ts.closePath();
      const fTailG = this.trackGeom(new THREE.ShapeGeometry(ts)); fTailG.rotateY(Math.PI * 0.5);
      const dorsalG = this.trackGeom(new THREE.ConeGeometry(0.10, 0.34, 4));
      const fColors = [0xd99b26, 0x38bdf8, 0xe05d72, 0x26b5a5];
      const fMats = fColors.map((c) => this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.40, metalness: 0.14 })));

      const fishTotal = this.isLowPerf ? 14 : 24;
      for (let i = 0; i < fishTotal; i++) {
        const fish = new THREE.Group(), m = fMats[i % fMats.length];
        const body = new THREE.Mesh(fBodyG, m), tailPivot = new THREE.Group(); tailPivot.position.z = -0.50;
        tailPivot.add(new THREE.Mesh(fTailG, m));
        const dorsal = new THREE.Mesh(dorsalG, m); dorsal.rotation.x = -0.45; dorsal.position.set(0, 0.20, 0.02);
        fish.add(body, tailPivot, dorsal);
        const inCoral = i < 10;
        fish.userData = {
          tailPivot, cx: inCoral ? 47 : 56 + (i % 5) * 10, cz: inCoral ? 28 : ((i % 4) - 1.5) * 18,
          cy: inCoral ? 1.8 + (i % 4) * 1.1 : 4.2 + (i % 5) * 2.1,
          rx: inCoral ? 6 + (i % 3) * 2.5 : 11 + (i % 4) * 4, rz: inCoral ? 5 + (i % 3) * 2.2 : 9 + (i % 3) * 4,
          ang: i * 0.72, spd: 0.35 + (i % 4) * 0.08, phase: i * 1.1
        };
        this.cityGroup.add(fish); this.cityFish.push(fish);
      }

      const jfBellG = this.trackGeom(new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), jfTentG = this.trackGeom(new THREE.CylinderGeometry(0.02, 0.008, 1.8, 5));
      const jfMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xb084f5, emissive: 0x6d28d9, emissiveIntensity: 0.22, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
      for (let j = 0; j < 4; j++) {
        const jf = new THREE.Group(); jf.add(new THREE.Mesh(jfBellG, jfMat));
        for (let t = 0; t < 4; t++) {
          const ang = (t / 4) * Math.PI * 2, tent = new THREE.Mesh(jfTentG, jfMat);
          tent.position.set(Math.cos(ang) * 0.4, -0.8, Math.sin(ang) * 0.4); jf.add(tent);
        }
        jf.position.set(38 + j * 18, 12.0 + (j % 2) * 3.0, (j % 2 === 0 ? -16 : 16));
        jf.userData = { baseY: jf.position.y, phase: j * 1.7 };
        this.cityGroup.add(jf); this.cityJellies.push(jf);
      }

      const pCount = this.isLowPerf ? 80 : 150, pArr = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) { pArr[i * 3] = 14 + Math.random() * 96; pArr[i * 3 + 1] = Math.random() * 18; pArr[i * 3 + 2] = (Math.random() - 0.5) * 78; }
      const pGeo = this.trackGeom(new THREE.BufferGeometry()); pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
      const pMat = this.trackMat(new THREE.PointsMaterial({ color: 0xa5f3fc, size: 0.13, transparent: true, opacity: 0.30, depthWrite: false }));
      this.marineDust = new THREE.Points(pGeo, pMat); this.cityGroup.add(this.marineDust);
    }

    // ------------------------------------------------------------------------
    // 14. ENTER, EXIT, RESET, JOURNAL & CONTINUOUS OCEAN AUDIO
    // ------------------------------------------------------------------------
    startOceanAmbience() {
      if (this.ambienceNodes || this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const bufSize = ctx.sampleRate * 2, buf = ctx.createBuffer(1, bufSize, ctx.sampleRate), data = buf.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufSize; i++) { const white = Math.random() * 2 - 1; lastOut = (lastOut + 0.02 * white) / 1.02; data[i] = lastOut * 2.5; }
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
        const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 280;
        const gain = ctx.createGain(); gain.gain.value = 0.035;
        src.connect(filter); filter.connect(gain); gain.connect(ctx.destination); src.start();
        this.ambienceNodes = { src, gain };
      } catch {}
    }

    stopOceanAmbience() {
      if (this.ambienceNodes) { try { this.ambienceNodes.src.stop(); } catch {} this.ambienceNodes = null; }
    }

    toggleAudioMute() {
      this.audioMuted = !this.audioMuted;
      const btn = document.getElementById('btnToggleAudio');
      if (btn) { btn.classList.toggle('muted', this.audioMuted); btn.textContent = this.audioMuted ? '🔇 Muted' : '🔊 Sound'; }
      if (this.audioMuted) this.stopOceanAmbience();
      else if (this.active) this.startOceanAmbience();
    }

    enter() {
      this.active = true; this.cityGroup.visible = true; this.playerGroup.visible = true;
      this.playerPos.set(3.4, 0.72, -12.6); this.playerYaw = Math.PI * 0.5; this.camYaw = 0.0; this.camPitch = 0.22;
      const hud = document.getElementById('stationExploreHud'); if (hud) hud.hidden = false;
      this.startOceanAmbience(); this.updateExplorerHUD(); this.snapExplorerCamera();
    }

    exit() {
      this.active = false;
      if (this.playerGroup) this.playerGroup.visible = false;
      this.keys = {}; this.joyVec = { x: 0, y: 0 };
      this.stopOceanAmbience(); this.closeOverlays();
      const ids = ['stationExploreHud', 'explorePromptToast', 'btnStationInteract', 'exploreFeedbackPill', 'constellationQuotePill', 'explorerJournalDrawer'];
      for (const id of ids) { const el = document.getElementById(id); if (el) el.hidden = true; }
    }

    closeOverlays() {
      for (const id of ['libraryMuralCard', 'explorerJournalDrawer', 'chestCipherModal', 'letterRevealOverlay', 'photoPuzzleOverlay']) {
        const el = document.getElementById(id); if (el) el.hidden = true;
      }
      if (this.libraryState && this.libraryState.tomeNodes) {
        for (const tn of this.libraryState.tomeNodes) tn.isOpen = false;
        this.libraryState.activeTomeIdx = -1;
      }
    }

    reset() {
      this.exit();
      for (const k of Object.keys(this.progress)) this.progress[k] = false;

      // Location 1 Reset
      this.gateState.valves = [false, false, false]; this.gateState.valveAngles = [0, 0, 0];
      this.gateState.wheelProgress = [0, 0]; this.gateState.wheelAngles = [0, 0];
      this.gateState.openT = 0; this.gateState.opening = false; this.gateState.bubbleTimer = 0;
      if (this.gateState.collider) this.gateState.collider.active = true;
      if (this.gateState.doorLeft) this.gateState.doorLeft.position.z = -14.95;
      if (this.gateState.doorRight) this.gateState.doorRight.position.z = -10.25;
      if (this.gateState.lockBars[0]) this.gateState.lockBars[0].position.z = -14.2;
      if (this.gateState.lockBars[1]) this.gateState.lockBars[1].position.z = -11.0;
      for (const cw of this.gateState.counterweights) cw.position.y = 6.2;
      for (const vn of this.gateState.valveNodes) vn.mat.emissiveIntensity = 0.18;
      for (const cm of this.gateState.channelMats) { cm.color.setHex(0x2a526e); cm.emissive.setHex(0x0c4a6e); cm.emissiveIntensity = 0.18; }
      for (const rm of this.gateState.reliefMats) rm.emissiveIntensity = 0.08;
      if (this.gateState.nameBannerMat) this.gateState.nameBannerMat.emissiveIntensity = 0.14;
      if (this.gateState.bubblePts) this.gateState.bubblePts.material.opacity = 0;

      // Location 2 Reset
      this.guardianState.qualitiesFound = [false, false, false, false, false, false];
      this.guardianState.awakened = false; this.guardianState.playingSeq = false;
      for (const q of this.guardianState.qualityNodes) q.mat.emissiveIntensity = 0.18;
      if (this.guardianState.heartMat) this.guardianState.heartMat.emissiveIntensity = 0.06;
      if (this.guardianState.rightArmPivot) { this.guardianState.rightArmPivot.rotation.x = 0.15; this.guardianState.rightArmPivot.rotation.z = 0.08; }
      if (this.guardianState.leftArmPivot) { this.guardianState.leftArmPivot.rotation.x = -0.10; }
      if (this.guardianState.lanternMat) this.guardianState.lanternMat.emissiveIntensity = 0.18;
      for (const mm of this.guardianState.mantleMats) mm.emissiveIntensity = 0.18;
      for (const lp of this.guardianState.laurelPetals) lp.rotation.z = -0.15;
      if (this.guardianState.crownMat) this.guardianState.crownMat.emissiveIntensity = 0.18;
      if (this.guardianState.headPivot) this.guardianState.headPivot.rotation.x = 0;
      for (const em of this.guardianState.eyes) em.emissiveIntensity = 0;
      if (this.guardianState.eyeLight) this.guardianState.eyeLight.intensity = 0;
      if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = false;
      if (this.guardianState.haloGroup) this.guardianState.haloGroup.visible = false;

      // Location 3 Reset
      this.libraryState.tomesRead = [false, false, false, false, false, false];
      this.libraryState.clueUnlocked = false; this.libraryState.activeTomeIdx = -1;
      for (const tn of this.libraryState.tomeNodes) {
        tn.isOpen = false; tn.openT = 0; tn.book.glowMat.emissiveIntensity = 0.18;
        tn.book.frontPivot.rotation.z = 0; tn.book.leafPivot.rotation.z = 0;
        tn.book.grp.position.y = tn.baseY;
      }

      // Location 4 Reset
      this.coralState.coralsActivated = [false, false, false, false, false];
      this.coralState.passageOpened = false; this.coralState.passageOpenT = 0;
      this.coralState.bridgeSlideT = 0; this.coralState.gardenBloomT = 0;
      if (this.coralState.passageCollider) this.coralState.passageCollider.active = true;
      if (this.coralState.bridgeDeck) this.coralState.bridgeDeck.position.y = -1.85;
      for (const cg of this.coralState.coralGroups) {
        cg.bloomT = 0; cg.mat.emissiveIntensity = 0.14;
        if (cg.polypA) cg.polypA.scale.setScalar(0.35);
        if (cg.polypB) cg.polypB.scale.setScalar(0.35);
      }

      // Location 5 Reset
      this.treasureState.sealPillars = [1, 2, 0]; this.treasureState.sealUnlocked = false;
      this.treasureState.mainClaspT = 0; this.treasureState.mainOpenT = 0;
      this.treasureState.prisms = [0, 2]; this.treasureState.prismUnlocked = false;
      this.treasureState.smallClaspT = 0; this.treasureState.smallOpenT = 0;
      if (this.treasureState.mainClaspSlide) this.treasureState.mainClaspSlide.position.x = 0;
      if (this.treasureState.smallClaspSlide) this.treasureState.smallClaspSlide.position.x = 0;
      if (this.treasureState.mainChestLid) this.treasureState.mainChestLid.rotation.x = 0;
      if (this.treasureState.smallChestLid) this.treasureState.smallChestLid.rotation.x = 0;
      if (this.treasureState.mainPadlock) this.treasureState.mainPadlock.visible = true;
      if (this.treasureState.smallPadlock) this.treasureState.smallPadlock.visible = true;
      if (this.treasureState.mainScrollMesh) this.treasureState.mainScrollMesh.visible = false;
      if (this.treasureState.smallCasketCore) this.treasureState.smallCasketCore.visible = false;
      for (let i = 0; i < this.treasureState.sealMeshes.length; i++) {
        const sm = this.treasureState.sealMeshes[i];
        sm.mat.emissiveIntensity = 0.08;
        this.treasureState.sealAngles[i] = -Math.PI * 0.5 - (this.treasureState.sealPillars[i] + 0.5) * (Math.PI * 0.5);
        sm.drum.rotation.y = this.treasureState.sealAngles[i];
      }
      for (let i = 0; i < this.treasureState.prismMeshes.length; i++) {
        const pm = this.treasureState.prismMeshes[i];
        pm.mat.emissiveIntensity = 0.18;
        this.treasureState.prismAngles[i] = pm.baseAim + (this.treasureState.prisms[i] - 1) * 0.55;
        pm.pivot.rotation.y = this.treasureState.prismAngles[i];
      }

      // Location 6 Reset
      this.bellState.chainsReleased = [false, false]; this.bellState.windlassDone = false;
      this.bellState.windlassSpin = 0; this.bellState.rung = false; this.bellState.amplitude = 0;
      this.bellState.lastHitSide = 0; this.bellState.constellationAlpha = 0; this.bellState.cityWaveTimer = 0;
      for (const ch of this.bellState.chainMeshes) { ch.ring.position.y = 0.85; ch.mat.emissiveIntensity = 0.18; }
      if (this.bellState.hoistRopeMat) this.bellState.hoistRopeMat.emissiveIntensity = 0.18;
      if (this.bellState.bellPivot) this.bellState.bellPivot.rotation.z = 0;
      if (this.bellState.constellationGroup) this.bellState.constellationGroup.visible = false;
      for (const pr of this.bellState.pulseRings) { pr.active = false; pr.mat.opacity = 0; }

      // Sanctuary Hub Reset
      this.hubState.cityIllumT = 0;
      if (this.hubState.orbitSymbolsGroup) this.hubState.orbitSymbolsGroup.visible = false;
      for (const po of this.hubState.pillarOrbs) po.mat.emissiveIntensity = 0.18;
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
      window.addEventListener('keydown', this._onKeyDown); window.addEventListener('keyup', this._onKeyUp);

      const canvas = this.engine.renderer && this.engine.renderer.domElement;
      if (canvas) {
        this._onCanvasDown = (e) => { if (!this.active) return; this.isDraggingLook = true; this.lookPointerId = e.pointerId; this.lastLook = { x: e.clientX, y: e.clientY }; };
        this._onCanvasMove = (e) => {
          if (!this.active || !this.isDraggingLook) return;
          if (this.lookPointerId !== null && e.pointerId !== this.lookPointerId) return;
          const dx = e.clientX - this.lastLook.x, dy = e.clientY - this.lastLook.y; this.lastLook = { x: e.clientX, y: e.clientY };
          this.camYaw -= dx * 0.0062; this.camPitch = Math.max(-0.08, Math.min(0.65, this.camPitch + dy * 0.0048));
        };
        this._onCanvasUp = (e) => { if (this.lookPointerId === e.pointerId) { this.isDraggingLook = false; this.lookPointerId = null; } };
        canvas.addEventListener('pointerdown', this._onCanvasDown); window.addEventListener('pointermove', this._onCanvasMove); window.addEventListener('pointerup', this._onCanvasUp);
      }

      const joyBase = document.getElementById('joystickBase'), joyKnob = document.getElementById('joystickKnob');
      if (joyBase && joyKnob) {
        const updateJoy = (cxIn, cyIn) => {
          const rect = joyBase.getBoundingClientRect(), cx = rect.left + rect.width * 0.5, cy = rect.top + rect.height * 0.5, maxR = rect.width * 0.38;
          let dx = cxIn - cx, dy = cyIn - cy, len = Math.hypot(dx, dy);
          if (len > maxR && len > 0) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`; this.joyVec.x = dx / maxR; this.joyVec.y = dy / maxR;
        };
        this._onJoyDown = (e) => { if (!this.active) return; e.stopPropagation(); this.joyPointerId = e.pointerId; updateJoy(e.clientX, e.clientY); };
        this._onJoyMove = (e) => { if (!this.active || this.joyPointerId !== e.pointerId) return; updateJoy(e.clientX, e.clientY); };
        this._onJoyUp = (e) => { if (this.joyPointerId !== e.pointerId) return; this.joyPointerId = null; joyKnob.style.transform = 'translate(0px, 0px)'; this.joyVec = { x: 0, y: 0 }; };
        joyBase.addEventListener('pointerdown', this._onJoyDown); window.addEventListener('pointermove', this._onJoyMove); window.addEventListener('pointerup', this._onJoyUp);
      }

      const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
      on('btnStationInteract', () => this.triggerNearbyAction());
      on('explorePromptToast', () => this.triggerNearbyAction());
      on('btnReturnToTrain', () => this.engine.exitStationOne());
      on('btnCloseMural', () => {
        const m = document.getElementById('libraryMuralCard'); if (m) m.hidden = true;
        if (this.libraryState) {
          for (const tn of this.libraryState.tomeNodes) tn.isOpen = false;
          this.libraryState.activeTomeIdx = -1;
        }
      });
      on('btnToggleAudio', () => this.toggleAudioMute());
      on('btnToggleJournal', () => { const j = document.getElementById('explorerJournalDrawer'); if (j) { j.hidden = !j.hidden; this.renderJournal(); } });
      on('btnCloseJournal', () => { const j = document.getElementById('explorerJournalDrawer'); if (j) j.hidden = true; });
    }

    // ------------------------------------------------------------------------
    // 15. FLOOR HEIGHT (Stairs, Mezzanine, Terraces & Bridges) & COLLISIONS
    // ------------------------------------------------------------------------
    computeFloorHeight(x, z) {
      // Station Platform & Entry Steps
      if (x <= 16.4) return 0.72;
      if (x < 21.8 && z > -18.2 && z < -7.0) return 0.72 - ((x - 16.4) / 5.4) * 1.92;
      // Coral Stepped Approach Bridge
      if (x >= 44.4 && x <= 49.6 && z >= 9.0 && z <= 18.0) return -0.78;
      // Coral Symphony Mid & High Reef Terraces
      if (Math.hypot(x - 44.5, z - 26.5) < 7.2 && x < 49.0) return -0.52;
      if (Math.hypot(x - 49.2, z - 30.2) < 4.2) return -0.22;
      // Coral East Extending Stone Bridge
      if (x >= 62.5 && x <= 73.5 && z >= 25.0 && z <= 31.0 && this.coralState.passageOpened) return -0.88;
      // Location 3 Library East Staircase & Upper Mezzanine Deck (lx=86, lz=-30)
      if (x >= 93.0 && x <= 96.6 && z <= -25.2 && z >= -34.0) {
        const t = Math.max(0, Math.min(1, (-25.2 - z) / 8.0));
        return -1.20 + t * 3.88;
      }
      if (x >= 75.0 && x <= 96.6 && z >= -38.4 && z <= -32.4 && this.playerPos.y > 0.9) return 2.68;
      // Location 6 Bell Tower 2-Tier Staircase & Galleries (bx=104, bz=0)
      if (x >= 99.4 && x <= 104.0 && z >= -4.2 && z <= -1.3) {
        const t = Math.max(0, Math.min(1, (x - 99.4) / 4.4));
        return -1.20 + t * 2.08;
      }
      if (x >= 103.2 && x <= 108.0 && z >= -4.4 && z <= -1.2 && this.playerPos.y > -0.15) return 0.88;
      if (x >= 103.8 && x <= 107.6 && z > -1.2 && z <= 2.2 && this.playerPos.y > 0.1) {
        const t = Math.max(0, Math.min(1, (z + 1.2) / 3.2));
        return 0.88 + t * 1.98;
      }
      if (x >= 99.2 && x <= 108.0 && z >= 0.0 && z <= 4.4 && this.playerPos.y > 1.7) return 2.86;
      return -1.20;
    }

    resolveCollisions(pos) {
      const r = this.playerRadius;
      pos.x = Math.max(2.6, Math.min(111.5, pos.x)); pos.z = Math.max(-39.8, Math.min(39.8, pos.z));
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < this.colliders.length; i++) {
          const c = this.colliders[i]; if (!c.active) continue;
          if (c.type === 'circle') {
            const dx = pos.x - c.x, dz = pos.z - c.z, minD = c.r + r, dSq = dx * dx + dz * dz;
            if (dSq < minD * minD && dSq > 0.00001) {
              const d = Math.sqrt(dSq), push = minD - d; pos.x += (dx / d) * push; pos.z += (dz / d) * push;
            }
          } else if (c.type === 'box') {
            const cx = Math.max(c.minX, Math.min(c.maxX, pos.x)), cz = Math.max(c.minZ, Math.min(c.maxZ, pos.z));
            const dx = pos.x - cx, dz = pos.z - cz, dSq = dx * dx + dz * dz;
            if (dSq < r * r) {
              if (dSq > 0.00001) { const d = Math.sqrt(dSq), push = r - d; pos.x += (dx / d) * push; pos.z += (dz / d) * push; }
              else {
                const pL = pos.x - c.minX, pR = c.maxX - pos.x, pT = pos.z - c.minZ, pB = c.maxZ - pos.z;
                const m = Math.min(pL, pR, pT, pB);
                if (m === pL) pos.x = c.minX - r; else if (m === pR) pos.x = c.maxX + r; else if (m === pT) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
              }
            }
          }
        }
      }
    }

    clampCameraAgainstWalls(ax, ay, az, cx, cy, cz) {
      let bestT = 1.0; const dx = cx - ax, dz = cz - az;
      for (let i = 0; i < this.camBlockers.length; i++) {
        const b = this.camBlockers[i]; if (!b.active) continue;
        let tMin = 0.0, tMax = bestT;
        if (Math.abs(dx) < 1e-6) { if (ax < b.minX || ax > b.maxX) continue; }
        else {
          let t1 = (b.minX - 0.35 - ax) / dx, t2 = (b.maxX + 0.35 - ax) / dx;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tMin = Math.max(tMin, t1); tMax = Math.min(tMax, t2); if (tMin > tMax) continue;
        }
        if (Math.abs(dz) < 1e-6) { if (az < b.minZ || az > b.maxZ) continue; }
        else {
          let t1 = (b.minZ - 0.35 - az) / dz, t2 = (b.maxZ + 0.35 - az) / dz;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tMin = Math.max(tMin, t1); tMax = Math.min(tMax, t2); if (tMin > tMax) continue;
        }
        if (tMin > 0.12 && tMin < bestT) bestT = tMin * 0.92;
      }
      return { x: ax + dx * bestT, y: ay + (cy - ay) * bestT, z: az + dz * bestT };
    }

    // ------------------------------------------------------------------------
    // 16. CONTEXTUAL INTERACTION PROMPTS, TRIGGERS & PERSONAL STORYTELLING
    // ------------------------------------------------------------------------
    showFeedback(msg, dur = 4.6) {
      const el = document.getElementById('exploreFeedbackPill'); if (!el) return;
      el.textContent = msg; el.hidden = false; this.feedbackTimer = dur;
    }

    showConstellationQuote(msg, dur = 7.5) {
      const el = document.getElementById('constellationQuotePill'); if (!el) return;
      el.textContent = msg; el.hidden = false; this.quoteTimer = dur;
    }

    evaluateNearbyInteraction() {
      let act = null;
      const px = this.playerPos.x, py = this.playerPos.y, pz = this.playerPos.z;

      // Location 1A: Hydraulic Sluice Valves
      for (const vn of this.gateState.valveNodes) {
        if (!this.gateState.valves[vn.id] && Math.hypot(px - vn.wx, pz - vn.wz) < 2.3) {
          act = { type: 'gate_valve', valve: vn, name: vn.title, label: 'Turn bronze hydraulic valve' };
          break;
        }
      }
      // Location 1B: Twin Multi-Turn Capstan Wheels
      if (!act) {
        const valvesReady = this.gateState.valves.every(Boolean);
        for (let i = 0; i < 2; i++) {
          if (this.gateState.wheelProgress[i] < 1.0) {
            const wx = 24.8, wz = i === 0 ? -18.2 : -7.0;
            if (Math.hypot(px - wx, pz - wz) < 3.0) {
              const stepNum = Math.round(this.gateState.wheelProgress[i] * 3);
              act = {
                type: 'gate_wheel', index: i, lockedByValve: !valvesReady,
                meter: valvesReady ? this.gateState.wheelProgress[i] : null,
                name: `Capstan Wheel ${i === 0 ? 'North' : 'South'}`,
                label: valvesReady ? `Wind capstan (${stepNum}/3 turns)` : 'Open all 3 forecourt sluice valves first'
              };
              break;
            }
          }
        }
      }
      // Location 2: Guardian 6 Spatial Shrines
      if (!act) {
        for (const q of this.guardianState.qualityNodes) {
          if (!this.guardianState.qualitiesFound[q.id] && Math.hypot(px - q.wx, pz - q.wz) < 2.6) {
            act = { type: 'guardian_quality', quality: q, name: `Guardian Shrine · ${q.name}`, label: 'Channel quality into the Colossus' };
            break;
          }
        }
      }
      // Location 3: Library 6 Physical 3D Openable Tomes (Ground + Mezzanine height-aware!)
      if (!act) {
        for (const t of this.libraryState.tomeNodes) {
          if (Math.hypot(px - t.wx, pz - t.wz) < 2.6 && Math.abs(py - t.wy) < 2.2) {
            act = { type: 'library_tome', tome: t, name: t.title, label: this.libraryState.tomesRead[t.id] ? 'Inspect 3D memory tome again' : 'Lift & open 3D memory tome' };
            break;
          }
        }
      }
      // Location 4: Living Coral Symphony (5 Harmonic Coral Colonies)
      if (!act) {
        for (const c of this.coralState.coralGroups) {
          if (!this.coralState.coralsActivated[c.id] && Math.hypot(px - c.wx, pz - c.wz) < 3.0) {
            act = { type: 'coral_seal', coral: c, name: c.name, label: 'Awaken coral colony & listen to its note' };
            break;
          }
        }
      }
      // Location 5A: Three 3D Carved Stone Seal Pillars (Stage 1 of Main Treasure)
      if (!act && !this.treasureState.sealUnlocked) {
        for (const sm of this.treasureState.sealMeshes) {
          if (Math.hypot(px - sm.wx, pz - sm.wz) < 2.35) {
            const gCur = VAULT_GLYPHS[this.treasureState.sealPillars[sm.id]];
            act = { type: 'vault_seal', seal: sm, name: `${sm.label} · ${gCur.glyph}`, label: 'Rotate stone seal drum' };
            break;
          }
        }
      }
      // Location 5B: Main Treasure Box -> Stage 2 Original Letter
      if (!act && Math.hypot(px - 91.5, pz - 26.2) < 3.4) {
        const solved = this.puzzles && this.puzzles.mainSolved;
        act = {
          type: 'main_treasure', name: 'Main Coffer · The Unsent Letter',
          label: solved ? 'Read the keepsake parchment letter' : (this.treasureState.sealUnlocked ? 'Unlock the antique cipher coffer' : 'Align the 3 Vault Seal Pillars (☽ · ✦ · 〰) first')
        };
      }
      // Location 5C: Dual Optical Crystal Prisms (Stage 1 of Small Casket)
      if (!act && !this.treasureState.prismUnlocked) {
        for (const pm of this.treasureState.prismMeshes) {
          if (Math.hypot(px - pm.wx, pz - pm.wz) < 2.45) {
            act = { type: 'crystal_prism', prism: pm, name: pm.name, label: 'Rotate optical crystal prism toward Small Casket' };
            break;
          }
        }
      }
      // Location 5D: Small Treasure Box -> Original Photo Puzzle
      if (!act && Math.hypot(px - 90.0, pz - 31.8) < 3.0) {
        const solved = this.puzzles && this.puzzles.smallSolved;
        act = {
          type: 'small_treasure', name: 'Small Casket · Hidden Photograph',
          label: solved ? 'View restored photograph & note' : (this.treasureState.prismUnlocked ? 'Solve portrait tile puzzle' : 'Aim both Crystal Prisms onto casket clasp first')
        };
      }
      // Location 6A: Twin Ground Anchor Chains
      if (!act && py < 0.25) {
        for (const ch of this.bellState.chainMeshes) {
          if (!this.bellState.chainsReleased[ch.id] && Math.hypot(px - ch.wx, pz - ch.wz) < 2.6) {
            act = { type: 'bell_chain_lock', chain: ch, name: `Anchor Lock ${ch.id === 0 ? 'North' : 'South'}`, label: 'Release heavy bronze chain mooring' };
            break;
          }
        }
      }
      // Location 6B: Mid-Landing Tension Windlass (py near 0.88)
      if (!act && !this.bellState.windlassDone && Math.hypot(px - 105.6, pz - (-2.8)) < 2.9 && py > 0.2) {
        const chainsReady = this.bellState.chainsReleased.every(Boolean);
        act = {
          type: 'bell_windlass', name: 'Belfry Tension Windlass',
          label: chainsReady ? 'Engage brass windlass to ready bell rope' : 'Release both ground Anchor Chain locks first'
        };
      }
      // Location 6C: Upper Sanctuary Bell Chain Pull (py > 1.7)
      if (!act && Math.hypot(px - 101.8, pz - 1.6) < 3.4 && py > 1.7) {
        const ready = this.bellState.windlassDone;
        act = {
          type: 'bell_tower', name: 'Bell of a Thousand Stars',
          label: this.bellState.rung ? 'Toll the bronze bell again' : (ready ? 'Pull chain & awaken the Estelle Constellation' : 'Engage Mid-Landing Windlass first')
        };
      }
      // Optional Pathway Inscriptions
      if (!act) {
        for (const pl of this.storyPlaques) {
          if (Math.hypot(px - pl.x, pz - pl.z) < 2.2) {
            act = { type: 'story_plaque', plaque: pl, name: pl.title, label: 'Read ancient inscription' };
            break;
          }
        }
      }
      // Return Train at Platform
      if (!act && Math.hypot(px - 3.4, pz - (-12.6)) < 3.6) {
        act = { type: 'board_train', name: 'Starlight Express', label: 'Board train & continue journey' };
      }

      this.nearbyAction = act;
      const toast = document.getElementById('explorePromptToast');
      const pName = document.getElementById('explorePromptName'), pText = document.getElementById('explorePromptText');
      const meter = document.getElementById('explorePromptMeter'), meterFill = document.getElementById('explorePromptMeterFill');
      const btn = document.getElementById('btnStationInteract');
      if (act && !this.guardianState.playingSeq && this.bellState.cinematicTimer <= 0) {
        if (toast) toast.hidden = false;
        if (pName) pName.textContent = act.name;
        if (pText) pText.textContent = act.label;
        if (meter && meterFill) {
          if (typeof act.meter === 'number') { meter.hidden = false; meterFill.style.width = `${Math.round(act.meter * 100)}%`; }
          else meter.hidden = true;
        }
        if (btn) { btn.hidden = false; btn.textContent = `✦ ${act.name}`; }
      } else {
        if (toast) toast.hidden = true;
        if (meter) meter.hidden = true;
        if (btn) btn.hidden = true;
      }
    }

    triggerNearbyAction() {
      if (!this.active || this.guardianState.playingSeq || this.bellState.cinematicTimer > 0 || !this.nearbyAction) return;
      const a = this.nearbyAction;
      if (a.type === 'gate_valve') this.turnGateValve(a.valve);
      else if (a.type === 'gate_wheel') this.windGateWheel(a.index);
      else if (a.type === 'guardian_quality') this.activateGuardianQuality(a.quality);
      else if (a.type === 'library_tome') this.inspectLibraryTome(a.tome);
      else if (a.type === 'coral_seal') this.activateCoralFormation(a.coral);
      else if (a.type === 'vault_seal') this.rotateVaultSeal(a.seal.id);
      else if (a.type === 'main_treasure') {
        if (!this.treasureState.sealUnlocked && !(this.puzzles && this.puzzles.mainSolved)) {
          this.showFeedback('First rotate the 3 Stone Seal Pillars beside the vault to ☽ · ✦ · 〰.');
        } else if (this.puzzles) this.puzzles.openMainChestInteraction();
      }
      else if (a.type === 'crystal_prism') this.rotateOpticalPrism(a.prism.id);
      else if (a.type === 'small_treasure') {
        if (!this.treasureState.prismUnlocked && !(this.puzzles && this.puzzles.smallSolved)) {
          this.showFeedback('First rotate both Crystal Prisms so golden light beams focus on the Small Casket.');
        } else if (this.puzzles) this.puzzles.openSmallChestInteraction();
      }
      else if (a.type === 'bell_chain_lock') this.releaseBellChain(a.chain.id);
      else if (a.type === 'bell_windlass') this.engageBellWindlass();
      else if (a.type === 'bell_tower') this.ringBellTower();
      else if (a.type === 'story_plaque') { this.startInteractAnim('inspect', 0.65); this.showFeedback(`“${a.plaque.msg}”`, 5.5); }
      else if (a.type === 'board_train') this.engine.exitStationOne();
    }

    startInteractAnim(type, duration = 0.85) { this.interactAnim = { type, timer: 0, duration }; }

    // --- Location 1: Hydraulic Valves + Multi-Turn Geared Capstans ---
    turnGateValve(valve) {
      if (this.gateState.valves[valve.id]) return;
      this.gateState.valves[valve.id] = true;
      valve.mat.emissive.setHex(0xfbbf24); valve.mat.emissiveIntensity = 1.15;
      const cm = this.gateState.channelMats[valve.id];
      if (cm) { cm.color.setHex(0x38bdf8); cm.emissive.setHex(0xd97706); cm.emissiveIntensity = 0.95; }
      const rm = this.gateState.reliefMats[valve.id];
      if (rm) rm.emissiveIntensity = 0.90;
      this.startInteractAnim('wheel_turn', 0.72);
      this.playHarmonicChord([329.6 + valve.id * 45, 440, 523.2]);
      const lit = this.gateState.valves.filter(Boolean).length;
      if (this.gateState.nameBannerMat) this.gateState.nameBannerMat.emissiveIntensity = 0.14 + (lit / 3) * 0.45;
      this.showFeedback(valve.msg);
      this.updateExplorerHUD();
    }

    windGateWheel(idx) {
      if (!this.gateState.valves.every(Boolean)) {
        this.showFeedback('Open all 3 forecourt hydraulic valves first to relieve gate pressure.');
        return;
      }
      if (this.gateState.wheelProgress[idx] >= 1.0) return;
      this.gateState.wheelProgress[idx] = Math.min(1.0, this.gateState.wheelProgress[idx] + 0.34);
      if (this.gateState.wheelProgress[idx] >= 0.98) this.gateState.wheelProgress[idx] = 1.0;
      this.startInteractAnim('wheel_turn', 0.85);
      this.playStoneTurnSound(150 + idx * 35 + this.gateState.wheelProgress[idx] * 50);

      if (this.gateState.wheelProgress[0] >= 1.0 && this.gateState.wheelProgress[1] >= 1.0) {
        this.gateState.opening = true; this.gateState.bubbleTimer = 3.2;
        this.progress.gate = true; this.playDeepRumble();
        if (this.gateState.nameBannerMat) this.gateState.nameBannerMat.emissiveIntensity = 0.92;
        this.showFeedback('Counterweights locked — the Living Gate of Estelle unseals!');
      } else {
        const pct = Math.round(this.gateState.wheelProgress[idx] * 100);
        this.showFeedback(pct >= 100 ? 'Capstan locked — now wind the opposite wheel!' : `Capstan ${idx === 0 ? 'North' : 'South'} wound (${pct}%)`);
      }
      this.updateExplorerHUD();
    }

    // --- Location 2: Awakening Guardian Multi-Part Colossus ---
    activateGuardianQuality(q) {
      if (this.guardianState.qualitiesFound[q.id]) return;
      this.guardianState.qualitiesFound[q.id] = true;
      q.mat.emissive.setHex(0xfbbf24); q.mat.emissiveIntensity = 1.25;
      this.startInteractAnim('hand_seal', 0.9);
      this.playHarmonicChord([293.6, 392.0, 493.8]);

      // Progressive Anatomical Part Awakening (#0..#5)
      if (q.id === 0 && this.guardianState.heartMat) this.guardianState.heartMat.emissiveIntensity = 1.35;
      if (q.id === 1 && this.guardianState.shieldMat) { this.guardianState.shieldMat.emissive.setHex(0xd97706); this.guardianState.shieldMat.emissiveIntensity = 0.45; }
      if (q.id === 2 && this.guardianState.lanternMat) { this.guardianState.lanternMat.emissive.setHex(0x38bdf8); this.guardianState.lanternMat.emissiveIntensity = 1.45; }
      if (q.id === 3) { for (const mm of this.guardianState.mantleMats) { mm.emissive.setHex(0xfbbf24); mm.emissiveIntensity = 1.05; } }
      if (q.id === 4 && this.guardianState.crownMat) { this.guardianState.crownMat.emissive.setHex(0xfbbf24); this.guardianState.crownMat.emissiveIntensity = 0.85; }
      if (q.id === 5) { for (const em of this.guardianState.eyes) em.emissiveIntensity = 0.85; }

      const count = this.guardianState.qualitiesFound.filter(Boolean).length;
      if (count >= 6) {
        this.guardianState.awakened = true;
        this.guardianState.playingSeq = true;
        this.guardianState.seqTimer = 0;
        if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = true;
        if (this.guardianState.haloGroup) this.guardianState.haloGroup.visible = true;
        this.progress.guardian = true;
        this.playHarmonicChord([220, 329.6, 440, 659.2]);
        this.showFeedback(`${q.name} (6/6): ${q.msg}`);
      } else {
        this.showFeedback(`${q.name} (${count}/6): ${q.msg}`);
      }
      this.updateExplorerHUD();
    }

    // --- Location 3: Library of Little Things (3D Hinged Tomes) ---
    inspectLibraryTome(tome) {
      this.startInteractAnim('inspect', 0.75);
      this.libraryState.tomesRead[tome.id] = true;
      tome.book.glowMat.emissive.setHex(0xfbbf24); tome.book.glowMat.emissiveIntensity = 1.15;
      for (const tn of this.libraryState.tomeNodes) tn.isOpen = (tn.id === tome.id);
      this.libraryState.activeTomeIdx = tome.id;
      this.playStoneTurnSound(340 + tome.id * 45);
      if (this.libraryState.tomesRead.every(Boolean) && !this.progress.library) {
        this.libraryState.clueUnlocked = true; this.progress.library = true;
        this.showFeedback('All 6 Memory Tomes Read — Vault Seal Clue: ☽ · ✦ · 〰');
      }
      this.renderMuralCard(tome);
      this.updateExplorerHUD();
    }

    renderMuralCard(tome) {
      const card = document.getElementById('libraryMuralCard'), cvs = document.getElementById('muralCanvas');
      if (!card || !cvs) return;
      document.getElementById('muralTag').textContent = `Memory Tome ${tome.id + 1} of 6`;
      document.getElementById('muralTitle').textContent = tome.title;
      document.getElementById('muralCaption').textContent = tome.sub;
      card.hidden = false;

      const ctx = cvs.getContext('2d'), w = cvs.width, h = cvs.height;
      const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a192f'); g.addColorStop(1, '#102a43');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fbbf24'; ctx.fillStyle = 'rgba(251, 191, 36, 0.22)'; ctx.lineWidth = 2;
      if (tome.id === 5) {
        const labels = ['I. ☽', 'II. ✦', 'III. 〰'];
        ctx.font = '600 22px serif'; ctx.textAlign = 'center';
        for (let k = 0; k < 3; k++) {
          const cx = 86 + k * 104; ctx.beginPath(); ctx.arc(cx, 68, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef3c7'; ctx.fillText(labels[k], cx, 76); ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        }
      } else {
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.48, 30 + tome.id * 4, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(60, h * 0.72); ctx.quadraticCurveTo(w * 0.5, h * 0.22, w - 60, h * 0.72); ctx.stroke();
      }
    }

    // --- Location 4: Living Coral Symphony (5 Corals + Bridge + Kelp) ---
    activateCoralFormation(c) {
      if (this.coralState.coralsActivated[c.id]) return;
      this.coralState.coralsActivated[c.id] = true;
      c.bloomT = 0.001; c.mat.emissiveIntensity = 0.88;
      this.startInteractAnim('inspect', 0.8);
      this.coralState.fishAttractTarget = new THREE.Vector3(c.wx, 1.5, c.wz);
      this.coralState.fishAttractTimer = 6.5;
      this.playHarmonicChord(c.notes || [392, 493.9, 587.3]);

      const count = this.coralState.coralsActivated.filter(Boolean).length;
      if (count >= 5) {
        this.coralState.passageOpened = true; this.progress.coral = true;
        if (this.coralState.passageCollider) this.coralState.passageCollider.active = false;
        this.showFeedback(`“${c.msg}”`);
      } else {
        this.showFeedback(`${c.name} (${count}/5): “${c.msg}”`);
      }
      this.updateExplorerHUD();
    }

    // --- Location 5: 3D Seal Pillars & Optical Crystal Prisms ---
    rotateVaultSeal(idx) {
      if (this.treasureState.sealUnlocked || idx < 0 || idx > 2) return;
      this.treasureState.sealPillars[idx] = (this.treasureState.sealPillars[idx] + 1) % 4;
      this.startInteractAnim('wheel_turn', 0.65);
      this.playStoneTurnSound(190 + idx * 35);
      const isMatch = this.treasureState.sealPillars[idx] === MAIN_SEAL_TARGET[idx];
      if (this.treasureState.sealMeshes[idx]) {
        this.treasureState.sealMeshes[idx].mat.emissiveIntensity = isMatch ? 0.85 : 0.14;
      }
      if (this.treasureState.sealPillars.every((v, i) => v === MAIN_SEAL_TARGET[i])) {
        this.treasureState.sealUnlocked = true;
        this.playHarmonicChord([293.6, 440, 587.3]);
        this.showFeedback('Stone Seal Pillars aligned (☽ · ✦ · 〰) — Main Coffer bronze clasp unlocked!');
      } else {
        const g = VAULT_GLYPHS[this.treasureState.sealPillars[idx]] || { glyph: '◈', name: 'Crest' };
        this.showFeedback(`Seal Pillar ${idx + 1} rotated to ${g.glyph} ${g.name}`);
      }
    }

    rotateOpticalPrism(idx) {
      if (this.treasureState.prismUnlocked || idx < 0 || idx > 1) return;
      this.treasureState.prisms[idx] = (this.treasureState.prisms[idx] + 1) % 3;
      this.startInteractAnim('inspect', 0.65);
      this.playHarmonicChord([440 + idx * 80, 659.2]);
      const aligned = this.treasureState.prisms[idx] === 1;
      if (this.treasureState.prismMeshes[idx]) {
        this.treasureState.prismMeshes[idx].mat.emissive.setHex(0xfbbf24);
        this.treasureState.prismMeshes[idx].mat.emissiveIntensity = aligned ? 1.35 : 0.25;
      }
      if (this.treasureState.beamMeshes[idx]) {
        this.treasureState.beamMeshes[idx].material.opacity = aligned ? 0.92 : 0.38;
      }
      if (this.treasureState.prisms[0] === 1 && this.treasureState.prisms[1] === 1) {
        this.treasureState.prismUnlocked = true;
        this.playHarmonicChord([392, 523.2, 659.2, 784]);
        this.showFeedback('Both crystal beams converged — Small Photo Casket unlatched!');
      } else {
        this.showFeedback(aligned ? 'Beam locked on Casket! Align the second Crystal Prism.' : 'Crystal rotated — aim beam directly at the Small Casket.');
      }
    }

    onMainTreasureSolved() {
      this.treasureState.mainOpenT = 0.001;
      if (this.treasureState.mainPadlock) this.treasureState.mainPadlock.visible = false;
      if (this.treasureState.mainScrollMesh) this.treasureState.mainScrollMesh.visible = true;
      this.playHarmonicChord([261.6, 392.0, 523.2, 659.2]);
      if (this.puzzles && this.puzzles.mainSolved && this.puzzles.smallSolved) this.progress.treasure = true;
      this.showFeedback('The Unsent Letter unsealed beneath quiet tides!');
      this.updateExplorerHUD();
    }

    onSmallTreasureSolved() {
      this.treasureState.smallOpenT = 0.001;
      if (this.treasureState.smallPadlock) this.treasureState.smallPadlock.visible = false;
      if (this.treasureState.smallCasketCore) this.treasureState.smallCasketCore.visible = true;
      this.playHarmonicChord([329.6, 440.0, 587.3, 784.0]);
      if (this.puzzles && this.puzzles.mainSolved && this.puzzles.smallSolved) this.progress.treasure = true;
      this.showFeedback('Memory Restored inside the Keepsake Casket!');
      this.updateExplorerHUD();
    }

    // --- Location 6: 3-Stage Belfry (Ground Chains -> Windlass -> Bell Strike + ESTELLE Sky) ---
    releaseBellChain(idx) {
      if (this.bellState.chainsReleased[idx]) return;
      this.bellState.chainsReleased[idx] = true;
      const ch = this.bellState.chainMeshes[idx];
      if (ch) { ch.mat.emissive.setHex(0xfbbf24); ch.mat.emissiveIntensity = 1.05; ch.ring.position.y = 0.25; }
      this.startInteractAnim('wheel_turn', 0.72);
      this.playStoneTurnSound(170 + idx * 40);
      if (this.bellState.chainsReleased.every(Boolean)) {
        this.showFeedback('Anchor chains freed — ascend the Belfry stairs to the Mid-Landing Windlass!');
      } else {
        this.showFeedback('Anchor chain released — unfasten the opposite mooring pier lock.');
      }
    }

    engageBellWindlass() {
      if (!this.bellState.chainsReleased.every(Boolean)) {
        this.showFeedback('Release both ground Anchor Chain locks first.');
        return;
      }
      if (this.bellState.windlassDone) return;
      this.bellState.windlassDone = true;
      this.bellState.windlassSpin = 2.6;
      if (this.bellState.hoistRopeMat) { this.bellState.hoistRopeMat.emissive.setHex(0xfbbf24); this.bellState.hoistRopeMat.emissiveIntensity = 0.95; }
      this.startInteractAnim('wheel_turn', 0.85);
      this.playHarmonicChord([261.6, 329.6, 392.0]);
      this.showFeedback('Windlass tensioned — continue up the stairs to the Upper Bell Deck!');
    }

    ringBellTower() {
      if (!this.bellState.windlassDone) {
        this.showFeedback('Engage the Mid-Landing Tension Windlass first.');
        return;
      }
      this.startInteractAnim('pull_bell', 0.95);
      this.bellState.amplitude = 0.48; this.bellState.swingTimer = 0; this.bellState.lastHitSide = 0;
      this.bellState.fishScatterTimer = 4.6;
      this.playUnderwaterBellSound();

      if (!this.bellState.rung) {
        this.bellState.rung = true; this.progress.bell = true;
        this.bellState.cinematicTimer = 4.8;
        this.bellState.cityWaveTimer = 0.001;
        this.feedbackTimer = 0;
        const fb = document.getElementById('exploreFeedbackPill'); if (fb) fb.hidden = true;
        if (this.bellState.constellationGroup) this.bellState.constellationGroup.visible = true;
        for (const lm of this.bellState.towerLanterns) lm.emissiveIntensity = 1.25;
        this.showConstellationQuote('“Some lights do not simply brighten the sky. They make the whole world feel a little more beautiful.”', 8.5);
      } else {
        this.showFeedback('The Bell of a Thousand Stars resonates through the sea.');
      }
      this.updateExplorerHUD();
    }

    renderJournal() {
      const list = document.getElementById('journalList'); if (!list) return;
      const qDone = this.guardianState.qualitiesFound.filter(Boolean).length;
      const lDone = this.libraryState.tomesRead.filter(Boolean).length;
      const cDone = this.coralState.coralsActivated.filter(Boolean).length;
      const mDone = this.puzzles && this.puzzles.mainSolved, sDone = this.puzzles && this.puzzles.smallSolved;
      const items = [
        { done: this.progress.gate, txt: '1. The Living Gate — Open 3 hydraulic valves & wind both bronze capstans.' },
        { done: this.progress.guardian, txt: `2. The Awakening Guardian — Awaken 6 spatial shrines (${qDone}/6).` },
        { done: this.progress.library, txt: `3. The Memory Explorer — Open 6 3D books across both levels (${lDone}/6).` },
        { done: this.progress.coral, txt: `4. Living Coral Symphony — Bloom 5 corals (${cDone}/5) to extend the East bridge.` },
        { done: this.progress.treasure, txt: `5. Personal Treasure — Letter (${mDone ? 'Opened' : '3 Seal Pillars'}) · Photo (${sDone ? 'Restored' : '2 Prisms'}).` },
        { done: this.progress.bell, txt: '6. Bell of a Thousand Stars — Free chains, turn windlass & wake ESTELLE.' }
      ];
      list.innerHTML = items.map(it => `<li class="journal-item${it.done ? ' done' : ''}">${it.done ? '✓ ' : '○ '}${it.txt}</li>`).join('');
    }

    updateExplorerHUD() {
      const doneCount = Object.values(this.progress).filter(Boolean).length;
      const countEl = document.getElementById('sealCountText'); if (countEl) countEl.textContent = `${doneCount} / 6`;
      document.querySelectorAll('#cityMilestoneDots .seal-dot').forEach((d) => d.classList.toggle('awakened', !!this.progress[d.getAttribute('data-task')]));

      // Sync Sanctuary Hub pillar lights (reflecting all 6 locations cleanly!)
      const taskKeys = ['gate', 'guardian', 'library', 'coral', 'treasure', 'bell'];
      if (this.hubState && this.hubState.pillarOrbs) {
        this.hubState.pillarOrbs.forEach((po, idx) => {
          const done = !!this.progress[taskKeys[idx]];
          po.mat.emissive.setHex(done ? 0xfbbf24 : 0x0c4a6e);
          po.mat.emissiveIntensity = done ? 1.25 : 0.18;
        });
        if (this.hubState.orbitSymbolsGroup) this.hubState.orbitSymbolsGroup.visible = doneCount >= 6;
      }

      const strip = document.getElementById('exploreRelicStrip');
      const cSeal = document.getElementById('chipSeal'), cClue = document.getElementById('chipClue');
      const cLetter = document.getElementById('chipLetter'), cPhoto = document.getElementById('chipPhoto');
      const hasMain = !!(this.puzzles && this.puzzles.mainSolved), hasSmall = !!(this.puzzles && this.puzzles.smallSolved);
      if (cSeal) cSeal.hidden = !this.progress.guardian;
      if (cClue) cClue.hidden = !this.libraryState.clueUnlocked;
      if (cLetter) cLetter.hidden = !hasMain;
      if (cPhoto) cPhoto.hidden = !hasSmall;
      if (strip) strip.hidden = !(this.progress.guardian || this.libraryState.clueUnlocked || hasMain || hasSmall);

      const obj = document.getElementById('exploreObjective');
      if (obj) {
        if (!this.progress.gate) obj.textContent = 'Stage 1: Open 3 hydraulic valves & wind both bronze capstans at the Living Gate';
        else if (doneCount >= 6) obj.textContent = 'ESTELLE’s Sanctuary Awakened (6/6) · Explore freely or return to Coach 0';
        else obj.textContent = `Discover Estelle’s Six Sanctuary Wonders (${doneCount} / 6 Completed)`;
      }
      this.renderJournal();
    }

    // ------------------------------------------------------------------------
    // 17. FRAME UPDATE: PHYSICAL MECHANISMS, ANIMATIONS & CONSTELLATION
    // ------------------------------------------------------------------------
    updateAmbient(delta, elapsed) {
      if (this.rayMat) this.rayMat.uniforms.uTime.value = elapsed;
      if (this.feedbackTimer > 0) {
        this.feedbackTimer -= delta;
        if (this.feedbackTimer <= 0) { const el = document.getElementById('exploreFeedbackPill'); if (el) el.hidden = true; }
      }
      if (this.quoteTimer > 0) {
        this.quoteTimer -= delta;
        if (this.quoteTimer <= 0) { const el = document.getElementById('constellationQuotePill'); if (el) el.hidden = true; }
      }

      // Location 1: Hydraulic Valve Spins + Multi-Turn Capstans + Counterweights + Gears + Lock Bars
      for (let v = 0; v < this.gateState.valveNodes.length; v++) {
        const tgtV = this.gateState.valves[v] ? Math.PI * 2 : 0;
        this.gateState.valveAngles[v] += (tgtV - this.gateState.valveAngles[v]) * Math.min(1, delta * 6.0);
        this.gateState.valveNodes[v].group.rotation.z = this.gateState.valveAngles[v];
      }
      for (let i = 0; i < 2; i++) {
        const tgtW = this.gateState.wheelProgress[i] * Math.PI * 4;
        const prev = this.gateState.wheelAngles[i];
        this.gateState.wheelAngles[i] += (tgtW - prev) * Math.min(1, delta * 6.5);
        if (this.gateState.wheelMeshes[i]) this.gateState.wheelMeshes[i].rotation.z = (i === 0 ? 1 : -1) * this.gateState.wheelAngles[i];
        if (this.gateState.counterweights[i]) {
          this.gateState.counterweights[i].position.y = 6.2 - (this.gateState.wheelAngles[i] / (Math.PI * 4)) * 3.8;
        }
        const gA = this.gateState.gearMeshes[i * 2], gB = this.gateState.gearMeshes[i * 2 + 1];
        if (gA) gA.rotation.x = this.gateState.wheelAngles[i] * 0.5;
        if (gB) gB.rotation.x = -this.gateState.wheelAngles[i] * 0.85;
      }
      if (this.gateState.opening && this.gateState.openT < 1.0) {
        this.gateState.openT = Math.min(1.0, this.gateState.openT + delta * 0.42);
        const s = this.gateState.openT * this.gateState.openT * (3 - 2 * this.gateState.openT);
        if (this.gateState.lockBars[0]) this.gateState.lockBars[0].position.z = -14.2 - s * 2.2;
        if (this.gateState.lockBars[1]) this.gateState.lockBars[1].position.z = -11.0 + s * 2.2;
        if (this.gateState.openT > 0.15) {
          const ds = (this.gateState.openT - 0.15) / 0.85;
          this.gateState.doorLeft.position.z = -14.95 - ds * 4.6;
          this.gateState.doorRight.position.z = -10.25 + ds * 4.6;
        }
        if (this.gateState.openT >= 1.0 && this.gateState.collider) this.gateState.collider.active = false;
      }
      if (this.gateState.bubbleTimer > 0 && this.gateState.bubblePts) {
        this.gateState.bubbleTimer -= delta;
        this.gateState.bubblePts.material.opacity = Math.min(0.65, this.gateState.bubbleTimer * 0.35);
        const pos = this.gateState.bubblePts.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          let y = pos.getY(i) + delta * (1.8 + (i % 4) * 0.4);
          if (y > 6.5) y = -0.8;
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      } else if (this.gateState.bubblePts) {
        this.gateState.bubblePts.material.opacity = 0;
      }

      // Location 2: Progressive Guardian Anatomy Animations (#0..#5)
      const gq = this.guardianState.qualitiesFound;
      if (gq[0] && this.guardianState.heartCrystal) {
        this.guardianState.heartCrystal.scale.setScalar(0.92 + Math.sin(elapsed * 3.8) * 0.08);
      }
      if (gq[1] && this.guardianState.rightArmPivot) {
        this.guardianState.rightArmPivot.rotation.x += (-0.65 - this.guardianState.rightArmPivot.rotation.x) * Math.min(1, delta * 3.0);
        this.guardianState.rightArmPivot.rotation.z += (-0.18 - this.guardianState.rightArmPivot.rotation.z) * Math.min(1, delta * 3.0);
      }
      if (gq[2] && this.guardianState.leftArmPivot) {
        this.guardianState.leftArmPivot.rotation.x += (-0.82 - this.guardianState.leftArmPivot.rotation.x) * Math.min(1, delta * 3.0);
      }
      if (gq[4]) {
        for (const lp of this.guardianState.laurelPetals) lp.rotation.z += (0.45 - lp.rotation.z) * Math.min(1, delta * 3.2);
      }
      if (this.guardianState.awakened) {
        if (this.guardianState.headPivot) this.guardianState.headPivot.rotation.x += (0.14 - this.guardianState.headPivot.rotation.x) * Math.min(1, delta * 2.2);
        for (const em of this.guardianState.eyes) em.emissiveIntensity += (1.6 - em.emissiveIntensity) * Math.min(1, delta * 1.5);
        if (this.guardianState.eyeLight) this.guardianState.eyeLight.intensity += (1.9 - this.guardianState.eyeLight.intensity) * Math.min(1, delta * 1.5);
        if (this.guardianState.haloGroup) this.guardianState.haloGroup.rotation.z += delta * 0.35;
        if (this.guardianState.holoGroup) {
          this.guardianState.holoGroup.rotation.y += delta * 0.9;
          this.guardianState.holoGroup.children[0].rotation.x += delta * 1.2;
          this.guardianState.holoGroup.children[1].rotation.z -= delta * 1.0;
        }
        if (this.guardianState.playingSeq) {
          this.guardianState.seqTimer += delta;
          if (this.guardianState.seqTimer >= 3.6) this.guardianState.playingSeq = false;
        }
      }

      // Location 3: Physical 3D Hinged Tomes Opening + Page Fanning + Subtle Hover
      for (const tn of this.libraryState.tomeNodes) {
        const tgt = tn.isOpen ? 1.0 : 0.0;
        tn.openT += (tgt - tn.openT) * Math.min(1, delta * 4.5);
        tn.book.frontPivot.rotation.z = tn.openT * 2.15;
        tn.book.leafPivot.rotation.z = tn.openT * (1.05 + Math.sin(elapsed * 2.6 + tn.id) * 0.14);
        tn.book.grp.position.y = tn.baseY + tn.openT * 0.24;
      }

      // Location 4: Harmonic Coral Polyps Swelling + Kelp Veil Parting + Bridge Lowering
      for (const cg of this.coralState.coralGroups) {
        if (cg.bloomT > 0 && cg.bloomT < 1.0) {
          cg.bloomT = Math.min(1.0, cg.bloomT + delta * 1.2);
          const sc = 0.35 + cg.bloomT * 0.95;
          if (cg.polypA) cg.polypA.scale.setScalar(sc);
          if (cg.polypB) cg.polypB.scale.setScalar(sc);
        }
      }
      if (this.coralState.passageOpened) {
        if (this.coralState.passageOpenT < 1.0) {
          this.coralState.passageOpenT = Math.min(1.0, this.coralState.passageOpenT + delta * 0.65);
          this.coralState.gardenBloomT = Math.min(1.0, this.coralState.gardenBloomT + delta * 0.5);
          if (this.coralState.gardenLight) this.coralState.gardenLight.intensity = 0.45 + this.coralState.gardenBloomT * 1.5;
        }
        if (this.coralState.bridgeSlideT < 1.0 && this.coralState.bridgeDeck) {
          this.coralState.bridgeSlideT = Math.min(1.0, this.coralState.bridgeSlideT + delta * 0.75);
          const bs = this.coralState.bridgeSlideT * this.coralState.bridgeSlideT * (3 - 2 * this.coralState.bridgeSlideT);
          this.coralState.bridgeDeck.position.y = -1.85 + bs * 1.85;
        }
      }
      for (const kb of this.coralState.kelpCurtain) {
        const s = this.coralState.passageOpenT;
        kb.position.z = kb.userData.baseZ + kb.userData.side * s * 3.4;
        kb.rotation.x = kb.userData.side * s * 0.5 + Math.sin(elapsed * 1.4 + kb.userData.phase) * 0.08;
      }
      if (this.coralState.fishAttractTimer > 0) this.coralState.fishAttractTimer -= delta;
      if (this.bellState.fishScatterTimer > 0) this.bellState.fishScatterTimer -= delta;

      // Location 5: 3D Stone Seal Drums + Crystal Prism Aim + Clasp Slide + Lid Opening
      for (let i = 0; i < this.treasureState.sealMeshes.length; i++) {
        const tgt = -Math.PI * 0.5 - (this.treasureState.sealPillars[i] + 0.5) * (Math.PI * 0.5);
        this.treasureState.sealAngles[i] += (tgt - this.treasureState.sealAngles[i]) * Math.min(1, delta * 9.0);
        this.treasureState.sealMeshes[i].drum.rotation.y = this.treasureState.sealAngles[i];
      }
      for (let i = 0; i < this.treasureState.prismMeshes.length; i++) {
        const pm = this.treasureState.prismMeshes[i];
        const tgt = pm.baseAim + (this.treasureState.prisms[i] - 1) * 0.55;
        this.treasureState.prismAngles[i] += (tgt - this.treasureState.prismAngles[i]) * Math.min(1, delta * 7.5);
        pm.pivot.rotation.y = this.treasureState.prismAngles[i];
      }
      if (this.treasureState.sealUnlocked && this.treasureState.mainClaspT < 1.0 && this.treasureState.mainClaspSlide) {
        this.treasureState.mainClaspT = Math.min(1.0, this.treasureState.mainClaspT + delta * 1.8);
        this.treasureState.mainClaspSlide.position.x = this.treasureState.mainClaspT * 0.65;
      }
      if (this.treasureState.prismUnlocked && this.treasureState.smallClaspT < 1.0 && this.treasureState.smallClaspSlide) {
        this.treasureState.smallClaspT = Math.min(1.0, this.treasureState.smallClaspT + delta * 1.8);
        this.treasureState.smallClaspSlide.position.x = this.treasureState.smallClaspT * 0.65;
      }
      if (this.puzzles && this.puzzles.mainSolved && this.treasureState.mainOpenT < 1.0) {
        this.treasureState.mainOpenT = Math.min(1.0, this.treasureState.mainOpenT + delta * 1.1);
        const s = this.treasureState.mainOpenT * this.treasureState.mainOpenT * (3 - 2 * this.treasureState.mainOpenT);
        if (this.treasureState.mainChestLid) this.treasureState.mainChestLid.rotation.x = -s * 1.65;
        if (this.treasureState.mainScrollMesh) this.treasureState.mainScrollMesh.position.y = 0.55 + s * 0.48;
      }
      if (this.puzzles && this.puzzles.smallSolved && this.treasureState.smallOpenT < 1.0) {
        this.treasureState.smallOpenT = Math.min(1.0, this.treasureState.smallOpenT + delta * 1.2);
        const s = this.treasureState.smallOpenT * this.treasureState.smallOpenT * (3 - 2 * this.treasureState.smallOpenT);
        if (this.treasureState.smallChestLid) this.treasureState.smallChestLid.rotation.x = -s * 1.65;
        if (this.treasureState.smallCasketCore) this.treasureState.smallCasketCore.position.y = 0.40 + s * 0.45;
      }
      if (this.treasureState.vaultLight) {
        const boost = ((this.treasureState.mainOpenT || 0) + (this.treasureState.smallOpenT || 0)) * 0.75;
        this.treasureState.vaultLight.intensity = 0.35 + boost;
      }

      // Location 6: Windlass Spin + Physical Bell & Clapper Peak Impact -> 3D Torus Shockwaves & East-to-West Wave!
      if (this.bellState.windlassSpin > 0 && this.bellState.windlassMesh) {
        this.bellState.windlassSpin = Math.max(0, this.bellState.windlassSpin - delta);
        this.bellState.windlassMesh.rotation.z += delta * 4.5;
      }
      if (this.bellState.amplitude > 0.004 && this.bellState.bellPivot) {
        this.bellState.swingTimer += delta;
        this.bellState.amplitude *= Math.exp(-delta * 0.38);
        const bellAng = Math.sin(this.bellState.swingTimer * 3.1) * this.bellState.amplitude;
        this.bellState.bellPivot.rotation.z = bellAng;
        const clapAng = Math.sin(this.bellState.swingTimer * 3.1 - 0.58) * this.bellState.amplitude * 1.38;
        if (this.bellState.clapperPivot) this.bellState.clapperPivot.rotation.z = clapAng;

        // Spawn Toroidal Acoustic Shockwave Ring when relative clapper strikes bell rim!
        const rel = clapAng - bellAng;
        const side = rel > 0.08 ? 1 : (rel < -0.08 ? -1 : 0);
        if (side !== 0 && side !== this.bellState.lastHitSide && this.bellState.amplitude > 0.07) {
          this.bellState.lastHitSide = side;
          const freeRing = this.bellState.pulseRings.find(r => !r.active) || this.bellState.pulseRings[0];
          if (freeRing) { freeRing.active = true; freeRing.t = 0; }
        }
      }
      for (const pr of this.bellState.pulseRings) {
        if (!pr.active) continue;
        pr.t += delta * 0.55;
        if (pr.t >= 1.0) { pr.active = false; pr.mat.opacity = 0; }
        else { pr.mesh.scale.setScalar(1 + pr.t * 14); pr.mat.opacity = (1 - pr.t) * 0.52; }
      }
      if (this.bellState.cityWaveTimer > 0) {
        this.bellState.cityWaveTimer += delta;
        const w = this.bellState.cityWaveTimer;
        for (const bm of this.avenueBraziers) { bm.emissive.setHex(0xd97706); bm.emissiveIntensity = Math.max(bm.emissiveIntensity, Math.min(1.25, w * 0.48)); }
        for (const cm of this.conduitMats) { cm.color.setHex(0xd99b26); cm.emissive.setHex(0xb45309); cm.emissiveIntensity = Math.min(0.85, 0.2 + w * 0.35); }
      }
      if (this.bellState.cinematicTimer > 0) this.bellState.cinematicTimer = Math.max(0, this.bellState.cinematicTimer - delta);
      if (this.bellState.constellationGroup && this.bellState.constellationGroup.visible && this.bellState.constellationAlpha < 1.0) {
        this.bellState.constellationAlpha = Math.min(1.0, this.bellState.constellationAlpha + delta * 0.38);
        if (this.bellState.constellationMat) this.bellState.constellationMat.opacity = this.bellState.constellationAlpha * 0.96;
        if (this.bellState.constellationLineMat) this.bellState.constellationLineMat.opacity = this.bellState.constellationAlpha * 0.65;
      }

      // Sanctuary Hub Dynamic Astrolabe Rotation Proportional to City Progress (0/6..6/6)
      if (this.hubState && this.hubState.astrolabeGroup) {
        const doneCount = Object.values(this.progress).filter(Boolean).length;
        const spd = 0.28 + doneCount * 0.22;
        this.hubState.astrolabeGroup.rotation.y += delta * spd;
        if (this.hubState.spireOrb) {
          this.hubState.spireOrb.material.emissive.setHex(doneCount >= 6 ? 0xfbbf24 : 0x0ea5e9);
          this.hubState.spireOrb.material.emissiveIntensity = 0.25 + (doneCount / 6) * 0.95;
        }
        if (this.hubState.orbitSymbolsGroup && this.hubState.orbitSymbolsGroup.visible) {
          this.hubState.orbitSymbolsGroup.rotation.y += delta * 0.55;
        }
      }

      for (const kb of this.cityKelp) kb.rotation.z = Math.sin(elapsed * 1.2 + kb.userData.phase) * 0.16;
      for (const fish of this.cityFish) {
        const fd = fish.userData; let speedBoost = 1.0;
        let tx = fd.cx + Math.cos(fd.ang) * fd.rx, tz = fd.cz + Math.sin(fd.ang) * fd.rz;
        if (this.bellState.fishScatterTimer > 0) speedBoost = 2.6;
        else if (this.coralState.fishAttractTimer > 0 && this.coralState.fishAttractTarget) {
          tx = THREE.MathUtils.lerp(tx, this.coralState.fishAttractTarget.x + Math.cos(fd.ang * 2) * 3.5, 0.45);
          tz = THREE.MathUtils.lerp(tz, this.coralState.fishAttractTarget.z + Math.sin(fd.ang * 2) * 3.5, 0.45);
        }
        fd.ang += fd.spd * speedBoost * delta;
        const ny = fd.cy + Math.sin(elapsed * 1.2 + fd.phase) * 0.7;
        const dx = tx - fish.position.x, dz = tz - fish.position.z; fish.position.set(tx, ny, tz);
        if (dx * dx + dz * dz > 0.0001) fish.rotation.y = Math.atan2(dx, dz);
        fd.tailPivot.rotation.y = Math.sin(elapsed * 8.5 * speedBoost + fd.phase) * 0.45;
      }
      for (const jf of this.cityJellies) {
        const jd = jf.userData, p = Math.max(0, Math.sin(elapsed * 1.4 + jd.phase));
        jf.scale.set(1 - p * 0.14, 1 + p * 0.2, 1 - p * 0.14); jf.position.y = jd.baseY + Math.sin(elapsed * 0.55 + jd.phase) * 1.4;
      }
    }

    snapExplorerCamera() {
      const fwdX = Math.cos(this.camYaw), fwdZ = Math.sin(this.camYaw);
      const ax = this.playerPos.x, ay = this.playerPos.y + 1.50, az = this.playerPos.z;
      const safe = this.clampCameraAgainstWalls(ax, ay, az, ax - fwdX * this.camDist, this.playerPos.y + 1.9 + Math.sin(this.camPitch) * this.camDist * 0.72, az - fwdZ * this.camDist);
      this.camCurrentWorld.set(safe.x, safe.y, safe.z).applyMatrix4(this.cityMatrix);
      this.camLookWorld.set(ax + fwdX * 1.6, ay, az + fwdZ * 1.6).applyMatrix4(this.cityMatrix);
      this.camera.position.copy(this.camCurrentWorld); this.camera.lookAt(this.camLookWorld);
    }

    updatePlayerAndCamera(delta, elapsed) {
      if (!this.active) return;

      // Cinematic Guardian Memory Camera
      if (this.guardianState.playingSeq) {
        this._vCamTarget.set(42.0, 4.4, -15.5).applyMatrix4(this.cityMatrix);
        this._vLookTarget.set(47.0, 5.8, -28.0).applyMatrix4(this.cityMatrix);
        const d = 1.0 - Math.exp(-3.4 * delta);
        this.camCurrentWorld.lerp(this._vCamTarget, d); this.camLookWorld.lerp(this._vLookTarget, d);
        this.camera.position.copy(this.camCurrentWorld); this.camera.lookAt(this.camLookWorld);
        this.evaluateNearbyInteraction();
        return;
      }

      // Cinematic Bell Close-Up + Sky Reveal for ESTELLE Constellation
      if (this.bellState.cinematicTimer > 0) {
        const firstHalf = this.bellState.cinematicTimer > 2.3;
        if (firstHalf) {
          this._vCamTarget.set(95.5, 6.2, 2.5).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(104.0, 6.8, 0.0).applyMatrix4(this.cityMatrix);
        } else {
          this._vCamTarget.set(66.5, 6.2, 0.0).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(98.0, 26.2, 0.0).applyMatrix4(this.cityMatrix);
        }
        const d = 1.0 - Math.exp(-2.8 * delta);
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
      const targetSpd = len > 0.08 ? (isRun ? 10.8 : 6.4) : 0.0;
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
        while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, delta * 11.0);
        this.walkCycle += delta * this.moveSpeedCurrent * 1.38;
      }

      const floorY = this.computeFloorHeight(this.playerPos.x, this.playerPos.z);
      this.playerPos.y += (floorY - this.playerPos.y) * Math.min(1, delta * 14.0);
      this.playerGroup.position.copy(this.playerPos); this.playerGroup.rotation.y = this.playerYaw;

      const p = this.playerParts, moveRatio = Math.min(1.0, this.moveSpeedCurrent / 6.4), runRatio = Math.max(0.0, (this.moveSpeedCurrent - 6.4) / 4.4);
      const swingAmp = 0.48 + runRatio * 0.34, sWave = Math.sin(this.walkCycle), cWave = Math.cos(this.walkCycle);
      p.spine.rotation.x = THREE.MathUtils.lerp(Math.sin(elapsed * 2.1) * 0.022, 0.06 + runRatio * 0.11, moveRatio);
      p.spine.rotation.z = -sWave * 0.032 * moveRatio;
      p.pelvis.position.y = 0.87 + Math.abs(cWave) * 0.034 * moveRatio + Math.sin(elapsed * 2.1) * 0.005 * (1 - moveRatio);
      p.pelvis.rotation.z = sWave * 0.040 * moveRatio;
      p.pelvis.rotation.y = cWave * 0.055 * moveRatio;
      p.headPivot.rotation.y = Math.sin(elapsed * 0.65) * 0.055 * (1 - moveRatio);
      p.headPivot.rotation.x = Math.sin(elapsed * 1.1) * 0.025 * (1 - moveRatio) - p.spine.rotation.x * 0.45;
      if (p.eyelids) {
        const blinkPhase = elapsed % 3.9;
        const blinkClose = (blinkPhase > 3.74) ? Math.sin(((blinkPhase - 3.74) / 0.16) * Math.PI) : 0;
        for (const lid of p.eyelids) lid.rotation.x = -0.14 + blinkClose * 0.95;
      }
      if (p.tailPivot) {
        p.tailPivot.rotation.x = 0.10 + moveRatio * 0.34 + Math.sin(this.walkCycle * 2.0) * 0.11 * moveRatio + Math.sin(elapsed * 1.5) * 0.03 * (1 - moveRatio);
        p.tailPivot.rotation.z = sWave * 0.10 * moveRatio;
      }
      if (p.tailMidPivot) {
        p.tailMidPivot.rotation.x = moveRatio * 0.24 + Math.sin(this.walkCycle * 2.0 - 0.85) * 0.14 * moveRatio;
        p.tailMidPivot.rotation.z = Math.sin(this.walkCycle - 0.85) * 0.12 * moveRatio;
      }
      p.leftLeg.hip.rotation.x = sWave * swingAmp * moveRatio; p.rightLeg.hip.rotation.x = -sWave * swingAmp * moveRatio;
      p.leftLeg.knee.rotation.x = Math.max(0, -cWave) * (0.62 + runRatio * 0.38) * moveRatio; p.rightLeg.knee.rotation.x = Math.max(0, cWave) * (0.62 + runRatio * 0.38) * moveRatio;

      if (this.interactAnim.type && this.interactAnim.timer < this.interactAnim.duration) {
        this.interactAnim.timer += delta;
        const it = Math.sin((this.interactAnim.timer / this.interactAnim.duration) * Math.PI);
        if (this.interactAnim.type === 'hand_seal' || this.interactAnim.type === 'inspect') { p.rightArm.shoulder.rotation.x = -it * 1.35; p.rightArm.elbow.rotation.x = -it * 0.30; }
        else if (this.interactAnim.type === 'wheel_turn') { p.leftArm.shoulder.rotation.x = -it * 1.2; p.rightArm.shoulder.rotation.x = -it * 1.2; p.spine.rotation.y = Math.sin(it * 4.0) * 0.22; }
        else if (this.interactAnim.type === 'pull_bell') { p.rightArm.shoulder.rotation.x = -it * 2.2; p.leftArm.shoulder.rotation.x = -it * 1.8; }
      } else {
        this.interactAnim.type = null; p.spine.rotation.y = 0;
        p.leftArm.shoulder.rotation.x = -sWave * swingAmp * 0.70 * moveRatio; p.rightArm.shoulder.rotation.x = sWave * swingAmp * 0.70 * moveRatio;
        p.leftArm.elbow.rotation.x = -0.18 - Math.max(0, sWave) * 0.35 * moveRatio; p.rightArm.elbow.rotation.x = -0.18 - Math.max(0, -sWave) * 0.35 * moveRatio;
      }

      const fwdX = Math.cos(this.camYaw), fwdZ = Math.sin(this.camYaw);
      const ax = this.playerPos.x, ay = this.playerPos.y + 1.50, az = this.playerPos.z;
      const safe = this.clampCameraAgainstWalls(ax, ay, az, ax - fwdX * this.camDist, this.playerPos.y + 1.9 + Math.sin(this.camPitch) * this.camDist * 0.72, az - fwdZ * this.camDist);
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
      window.removeEventListener('keydown', this._onKeyDown); window.removeEventListener('keyup', this._onKeyUp);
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
