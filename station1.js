/**
 * STATION 1 — THE LOST UNDERWATER CITY (Premium Architectural & Gameplay Engine)
 * Integrated into Farewell Website Milky Way -> Earth -> Underwater Aquarium Journey.
 * Anchored seamlessly at engine.stationHooks.stationOneU (+X side of Aquarium Tunnel).
 *
 * Seven Interactive Locations (No Secret Chamber):
 *  A. The Ancient Gate (two mechanical capstan wheels + chain gear drive)
 *  B. The Guardian Statue (sculpted colossus, handprint seal, eye illumination, memory sequence)
 *  C. The Lost Library (stone shelving, codices, 3 tablets + visual murals revealing clue)
 *  D. The Coral Garden (multi-species reef, reactive fish schooling, 3 coral seals -> hidden passage)
 *  E. The Forgotten Treasure (sunken ruins, hidden skeleton key pickup, mechanical hinged chest)
 *  F. The Sunken Bell Tower (monumental 3-tier belfry, Lathe Bronze Bell, toll sound & avenue lights)
 *  G. The Ancient Symbol Puzzle (central 3-dial mechanism -> Grand City Illumination finale)
 */
(function () {
  'use strict';

  const SYMBOLS = [
    { key: 'moon',    glyph: '☽',  name: 'Crescent Moon' },
    { key: 'sun',     glyph: '☀',  name: 'Solar Eye' },
    { key: 'wave',    glyph: '〰', name: 'Tidal Wave' },
    { key: 'trident', glyph: '🔱', name: 'Trident Crest' }
  ];
  // Target combination revealed by the 3 Lost Library tablets: Moon (0), Solar Eye (1), Tidal Wave (2)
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

      // World Anchor Frame aligned strictly to Aquarium Track Basis at stationOneU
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

      // Resource disposal registries
      this.disposables = { geoms: [], mats: [], texs: [] };

      // Physics & Camera Blocking
      this.colliders = [];
      this.camBlockers = [];

      // Explorer State & Third-Person Camera
      this.playerGroup = null;
      this.playerParts = {};
      this.playerPos = new THREE.Vector3(3.4, 0.72, -12.6);
      this.playerYaw = Math.PI * 0.5;
      this.camYaw = 0.0;
      this.camPitch = 0.22;
      this.camDist = 7.4;
      this.camCurrentWorld = new THREE.Vector3();
      this.camLookWorld = new THREE.Vector3();
      this.playerRadius = 0.56;
      this.moveSpeedCurrent = 0;
      this.walkCycle = 0;
      this.interactAnim = { type: null, timer: 0, duration: 0.9 };

      // Input state
      this.keys = {};
      this.joyVec = { x: 0, y: 0 };
      this.isDraggingLook = false;
      this.lookPointerId = null;
      this.joyPointerId = null;
      this.lastLook = { x: 0, y: 0 };

      // Progress & Stateful Objects across the 7 Activities
      this.progress = {
        gate: false,
        guardian: false,
        library: false,
        coral: false,
        treasure: false,
        bell: false,
        puzzle: false
      };

      // A. Gate state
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

      // B. Guardian state
      this.guardianState = {
        activated: false,
        seqTimer: 0,
        playingSeq: false,
        eyes: [],
        eyeLight: null,
        holoGroup: null,
        symbolAltarOrb: null
      };

      // C. Library state
      this.libraryState = {
        tabletsRead: [false, false, false],
        tabletMeshes: [],
        clueUnlocked: false
      };

      // D. Coral Garden & Hidden Passage state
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

      // E. Forgotten Treasure state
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

      // F. Bell Tower state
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

      // G. Central Symbol Puzzle state
      this.puzzleState = {
        dialIndices: [3, 0, 1],      // Starts unaligned; target [0, 1, 2]
        dialCurrentAngles: [3 * Math.PI * 0.5, 0, Math.PI * 0.5],
        dialMeshes: [],
        spireGroup: null,
        panelOpen: false,
        solved: false,
        cityIllumT: 0
      };

      // Shared Ambient Marine Life & Lighting Collections
      this.cityFish = [];
      this.cityJellies = [];
      this.cityKelp = [];
      this.sunRays = [];
      this.avenueBraziers = [];
      this.conduitMats = [];
      this.marineDust = null;
      this.nearbyAction = null;
      this.feedbackTimer = 0;

      // Scratch Vectors (Zero per-frame GC churn)
      this._vLocal = new THREE.Vector3();
      this._vWorld = new THREE.Vector3();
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
    // 1. PROCEDURAL PBR TEXTURES (Color, Bump & Symbol Dials)
    // ------------------------------------------------------------------------
    createProceduralTextures() {
      // A. Weathered Ashlar Limestone Color + Matched Chisel BumpMap
      const sz = 512;
      const colC = document.createElement('canvas');
      const bmpC = document.createElement('canvas');
      colC.width = bmpC.width = sz;
      colC.height = bmpC.height = sz;
      const cCtx = colC.getContext('2d');
      const bCtx = bmpC.getContext('2d');

      cCtx.fillStyle = '#3c4e5e';
      cCtx.fillRect(0, 0, sz, sz);
      bCtx.fillStyle = '#888888';
      bCtx.fillRect(0, 0, sz, sz);

      const rows = 8;
      const rowH = sz / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH;
        const off = (r % 2) * 64;
        for (let col = 0; col < 5; col++) {
          const x = (col * 128 + off - 64);
          const shade = ((r * 17 + col * 31) % 24) - 12;
          const cr = 58 + shade, cg = 76 + shade, cb = 92 + shade;
          cCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
          cCtx.fillRect(x + 2, y + 2, 124, rowH - 4);
          const bVal = 155 + shade * 2;
          bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
          bCtx.fillRect(x + 3, y + 3, 122, rowH - 6);
        }
        cCtx.fillStyle = '#1d2833';
        cCtx.fillRect(0, y, sz, 3);
        bCtx.fillStyle = '#252525';
        bCtx.fillRect(0, y, sz, 4);
      }
      // Natural mineral pitting & subtle sea-algae patina
      for (let i = 0; i < 950; i++) {
        const px = (i * 197) % sz;
        const py = (i * 313) % sz;
        const rad = 1 + (i % 5);
        if (i % 7 === 0) {
          cCtx.fillStyle = 'rgba(26, 78, 72, 0.24)';
          cCtx.beginPath(); cCtx.arc(px, py, rad * 2.2, 0, Math.PI * 2); cCtx.fill();
        } else {
          cCtx.fillStyle = i % 2 === 0 ? 'rgba(20,30,40,0.22)' : 'rgba(130,152,170,0.12)';
          cCtx.fillRect(px, py, rad, rad);
        }
        bCtx.fillStyle = i % 3 === 0 ? 'rgba(40,40,40,0.28)' : 'rgba(220,220,220,0.16)';
        bCtx.fillRect(px, py, rad, rad);
      }

      const stoneMap = this.trackTex(new THREE.CanvasTexture(colC));
      stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping;
      stoneMap.repeat.set(2, 2);
      stoneMap.encoding = THREE.sRGBEncoding;

      const stoneBump = this.trackTex(new THREE.CanvasTexture(bmpC));
      stoneBump.wrapS = stoneBump.wrapT = THREE.RepeatWrapping;
      stoneBump.repeat.set(2, 2);

      // B. Sunken Mosaic Slate Plaza Pavement (Organic limestone + subtle bronze inlay)
      const pC = document.createElement('canvas');
      pC.width = pC.height = sz;
      const pCtx = pC.getContext('2d');
      pCtx.fillStyle = '#1c3144';
      pCtx.fillRect(0, 0, sz, sz);
      const tile = 64;
      for (let ty = 0; ty < 8; ty++) {
        for (let tx = 0; tx < 8; tx++) {
          const jitter = ((tx * 29 + ty * 47) % 16) - 8;
          pCtx.fillStyle = `rgb(${26 + jitter}, ${48 + jitter}, ${66 + jitter})`;
          pCtx.fillRect(tx * tile + 2, ty * tile + 2, tile - 4, tile - 4);
        }
      }
      // Fine sea silt dusting + faint ancient carved arcs (zero glaring grid lines)
      for (let i = 0; i < 1400; i++) {
        const px = (i * 151) % sz;
        const py = (i * 271) % sz;
        pCtx.fillStyle = i % 5 === 0 ? 'rgba(24, 72, 78, 0.16)' : 'rgba(90, 125, 148, 0.10)';
        pCtx.fillRect(px, py, 2 + (i % 4), 2 + (i % 3));
      }
      pCtx.strokeStyle = 'rgba(168, 134, 76, 0.18)';
      pCtx.lineWidth = 2;
      pCtx.beginPath(); pCtx.arc(256, 256, 180, 0, Math.PI * 2); pCtx.stroke();
      pCtx.beginPath(); pCtx.arc(256, 256, 110, 0, Math.PI * 2); pCtx.stroke();

      const plazaMap = this.trackTex(new THREE.CanvasTexture(pC));
      plazaMap.wrapS = plazaMap.wrapT = THREE.RepeatWrapping;
      plazaMap.repeat.set(6, 6);
      plazaMap.encoding = THREE.sRGBEncoding;

      // C. Meandering Brain Coral Relief Texture
      const brC = document.createElement('canvas');
      brC.width = brC.height = 256;
      const brCtx = brC.getContext('2d');
      brCtx.fillStyle = '#906858';
      brCtx.fillRect(0, 0, 256, 256);
      brCtx.strokeStyle = '#d4b898';
      brCtx.lineWidth = 5;
      brCtx.lineCap = 'round';
      for (let r = 0; r < 14; r++) {
        brCtx.beginPath();
        for (let x = 0; x <= 256; x += 12) {
          const y = r * 19 + Math.sin(x * 0.08 + r) * 6;
          if (x === 0) brCtx.moveTo(x, y); else brCtx.lineTo(x, y);
        }
        brCtx.stroke();
      }
      const coralBump = this.trackTex(new THREE.CanvasTexture(brC));
      coralBump.wrapS = coralBump.wrapT = THREE.RepeatWrapping;

      // D. Timber Grain Texture for Chest & Bell Yoke
      const wC = document.createElement('canvas');
      wC.width = wC.height = 256;
      const wCtx = wC.getContext('2d');
      wCtx.fillStyle = '#4a301e';
      wCtx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 2) {
        wCtx.fillStyle = y % 32 < 2 ? '#23140b' : (y % 6 === 0 ? 'rgba(28,16,8,0.38)' : 'rgba(110,74,45,0.22)');
        wCtx.fillRect(0, y, 256, 2);
      }
      const woodMap = this.trackTex(new THREE.CanvasTexture(wC));
      woodMap.encoding = THREE.sRGBEncoding;

      // E. Carved Stone Cylinder Texture for Rotating Puzzle Dials (4 Quadrants: Moon, Sun, Wave, Trident)
      const dC = document.createElement('canvas');
      dC.width = 512; dC.height = 128;
      const dCtx = dC.getContext('2d');
      dCtx.fillStyle = '#425264';
      dCtx.fillRect(0, 0, 512, 128);
      for (let q = 0; q < 4; q++) {
        const cx = q * 128 + 64;
        dCtx.strokeStyle = '#24303e';
        dCtx.lineWidth = 4;
        dCtx.strokeRect(q * 128 + 4, 8, 120, 112);

        dCtx.strokeStyle = '#e2c078';
        dCtx.fillStyle = '#e2c078';
        dCtx.lineWidth = 4;
        if (q === 0) {
          // Crescent Moon
          dCtx.beginPath(); dCtx.arc(cx - 4, 64, 24, 0.35, Math.PI * 1.65); dCtx.stroke();
          dCtx.beginPath(); dCtx.arc(cx + 8, 64, 19, 0.45, Math.PI * 1.55); dCtx.stroke();
        } else if (q === 1) {
          // Solar Eye
          dCtx.beginPath(); dCtx.arc(cx, 64, 16, 0, Math.PI * 2); dCtx.stroke();
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            dCtx.beginPath();
            dCtx.moveTo(cx + Math.cos(ang) * 20, 64 + Math.sin(ang) * 20);
            dCtx.lineTo(cx + Math.cos(ang) * 30, 64 + Math.sin(ang) * 30);
            dCtx.stroke();
          }
        } else if (q === 2) {
          // Tidal Wave
          for (const oy of [-12, 4, 20]) {
            dCtx.beginPath();
            for (let sx = -26; sx <= 26; sx += 4) {
              const wy = 64 + oy + Math.sin(sx * 0.22) * 6;
              if (sx === -26) dCtx.moveTo(cx + sx, wy); else dCtx.lineTo(cx + sx, wy);
            }
            dCtx.stroke();
          }
        } else {
          // Trident
          dCtx.beginPath(); dCtx.moveTo(cx, 34); dCtx.lineTo(cx, 96); dCtx.stroke();
          dCtx.beginPath(); dCtx.moveTo(cx - 18, 42); dCtx.lineTo(cx - 18, 66); dCtx.lineTo(cx + 18, 66); dCtx.lineTo(cx + 18, 42); dCtx.stroke();
        }
      }
      const dialMap = this.trackTex(new THREE.CanvasTexture(dC));
      dialMap.encoding = THREE.sRGBEncoding;

      return { stoneMap, stoneBump, plazaMap, coralBump, woodMap, dialMap };
    }

    // ------------------------------------------------------------------------
    // 2. MASTER CITY BUILDER
    // ------------------------------------------------------------------------
    buildCityWorld() {
      const tex = this.createProceduralTextures();

      const mats = {
        stone: this.trackMat(new THREE.MeshStandardMaterial({
          map: tex.stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.20, roughness: 0.86, metalness: 0.06
        })),
        stoneDark: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x2a3b4c, map: tex.stoneMap, bumpMap: tex.stoneBump, bumpScale: 0.24, roughness: 0.90, metalness: 0.08
        })),
        plaza: this.trackMat(new THREE.MeshStandardMaterial({
          map: tex.plazaMap, bumpMap: tex.stoneBump, bumpScale: 0.09, roughness: 0.78, metalness: 0.14
        })),
        sculptStone: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x2c4052, bumpMap: tex.coralBump, bumpScale: 0.08, roughness: 0.88, metalness: 0.05
        })),
        sand: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x132b39, bumpMap: tex.coralBump, bumpScale: 0.04, roughness: 0.94, metalness: 0.02
        })),
        bronze: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x9f7e47, roughness: 0.34, metalness: 0.78
        })),
        iron: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x26323e, roughness: 0.42, metalness: 0.82
        })),
        wood: this.trackMat(new THREE.MeshStandardMaterial({
          map: tex.woodMap, roughness: 0.74, metalness: 0.08
        })),
        gold: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0xf4c45c, roughness: 0.24, metalness: 0.86, emissive: 0x6b440c, emissiveIntensity: 0.22
        })),
        glass: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x8ad8f0, transparent: true, opacity: 0.26, roughness: 0.12, metalness: 0.25, side: THREE.DoubleSide, depthWrite: false
        })),
        amberGlow: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.95, roughness: 0.25
        })),
        cyanDim: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x3b6e8c, emissive: 0x0c4a6e, emissiveIntensity: 0.25, roughness: 0.42
        })),
        kelp: this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x145e4e, emissive: 0x052e26, emissiveIntensity: 0.14, roughness: 0.62, side: THREE.DoubleSide
        })),
        coralBump: tex.coralBump,
        dialMap: tex.dialMap
      };
      this.mats = mats;

      // Balanced Underwater Lighting Hierarchy (Natural Ocean Sunlight + Warm Local Lanterns)
      const hemi = new THREE.HemisphereLight(0x4fa3c7, 0x0b1f33, 0.72);
      const sunKey = new THREE.DirectionalLight(0x9be0f7, 0.82);
      sunKey.position.set(28, 72, -18);
      this.cityGroup.add(hemi, sunKey);

      this.buildTerrainAndDistantRuins(mats);
      this.buildRailwayStationArchitecture(mats);
      this.buildAncientGate(mats);            // A
      this.buildGuardianStatue(mats);         // B
      this.buildLostLibrary(mats);            // C
      this.buildCoralGarden(mats);            // D
      this.buildForgottenTreasure(mats);      // E
      this.buildBellTower(mats);              // F
      this.buildSymbolPuzzle(mats);           // G
      this.buildExplorerCharacter(mats);
      this.buildAmbientOceanLife(mats);
    }

    // ------------------------------------------------------------------------
    // 3. TERRAIN, VOLUMETRIC LIGHT RAYS & DISTANT SUNKEN RUINS
    // ------------------------------------------------------------------------
    buildTerrainAndDistantRuins(mats) {
      // Main Stepped City Flagstone Pavement (x: 21..114, z: -42..+42, y = -1.20)
      const plaza = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(94.0, 1.4, 84.0)), mats.plaza);
      plaza.position.set(67.5, -1.90, 0);
      this.cityGroup.add(plaza);

      // Surrounding Natural Undulating Ocean Seabed Silt Shelf outside City walls (strictly east of x=20)
      const shelf = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(126, 150, 18, 18)), mats.sand);
      shelf.rotation.x = -Math.PI * 0.5;
      shelf.position.set(84, -2.05, 0);
      const posAttr = shelf.geometry.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const lx = posAttr.getX(i), lz = posAttr.getY(i);
        const wx = lx + 84;
        const insideCity = wx >= 21 && wx <= 115 && Math.abs(lz) <= 42;
        if (!insideCity) {
          posAttr.setZ(i, Math.sin(wx * 0.11) * 1.0 + Math.cos(lz * 0.11) * 0.85);
        }
      }
      shelf.geometry.computeVertexNormals();
      this.cityGroup.add(shelf);

      // Perimeter Containment Colliders (prevent stepping off platform or out into endless void)
      this.addBoxCollider(-4.0, 2.2, -32.0, 6.0);    // Train edge safety
      this.addBoxCollider(1.5, 22.0, -31.5, -28.0);  // Platform North
      this.addBoxCollider(1.5, 22.0, 2.2, 6.0);      // Platform South
      this.addBoxCollider(20.0, 114.0, -42.5, -40.2); // City North Rim
      this.addBoxCollider(20.0, 114.0, 40.2, 42.5);   // City South Rim
      this.addBoxCollider(112.0, 116.0, -42.0, 42.0); // City East Rim behind Bell Tower
      this.addBoxCollider(20.0, 22.6, -42.0, -21.0);  // West-North Rim
      this.addBoxCollider(20.0, 22.6, -3.5, 42.0);    // West-South Rim

      // Carved Colonnade Perimeter Bays (Fluted shafts + Capitals + Entablature) using InstancedMesh
      const colCoords = [
        [33, -34], [33, -23], [33, -2], [33, 10], [33, 22], [33, 34],
        [44, -36], [62, -36], [73, -36],
        [44, 36],  [64, 36],  [75, 36],
        [98, -14], [98, 14]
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
        d.position.set(cx, -0.75, cz);
        d.scale.set(1, 1, 1);
        d.updateMatrix();
        plInst.setMatrixAt(i, d.matrix);

        d.position.set(cx, -0.3 + (9.6 * broken) * 0.5, cz);
        d.scale.set(1, broken, 1);
        d.updateMatrix();
        shaftInst.setMatrixAt(i, d.matrix);

        d.position.set(cx, -0.3 + 9.6 * broken + 0.4, cz);
        d.scale.set(1, broken >= 0.99 ? 1 : 0, 1);
        d.updateMatrix();
        capInst.setMatrixAt(i, d.matrix);

        this.addCircleCollider(cx, cz, 1.25);
      }
      shaftInst.instanceMatrix.needsUpdate = plInst.instanceMatrix.needsUpdate = capInst.instanceMatrix.needsUpdate = true;
      this.cityGroup.add(plInst, shaftInst, capInst);

      // Distant Sunken Viaduct Silhouettes framing deep ocean background
      const distPierG = this.trackGeom(new THREE.BoxGeometry(3.6, 26, 3.6));
      const distArchG = this.trackGeom(new THREE.BoxGeometry(3.4, 3.2, 22));
      for (let i = 0; i < 7; i++) {
        const dx = 128 + (i % 2) * 18;
        const dz = -72 + i * 24;
        const pier = new THREE.Mesh(distPierG, mats.stoneDark);
        pier.position.set(dx, 9, dz);
        this.cityGroup.add(pier);
        if (i < 6 && i % 2 === 0) {
          const arch = new THREE.Mesh(distArchG, mats.stoneDark);
          arch.position.set(dx, 20.5, dz + 12);
          this.cityGroup.add(arch);
        }
      }

      // Soft Angled Underwater Sunlight Shafts (Additive ShaderMaterial — restrained realistic intensity)
      const rayMat = this.trackMat(new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x7dd3fc) } },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform vec3 uColor;
          void main() {
            float edge = sin(vUv.x * 3.14159);
            float vFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y));
            float shimmer = 0.72 + 0.28 * sin(uTime * 0.7 + vUv.x * 6.0);
            gl_FragColor = vec4(uColor, edge * edge * vFade * shimmer * 0.11);
          }
        `,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      }));
      this.rayMat = rayMat;
      const rayG = this.trackGeom(new THREE.PlaneGeometry(14, 48));
      for (const [rx, rz, ryRot] of [[46, -6, 0.35], [64, 6, -0.45], [84, -8, 0.2], [50, 26, 0.65], [100, 4, -0.2]]) {
        const ray = new THREE.Mesh(rayG, rayMat);
        ray.position.set(rx, 20, rz);
        ray.rotation.set(0.18, ryRot, 0.22);
        this.cityGroup.add(ray);
        this.sunRays.push(ray);
      }

      // Grand Avenue Brazier Pillars (ignited when Sunken Bell Tower is rung OR Symbol Puzzle completed!)
      const brBaseG = this.trackGeom(new THREE.CylinderGeometry(0.32, 0.48, 2.5, 10));
      const brBowlG = this.trackGeom(new THREE.CylinderGeometry(0.55, 0.25, 0.38, 12));
      const brOrbG = this.trackGeom(new THREE.SphereGeometry(0.28, 10, 8));
      for (const bx of [37, 50, 78, 92]) {
        for (const bz of [-6.0, 6.0]) {
          const st = new THREE.Mesh(brBaseG, mats.stoneDark);
          st.position.set(bx, 0.05, bz);
          const bowl = new THREE.Mesh(brBowlG, mats.bronze);
          bowl.position.set(bx, 1.42, bz);
          const flameMat = this.trackMat(mats.cyanDim.clone());
          const orb = new THREE.Mesh(brOrbG, flameMat);
          orb.position.set(bx, 1.72, bz);
          this.cityGroup.add(st, bowl, orb);
          this.avenueBraziers.push(flameMat);
        }
      }
    }

    // ------------------------------------------------------------------------
    // 4. STATION PLATFORM, VAULTED GLASS CANOPY & GRAND STAIRWAY
    // ------------------------------------------------------------------------
    buildRailwayStationArchitecture(mats) {
      // Main Travertine Platform Deck (x: 2..16.5, z: -29..+3, top y = +0.72)
      const plat = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(14.5, 2.2, 32.0)), mats.stoneDark);
      plat.position.set(9.25, -0.38, -13.0);
      this.cityGroup.add(plat);

      // Platform Stone Tiling & Brass Coping Safety Strip
      const deckTop = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(14.2, 0.14, 31.6)), mats.plaza);
      deckTop.position.set(9.25, 0.68, -13.0);
      const brassCurb = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.36, 0.16, 31.8)), mats.bronze);
      brassCurb.position.set(2.15, 0.72, -13.0);
      this.cityGroup.add(deckTop, brassCurb);

      // Vaulted Tempered-Glass & Riveted Bronze Station Canopy overhead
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
        const rib = new THREE.Mesh(archG, mats.bronze);
        rib.position.z = az;
        const fL = new THREE.Mesh(ribFootG, mats.stone); fL.position.set(2.4, 0.95, az);
        const fR = new THREE.Mesh(ribFootG, mats.stone); fR.position.set(16.0, 0.95, az);
        this.cityGroup.add(rib, fL, fR);
      }
      // Curved Glass Canopy Wing Shelters (N & S bays, keeping central stairs clear)
      const glassRoofG = this.trackGeom(new THREE.CylinderGeometry(6.8, 6.8, 12.0, 14, 1, true, -0.8, 1.6));
      glassRoofG.rotateX(Math.PI * 0.5);
      for (const gz of [-23.0, -3.0]) {
        const gRoof = new THREE.Mesh(glassRoofG, mats.glass);
        gRoof.position.set(9.2, 2.2, gz);
        this.cityGroup.add(gRoof);
      }

      // Carved Stone Waiting Benches & Bronze Platform Lanterns
      const benchSeatG = this.trackGeom(new THREE.BoxGeometry(1.1, 0.18, 3.2));
      const benchLegG = this.trackGeom(new THREE.BoxGeometry(0.9, 0.45, 0.35));
      for (const bz of [-22.5, -3.5]) {
        const seat = new THREE.Mesh(benchSeatG, mats.stone);
        seat.position.set(11.8, 1.22, bz);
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
      const platLight = new THREE.PointLight(0xfbbf24, 1.5, 26, 1.4);
      platLight.position.set(8.5, 5.2, -13.0);
      this.cityGroup.add(platLight);

      // Platform East Balustrade Parapets (leaving wide stairway opening z in [-17.6, -7.6])
      const paraG = this.trackGeom(new THREE.BoxGeometry(0.65, 1.2, 10.6));
      const paraN = new THREE.Mesh(paraG, mats.stone); paraN.position.set(16.1, 1.32, -23.0);
      const paraS = new THREE.Mesh(paraG, mats.stone); paraS.position.set(16.1, 1.32, -2.2);
      this.cityGroup.add(paraN, paraS);
      this.addBoxCollider(15.5, 16.8, -29.0, -17.8, true, true);
      this.addBoxCollider(15.5, 16.8, -7.4, 3.2, true, true);

      // Stepped Grand Stone Staircase (x: 16.4 .. 21.8, z: -17.4 .. -7.8) -> drops to -1.20 Forecourt
      const stepG = this.trackGeom(new THREE.BoxGeometry(0.96, 0.40, 9.6));
      for (let s = 0; s < 6; s++) {
        const st = new THREE.Mesh(stepG, mats.stone);
        st.position.set(16.8 + s * 0.88, 0.56 - s * 0.32, -12.6);
        this.cityGroup.add(st);
      }
      // Staircase flanking stone stringers
      const strG = this.trackGeom(new THREE.BoxGeometry(5.8, 1.6, 0.7));
      const strN = new THREE.Mesh(strG, mats.stoneDark); strN.position.set(19.0, 0.25, -17.7); strN.rotation.z = -0.34;
      const strS = new THREE.Mesh(strG, mats.stoneDark); strS.position.set(19.0, 0.25, -7.5); strS.rotation.z = -0.34;
      this.cityGroup.add(strN, strS);
    }

    // ------------------------------------------------------------------------
    // 5. ACTIVITY A: THE ANCIENT GATE + TWO MECHANICAL CAPSTAN WHEELS (x = 27.5, z = -12.6)
    // ------------------------------------------------------------------------
    buildAncientGate(mats) {
      // Forecourt Balustrade North/South enclosing Gate Terrace before passing gate
      this.addBoxCollider(21.0, 28.5, -22.8, -21.2, true, true);
      this.addBoxCollider(21.0, 28.5, -3.8, -2.2, true, true);

      // Gate Masonry Towers & Arch Lintel at x = 27.5
      const pylonG = this.trackGeom(new THREE.BoxGeometry(3.8, 12.4, 4.4));
      const wallwingG = this.trackGeom(new THREE.BoxGeometry(3.4, 10.6, 5.2));
      for (const zSign of [-1, 1]) {
        const pz = -12.6 + zSign * 6.6;
        const pylon = new THREE.Mesh(pylonG, mats.stoneDark);
        pylon.position.set(27.5, 5.0, pz);
        const cap = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.4, 0.85, 5.0)), mats.stone);
        cap.position.set(27.5, 11.4, pz);
        const wing = new THREE.Mesh(wallwingG, mats.stone);
        wing.position.set(27.5, 4.0, -12.6 + zSign * 10.2);
        this.cityGroup.add(pylon, cap, wing);
        this.addBoxCollider(25.3, 29.6, pz - 2.3, pz + 2.3, true, true);
      }

      // Extending curtain walls keeping bypass closed until Ancient Gate opens
      this.addBoxCollider(26.4, 28.8, -40.5, -18.0, true, true);
      this.addBoxCollider(26.4, 28.8, -7.2, 40.5, true, true);

      const lintel = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.2, 2.8, 18.8)), mats.stoneDark);
      lintel.position.set(27.5, 10.4, -12.6);
      const cornice = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.6, 0.55, 19.6)), mats.bronze);
      cornice.position.set(27.5, 8.95, -12.6);
      this.cityGroup.add(lintel, cornice);

      // Twin Carved Mechanical Gate Leaves (part smoothly North/South on gear activation)
      const doorLeafG = this.trackGeom(new THREE.BoxGeometry(1.3, 9.2, 4.6));
      const braceG = this.trackGeom(new THREE.BoxGeometry(1.48, 0.35, 4.5));
      const dl = new THREE.Mesh(doorLeafG, mats.stone);
      dl.position.set(27.5, 3.4, -14.95);
      const brL = new THREE.Mesh(braceG, mats.bronze); brL.position.y = 1.2; dl.add(brL);
      const brL2 = new THREE.Mesh(braceG, mats.bronze); brL2.position.y = -1.6; dl.add(brL2);

      const dr = new THREE.Mesh(doorLeafG, mats.stone);
      dr.position.set(27.5, 3.4, -10.25);
      const brR = new THREE.Mesh(braceG, mats.bronze); brR.position.y = 1.2; dr.add(brR);
      const brR2 = new THREE.Mesh(braceG, mats.bronze); brR2.position.y = -1.6; dr.add(brR2);

      this.cityGroup.add(dl, dr);
      this.gateState.doorLeft = dl;
      this.gateState.doorRight = dr;
      this.gateState.collider = this.addBoxCollider(26.5, 28.6, -17.6, -7.6, true, true);

      // Two Exposed Interlocking Bronze Counterweight Gears on the Gate Lintel
      const gearG = this.trackGeom(new THREE.CylinderGeometry(1.15, 1.15, 0.32, 14));
      for (const gz of [-15.8, -9.4]) {
        const gear = new THREE.Mesh(gearG, mats.bronze);
        gear.rotation.z = Math.PI * 0.5;
        gear.position.set(25.6, 8.2, gz);
        this.cityGroup.add(gear);
        this.gateState.gears.push(gear);
      }

      // Two Mechanical Stone & Bronze Capstan Wheels on Forecourt (Left & Right)
      const wheelPositions = [[24.2, -17.6], [24.2, -7.6]];
      const wheelRimG = this.trackGeom(new THREE.TorusGeometry(0.68, 0.09, 10, 24));
      const wheelHubG = this.trackGeom(new THREE.CylinderGeometry(0.22, 0.22, 0.25, 12));
      const spokeG = this.trackGeom(new THREE.CylinderGeometry(0.045, 0.045, 1.32, 8));
      const pedG = this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.35, 10));

      for (let i = 0; i < wheelPositions.length; i++) {
        const [wx, wz] = wheelPositions[i];
        const ped = new THREE.Mesh(pedG, mats.stoneDark);
        ped.position.set(wx, -0.52, wz);

        const wGrp = new THREE.Group();
        wGrp.position.set(wx, 0.32, wz);
        wGrp.rotation.y = Math.PI * 0.5;
        const rim = new THREE.Mesh(wheelRimG, mats.bronze);
        const hub = new THREE.Mesh(wheelHubG, mats.stone);
        hub.rotation.x = Math.PI * 0.5;
        wGrp.add(rim, hub);
        for (let s = 0; s < 3; s++) {
          const sp = new THREE.Mesh(spokeG, mats.bronze);
          sp.rotation.z = (s / 3) * Math.PI;
          wGrp.add(sp);
        }
        this.cityGroup.add(ped, wGrp);
        this.addCircleCollider(wx, wz, 0.82);
        this.gateState.wheelMeshes.push(wGrp);
      }
    }

    // ------------------------------------------------------------------------
    // 6. ACTIVITY B: THE GUARDIAN STATUE + HANDPRINT SEAL + MEMORY SEQUENCE (x = 47, z = -30)
    // ------------------------------------------------------------------------
    buildGuardianStatue(mats) {
      const gx = 47, gz = -30;
      const grp = new THREE.Group();
      grp.position.set(gx, -1.20, gz);

      // Stepped Weathered Plinth
      const step1 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(4.6, 5.2, 0.75, 12)), mats.sculptStone);
      step1.position.y = 0.38;
      const step2 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(3.4, 3.8, 1.25, 12)), mats.sculptStone);
      step2.position.y = 1.35;
      grp.add(step1, step2);

      // Draped Lower Robes (LatheGeometry folded drapery)
      const robePts = [
        new THREE.Vector2(2.3, 0), new THREE.Vector2(2.05, 1.4),
        new THREE.Vector2(1.75, 2.8), new THREE.Vector2(1.48, 3.8),
        new THREE.Vector2(1.62, 4.4)
      ];
      const robe = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(robePts, 16)), mats.sculptStone);
      robe.position.y = 1.95;
      grp.add(robe);

      // Sculpted Cuirass Torso, Shoulder Pauldrons & Sash
      const torso = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(1.58, 1.32, 2.5, 14)), mats.stoneDark);
      torso.scale.set(1.22, 1, 0.85);
      torso.position.y = 6.95;
      const sash = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.45, 0.16, 8, 22)), mats.bronze);
      sash.rotation.x = Math.PI * 0.42; sash.rotation.y = 0.32;
      sash.position.y = 6.8;
      grp.add(torso, sash);

      for (const side of [-1, 1]) {
        const paul = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.88, 12, 10)), mats.sculptStone);
        paul.scale.set(1.1, 0.8, 1.0);
        paul.position.set(side * 2.0, 7.9, 0);
        const arm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.46, 0.38, 2.6, 10)), mats.sculptStone);
        arm.position.set(side * 2.15, 6.45, side > 0 ? 0.55 : 0.25);
        arm.rotation.x = side > 0 ? -0.55 : -0.2;
        arm.rotation.z = side * 0.16;
        grp.add(paul, arm);
      }

      // Sculpted Helm Head, Brow, Nose & Crown Crest
      const head = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.86, 16, 14)), mats.sculptStone);
      head.scale.set(0.88, 1.14, 0.96);
      head.position.set(0, 9.15, 0.12);
      const crown = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.92, 0.78, 0.52, 8)), mats.bronze);
      crown.position.set(0, 9.95, 0.12);
      const nose = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.16, 0.44, 6)), mats.stone);
      nose.rotation.x = Math.PI * 0.15; nose.position.set(0, 9.05, 0.92);
      grp.add(head, crown, nose);

      // Guardian Eyes (dim dark stone until Handprint Seal awakened)
      const eyeG = this.trackGeom(new THREE.SphereGeometry(0.13, 10, 8));
      for (const ex of [-0.26, 0.26]) {
        const eMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x1e293b, emissive: 0xf59e0b, emissiveIntensity: 0.0, roughness: 0.25
        }));
        const eye = new THREE.Mesh(eyeG, eMat);
        eye.position.set(ex, 9.26, 0.85);
        grp.add(eye);
        this.guardianState.eyes.push(eMat);
      }
      const eyeLight = new THREE.PointLight(0xfbbf24, 0.0, 22, 1.4);
      eyeLight.position.set(0, 9.2, 2.2);
      grp.add(eyeLight);
      this.guardianState.eyeLight = eyeLight;

      // Natural Coral Shelves encrusted on Statue shoulder/plinth
      const ledgeCoralG = this.trackGeom(new THREE.CylinderGeometry(0.65, 0.2, 0.14, 10));
      const lcMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.65 }));
      const lc1 = new THREE.Mesh(ledgeCoralG, lcMat); lc1.position.set(-1.95, 8.65, -0.2);
      const lc2 = new THREE.Mesh(ledgeCoralG, lcMat); lc2.position.set(2.8, 1.9, 1.2);
      grp.add(lc1, lc2);

      // Foreground Waist-Height Handprint Seal Altar (x = 47, z = -22.5)
      const altar = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.95, 1.25, 1.35, 10)), mats.stoneDark);
      altar.position.set(0, 0.68, 7.5);
      const tablet = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.1, 0.16, 1.1)), mats.stone);
      tablet.rotation.x = 0.28;
      tablet.position.set(0, 1.38, 7.65);

      // Sculpted Raised Handprint Palm + 5 Fingers on Altar Surface
      const palmMat = this.trackMat(mats.cyanDim.clone());
      const palm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.20, 0.22, 0.06, 12)), palmMat);
      palm.position.set(0, 0.10, 0.08);
      tablet.add(palm);
      for (let f = 0; f < 5; f++) {
        const ang = (f - 2) * 0.22;
        const fMesh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8)), palmMat);
        fMesh.rotation.x = Math.PI * 0.5;
        fMesh.rotation.z = ang;
        fMesh.position.set(Math.sin(ang) * 0.22, 0.10, -0.14 - (f === 0 ? -0.08 : 0.02));
        tablet.add(fMesh);
      }
      grp.add(altar, tablet);

      // Visual Memory Sequence Projection Group (appears above Handprint Altar on awakening!)
      const holo = new THREE.Group();
      holo.position.set(0, 3.2, 7.5);
      holo.visible = false;
      const holoMat = this.trackMat(new THREE.MeshBasicMaterial({
        color: 0xfde68a, transparent: true, opacity: 0.72, wireframe: false
      }));
      const hRing1 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.35, 0.05, 8, 32)), holoMat);
      const hRing2 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.95, 0.04, 8, 28)), holoMat);
      hRing2.rotation.y = Math.PI * 0.5;
      const hCore = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.45, 0)), holoMat);
      holo.add(hRing1, hRing2, hCore);
      grp.add(holo);
      this.guardianState.holoGroup = holo;
      this.guardianState.palmMat = palmMat;

      this.cityGroup.add(grp);
      this.addCircleCollider(gx, gz, 3.8);
      this.addCircleCollider(gx, gz + 7.5, 1.35);
    }

    // ------------------------------------------------------------------------
    // 7. ACTIVITY C: THE LOST LIBRARY (Shelves, Scrolls, Books, 3 Stone Tablets)
    // ------------------------------------------------------------------------
    buildLostLibrary(mats) {
      const lx = 86, lz = -30;
      const libGrp = new THREE.Group();
      libGrp.position.set(lx, -1.20, lz);

      // Stepped Stone Library Dais (24m wide x 18m deep)
      const dais = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(24.0, 0.48, 18.0)), mats.stoneDark);
      dais.position.y = 0.24;
      libGrp.add(dais);

      // Back & Wing Masonry Walls + Arched Alcoves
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

      // Four Carved Stone Bookshelves + Instanced Weathered Tomes & Ceramic Scroll Jars
      const shelfG = this.trackGeom(new THREE.BoxGeometry(4.2, 5.2, 1.1));
      const plankG = this.trackGeom(new THREE.BoxGeometry(4.3, 0.22, 1.25));
      const bookG = this.trackGeom(new THREE.BoxGeometry(0.20, 0.62, 0.48));
      const bookMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
      const bookPalette = [new THREE.Color(0xc2956b), new THREE.Color(0x9a4b39), new THREE.Color(0xd9b88c), new THREE.Color(0x4b7768), new THREE.Color(0x7c5338)];
      const bookTransforms = [];

      for (const sx of [-7.5, -2.5, 2.5, 7.5]) {
        const caseBack = new THREE.Mesh(shelfG, mats.stoneDark);
        caseBack.position.set(sx, 2.85, -7.1);
        libGrp.add(caseBack);
        for (const py of [1.2, 2.5, 3.8, 5.1]) {
          const plank = new THREE.Mesh(plankG, mats.stone);
          plank.position.set(sx, py, -6.95);
          libGrp.add(plank);
          if (py < 5.0) {
            for (let b = -6; b <= 6; b++) {
              if ((Math.abs(b) + Math.floor(sx)) % 4 === 0) continue; // natural missing gaps
              bookTransforms.push([sx + b * 0.29, py + 0.42, -6.78, ((b * 7) % 5) * 0.05]);
            }
          }
        }
      }
      const bookInst = new THREE.InstancedMesh(bookG, bookMat, bookTransforms.length);
      const bo = new THREE.Object3D();
      for (let i = 0; i < bookTransforms.length; i++) {
        const [bx, by, bz, tilt] = bookTransforms[i];
        bo.position.set(bx, by, bz);
        bo.rotation.set(0, 0, tilt);
        bo.updateMatrix();
        bookInst.setMatrixAt(i, bo.matrix);
        bookInst.setColorAt(i, bookPalette[i % bookPalette.length]);
      }
      bookInst.instanceMatrix.needsUpdate = true;
      if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
      libGrp.add(bookInst);

      // Ceramic Amphora / Scroll Jars & Warm Reading Sconces
      const jarPts = [new THREE.Vector2(0.18, 0), new THREE.Vector2(0.38, 0.45), new THREE.Vector2(0.24, 0.9), new THREE.Vector2(0.28, 1.05)];
      const jarG = this.trackGeom(new THREE.LatheGeometry(jarPts, 12));
      for (const [jx, jz] of [[-9.6, -5.6], [9.6, -5.6], [-9.4, 3.8], [9.4, 3.8]]) {
        const jar = new THREE.Mesh(jarG, mats.wood);
        jar.position.set(jx, 0.48, jz);
        libGrp.add(jar);
      }
      const libLight = new THREE.PointLight(0xfbbf24, 1.45, 24, 1.4);
      libLight.position.set(0, 5.4, -2.5);
      libGrp.add(libLight);

      // Three Slanted Stone Lecterns Holding 3 Interactive Carved Stone Tablets
      const tabletSpecs = [
        { id: 0, dx: -6.5, dz: 1.5, title: "Tablet I · The Starfarers' Oath", sub: "Across starlight seas they forged a bridge to memory." },
        { id: 1, dx: 0.0,  dz: -2.2, title: "Tablet II · The Sunken Sanctuary", sub: "Beneath deep waves, stone and tide became keeper of the city." },
        { id: 2, dx: 6.5,  dz: 1.5, title: "Tablet III · Riddle of the Three Seals", sub: "Seek the Moon first, the Solar Eye second, the Tidal Wave third." }
      ];
      const lectG = this.trackGeom(new THREE.CylinderGeometry(0.46, 0.62, 1.25, 8));
      const tabG = this.trackGeom(new THREE.BoxGeometry(0.95, 0.14, 0.72));

      for (const tCfg of tabletSpecs) {
        const lect = new THREE.Mesh(lectG, mats.stoneDark);
        lect.position.set(tCfg.dx, 0.92, tCfg.dz);
        const tabMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x5d7285, roughness: 0.72, emissive: 0x0284c7, emissiveIntensity: 0.18
        }));
        const tab = new THREE.Mesh(tabG, tabMat);
        tab.rotation.x = 0.48;
        tab.position.set(tCfg.dx, 1.62, tCfg.dz);
        libGrp.add(lect, tab);
        this.addCircleCollider(lx + tCfg.dx, lz + tCfg.dz, 0.95);
        this.libraryState.tabletMeshes.push({
          ...tCfg,
          wx: lx + tCfg.dx,
          wz: lz + tCfg.dz,
          mesh: tab,
          mat: tabMat
        });
      }

      this.cityGroup.add(libGrp);
    }

    // ------------------------------------------------------------------------
    // 8. ACTIVITY D: THE CORAL GARDEN & HIDDEN PASSAGE (x = 47, z = +28)
    // ------------------------------------------------------------------------
    buildCoralGarden(mats) {
      const cgX = 47, cgZ = 28;
      const cg = new THREE.Group();
      cg.position.set(cgX, -1.20, cgZ);

      // Multi-tier Reef Mound Bed + Natural Sea Rocks
      const moundG = this.trackGeom(new THREE.CylinderGeometry(11.5, 13.5, 0.6, 18));
      const mound = new THREE.Mesh(moundG, mats.sand);
      mound.position.y = 0.15;
      cg.add(mound);

      const brainG = this.trackGeom(new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58));
      const coralPal = [0xe86b7a, 0x22b8a8, 0xe8a838, 0x9b6bd4];
      const coralMatList = coralPal.map((hex) => this.trackMat(new THREE.MeshStandardMaterial({
        color: hex, bumpMap: mats.coralBump, bumpScale: 0.16, roughness: 0.62, emissive: hex, emissiveIntensity: 0.14
      })));

      // Branching Staghorn Coral Tree Geometry (TubeGeometry bifurcations)
      const branchA = this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.15, 0.9, 0.1), new THREE.Vector3(0.55, 1.7, -0.15)
      ]), 10, 0.11, 7, false));
      const branchB = this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.1, 0.7, 0), new THREE.Vector3(-0.35, 1.35, 0.28), new THREE.Vector3(-0.62, 1.85, 0.35)
      ]), 10, 0.09, 7, false));
      const fanG = this.trackGeom(new THREE.CylinderGeometry(1.4, 0.3, 0.10, 12, 1, false, -0.9, 1.8));
      fanG.rotateX(Math.PI * 0.42);

      // Ambient Non-Interactive Corals & Swaying Kelp Ringing the Terrace
      const ambSpots = [[-9.5, -5.5], [-8.5, 6.2], [0.5, -9.2], [5.8, -8.5], [-4.5, 9.2], [8.0, 6.5]];
      for (let i = 0; i < ambSpots.length; i++) {
        const [ax, az] = ambSpots[i];
        const m = coralMatList[i % coralMatList.length];
        const br = new THREE.Mesh(brainG, m);
        br.position.set(ax, 0.35, az);
        br.scale.setScalar(0.8 + (i % 3) * 0.25);
        cg.add(br);
        const st1 = new THREE.Mesh(branchA, coralMatList[(i + 1) % coralMatList.length]);
        st1.position.set(ax + 1.1, 0.3, az - 0.6);
        cg.add(st1);
      }

      // Three Selected Interactive Coral Formations (Glow, Sway & Attract Fish!)
      const coralSpots = [
        { id: 0, dx: -5.8, dz: -2.6, name: 'Crimson Sea Fan',    hex: 0xf43f5e },
        { id: 1, dx:  0.0, dz:  5.8, name: 'Staghorn Crown',     hex: 0x2dd4bf },
        { id: 2, dx:  5.8, dz: -2.4, name: 'Golden Tide Anemone', hex: 0xf59e0b }
      ];
      for (const cs of coralSpots) {
        const node = new THREE.Group();
        node.position.set(cs.dx, 0.45, cs.dz);
        const cMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: cs.hex, bumpMap: mats.coralBump, bumpScale: 0.14, roughness: 0.50,
          emissive: cs.hex, emissiveIntensity: 0.16
        }));
        const baseRock = new THREE.Mesh(this.trackGeom(new THREE.DodecahedronGeometry(1.15, 1)), mats.stoneDark);
        baseRock.scale.set(1.2, 0.55, 1.2);
        baseRock.position.y = 0.2;

        const meshA = new THREE.Mesh(branchA, cMat);
        const meshB = new THREE.Mesh(branchB, cMat);
        const fan = new THREE.Mesh(fanG, cMat);
        fan.position.set(0, 0.95, 0.2);
        node.add(baseRock, meshA, meshB, fan);
        cg.add(node);
        this.addCircleCollider(cgX + cs.dx, cgZ + cs.dz, 1.35);

        this.coralState.coralGroups.push({
          ...cs,
          wx: cgX + cs.dx,
          wz: cgZ + cs.dz,
          group: node,
          mat: cMat
        });
      }

      // Hidden Underwater Grotto Passage separating Coral Garden from Treasure Cove (x = 63, z = 28)
      // Initially overgrown by a dense curtain of tall kelp & stone arch!
      const archL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.2, 2.6)), mats.stoneDark);
      archL.position.set(16.0, 4.0, -5.0);
      const archR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.2, 2.6)), mats.stoneDark);
      archR.position.set(16.0, 4.0, 5.0);
      const archTop = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(3.2, 2.2, 13.4)), mats.stone);
      archTop.position.set(16.0, 8.2, 0);
      cg.add(archL, archR, archTop);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ - 12.0, cgZ - 3.6, true, true);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ + 3.6, cgZ + 12.0, true, true);

      // Curtain of Tall Kelp Ribbons sealing the Hidden Passage until all 3 Coral Seals awaken
      const curtainG = this.trackGeom(new THREE.PlaneGeometry(1.15, 6.8, 1, 5));
      curtainG.translate(0, 3.4, 0);
      for (let k = -3; k <= 3; k++) {
        const kb = new THREE.Mesh(curtainG, mats.kelp);
        kb.position.set(16.0, 0.0, k * 1.05);
        kb.userData = { baseZ: k * 1.05, side: k <= 0 ? -1 : 1, phase: k * 0.7 };
        cg.add(kb);
        this.coralState.kelpCurtain.push(kb);
      }
      this.coralState.passageCollider = this.addBoxCollider(cgX + 14.8, cgX + 17.2, cgZ - 3.8, cgZ + 3.8, true);

      this.cityGroup.add(cg);
    }

    // ------------------------------------------------------------------------
    // 9. ACTIVITY E: THE FORGOTTEN TREASURE (Ruins, Hidden Key & Mechanical Chest)
    // ------------------------------------------------------------------------
    buildForgottenTreasure(mats) {
      const tx = 88, tz = 28;
      const tr = new THREE.Group();
      tr.position.set(tx, -1.20, tz);

      // Sunken Ruin Alcove Masonry + Fallen Amphora Jars & Scattered Coins
      const wallBack = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.0, 6.2, 16.0)), mats.stoneDark);
      wallBack.position.set(10.5, 3.0, 0);
      const wallN = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(10.0, 4.8, 1.6)), mats.stone);
      wallN.position.set(5.5, 2.3, -8.0);
      const wallS = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(10.0, 4.8, 1.6)), mats.stone);
      wallS.position.set(5.5, 2.3, 8.0);
      tr.add(wallBack, wallN, wallS);
      this.addBoxCollider(tx + 9.2, tx + 11.8, tz - 9.0, tz + 9.0, true, true);
      this.addBoxCollider(tx + 0.5, tx + 10.5, tz - 9.0, tz - 7.0, true, true);
      this.addBoxCollider(tx + 0.5, tx + 10.5, tz + 7.0, tz + 9.0, true, true);

      // Weathered Urns & Hidden Ornate Brass Key Alcove (x = 79.5, z = 35.5)
      const urnPts = [new THREE.Vector2(0.2, 0), new THREE.Vector2(0.45, 0.55), new THREE.Vector2(0.28, 1.05)];
      const urnG = this.trackGeom(new THREE.LatheGeometry(urnPts, 10));
      const u1 = new THREE.Mesh(urnG, mats.stone); u1.position.set(-7.2, 0, 7.6);
      const u2 = new THREE.Mesh(urnG, mats.stone); u2.position.set(-9.4, 0.35, 6.8); u2.rotation.z = 1.1;
      tr.add(u1, u2);

      // Ornate Brass Skeleton Key resting on a Mossy Relic Stone at (tx - 8.5, tz + 7.5) => (79.5, 35.5)
      const keyPed = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.6, 0.72, 0.7, 8)), mats.stoneDark);
      keyPed.position.set(-8.5, 0.35, 7.5);
      tr.add(keyPed);
      this.addCircleCollider(tx - 8.5, tz + 7.5, 0.85);

      const keyGrp = new THREE.Group();
      keyGrp.position.set(-8.5, 0.82, 7.5);
      const keyBow = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.16, 0.04, 8, 16)), mats.gold);
      const keyStem = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.032, 0.45, 8)), mats.gold);
      keyStem.rotation.z = Math.PI * 0.5; keyStem.position.x = 0.35;
      const keyBit = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.14, 0.16, 0.04)), mats.gold);
      keyBit.position.set(0.50, -0.07, 0);
      keyGrp.add(keyBow, keyStem, keyBit);
      tr.add(keyGrp);
      this.treasureState.keyMesh = keyGrp;

      // Detailed Bound-Timber & Brass Treasure Chest on Stone Platform (tx + 3.5, tz = 28) => (91.5, 28)
      const dais = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(2.6, 3.1, 0.42, 10)), mats.stone);
      dais.position.set(3.5, 0.21, 0);
      tr.add(dais);

      const chestGrp = new THREE.Group();
      chestGrp.position.set(3.5, 0.42, 0);
      chestGrp.rotation.y = -Math.PI * 0.5; // faces West (-X) toward explorer!

      const boxBody = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.1, 0.92, 1.32)), mats.wood);
      boxBody.position.y = 0.46;
      chestGrp.add(boxBody);

      // Brass Corner Straps & Gold Escutcheon Lockplate
      for (const sx of [-0.95, 0, 0.95]) {
        const strap = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.12, 0.96, 1.36)), mats.bronze);
        strap.position.set(sx, 0.46, 0);
        chestGrp.add(strap);
      }
      const lockPlate = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.32, 0.36, 0.08)), mats.gold);
      lockPlate.position.set(0, 0.80, 0.68);
      const padlock = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12)), mats.iron);
      padlock.rotation.x = Math.PI * 0.5;
      padlock.position.set(0, 0.68, 0.74);
      chestGrp.add(lockPlate, padlock);
      this.treasureState.padlockMesh = padlock;

      // Hinged Curved Vaulted Chest Lid (rotates smoothly around back hinge z = -0.66)
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.92, -0.66);
      const lidCylG = this.trackGeom(new THREE.CylinderGeometry(0.66, 0.66, 2.12, 14, 1, false, 0, Math.PI));
      lidCylG.rotateZ(Math.PI * 0.5);
      const lidMesh = new THREE.Mesh(lidCylG, mats.wood);
      lidMesh.position.set(0, 0, 0.66);
      lidPivot.add(lidMesh);
      for (const sx of [-0.95, 0, 0.95]) {
        const bArc = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.67, 0.055, 8, 16, Math.PI)), mats.bronze);
        bArc.rotation.y = Math.PI * 0.5;
        bArc.position.set(sx, 0, 0.66);
        lidPivot.add(bArc);
      }
      chestGrp.add(lidPivot);
      this.treasureState.lidPivot = lidPivot;

      // Hidden Inside Chest: Golden Celestial Chronometer Artefact (rises smoothly when opened!)
      const artGrp = new THREE.Group();
      artGrp.position.set(0, 0.55, 0);
      artGrp.visible = false;
      const cPed = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.16, 0.24, 0.36, 10)), mats.gold);
      const cRing1 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.32, 0.035, 8, 22)), mats.gold);
      cRing1.position.y = 0.45;
      const cRing2 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.22, 0.03, 8, 18)), mats.bronze);
      cRing2.rotation.y = Math.PI * 0.5; cRing2.position.y = 0.45;
      const cGem = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.14, 0)), mats.amberGlow);
      cGem.position.y = 0.45;
      artGrp.add(cPed, cRing1, cRing2, cGem);
      chestGrp.add(artGrp);
      this.treasureState.artefactGroup = artGrp;

      const cLight = new THREE.PointLight(0xfbbf24, 0, 14, 1.6);
      cLight.position.set(0, 1.4, 0);
      chestGrp.add(cLight);
      this.treasureState.chestLight = cLight;

      tr.add(chestGrp);
      this.cityGroup.add(tr);
      this.addCircleCollider(tx + 3.5, tz, 1.45);
    }

    // ------------------------------------------------------------------------
    // 10. ACTIVITY F: THE SUNKEN BELL TOWER (x = 104, z = 0)
    // ------------------------------------------------------------------------
    buildBellTower(mats) {
      const bx = 104, bz = 0;
      const bt = new THREE.Group();
      bt.position.set(bx, -1.20, bz);

      // Two-Tier Octagonal Stepped Tower Base
      const tBase = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(11.6, 0.72, 11.6)), mats.stoneDark);
      tBase.position.y = 0.36;
      bt.add(tBase);

      // Four Corner Stone Masonry Belfry Piers (Walkable vaulted arch openings on all 4 sides)
      const pierG = this.trackGeom(new THREE.BoxGeometry(2.2, 13.6, 2.2));
      for (const px of [-4.2, 4.2]) {
        for (const pz of [-4.2, 4.2]) {
          const pier = new THREE.Mesh(pierG, mats.stone);
          pier.position.set(px, 7.2, pz);
          bt.add(pier);
          this.addBoxCollider(bx + px - 1.25, bx + px + 1.25, bz + pz - 1.25, bz + pz + 1.25, true, true);
        }
      }

      // Upper Arched Entablature & Pyramidal Stone Belfry Roof (Crown at ~17.8m)
      const upperRing = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(11.2, 2.0, 11.2)), mats.stoneDark);
      upperRing.position.y = 14.5;
      const roof = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(7.8, 4.2, 4)), mats.stone);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.y = 17.5;
      const finial = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.65, 0)), mats.bronze);
      finial.position.y = 19.9;
      bt.add(upperRing, roof, finial);

      // Timber/Bronze Bell Crossbeam + Lathe Bronze Bell + Clapper Hanging Prominently Inside Belfry Arch
      const beam = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.65, 0.75, 8.6)), mats.wood);
      beam.position.y = 7.2;
      bt.add(beam);

      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, 6.9, 0);
      const bellPts = [
        new THREE.Vector2(0.01, 0), new THREE.Vector2(0.62, 0.08),
        new THREE.Vector2(0.98, -0.62), new THREE.Vector2(1.18, -1.80),
        new THREE.Vector2(1.65, -2.55), new THREE.Vector2(1.36, -2.62),
        new THREE.Vector2(1.06, -1.85), new THREE.Vector2(0.46, -0.38)
      ];
      const bellMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(bellPts, 24)), mats.bronze);
      const clapper = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.30, 12, 10)), mats.iron);
      clapper.position.y = -2.48;
      const pullChain = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.045, 0.045, 3.6, 6)), mats.iron);
      pullChain.position.set(-1.8, -2.2, 0);
      bellPivot.add(bellMesh, clapper);
      bt.add(bellPivot, pullChain);
      this.bellState.bellPivot = bellPivot;

      // Ground-Level Bell Pull Capstan Lever Mechanism (bx - 2.6, bz = 0)
      const ped = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.45, 0.62, 1.25, 10)), mats.stoneDark);
      ped.position.set(-2.4, 0.98, 0);
      const lever = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.52, 0.08, 8, 20)), mats.bronze);
      lever.position.set(-2.4, 1.78, 0);
      lever.rotation.y = Math.PI * 0.5;
      bt.add(ped, lever);
      this.bellState.capstanMesh = lever;
      this.addCircleCollider(bx - 2.4, bz, 0.85);

      // Expanding Acoustic Pressure Ripple Ring (hidden until toll)
      const pulseMat = this.trackMat(new THREE.MeshBasicMaterial({
        color: 0xbae6fd, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
      }));
      const pulseRing = new THREE.Mesh(this.trackGeom(new THREE.RingGeometry(1.5, 2.2, 36)), pulseMat);
      pulseRing.rotation.x = Math.PI * 0.5;
      pulseRing.position.y = 8.8;
      bt.add(pulseRing);
      this.bellState.pulseRing = pulseRing;

      // Tower Lanterns (ignite when bell rung)
      for (const lz of [-3.4, 3.4]) {
        const lm = this.trackMat(mats.cyanDim.clone());
        const lOrb = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.32, 10, 8)), lm);
        lOrb.position.set(-4.2, 4.4, lz);
        bt.add(lOrb);
        this.bellState.towerLanterns.push(lm);
      }

      this.cityGroup.add(bt);
    }

    // ------------------------------------------------------------------------
    // 11. ACTIVITY G: CENTRAL ANCIENT SYMBOL PUZZLE (x = 64, z = 0)
    // ------------------------------------------------------------------------
    buildSymbolPuzzle(mats) {
      const px = 64, pz = 0;
      const puz = new THREE.Group();
      puz.position.set(px, -1.20, pz);

      // Stepped Astronomical Dais
      const d1 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(7.2, 8.0, 0.38, 24)), mats.stoneDark);
      d1.position.y = 0.19;
      const d2 = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(5.2, 5.8, 0.42, 24)), mats.stone);
      d2.position.y = 0.56;
      const ringInlay = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(4.5, 0.08, 8, 36)), mats.bronze);
      ringInlay.rotation.x = Math.PI * 0.5; ringInlay.position.y = 0.78;
      puz.add(d1, d2, ringInlay);

      // Three Rotating Stone Symbol Drums Mounted on Pedestals Facing West (-X)
      const dialMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: mats.dialMap, roughness: 0.62, metalness: 0.18
      }));
      const drumG = this.trackGeom(new THREE.CylinderGeometry(0.68, 0.68, 0.92, 24));
      const plinthG = this.trackGeom(new THREE.CylinderGeometry(0.54, 0.72, 1.35, 10));
      const capG = this.trackGeom(new THREE.ConeGeometry(0.45, 0.35, 8));

      for (let i = 0; i < 3; i++) {
        const dz = (i - 1) * 2.25;
        const ped = new THREE.Mesh(plinthG, mats.sculptStone);
        ped.position.set(0, 1.42, dz);

        const drum = new THREE.Mesh(drumG, dialMat);
        drum.position.set(0, 2.52, dz);
        drum.rotation.y = -Math.PI * 0.5 - (this.puzzleState.dialIndices[i] + 0.5) * (Math.PI * 0.5);

        const cap = new THREE.Mesh(capG, mats.bronze);
        cap.position.set(0, 3.16, dz);

        // Front indicator pointer chevron showing active face facing West (-X)
        const ptr = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.14, 0.28, 4)), mats.gold);
        ptr.rotation.z = -Math.PI * 0.5;
        ptr.position.set(-0.82, 2.52, dz);

        puz.add(ped, drum, cap, ptr);
        this.addCircleCollider(px, pz + dz, 0.95);
        this.puzzleState.dialMeshes.push(drum);
      }

      // Central Finial Astrolabe Crown behind Dials (rises gently on final city awakening)
      const spireGrp = new THREE.Group();
      spireGrp.position.set(1.8, 1.4, 0);
      const spOb = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.68, 0)), mats.cyanDim);
      const spRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.15, 0.06, 8, 28)), mats.bronze);
      spireGrp.add(spOb, spRing);
      puz.add(spireGrp);
      this.puzzleState.spireGroup = spireGrp;
      this.puzzleState.spireOrb = spOb;

      // Radial Floor Conduit Strips running from Plaza Center out to Key Landmarks
      const conduitPaths = [
        { len: 29, x: 49.5, z: 0,    rotY: 0 },              // West toward Gate
        { len: 32, x: 64,   z: -16,  rotY: Math.PI * 0.5 },  // North toward Guardian/Library
        { len: 28, x: 64,   z: 14,   rotY: Math.PI * 0.5 },  // South toward Coral/Treasure
        { len: 34, x: 83,   z: 0,    rotY: 0 }               // East toward Bell Tower
      ];
      for (const cp of conduitPaths) {
        const cm = this.trackMat(mats.cyanDim.clone());
        const strip = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(cp.len, 0.08, 0.34)), cm);
        strip.position.set(cp.x - px, 0.04, cp.z - pz);
        strip.rotation.y = cp.rotY;
        puz.add(strip);
        this.conduitMats.push(cm);
      }

      this.cityGroup.add(puz);
    }

    // ------------------------------------------------------------------------
    // 12. REALISTIC ARTICULATED EXPLORER CHARACTER (~1.78m Humanoid)
    // ------------------------------------------------------------------------
    buildExplorerCharacter(mats) {
      const g = new THREE.Group();
      g.visible = false;

      const coatMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x162b46, roughness: 0.62, metalness: 0.14 }));
      const trouserMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x182230, roughness: 0.76, metalness: 0.08 }));
      const leatherMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3620, roughness: 0.64, metalness: 0.12 }));
      const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe8b490, roughness: 0.64 }));
      const hairMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1715, roughness: 0.78 }));

      // Pelvis / Hips Pivot (height 0.88m)
      const pelvis = new THREE.Group();
      pelvis.position.y = 0.88;

      const hipMesh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.18, 0.19, 0.22, 12)), trouserMat);
      hipMesh.scale.set(1.18, 1, 0.85);
      const belt = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.195, 0.195, 0.07, 12)), leatherMat);
      belt.scale.set(1.18, 1, 0.86);
      belt.position.y = 0.10;
      const buckle = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.08, 0.06, 0.04)), mats.gold);
      buckle.position.set(0, 0.10, 0.16);
      pelvis.add(hipMesh, belt, buckle);

      // Articulated Spine / Torso (Lathe athletic coat contour)
      const spine = new THREE.Group();
      spine.position.y = 0.12;
      const torsoPts = [
        new THREE.Vector2(0.17, 0.0), new THREE.Vector2(0.16, 0.18),
        new THREE.Vector2(0.22, 0.42), new THREE.Vector2(0.23, 0.52),
        new THREE.Vector2(0.12, 0.58)
      ];
      const torsoMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(torsoPts, 14)), coatMat);
      torsoMesh.scale.set(1.15, 1, 0.78);

      // Brass Expedition Collar & Compact Breather Pack with Shoulder Headlamp
      const collar = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.13, 0.032, 8, 16)), mats.bronze);
      collar.rotation.x = Math.PI * 0.5; collar.position.y = 0.57;
      const pack = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.26, 0.36, 0.14)), leatherMat);
      pack.position.set(0, 0.34, -0.18);
      const lamp = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.045, 8, 8)), mats.amberGlow);
      lamp.position.set(0.16, 0.54, 0.12);
      spine.add(torsoMesh, collar, pack, lamp);

      // Sculpted Head & Face (Neck -> Cranium, Jaw, Nose, Eyes, Swept Hair)
      const headPivot = new THREE.Group();
      headPivot.position.y = 0.60;
      const neck = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.065, 0.075, 0.10, 10)), skinMat);
      neck.position.y = 0.04;
      const cranium = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.145, 16, 14)), skinMat);
      cranium.scale.set(0.90, 1.08, 0.98);
      cranium.position.y = 0.19;
      const nose = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.022, 0.055, 6)), skinMat);
      nose.rotation.x = Math.PI * 0.35; nose.position.set(0, 0.18, 0.14);
      const hair = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.152, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62)), hairMat);
      hair.scale.set(0.92, 1.05, 1.02);
      hair.rotation.x = -0.22;
      hair.position.set(0, 0.21, -0.02);
      headPivot.add(neck, cranium, nose, hair);
      spine.add(headPivot);

      // Articulated Two-Segment Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
      const makeArm = (side) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(side * 0.25, 0.49, 0);
        const shCap = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.068, 10, 8)), coatMat);
        const upper = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.058, 0.050, 0.28, 10)), coatMat);
        upper.position.y = -0.14;
        const elbow = new THREE.Group();
        elbow.position.y = -0.28;
        const forearm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.048, 0.040, 0.24, 10)), coatMat);
        forearm.position.y = -0.12;
        const hand = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.042, 8, 8)), skinMat);
        hand.scale.set(0.85, 1.2, 0.7);
        hand.position.y = -0.26;
        elbow.add(forearm, hand);
        shoulder.add(shCap, upper, elbow);
        spine.add(shoulder);
        return { shoulder, elbow };
      };
      const leftArm = makeArm(-1);
      const rightArm = makeArm(1);

      pelvis.add(spine);

      // Articulated Two-Segment Legs (Hip -> Thigh -> Knee -> Shin -> Boot)
      const makeLeg = (side) => {
        const hip = new THREE.Group();
        hip.position.set(side * 0.11, -0.04, 0);
        const thigh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.082, 0.066, 0.40, 10)), trouserMat);
        thigh.position.y = -0.20;
        const knee = new THREE.Group();
        knee.position.y = -0.40;
        const shin = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.064, 0.052, 0.34, 10)), trouserMat);
        shin.position.y = -0.17;
        const boot = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.11, 0.10, 0.22)), leatherMat);
        boot.position.set(0, -0.39, 0.04);
        knee.add(shin, boot);
        hip.add(thigh, knee);
        pelvis.add(hip);
        return { hip, knee };
      };
      const leftLeg = makeLeg(-1);
      const rightLeg = makeLeg(1);

      // Practical Explorer Shoulder Headlamp Light
      const heroLight = new THREE.PointLight(0x93c5fd, 1.15, 15, 1.6);
      heroLight.position.set(0, 1.65, 0.45);
      g.add(pelvis, heroLight);

      this.playerGroup = g;
      this.playerParts = { pelvis, spine, headPivot, leftArm, rightArm, leftLeg, rightLeg };
      this.cityGroup.add(g);
    }

    // ------------------------------------------------------------------------
    // 13. STREAMLINED REEF FISH SCHOOLS, JELLYFISH, KELP & MARINE MOTES
    // ------------------------------------------------------------------------
    buildAmbientOceanLife(mats) {
      // Gently swaying procedural curved kelp ribbons
      const bladeG = this.trackGeom(new THREE.PlaneGeometry(0.75, 4.4, 1, 5));
      bladeG.translate(0, 2.2, 0);
      for (const [kx, kz] of [[24, -22], [25, 18], [39, -35], [52, 37], [67, 26], [96, -18], [97, 20]]) {
        for (let b = 0; b < 3; b++) {
          const kb = new THREE.Mesh(bladeG, mats.kelp);
          kb.position.set(kx + (b - 1) * 0.85, -1.25, kz + ((b % 2) - 0.5) * 0.7);
          kb.scale.y = 0.75 + (b % 3) * 0.28;
          kb.userData = { phase: kx * 0.4 + b };
          this.cityGroup.add(kb);
          this.cityKelp.push(kb);
        }
      }

      // Sculpted Multi-Fin Reef Fish (Streamlined Lathe Body + Caudal Tail + Dorsal Fin)
      const fPts = [
        new THREE.Vector2(0.01, -0.55), new THREE.Vector2(0.11, -0.35),
        new THREE.Vector2(0.22, -0.05), new THREE.Vector2(0.18, 0.25),
        new THREE.Vector2(0.04, 0.52),  new THREE.Vector2(0.01, 0.55)
      ];
      const fBodyG = this.trackGeom(new THREE.LatheGeometry(fPts, 10));
      fBodyG.rotateX(Math.PI * 0.5);
      fBodyG.scale(0.48, 0.85, 1.0);
      const tailShape = new THREE.Shape();
      tailShape.moveTo(0, 0); tailShape.lineTo(0, 0.26); tailShape.lineTo(-0.34, 0.18);
      tailShape.lineTo(-0.18, 0); tailShape.lineTo(-0.34, -0.18); tailShape.lineTo(0, -0.26); tailShape.closePath();
      const fTailG = this.trackGeom(new THREE.ShapeGeometry(tailShape));
      fTailG.rotateY(Math.PI * 0.5);

      const fColors = [0xf59e0b, 0x38bdf8, 0xfb7185, 0x2dd4bf];
      const fMats = fColors.map((c) => this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.36, metalness: 0.14 })));

      const fishTotal = this.isLowPerf ? 14 : 24;
      for (let i = 0; i < fishTotal; i++) {
        const fish = new THREE.Group();
        const m = fMats[i % fMats.length];
        const body = new THREE.Mesh(fBodyG, m);
        const tailPivot = new THREE.Group();
        tailPivot.position.z = -0.50;
        const tail = new THREE.Mesh(fTailG, m);
        tailPivot.add(tail);
        fish.add(body, tailPivot);

        const inCoral = i < 10;
        fish.userData = {
          tailPivot,
          cx: inCoral ? 47 : 56 + (i % 5) * 10,
          cz: inCoral ? 28 : ((i % 4) - 1.5) * 18,
          cy: inCoral ? 1.8 + (i % 4) * 1.1 : 4.2 + (i % 5) * 2.1,
          rx: inCoral ? 6 + (i % 3) * 2.5 : 11 + (i % 4) * 4,
          rz: inCoral ? 5 + (i % 3) * 2.2 : 9 + (i % 3) * 4,
          ang: i * 0.72,
          spd: 0.35 + (i % 4) * 0.08,
          phase: i * 1.1
        };
        this.cityGroup.add(fish);
        this.cityFish.push(fish);
      }

      // Translucent Articulated Jellyfish with Tentacles Drifting Overhead
      const jfBellG = this.trackGeom(new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55));
      const jfTentG = this.trackGeom(new THREE.CylinderGeometry(0.02, 0.008, 1.8, 5));
      const jfMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xb084f5, emissive: 0x6d28d9, emissiveIntensity: 0.25, transparent: true, opacity: 0.48, side: THREE.DoubleSide
      }));
      for (let j = 0; j < 4; j++) {
        const jf = new THREE.Group();
        const bell = new THREE.Mesh(jfBellG, jfMat);
        jf.add(bell);
        for (let t = 0; t < 4; t++) {
          const ang = (t / 4) * Math.PI * 2;
          const tent = new THREE.Mesh(jfTentG, jfMat);
          tent.position.set(Math.cos(ang) * 0.4, -0.8, Math.sin(ang) * 0.4);
          jf.add(tent);
        }
        jf.position.set(38 + j * 18, 12.0 + (j % 2) * 3.0, (j % 2 === 0 ? -16 : 16));
        jf.userData = { baseY: jf.position.y, phase: j * 1.7 };
        this.cityGroup.add(jf);
        this.cityJellies.push(jf);
      }

      // Subtle Suspended Deep-Ocean Particles (restrained density)
      const pCount = this.isLowPerf ? 80 : 180;
      const pArr = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pArr[i * 3]     = 14 + Math.random() * 96;
        pArr[i * 3 + 1] = Math.random() * 18;
        pArr[i * 3 + 2] = (Math.random() - 0.5) * 78;
      }
      const pGeo = this.trackGeom(new THREE.BufferGeometry());
      pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
      const pMat = this.trackMat(new THREE.PointsMaterial({
        color: 0xa5f3fc, size: 0.14, transparent: true, opacity: 0.34, depthWrite: false
      }));
      this.marineDust = new THREE.Points(pGeo, pMat);
      this.cityGroup.add(this.marineDust);
    }

    // ------------------------------------------------------------------------
    // 14. ENTER, EXIT, RESET & INPUT CONTROLS
    // ------------------------------------------------------------------------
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
      this.updateExplorerHUD();
      this.snapExplorerCamera();
    }

    exit() {
      this.active = false;
      if (this.playerGroup) this.playerGroup.visible = false;
      this.keys = {};
      this.joyVec = { x: 0, y: 0 };
      this.closeOverlays();
      const ids = ['stationExploreHud', 'explorePromptToast', 'btnStationInteract', 'exploreFeedbackPill'];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      }
    }

    closeOverlays() {
      const m = document.getElementById('libraryMuralCard');
      const p = document.getElementById('symbolPuzzlePanel');
      if (m) m.hidden = true;
      if (p) p.hidden = true;
      this.puzzleState.panelOpen = false;
    }

    reset() {
      this.exit();
      for (const k of Object.keys(this.progress)) this.progress[k] = false;

      // Reset Gate
      this.gateState.wheels = [false, false];
      this.gateState.wheelAngles = [0, 0];
      this.gateState.openT = 0;
      this.gateState.opening = false;
      if (this.gateState.collider) this.gateState.collider.active = true;
      if (this.gateState.doorLeft) this.gateState.doorLeft.position.z = -14.95;
      if (this.gateState.doorRight) this.gateState.doorRight.position.z = -10.25;

      // Reset Guardian
      this.guardianState.activated = false;
      this.guardianState.playingSeq = false;
      this.guardianState.seqTimer = 0;
      for (const em of this.guardianState.eyes) em.emissiveIntensity = 0;
      if (this.guardianState.eyeLight) this.guardianState.eyeLight.intensity = 0;
      if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = false;
      if (this.guardianState.palmMat) this.guardianState.palmMat.emissiveIntensity = 0.25;

      // Reset Library
      this.libraryState.tabletsRead = [false, false, false];
      this.libraryState.clueUnlocked = false;
      for (const tm of this.libraryState.tabletMeshes) tm.mat.emissiveIntensity = 0.18;

      // Reset Coral Garden
      this.coralState.coralsActivated = [false, false, false];
      this.coralState.passageOpened = false;
      this.coralState.passageOpenT = 0;
      if (this.coralState.passageCollider) this.coralState.passageCollider.active = true;
      for (const cg of this.coralState.coralGroups) cg.mat.emissiveIntensity = 0.16;

      // Reset Treasure
      this.treasureState.hasKey = false;
      this.treasureState.unlocked = false;
      this.treasureState.chestOpenT = 0;
      if (this.treasureState.keyMesh) this.treasureState.keyMesh.visible = true;
      if (this.treasureState.padlockMesh) this.treasureState.padlockMesh.visible = true;
      if (this.treasureState.lidPivot) this.treasureState.lidPivot.rotation.x = 0;
      if (this.treasureState.artefactGroup) this.treasureState.artefactGroup.visible = false;
      if (this.treasureState.chestLight) this.treasureState.chestLight.intensity = 0;

      // Reset Bell
      this.bellState.rung = false;
      this.bellState.amplitude = 0;
      if (this.bellState.bellPivot) this.bellState.bellPivot.rotation.z = 0;
      for (const lm of this.bellState.towerLanterns) lm.emissiveIntensity = 0.25;
      for (const bm of this.avenueBraziers) bm.emissiveIntensity = 0.25;

      // Reset Central Puzzle
      this.puzzleState.dialIndices = [3, 0, 1];
      this.puzzleState.solved = false;
      this.puzzleState.cityIllumT = 0;
      for (const cm of this.conduitMats) cm.emissiveIntensity = 0.25;
    }

    bindControls() {
      this._onKeyDown = (e) => {
        if (!this.active) return;
        const code = e.code || e.key;
        this.keys[code] = true;
        if (code === 'KeyE' || code === 'Enter') {
          this.triggerNearbyAction();
        } else if (code === 'Escape') {
          this.closeOverlays();
        }
      };
      this._onKeyUp = (e) => {
        const code = e.code || e.key;
        this.keys[code] = false;
      };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);

      const canvas = this.engine.renderer && this.engine.renderer.domElement;
      if (canvas) {
        this._onCanvasDown = (e) => {
          if (!this.active) return;
          this.isDraggingLook = true;
          this.lookPointerId = e.pointerId;
          this.lastLook = { x: e.clientX, y: e.clientY };
        };
        this._onCanvasMove = (e) => {
          if (!this.active || !this.isDraggingLook) return;
          if (this.lookPointerId !== null && e.pointerId !== this.lookPointerId) return;
          const dx = e.clientX - this.lastLook.x;
          const dy = e.clientY - this.lastLook.y;
          this.lastLook = { x: e.clientX, y: e.clientY };
          this.camYaw -= dx * 0.0062;
          this.camPitch = Math.max(-0.08, Math.min(0.65, this.camPitch + dy * 0.0048));
        };
        this._onCanvasUp = (e) => {
          if (this.lookPointerId === e.pointerId) {
            this.isDraggingLook = false;
            this.lookPointerId = null;
          }
        };
        canvas.addEventListener('pointerdown', this._onCanvasDown);
        window.addEventListener('pointermove', this._onCanvasMove);
        window.addEventListener('pointerup', this._onCanvasUp);
      }

      // Mobile Touch Virtual Joystick
      const joyBase = document.getElementById('joystickBase');
      const joyKnob = document.getElementById('joystickKnob');
      if (joyBase && joyKnob) {
        const updateJoy = (clientX, clientY) => {
          const rect = joyBase.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          const maxR = rect.width * 0.38;
          let dx = clientX - cx, dy = clientY - cy;
          const len = Math.hypot(dx, dy);
          if (len > maxR && len > 0) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
          this.joyVec.x = dx / maxR;
          this.joyVec.y = dy / maxR;
        };
        this._onJoyDown = (e) => { if (!this.active) return; e.stopPropagation(); this.joyPointerId = e.pointerId; updateJoy(e.clientX, e.clientY); };
        this._onJoyMove = (e) => { if (!this.active || this.joyPointerId !== e.pointerId) return; updateJoy(e.clientX, e.clientY); };
        this._onJoyUp = (e) => {
          if (this.joyPointerId !== e.pointerId) return;
          this.joyPointerId = null;
          joyKnob.style.transform = 'translate(0px, 0px)';
          this.joyVec.x = 0; this.joyVec.y = 0;
        };
        joyBase.addEventListener('pointerdown', this._onJoyDown);
        window.addEventListener('pointermove', this._onJoyMove);
        window.addEventListener('pointerup', this._onJoyUp);
      }

      const btnInt = document.getElementById('btnStationInteract');
      const toast = document.getElementById('explorePromptToast');
      const btnRet = document.getElementById('btnReturnToTrain');
      const btnCloseMural = document.getElementById('btnCloseMural');
      const btnClosePuz = document.getElementById('btnClosePuzzle');
      if (btnInt) btnInt.addEventListener('click', () => this.triggerNearbyAction());
      if (toast) toast.addEventListener('click', () => this.triggerNearbyAction());
      if (btnRet) btnRet.addEventListener('click', () => this.engine.exitStationOne());
      if (btnCloseMural) btnCloseMural.addEventListener('click', () => {
        const m = document.getElementById('libraryMuralCard'); if (m) m.hidden = true;
      });
      if (btnClosePuz) btnClosePuz.addEventListener('click', () => {
        const p = document.getElementById('symbolPuzzlePanel'); if (p) p.hidden = true;
        this.puzzleState.panelOpen = false;
      });

      document.querySelectorAll('.puzzle-wheel-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-dial'), 10);
          this.rotatePuzzleDial(idx);
        });
      });
    }

    // ------------------------------------------------------------------------
    // 15. FLOOR HEIGHT, PLAYER COLLISION & WALL-SAFE CAMERA
    // ------------------------------------------------------------------------
    computeFloorHeight(x, z) {
      if (x <= 16.4) return 0.72;
      if (x < 21.8 && z > -18.2 && z < -7.0) {
        return 0.72 - ((x - 16.4) / 5.4) * 1.92;
      }
      return -1.20;
    }

    resolveCollisions(pos) {
      const r = this.playerRadius;
      pos.x = Math.max(2.6, Math.min(111.5, pos.x));
      pos.z = Math.max(-39.8, Math.min(39.8, pos.z));
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < this.colliders.length; i++) {
          const c = this.colliders[i];
          if (!c.active) continue;
          if (c.type === 'circle') {
            const dx = pos.x - c.x, dz = pos.z - c.z;
            const minD = c.r + r, dSq = dx * dx + dz * dz;
            if (dSq < minD * minD && dSq > 0.00001) {
              const d = Math.sqrt(dSq), push = minD - d;
              pos.x += (dx / d) * push;
              pos.z += (dz / d) * push;
            }
          } else if (c.type === 'box') {
            const cx = Math.max(c.minX, Math.min(c.maxX, pos.x));
            const cz = Math.max(c.minZ, Math.min(c.maxZ, pos.z));
            const dx = pos.x - cx, dz = pos.z - cz;
            const dSq = dx * dx + dz * dz;
            if (dSq < r * r) {
              if (dSq > 0.00001) {
                const d = Math.sqrt(dSq), push = r - d;
                pos.x += (dx / d) * push;
                pos.z += (dz / d) * push;
              } else {
                const pL = pos.x - c.minX, pR = c.maxX - pos.x, pT = pos.z - c.minZ, pB = c.maxZ - pos.z;
                const m = Math.min(pL, pR, pT, pB);
                if (m === pL) pos.x = c.minX - r;
                else if (m === pR) pos.x = c.maxX + r;
                else if (m === pT) pos.z = c.minZ - r;
                else pos.z = c.maxZ + r;
              }
            }
          }
        }
      }
    }

    // Ray-segment AABB intersection clamp so camera never clips behind walls/masonry
    clampCameraAgainstWalls(anchorX, anchorY, anchorZ, camX, camY, camZ) {
      let bestT = 1.0;
      const dx = camX - anchorX, dz = camZ - anchorZ;
      for (let i = 0; i < this.camBlockers.length; i++) {
        const b = this.camBlockers[i];
        if (!b.active) continue;
        // Slab intersection in XZ
        let tMin = 0.0, tMax = bestT;
        if (Math.abs(dx) < 1e-6) {
          if (anchorX < b.minX || anchorX > b.maxX) continue;
        } else {
          let t1 = (b.minX - 0.35 - anchorX) / dx;
          let t2 = (b.maxX + 0.35 - anchorX) / dx;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tMin = Math.max(tMin, t1); tMax = Math.min(tMax, t2);
          if (tMin > tMax) continue;
        }
        if (Math.abs(dz) < 1e-6) {
          if (anchorZ < b.minZ || anchorZ > b.maxZ) continue;
        } else {
          let t1 = (b.minZ - 0.35 - anchorZ) / dz;
          let t2 = (b.maxZ + 0.35 - anchorZ) / dz;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          tMin = Math.max(tMin, t1); tMax = Math.min(tMax, t2);
          if (tMin > tMax) continue;
        }
        if (tMin > 0.12 && tMin < bestT) bestT = tMin * 0.92;
      }
      return {
        x: anchorX + dx * bestT,
        y: anchorY + (camY - anchorY) * bestT,
        z: anchorZ + dz * bestT
      };
    }

    // ------------------------------------------------------------------------
    // 16. CONTEXTUAL INTERACTION EVALUATION & TRIGGERS (ALL 7 LOCATIONS)
    // ------------------------------------------------------------------------
    showFeedback(msg) {
      const el = document.getElementById('exploreFeedbackPill');
      if (!el) return;
      el.textContent = msg;
      el.hidden = false;
      this.feedbackTimer = 4.2;
    }

    evaluateNearbyInteraction() {
      let act = null;
      const px = this.playerPos.x, pz = this.playerPos.z;

      // A. Gate Capstan Wheels
      for (let i = 0; i < 2; i++) {
        if (!this.gateState.wheels[i]) {
          const wx = 24.2, wz = i === 0 ? -17.6 : -7.6;
          if (Math.hypot(px - wx, pz - wz) < 3.4) {
            act = { type: 'gate_wheel', index: i, name: `Mechanical Gate Wheel ${i === 0 ? 'North' : 'South'}`, label: 'Rotate wheel to unlatch gate' };
            break;
          }
        }
      }

      // B. Guardian Handprint Seal (x=47, z=-22.5)
      if (!act && !this.guardianState.activated && Math.hypot(px - 47, pz - (-22.5)) < 3.6) {
        act = { type: 'guardian_hand', name: 'Ancient Guardian Seal', label: 'Place hand on carved palm print' };
      }

      // C. Lost Library 3 Stone Tablets
      if (!act) {
        for (const t of this.libraryState.tabletMeshes) {
          if (Math.hypot(px - t.wx, pz - t.wz) < 3.2) {
            act = { type: 'library_tablet', tablet: t, name: t.title, label: this.libraryState.tabletsRead[t.id] ? 'Inspect tablet mural again' : 'Inspect ancient tablet' };
            break;
          }
        }
      }

      // D. Coral Garden 3 Interactive Corals
      if (!act) {
        for (const c of this.coralState.coralGroups) {
          if (!c.activated && Math.hypot(px - c.wx, pz - c.wz) < 3.5) {
            act = { type: 'coral_seal', coral: c, name: c.name, label: 'Touch & awaken living coral' };
            break;
          }
        }
      }

      // E1. Forgotten Treasure Hidden Skeleton Key (79.5, 35.5)
      if (!act && !this.treasureState.hasKey && Math.hypot(px - 79.5, pz - 35.5) < 3.2) {
        act = { type: 'treasure_key', name: 'Ornate Brass Key', label: 'Pick up key from ruined urns' };
      }

      // E2. Forgotten Treasure Chest (91.5, 28.0)
      if (!act && !this.treasureState.unlocked && Math.hypot(px - 91.5, pz - 28.0) < 3.6) {
        act = {
          type: 'treasure_chest',
          name: 'Ancient Sunken Chest',
          label: this.treasureState.hasKey ? 'Unlock chest with brass key' : 'Locked — search ruins for a key'
        };
      }

      // F. Sunken Bell Tower Mechanism (101.6, 0.0)
      if (!act && Math.hypot(px - 101.6, pz - 0.0) < 3.6) {
        act = { type: 'bell_tower', name: 'Sunken Bronze Bell', label: this.bellState.rung ? 'Ring the ancient bell again' : 'Pull chain to toll bronze bell' };
      }

      // G. Central Ancient Symbol Puzzle (64, 0)
      if (!act && !this.puzzleState.solved && Math.hypot(px - 64.0, pz - 0.0) < 5.2) {
        act = { type: 'symbol_puzzle', name: 'Central Symbol Mechanism', label: 'Align the three rotating seals' };
      }

      // Board Train at Quay Vestibule (3.4, -12.6)
      if (!act && Math.hypot(px - 3.4, pz - (-12.6)) < 3.8) {
        act = { type: 'board_train', name: 'Starlight Express', label: 'Board train & continue journey' };
      }

      this.nearbyAction = act;
      const toast = document.getElementById('explorePromptToast');
      const pName = document.getElementById('explorePromptName');
      const pText = document.getElementById('explorePromptText');
      const btn = document.getElementById('btnStationInteract');
      if (act && !this.guardianState.playingSeq) {
        if (toast) toast.hidden = false;
        if (pName) pName.textContent = act.name;
        if (pText) pText.textContent = act.label;
        if (btn) {
          btn.hidden = false;
          btn.textContent = `✦ ${act.name}`;
        }
      } else {
        if (toast) toast.hidden = true;
        if (btn) btn.hidden = true;
      }
    }

    triggerNearbyAction() {
      if (!this.active || this.guardianState.playingSeq || !this.nearbyAction) return;
      const a = this.nearbyAction;
      if (a.type === 'gate_wheel') {
        this.activateGateWheel(a.index);
      } else if (a.type === 'guardian_hand') {
        this.activateGuardianSeal();
      } else if (a.type === 'library_tablet') {
        this.inspectLibraryTablet(a.tablet);
      } else if (a.type === 'coral_seal') {
        this.activateCoralFormation(a.coral);
      } else if (a.type === 'treasure_key') {
        this.collectTreasureKey();
      } else if (a.type === 'treasure_chest') {
        this.unlockTreasureChest();
      } else if (a.type === 'bell_tower') {
        this.ringBellTower();
      } else if (a.type === 'symbol_puzzle') {
        this.openSymbolPuzzlePanel();
      } else if (a.type === 'board_train') {
        this.engine.exitStationOne();
      }
    }

    startInteractAnim(type, duration = 0.85) {
      this.interactAnim = { type, timer: 0, duration };
    }

    // --- A. Gate Wheels ---
    activateGateWheel(idx) {
      if (this.gateState.wheels[idx]) return;
      this.gateState.wheels[idx] = true;
      this.startInteractAnim('wheel_turn', 0.9);
      this.playStoneTurnSound(160 + idx * 35);

      if (this.gateState.wheels[0] && this.gateState.wheels[1]) {
        this.gateState.opening = true;
        this.progress.gate = true;
        this.playDeepRumble();
        this.showFeedback('Ancient Gate gears engaged — massive stone doors parting!');
      } else {
        this.showFeedback('Wheel locked into place — turn the opposite mechanical wheel!');
      }
      this.updateExplorerHUD();
    }

    // --- B. Guardian Statue Handprint Seal ---
    activateGuardianSeal() {
      if (this.guardianState.activated) return;
      this.guardianState.activated = true;
      this.guardianState.playingSeq = true;
      this.guardianState.seqTimer = 0;
      this.startInteractAnim('hand_seal', 1.2);
      if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = true;
      if (this.guardianState.palmMat) this.guardianState.palmMat.emissiveIntensity = 1.4;
      this.playHarmonicChord([220, 329.6, 440, 659.2]);
      this.showFeedback('The Guardian awakens an ancient cosmic memory...');
    }

    // --- C. Lost Library Tablets + Procedural Architectural Mural ---
    inspectLibraryTablet(tab) {
      this.startInteractAnim('inspect', 0.75);
      this.libraryState.tabletsRead[tab.id] = true;
      tab.mat.emissiveIntensity = 1.05;
      this.playStoneTurnSound(340 + tab.id * 50);

      const allRead = this.libraryState.tabletsRead.every(Boolean);
      if (allRead && !this.progress.library) {
        this.libraryState.clueUnlocked = true;
        this.progress.library = true;
        this.showFeedback('All 3 Tablets studied! Alignment Clue revealed: ☽ Moon · ☀ Solar Eye · 〰 Tidal Wave');
      }
      this.renderMuralCard(tab);
      this.updateExplorerHUD();
    }

    renderMuralCard(tab) {
      const card = document.getElementById('libraryMuralCard');
      const tag = document.getElementById('muralTag');
      const title = document.getElementById('muralTitle');
      const cap = document.getElementById('muralCaption');
      const cvs = document.getElementById('muralCanvas');
      if (!card || !cvs) return;

      tag.textContent = `Ancient Tablet ${tab.id + 1} of 3`;
      title.textContent = tab.title;
      cap.textContent = tab.sub;
      card.hidden = false;

      const ctx = cvs.getContext('2d');
      const w = cvs.width, h = cvs.height;
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0a192f'); g.addColorStop(1, '#102a43');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // Engraved gold fresco illustration per tablet
      ctx.strokeStyle = '#fbbf24'; ctx.fillStyle = 'rgba(251, 191, 36, 0.22)'; ctx.lineWidth = 2;
      if (tab.id === 0) {
        // Mural 1: Spiral Galaxy -> Starlight Train -> Descending Ocean Wave
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 3.5; a += 0.2) {
          const r = 4 + a * 3.5;
          const x = 85 + Math.cos(a) * r, y = 66 + Math.sin(a) * r * 0.65;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(140, 72); ctx.quadraticCurveTo(235, 34, 330, 96); ctx.stroke();
        ctx.fillRect(212, 46, 48, 16);
      } else if (tab.id === 1) {
        // Mural 2: Sunken Classical Sanctuary, Columns & Guardian Silhouette
        for (let c = 0; c < 5; c++) {
          ctx.fillRect(68 + c * 56, 46, 12, 74);
        }
        ctx.beginPath(); ctx.moveTo(54, 46); ctx.lineTo(190, 18); ctx.lineTo(326, 46); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(190, 82, 20, 0, Math.PI * 2); ctx.stroke();
      } else {
        // Mural 3: Explicit Visual Symbol Clue -> 1. Moon, 2. Solar Eye, 3. Tidal Wave
        const labels = ['I. ☽', 'II. ☀', 'III. 〰'];
        ctx.font = '600 22px serif'; ctx.textAlign = 'center';
        for (let k = 0; k < 3; k++) {
          const cx = 86 + k * 104;
          ctx.beginPath(); ctx.arc(cx, 68, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.fillText(labels[k], cx, 76);
          ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
        }
      }
    }

    // --- D. Coral Garden Seals -> Open Hidden Passage ---
    activateCoralFormation(c) {
      if (this.coralState.coralsActivated[c.id]) return;
      this.coralState.coralsActivated[c.id] = true;
      c.activated = true;
      c.mat.emissiveIntensity = 0.85;
      this.startInteractAnim('inspect', 0.8);
      this.coralState.fishAttractTarget = new THREE.Vector3(c.wx, 1.5, c.wz);
      this.coralState.fishAttractTimer = 6.0;
      this.playHarmonicChord([392, 493.9, 587.3]);

      const count = this.coralState.coralsActivated.filter(Boolean).length;
      if (count >= 3) {
        this.coralState.passageOpened = true;
        this.progress.coral = true;
        if (this.coralState.passageCollider) this.coralState.passageCollider.active = false;
        this.showFeedback('The Coral Garden sings — kelp parts to reveal a Hidden Passage east!');
      } else {
        this.showFeedback(`${c.name} awakened (${count}/3) — nearby reef fish gather!`);
      }
      this.updateExplorerHUD();
    }

    // --- E. Forgotten Treasure Key & Chest ---
    collectTreasureKey() {
      if (this.treasureState.hasKey) return;
      this.treasureState.hasKey = true;
      this.startInteractAnim('pickup', 0.85);
      if (this.treasureState.keyMesh) this.treasureState.keyMesh.visible = false;
      this.playHarmonicChord([523.25, 659.25, 783.99]);
      this.showFeedback('Picked up the Ornate Brass Key — unlock the sunken treasure chest!');
      this.updateExplorerHUD();
    }

    unlockTreasureChest() {
      if (this.treasureState.unlocked) return;
      if (!this.treasureState.hasKey) {
        this.showFeedback('Chest is locked tightly — search the nearby ruined urns for a key!');
        return;
      }
      this.treasureState.unlocked = true;
      this.progress.treasure = true;
      this.startInteractAnim('pickup', 0.9);
      if (this.treasureState.padlockMesh) this.treasureState.padlockMesh.visible = false;
      if (this.treasureState.artefactGroup) this.treasureState.artefactGroup.visible = true;
      this.playHarmonicChord([261.6, 392.0, 523.2, 784.0]);
      this.showFeedback('Ancient Chest unlocked — the Golden Chronometer Artefact rises!');
      this.updateExplorerHUD();
    }

    // --- F. Sunken Bell Tower ---
    ringBellTower() {
      this.startInteractAnim('pull_bell', 0.95);
      this.bellState.amplitude = 0.44;
      this.bellState.swingTimer = 0;
      this.bellState.pulseTimer = 0.001;
      this.bellState.fishScatterTimer = 4.0;
      this.playUnderwaterBellSound();

      if (!this.bellState.rung) {
        this.bellState.rung = true;
        this.progress.bell = true;
        for (const lm of this.bellState.towerLanterns) lm.emissiveIntensity = 1.25;
        for (const bm of this.avenueBraziers) {
          bm.emissive.setHex(0xf59e0b);
          bm.emissiveIntensity = 1.2;
        }
        this.showFeedback('Deep bell toll echoes across the sea — city avenue braziers ignite!');
      } else {
        this.showFeedback('The great bronze bell resonates through the ocean sanctuary.');
      }
      this.updateExplorerHUD();
    }

    // --- G. Central Symbol Puzzle ---
    openSymbolPuzzlePanel() {
      if (this.puzzleState.solved) return;
      const p = document.getElementById('symbolPuzzlePanel');
      if (p) p.hidden = false;
      this.puzzleState.panelOpen = true;
      this.syncPuzzleUI();
    }

    rotatePuzzleDial(idx) {
      if (this.puzzleState.solved || idx < 0 || idx > 2) return;
      this.puzzleState.dialIndices[idx] = (this.puzzleState.dialIndices[idx] + 1) % SYMBOLS.length;
      this.playStoneTurnSound(190 + idx * 30);
      this.syncPuzzleUI();

      // Check win condition: [Moon (0), Solar Eye (1), Tidal Wave (2)]
      const match = this.puzzleState.dialIndices.every((v, i) => v === PUZZLE_TARGET[i]);
      if (match) {
        this.puzzleState.solved = true;
        this.progress.puzzle = true;
        this.puzzleState.panelOpen = false;
        const p = document.getElementById('symbolPuzzlePanel');
        if (p) p.hidden = true;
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

    updateExplorerHUD() {
      const doneCount = Object.values(this.progress).filter(Boolean).length;
      const countEl = document.getElementById('sealCountText');
      if (countEl) countEl.textContent = `${doneCount} / 7`;

      document.querySelectorAll('#cityMilestoneDots .seal-dot').forEach((d) => {
        const k = d.getAttribute('data-task');
        d.classList.toggle('awakened', !!this.progress[k]);
      });

      const strip = document.getElementById('exploreRelicStrip');
      const cKey = document.getElementById('chipKey');
      const cClue = document.getElementById('chipClue');
      if (cKey) cKey.hidden = !this.treasureState.hasKey;
      if (cClue) cClue.hidden = !this.libraryState.clueUnlocked;
      if (strip) strip.hidden = !(this.treasureState.hasKey || this.libraryState.clueUnlocked);

      const obj = document.getElementById('exploreObjective');
      if (obj) {
        if (!this.progress.gate) {
          obj.textContent = 'Rotate both mechanical wheels to unseal the Ancient Gate';
        } else if (this.progress.puzzle) {
          obj.textContent = 'City Awakened! Explore freely or return to Coach 0 to continue';
        } else {
          obj.textContent = `Explore the Sanctuary (${doneCount}/7 milestones) & align the Central Mechanism`;
        }
      }
    }

    // ------------------------------------------------------------------------
    // 17. PER-FRAME WORLD, CHARACTER ANIMATION & CAMERA DIRECTOR
    // ------------------------------------------------------------------------
    updateAmbient(delta, elapsed) {
      if (this.rayMat) this.rayMat.uniforms.uTime.value = elapsed;

      if (this.feedbackTimer > 0) {
        this.feedbackTimer -= delta;
        if (this.feedbackTimer <= 0) {
          const el = document.getElementById('exploreFeedbackPill');
          if (el) el.hidden = true;
        }
      }

      // Gate Door Opening & Wheel Rotation Animation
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
        if (this.gateState.openT >= 1.0 && this.gateState.collider) {
          this.gateState.collider.active = false;
        }
      }

      // Guardian Awakening Eye Ramp & Visual Memory Hologram
      if (this.guardianState.activated) {
        const targetEye = 1.6;
        for (const em of this.guardianState.eyes) {
          em.emissiveIntensity += (targetEye - em.emissiveIntensity) * Math.min(1, delta * 1.5);
        }
        if (this.guardianState.eyeLight) {
          this.guardianState.eyeLight.intensity += (2.1 - this.guardianState.eyeLight.intensity) * Math.min(1, delta * 1.5);
        }
        if (this.guardianState.holoGroup) {
          this.guardianState.holoGroup.rotation.y += delta * 0.9;
          this.guardianState.holoGroup.children[0].rotation.x += delta * 1.2;
          this.guardianState.holoGroup.children[1].rotation.z -= delta * 1.0;
        }
        if (this.guardianState.playingSeq) {
          this.guardianState.seqTimer += delta;
          if (this.guardianState.seqTimer >= 3.8) {
            this.guardianState.playingSeq = false;
            this.progress.guardian = true;
            this.showFeedback('Guardian Memory Awakened — Crest of the Watch granted!');
            this.updateExplorerHUD();
          }
        }
      }

      // Coral Hidden Passage Parting
      if (this.coralState.passageOpened && this.coralState.passageOpenT < 1.0) {
        this.coralState.passageOpenT = Math.min(1.0, this.coralState.passageOpenT + delta * 0.65);
      }
      for (const kb of this.coralState.kelpCurtain) {
        const s = this.coralState.passageOpenT;
        kb.position.z = kb.userData.baseZ + kb.userData.side * s * 3.2;
        kb.rotation.x = kb.userData.side * s * 0.5 + Math.sin(elapsed * 1.4 + kb.userData.phase) * 0.08;
      }

      // Coral Reef Fish Attraction & Bell Fish Scatter Timers
      if (this.coralState.fishAttractTimer > 0) this.coralState.fishAttractTimer -= delta;
      if (this.bellState.fishScatterTimer > 0) this.bellState.fishScatterTimer -= delta;

      // Treasure Chest Hinged Lid & Floating Artefact
      if (this.treasureState.unlocked) {
        if (this.treasureState.chestOpenT < 1.0) {
          this.treasureState.chestOpenT = Math.min(1.0, this.treasureState.chestOpenT + delta * 1.15);
          const s = this.treasureState.chestOpenT * this.treasureState.chestOpenT * (3 - 2 * this.treasureState.chestOpenT);
          this.treasureState.lidPivot.rotation.x = -s * 1.65;
          this.treasureState.chestLight.intensity = s * 1.8;
        }
        if (this.treasureState.artefactGroup) {
          this.treasureState.artefactGroup.position.y = 0.55 + this.treasureState.chestOpenT * 0.72 + Math.sin(elapsed * 2.0) * 0.06;
          this.treasureState.artefactGroup.rotation.y += delta * 0.9;
        }
      } else if (this.treasureState.keyMesh && this.treasureState.keyMesh.visible) {
        this.treasureState.keyMesh.rotation.y += delta * 1.1;
      }

      // Sunken Bell Pendulum Physics & Expanding Pressure Wave
      if (this.bellState.amplitude > 0.002 && this.bellState.bellPivot) {
        this.bellState.swingTimer += delta;
        this.bellState.amplitude *= Math.exp(-delta * 0.42);
        this.bellState.bellPivot.rotation.z = Math.sin(this.bellState.swingTimer * 3.2) * this.bellState.amplitude;
      }
      if (this.bellState.pulseTimer > 0 && this.bellState.pulseRing) {
        this.bellState.pulseTimer += delta;
        const pt = this.bellState.pulseTimer / 2.2;
        if (pt >= 1.0) {
          this.bellState.pulseTimer = 0;
          this.bellState.pulseRing.material.opacity = 0;
        } else {
          this.bellState.pulseRing.scale.setScalar(1 + pt * 14);
          this.bellState.pulseRing.material.opacity = (1 - pt) * 0.42;
        }
      }

      // Central Puzzle Drum Smooth Rotation & City Illumination Finale
      for (let i = 0; i < 3; i++) {
        // Center quadrant q face squarely toward -X pointer
        const target = -Math.PI * 0.5 - (this.puzzleState.dialIndices[i] + 0.5) * (Math.PI * 0.5);
        this.puzzleState.dialCurrentAngles[i] += (target - this.puzzleState.dialCurrentAngles[i]) * Math.min(1, delta * 9.0);
        if (this.puzzleState.dialMeshes[i]) {
          this.puzzleState.dialMeshes[i].rotation.y = this.puzzleState.dialCurrentAngles[i];
        }
      }
      if (this.puzzleState.solved && this.puzzleState.cityIllumT < 1.0) {
        this.puzzleState.cityIllumT = Math.min(1.0, this.puzzleState.cityIllumT + delta * 0.5);
        const t = this.puzzleState.cityIllumT;
        for (const cm of this.conduitMats) {
          cm.color.setHex(0xd99b26);
          cm.emissive.setHex(0xb45309);
          cm.emissiveIntensity = 0.20 + t * 0.52;
        }
        for (const bm of this.avenueBraziers) {
          bm.emissive.setHex(0xfbbf24);
          bm.emissiveIntensity = Math.max(bm.emissiveIntensity, 0.25 + t * 0.95);
        }
        if (this.puzzleState.spireGroup) {
          this.puzzleState.spireGroup.position.y = 1.4 + t * 1.9;
          this.puzzleState.spireGroup.rotation.y += delta * 1.2;
        }
        if (this.puzzleState.spireOrb) {
          this.puzzleState.spireOrb.material.emissive.setHex(0xfbbf24);
          this.puzzleState.spireOrb.material.emissiveIntensity = 0.4 + t * 1.2;
        }
      }

      // Swaying Kelp, Schooling Fish & Drifting Jellyfish
      for (const kb of this.cityKelp) {
        kb.rotation.z = Math.sin(elapsed * 1.2 + kb.userData.phase) * 0.16;
      }
      for (const fish of this.cityFish) {
        const fd = fish.userData;
        let speedBoost = 1.0;
        let targetX = fd.cx + Math.cos(fd.ang) * fd.rx;
        let targetZ = fd.cz + Math.sin(fd.ang) * fd.rz;

        if (this.bellState.fishScatterTimer > 0) {
          speedBoost = 2.6;
        } else if (this.coralState.fishAttractTimer > 0 && this.coralState.fishAttractTarget) {
          targetX = THREE.MathUtils.lerp(targetX, this.coralState.fishAttractTarget.x + Math.cos(fd.ang * 2) * 3.5, 0.45);
          targetZ = THREE.MathUtils.lerp(targetZ, this.coralState.fishAttractTarget.z + Math.sin(fd.ang * 2) * 3.5, 0.45);
        }

        fd.ang += fd.spd * speedBoost * delta;
        const nx = targetX, nz = targetZ;
        const ny = fd.cy + Math.sin(elapsed * 1.2 + fd.phase) * 0.7;
        const dx = nx - fish.position.x, dz = nz - fish.position.z;
        fish.position.set(nx, ny, nz);
        if (dx * dx + dz * dz > 0.0001) fish.rotation.y = Math.atan2(dx, dz);
        fd.tailPivot.rotation.y = Math.sin(elapsed * 8.5 * speedBoost + fd.phase) * 0.45;
      }
      for (const jf of this.cityJellies) {
        const jd = jf.userData;
        const p = Math.max(0, Math.sin(elapsed * 1.4 + jd.phase));
        jf.scale.set(1 - p * 0.14, 1 + p * 0.2, 1 - p * 0.14);
        jf.position.y = jd.baseY + Math.sin(elapsed * 0.55 + jd.phase) * 1.4;
      }
    }

    snapExplorerCamera() {
      const fwdX = Math.cos(this.camYaw), fwdZ = Math.sin(this.camYaw);
      const ax = this.playerPos.x, ay = this.playerPos.y + 1.55, az = this.playerPos.z;
      const rawX = ax - fwdX * this.camDist;
      const rawY = this.playerPos.y + 2.0 + Math.sin(this.camPitch) * this.camDist * 0.72;
      const rawZ = az - fwdZ * this.camDist;
      const clamped = this.clampCameraAgainstWalls(ax, ay, az, rawX, rawY, rawZ);

      this.camCurrentWorld.set(clamped.x, clamped.y, clamped.z).applyMatrix4(this.cityMatrix);
      this.camLookWorld.set(ax + fwdX * 1.6, ay, az + fwdZ * 1.6).applyMatrix4(this.cityMatrix);
      this.camera.position.copy(this.camCurrentWorld);
      this.camera.lookAt(this.camLookWorld);
    }

    updatePlayerAndCamera(delta, elapsed) {
      if (!this.active) return;

      // Cinematic Guardian Memory Sequence framing
      if (this.guardianState.playingSeq) {
        this._vCamTarget.set(42.0, 4.4, -15.5).applyMatrix4(this.cityMatrix);
        this._vLookTarget.set(47.0, 5.8, -28.0).applyMatrix4(this.cityMatrix);
        const d = 1.0 - Math.exp(-3.4 * delta);
        this.camCurrentWorld.lerp(this._vCamTarget, d);
        this.camLookWorld.lerp(this._vLookTarget, d);
        this.camera.position.copy(this.camCurrentWorld);
        this.camera.lookAt(this.camLookWorld);
        this.evaluateNearbyInteraction();
        return;
      }

      // 1. Gather Movement Vector (Keyboard WASD/Arrows + Mobile Touch Joystick)
      let inFwd = 0, inStrafe = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) inFwd += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) inFwd -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) inStrafe += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) inStrafe -= 1;
      if (this.keys['KeyQ']) this.camYaw -= delta * 1.8;
      if (this.keys['KeyC']) this.camYaw += delta * 1.8;

      if (Math.abs(this.joyVec.x) > 0.08 || Math.abs(this.joyVec.y) > 0.08) {
        inStrafe += this.joyVec.x;
        inFwd -= this.joyVec.y;
      }

      const len = Math.hypot(inFwd, inStrafe);
      const isRun = !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
      const targetSpd = len > 0.08 ? (isRun ? 11.2 : 6.8) : 0.0;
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

      // 2. Smooth Articulated Limb Animation State Machine (Idle / Walk / Run / Interact)
      const p = this.playerParts;
      const moveRatio = Math.min(1.0, this.moveSpeedCurrent / 6.8);
      const runRatio = Math.max(0.0, (this.moveSpeedCurrent - 6.8) / 4.4);
      const swingAmp = 0.52 + runRatio * 0.34;
      const sWave = Math.sin(this.walkCycle);
      const cWave = Math.cos(this.walkCycle);

      // Subtle breathing idle when stationary
      const breath = Math.sin(elapsed * 2.1) * 0.025;
      p.spine.rotation.x = THREE.MathUtils.lerp(breath, 0.08 + runRatio * 0.14, moveRatio);
      p.pelvis.position.y = 0.88 + Math.abs(cWave) * 0.04 * moveRatio;
      p.headPivot.rotation.y = Math.sin(elapsed * 0.7) * 0.06 * (1 - moveRatio);

      // Leg & Knee bend
      p.leftLeg.hip.rotation.x   = sWave * swingAmp * moveRatio;
      p.rightLeg.hip.rotation.x  = -sWave * swingAmp * moveRatio;
      p.leftLeg.knee.rotation.x  = Math.max(0, -cWave) * (0.65 + runRatio * 0.4) * moveRatio;
      p.rightLeg.knee.rotation.x = Math.max(0, cWave) * (0.65 + runRatio * 0.4) * moveRatio;

      // Arm & Elbow swing (or contextual Interaction animation)
      if (this.interactAnim.type && this.interactAnim.timer < this.interactAnim.duration) {
        this.interactAnim.timer += delta;
        const it = Math.sin((this.interactAnim.timer / this.interactAnim.duration) * Math.PI);
        if (this.interactAnim.type === 'pickup') {
          p.spine.rotation.x = it * 0.55;
          p.rightArm.shoulder.rotation.x = -it * 1.15;
          p.rightArm.elbow.rotation.x = -it * 0.35;
        } else if (this.interactAnim.type === 'hand_seal' || this.interactAnim.type === 'inspect') {
          p.rightArm.shoulder.rotation.x = -it * 1.35;
          p.rightArm.elbow.rotation.x = -it * 0.30;
        } else if (this.interactAnim.type === 'wheel_turn') {
          p.leftArm.shoulder.rotation.x = -it * 1.2;
          p.rightArm.shoulder.rotation.x = -it * 1.2;
          p.spine.rotation.y = Math.sin(it * 4.0) * 0.22;
        } else if (this.interactAnim.type === 'pull_bell') {
          p.rightArm.shoulder.rotation.x = -it * 2.2;
          p.leftArm.shoulder.rotation.x = -it * 1.8;
        }
      } else {
        this.interactAnim.type = null;
        p.spine.rotation.y = 0;
        p.leftArm.shoulder.rotation.x  = -sWave * swingAmp * 0.72 * moveRatio;
        p.rightArm.shoulder.rotation.x = sWave * swingAmp * 0.72 * moveRatio;
        p.leftArm.elbow.rotation.x     = -0.18 - Math.max(0, sWave) * 0.35 * moveRatio;
        p.rightArm.elbow.rotation.x    = -0.18 - Math.max(0, -sWave) * 0.35 * moveRatio;
      }

      // 3. Wall-Safe Smooth Orbit Camera Follow
      const fwdX = Math.cos(this.camYaw), fwdZ = Math.sin(this.camYaw);
      const ax = this.playerPos.x, ay = this.playerPos.y + 1.55, az = this.playerPos.z;
      const rawX = ax - fwdX * this.camDist;
      const rawY = this.playerPos.y + 2.0 + Math.sin(this.camPitch) * this.camDist * 0.72;
      const rawZ = az - fwdZ * this.camDist;
      const safeCam = this.clampCameraAgainstWalls(ax, ay, az, rawX, rawY, rawZ);

      this._vCamTarget.set(safeCam.x, safeCam.y, safeCam.z).applyMatrix4(this.cityMatrix);
      this._vLookTarget.set(ax + fwdX * 1.6, ay, az + fwdZ * 1.6).applyMatrix4(this.cityMatrix);

      const damp = 1.0 - Math.exp(-9.0 * delta);
      this.camCurrentWorld.lerp(this._vCamTarget, damp);
      this.camLookWorld.lerp(this._vLookTarget, damp);
      this.camera.position.copy(this.camCurrentWorld);
      this.camera.lookAt(this.camLookWorld);

      this.evaluateNearbyInteraction();
    }

    // ------------------------------------------------------------------------
    // 18. WEB AUDIO SOUND DESIGN (Stone Clicks, Deep Bell Toll, Memory Chords)
    // ------------------------------------------------------------------------
    playStoneTurnSound(freq = 180) {
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.28);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + 0.32);
      } catch {}
    }

    playDeepRumble() {
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(72, now);
        osc.frequency.linearRampToValueAtTime(52, now + 1.8);
        g.gain.setValueAtTime(0.11, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
        osc.connect(g); g.connect(ctx.destination); osc.start(now); osc.stop(now + 2.05);
      } catch {}
    }

    playUnderwaterBellSound() {
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 920; lp.connect(ctx.destination);
        const partials = [[146.8, 0.14, 4.8], [293.6, 0.08, 3.6], [352.0, 0.05, 2.8], [440.0, 0.04, 2.2]];
        for (const [f, amp, dur] of partials) {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'sine'; osc.frequency.setValueAtTime(f, now);
          g.gain.setValueAtTime(amp, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(g); g.connect(lp); osc.start(now); osc.stop(now + dur + 0.05);
        }
      } catch {}
    }

    playHarmonicChord(freqs) {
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
