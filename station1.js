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
      this.qualityTier = engine.qualityTier || (this.isMobile ? 'balanced' : 'high');
      this.qualityProfile = engine.qualityProfile || { st1Lights: this.isMobile ? 'balanced' : 'full', st1TexSize: this.isMobile ? 256 : 512, st1CharSkinSize: this.isMobile ? 512 : 1024 };
      this.isLowPerf = this.qualityTier !== 'high' || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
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

      // Permanent Always-Visible Light Rig anchored at cityMatrix so scene light counts never trigger shader recompilations
      this.cityLightsGroup = new THREE.Group();
      this.cityLightsGroup.name = 'Station1_PersistentLights';
      this.cityLightsGroup.matrixAutoUpdate = false;
      this.cityLightsGroup.matrix.copy(this.cityMatrix);
      this.cityLightsGroup.visible = true;
      this.scene.add(this.cityLightsGroup);
      this.rimKeyLight = null;
      this.heroLight = null;
      this._oceanAmbBuffer = null;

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
      this.camDistTarget = 6.6;
      this.charInspect = { active: false, savedDist: 6.6, savedYaw: 0.0, savedPitch: 0.22 };
      this.camCurrentWorld = new THREE.Vector3();
      this.camLookWorld = new THREE.Vector3();
      this.playerRadius = 0.36;
      this.moveSpeedCurrent = 0;
      this.walkCycle = 0;
      this.interactAnim = { type: null, timer: 0, duration: 0.9 };

      this.keys = {};
      this.joyVec = { x: 0, y: 0 };
      this.isDraggingLook = false;
      this.lookPointerId = null;
      this.joyPointerId = null;
      this.lastLook = { x: 0, y: 0 };
      this._activePointers = new Map();
      this._pinchPrevDist = 0;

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
        collider: null,
        masterWheelGroup: null,
        masterWheelMesh: null,
        masterWheelMat: null,
        masterWheelCollider: null,
        masterWheelAngle: 0,
        portalLightGroup: null,
        portalBeams: [],
        portalGlowMat: null,
        fireworks: null,
        mermaids: [],
        plinths: [],
        seqActive: false,
        seqT: 0,
        cinematicTimer: 0,
        statuesSettled: false,
        morphT: 0,
        stageMsgSent: 0
      };

      // Location 2: The Awakening Guardian (Multi-part Sculpted Colossus + 6 Pillars + Light Man Ritual)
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
        beamGroup: null,
        beamMat: null,
        lightManGroup: null,
        lightManParts: null,
        lightManMat: null,
        lightManSparkleMat: null,
        handSparkMesh: null,
        glitterNodes: [],
        glitterLineSegments: null,
        glitterLineMat: null,
        glitterLineCount: 0,
        seqPhase: 'idle',
        seqTimer: 0,
        blessingUnlocked: false,
        playingSeq: false,
        awakened: false
      };

      // Location 3: The Memory Explorer (Multi-Level Library + 6 Hinged 3D Openable Tomes + 6 Interactive Library Wonders)
      this.libraryState = {
        tomesRead: [false, false, false, false, false, false],
        crystalsRaised: [false, false, false, false, false, false],
        tomeNodes: [],
        activeTomeIdx: -1,
        clueUnlocked: false,
        libGroup: null,
        libLight: null,
        focusMode: null,
        focusWindowIdx: 0,
        dragProp: null,
        globe: {
          wx: 86 - 5.2, wy: -0.72, wz: -30 + 5.4,
          root: null, pivot: null, meridian: null, outerRing: null, sphereMat: null, ringMat: null,
          vnMarker: null, vnMat: null, inMarker: null, inMat: null,
          guideDots: [], arcDots: [], estelleCrest: null, estelleMat: null,
          vnSelected: false, connectProg: 0, connected: false,
          origYaw: -2.42, origTilt: 0.12,
          spinAnim: { active: false, t: 0, dur: 4.4, startYaw: -2.42, startTilt: 0.12, targetYaw: -2.42 + Math.PI * 2 },
          yaw: -2.42, tilt: 0.12, velYaw: 0, velTilt: 0, starPulse: 0, spunTotal: 0, lastTickPhase: 0, unlocked: false
        },
        chandelier: {
          wx: 86, wy: -0.72, wz: -30 - 1.2,
          root: null, light: null, crystals: [], activated: [false, false, false, false, false, false, false],
          melodyPlaying: false, melodyStep: 0, melodyTimer: 0, melodyDone: false, swayPhase: 0
        },
        floorPuzzle: {
          wx: 86, wy: -0.72, wz: -30 - 1.6,
          tiles: [], rings: [], spokes: [], centerMat: null, floorWashMat: null,
          sequences: [[0, 3], [1, 4, 2], [5, 0, 2, 4]],
          round: 0, step: 0, phase: 'idle',
          showIdx: 0, showTimer: 0, completed: false, completeGlow: 0,
          finaleActive: false, finaleTimer: 0, msgShown: false, msgLinesRevealed: 0, msgDone: false,
          fireworks: null, fireworkLight: null, fwBurstIdx: 0
        },
        orrery: {
          wx: 86 + 5.2, wy: -0.72, wz: -30 + 5.4,
          root: null, crankGroup: null, driveGear: null, bevelGear: null, planets: [], ringMats: [], sunMat: null,
          ringAngles: [1.08, 3.32, 5.05], activeRing: 0, alignedMask: [false, false, false],
          alignedComplete: false, alignGuideMat: null, constellationGroup: null, constellationMat: null,
          phase: 0.6, angularVel: 0, drivenTotal: 0, lastTickPhase: 0, unlocked: false
        },
        windows: {
          nodes: [], sceneIdx: 0, prevIdx: 0, blend: 1.0, unlocked: false, seenMask: [true, false, false, false]
        },
        mirror: {
          wx: 86 - 5.2, wy: -0.72, wz: -30 - 5.75,
          glassMat: null, alcoveLight: null, frameMat: null, reveal: 0, nearActive: false, modalShown: false, unlocked: false
        }
      };
      this.interactiveClickables = [];

      // Location 4: Complete Coral Reef Experience – The Living Ocean Symphony (6 Ordered Stages + Fish Heart Finale)
      this.coralState = {
        stage: 0, // 0: Living Coral ready -> 1: Turtle ready -> 2: Pearl Oyster ready -> 3: Fish School ready -> 4: Jellyfish ready -> 5: Ocean's Embrace Heart ready -> 6: Complete
        coralsActivated: [false, false, false, false, false], // Legacy progress flags kept synced for HUD/Journal compatibility
        coralGroups: [],
        kelpCurtain: [],
        bridgeDeck: null,
        bridgeSlideT: 0,
        passageCollider: null,
        passageOpenT: 0,
        passageOpened: false,
        gardenBloomT: 0,
        gardenLight: null,
        finaleLight: null,
        fishAttractTarget: null,
        fishAttractTimer: 0,
        // Stage 1: Living Coral Cluster + 10 emerging reef fish
        heroCoral: {
          wx: 47 - 3.6, wy: -1.20 + 0.68, wz: 28 - 4.2,
          group: null, branches: [], polyps: [], mats: [], bloomT: 0, activated: false
        },
        // Stage 2: Realistic Sea Turtle Guide
        turtle: {
          wx: 47 - 9.8, wy: -1.20 + 2.3, wz: 28 - 1.2,
          group: null, flippers: [], rearFlippers: [], head: null, shadow: null,
          phase: 'hidden', // 'hidden' | 'approaching' | 'waiting' | 'guiding' | 'circling_oyster'
          interactReady: false, guided: false, animT: 0,
          pos: new THREE.Vector3(47 - 9.8, 1.1, 28 - 1.2), yaw: 0.4
        },
        // Stage 3: Pearl of Wishes Giant Fluted Oyster
        oyster: {
          wx: 47 + 4.4, wy: -1.20 + 0.34, wz: 28 - 3.8,
          group: null, lidPivot: null, pearlMat: null, nacreLight: null,
          openT: 0, opened: false
        },
        // Stage 4 + 1 + Companion Pool: Realistic Multi-Species Reef Fish
        reefFish: [],
        schoolAnchor: { wx: 47 - 4.8, wy: -1.20 + 1.4, wz: 28 + 5.2, started: false, timer: 0 },
        // Stage 5: Synchronized Bioluminescent Jellyfish
        jellyfishNodes: [],
        jellyfishTriggered: false,
        jellyfishSyncT: 0,
        // Stage 6: The Ocean's Embrace — Manta Rays + Symmetrical Love Heart Fish Formation + Pull-Back Camera
        mantaRays: [],
        heartLUT: null,
        finaleActive: false,
        finaleTimer: 0,
        finalePhase: 0,
        finaleCameraActive: false,
        bannerShown: false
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

      // Central Sanctuary Convergence Hub (6 Interactive Pillars -> Glowing Rings & Personal Note)
      this.hubState = {
        activated: [false, false, false, false, false, false],
        pillarActivT: [0, 0, 0, 0, 0, 0],
        pillarOrbs: [],
        streamMats: [],
        astrolabeGroup: null,
        r1Mat: null,
        r2Mat: null,
        spireOrb: null,
        auraMesh: null,
        floatingNoteMesh: null,
        orbitSymbolsGroup: null,
        seqActive: false,
        seqT: 0,
        noteRevealed: false,
        glowIntensity: 0,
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
      this.hoistPersistentLights();
      this.bindControls();
    }

    hoistPersistentLights() {
      if (!this.cityGroup || !this.cityLightsGroup) return;
      this.cityGroup.updateMatrixWorld(true);
      const lights = [];
      this.cityGroup.traverse((obj) => {
        if (obj && obj.isLight) lights.push(obj);
      });
      const wp = new THREE.Vector3();
      const lightBudget = (this.qualityProfile && this.qualityProfile.st1Lights) || (this.isLowPerf ? 'balanced' : 'full');
      const keepInBalanced = new Set([
        this.libraryState && this.libraryState.libLight,
        this.coralState && this.coralState.gardenLight,
        this.bellState && this.bellState.bellLight
      ].filter(Boolean));
      // Keep strict PointLight count low on mobile to eliminate 13-light per-fragment thermal overload without recompiling shaders!
      let fallbackPrimaryLight = null;
      for (const lt of lights) {
        if (lt.isDirectionalLight) {
          this.rimKeyLight = lt;
          lt.userData.baseIntensity = lightBudget === 'full' ? lt.intensity : Math.max(0.46, lt.intensity * 1.35);
          lt.intensity = (this.engine.aquariumGroup && this.engine.aquariumGroup.visible) ? lt.userData.baseIntensity : 0;
          this.cityLightsGroup.add(lt);
        } else if (lt.parent === this.playerGroup) {
          this.heroLight = lt;
          lt.userData.baseIntensity = lightBudget === 'full' ? lt.intensity : 0.22;
          lt.intensity = this.active ? lt.userData.baseIntensity : 0;
          lt.position.set(this.playerPos.x + 0.55, this.playerPos.y + 1.98, this.playerPos.z + 1.05);
          this.cityLightsGroup.add(lt);
        } else {
          lt.getWorldPosition(wp);
          wp.applyMatrix4(this.cityMatrixInv);
          lt.position.copy(wp);
          if (this.libraryState && this.libraryState.floorPuzzle && this.libraryState.floorPuzzle.fireworkLight === lt) {
            lt.userData.libBase = new THREE.Vector3(86, -1.20, -30);
          }
          if (lightBudget === 'full') {
            this.cityLightsGroup.add(lt);
          } else if (lightBudget === 'balanced' && (keepInBalanced.has(lt) || (!fallbackPrimaryLight && (fallbackPrimaryLight = lt)))) {
            this.cityLightsGroup.add(lt);
          } else if (lightBudget === 'performance') {
            if (!fallbackPrimaryLight && lt === (this.libraryState && this.libraryState.libLight)) {
              fallbackPrimaryLight = lt;
              lt.userData.dynamicZone = true;
              this.cityLightsGroup.add(lt);
            } else {
              if (lt.parent) lt.parent.remove(lt);
            }
          } else {
            if (lt.parent) lt.parent.remove(lt);
          }
        }
      }
      this._dynamicZoneLight = (lightBudget === 'performance') ? fallbackPrimaryLight : null;
    }

    applyQualityTier(tier) {
      this.qualityTier = tier;
      this.isLowPerf = tier !== 'high';
      if (this.marineDust) {
        this.marineDust.visible = tier !== 'performance';
      }
    }

    setRimLightActive(active) {
      if (this.rimKeyLight) {
        const base = this.rimKeyLight.userData.baseIntensity !== undefined ? this.rimKeyLight.userData.baseIntensity : 0.34;
        this.rimKeyLight.intensity = active ? base : 0;
      }
    }

    trackGeom(g) { this.disposables.geoms.push(g); return g; }
    trackMat(m) { this.disposables.mats.push(m); return m; }
    trackTex(t) { this.disposables.texs.push(t); return t; }

    addBoxCollider(minX, maxX, minZ, maxZ, active = true, blockCam = false, minY = -99, maxY = 99) {
      const c = { type: 'box', minX, maxX, minZ, maxZ, active, minY, maxY };
      this.colliders.push(c);
      if (blockCam) this.camBlockers.push(c);
      return c;
    }

    addCircleCollider(x, z, r, active = true, minY = -99, maxY = 99) {
      const c = { type: 'circle', x, z, r, active, minY, maxY };
      this.colliders.push(c);
      return c;
    }

    // ------------------------------------------------------------------------
    // 1. PROCEDURAL PBR & CARVED RELIEF TEXTURES
    // ------------------------------------------------------------------------
    createProceduralTextures() {
      const sz = (this.qualityProfile && this.qualityProfile.st1TexSize) || (this.isLowPerf ? 256 : 512);
      const texScale = sz / 512;

      // Limestone Ashlar + Bump
      const colC = document.createElement('canvas'), bmpC = document.createElement('canvas');
      colC.width = bmpC.width = sz; colC.height = bmpC.height = sz;
      const cCtx = colC.getContext('2d'), bCtx = bmpC.getContext('2d');
      cCtx.save(); bCtx.save();
      cCtx.scale(texScale, texScale); bCtx.scale(texScale, texScale);
      cCtx.fillStyle = '#334656'; cCtx.fillRect(0, 0, 512, 512);
      bCtx.fillStyle = '#808080'; bCtx.fillRect(0, 0, 512, 512);
      const rows = 8, rowH = 512 / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rowH, off = (r % 2) * 64;
        for (let col = 0; col < 5; col++) {
          const x = col * 128 + off - 64, s = ((r * 19 + col * 37) % 22) - 11;
          cCtx.fillStyle = `rgb(${50 + s},${68 + s},${82 + s})`; cCtx.fillRect(x + 2, y + 2, 124, rowH - 4);
          const bv = 152 + s * 2; bCtx.fillStyle = `rgb(${bv},${bv},${bv})`; bCtx.fillRect(x + 3, y + 3, 122, rowH - 6);
        }
        cCtx.fillStyle = '#19232c'; cCtx.fillRect(0, y, 512, 3);
        bCtx.fillStyle = '#222222'; bCtx.fillRect(0, y, 512, 4);
      }
      for (let i = 0; i < (texScale < 1 ? 520 : 1100); i++) {
        const px = (i * 197) % 512, py = (i * 313) % 512, rad = 1 + (i % 5);
        cCtx.fillStyle = i % 6 === 0 ? 'rgba(22,68,62,0.28)' : 'rgba(18,28,36,0.22)';
        cCtx.beginPath(); cCtx.arc(px, py, rad * 1.4, 0, Math.PI * 2); cCtx.fill();
        bCtx.fillStyle = i % 2 === 0 ? 'rgba(38,38,38,0.25)' : 'rgba(210,210,210,0.14)';
        bCtx.fillRect(px, py, rad, rad);
      }
      cCtx.restore(); bCtx.restore();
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
      const pCtx = pC.getContext('2d');
      pCtx.save(); pCtx.scale(texScale, texScale);
      pCtx.fillStyle = '#1a2d3d'; pCtx.fillRect(0, 0, 512, 512);
      for (let ty = 0; ty < 8; ty++) {
        for (let tx = 0; tx < 8; tx++) {
          const jit = ((tx * 31 + ty * 53) % 16) - 8;
          pCtx.fillStyle = `rgb(${24 + jit},${43 + jit},${59 + jit})`; pCtx.fillRect(tx * 64 + 2, ty * 64 + 2, 60, 60);
        }
      }
      for (let i = 0; i < (texScale < 1 ? 680 : 1500); i++) {
        pCtx.fillStyle = i % 5 === 0 ? 'rgba(24,66,72,0.20)' : 'rgba(72,102,122,0.10)';
        pCtx.fillRect((i * 151) % 512, (i * 271) % 512, 2 + (i % 4), 2 + (i % 3));
      }
      pCtx.strokeStyle = 'rgba(162,128,68,0.16)'; pCtx.lineWidth = 2;
      pCtx.beginPath(); pCtx.arc(256, 256, 180, 0, Math.PI * 2); pCtx.stroke();
      pCtx.restore();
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

      // Stepped Stone Bridge to Coral Garden + Solid Parapet Wall Colliders
      const bridgeDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(5.2, 0.36, 9.0)), mats.stone);
      bridgeDeck.position.set(47.0, -0.96, 13.5);
      const brL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 0.72, 9.0)), mats.stoneDark); brL.position.set(44.6, -0.45, 13.5);
      const brR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.45, 0.72, 9.0)), mats.stoneDark); brR.position.set(49.4, -0.45, 13.5);
      this.cityGroup.add(bridgeDeck, brL, brR);
      this.addBoxCollider(44.2, 44.95, 9.0, 18.0, true, true);
      this.addBoxCollider(49.05, 49.8, 9.0, 18.0, true, true);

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
        d.rotation.set(0, 0, 0);
        d.position.set(cx, -0.75, cz); d.scale.set(1, 1, 1); d.updateMatrix(); plInst.setMatrixAt(i, d.matrix);
        d.position.set(cx, -0.3 + (9.6 * broken) * 0.5, cz); d.scale.set(1, broken, 1); d.updateMatrix(); shaftInst.setMatrixAt(i, d.matrix);
        d.position.set(cx, -0.3 + 9.6 * broken + 0.4, cz); d.scale.set(1, broken >= 0.99 ? 1 : 0, 1); d.updateMatrix(); capInst.setMatrixAt(i, d.matrix);
        this.addCircleCollider(cx, cz, 1.25);
      }
      shaftInst.instanceMatrix.needsUpdate = plInst.instanceMatrix.needsUpdate = capInst.instanceMatrix.needsUpdate = true;
      this.cityGroup.add(plInst, shaftInst, capInst);

      // Grand Avenue Portico Stone Arches framing non-interactive promenades (InstancedMesh = only 3 draw calls!)
      const portSpecs = [
        [64, -18.5, 0], [64, -10.5, 0],
        [64,  10.5, 0], [64,  19.5, 0],
        [75.5, 0.0, Math.PI * 0.5], [90.5, 0.0, Math.PI * 0.5],
        [36.5, -6.3, Math.PI * 0.5 - 0.58]
      ];
      const portPierG = this.trackGeom(new THREE.BoxGeometry(0.95, 6.2, 0.95));
      const portArchG = this.trackGeom(new THREE.TorusGeometry(2.65, 0.36, 8, 20, Math.PI));
      const portKeyG = this.trackGeom(new THREE.OctahedronGeometry(0.42, 0));
      const portPierInst = new THREE.InstancedMesh(portPierG, mats.stone, portSpecs.length * 2);
      const portArchInst = new THREE.InstancedMesh(portArchG, mats.stoneDark, portSpecs.length);
      const portKeyInst = new THREE.InstancedMesh(portKeyG, mats.gold, portSpecs.length);
      for (let i = 0; i < portSpecs.length; i++) {
        const [ax, az, rotY] = portSpecs[i];
        const cos = Math.cos(rotY), sin = Math.sin(rotY), halfW = 2.65;
        d.rotation.set(0, rotY, 0); d.scale.set(1, 1, 1);
        d.position.set(ax - cos * halfW, 1.9, az + sin * halfW); d.updateMatrix();
        portPierInst.setMatrixAt(i * 2, d.matrix);
        this.addCircleCollider(d.position.x, d.position.z, 0.55);
        d.position.set(ax + cos * halfW, 1.9, az - sin * halfW); d.updateMatrix();
        portPierInst.setMatrixAt(i * 2 + 1, d.matrix);
        this.addCircleCollider(d.position.x, d.position.z, 0.55);
        d.position.set(ax, 4.95, az); d.updateMatrix();
        portArchInst.setMatrixAt(i, d.matrix);
        d.position.set(ax, 7.62, az); d.updateMatrix();
        portKeyInst.setMatrixAt(i, d.matrix);
      }
      portPierInst.instanceMatrix.needsUpdate = portArchInst.instanceMatrix.needsUpdate = portKeyInst.instanceMatrix.needsUpdate = true;
      this.cityGroup.add(portPierInst, portArchInst, portKeyInst);

      // Decorative Bronze Plaza Lantern Bollards & Carved Curbstones around central avenues (InstancedMesh)
      const bollardCoords = [
        [56.5, -7.2], [71.5, -7.2], [56.5, 7.2], [71.5, 7.2],
        [43.0, -11.5], [43.0, 6.8], [76.0, -3.4], [83.5, -3.4], [91.0, -3.4],
        [76.0, 3.4], [83.5, 3.4], [91.0, 3.4], [60.2, -16.0], [67.8, -16.0], [60.2, 16.0], [67.8, 16.0]
      ];
      const bolPostG = this.trackGeom(new THREE.CylinderGeometry(0.18, 0.28, 1.45, 8));
      const bolCapG = this.trackGeom(new THREE.SphereGeometry(0.20, 10, 8));
      const bolPostInst = new THREE.InstancedMesh(bolPostG, mats.bronze, bollardCoords.length);
      const bolOrbInst = new THREE.InstancedMesh(bolCapG, mats.amberGlow, bollardCoords.length);
      for (let i = 0; i < bollardCoords.length; i++) {
        const [bx, bz] = bollardCoords[i];
        d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
        d.position.set(bx, -0.46, bz); d.updateMatrix(); bolPostInst.setMatrixAt(i, d.matrix);
        d.position.set(bx, 0.34, bz); d.updateMatrix(); bolOrbInst.setMatrixAt(i, d.matrix);
        this.addCircleCollider(bx, bz, 0.38);
      }
      bolPostInst.instanceMatrix.needsUpdate = bolOrbInst.instanceMatrix.needsUpdate = true;
      this.cityGroup.add(bolPostInst, bolOrbInst);

      // Outer Sunken Temple Retaining Walls, Stepped Ruins & Distant Viaducts (InstancedMesh -> minimal draw calls!)
      const vPiers = [], vArches = [], rRocks = [];
      for (let i = 0; i < 12; i++) {
        const dx = 122 + (i % 3) * 16, dz = -86 + i * 16;
        vPiers.push([dx, 9.5, dz, 1.0]);
        if (i < 11 && i % 2 === 0) vArches.push([dx, 20.5, dz + 8.0, 0]);
      }
      for (const [rx, rz, ry] of [[52, -52, 0.3], [74, -54, -0.25], [96, -50, 0.5], [54, 52, -0.4], [78, 54, 0.2], [102, 50, -0.35]]) {
        vPiers.push([rx, 6.0, rz, 0.65]);
        vArches.push([rx + 4.0, 11.8, rz, ry]);
      }
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        const rx = 68 + Math.cos(ang) * (54 + (i % 3) * 7), rz = Math.sin(ang) * (46 + (i % 2) * 8);
        rRocks.push([rx, -1.65, rz, 1.1 + (i % 4) * 0.45, ang]);
      }
      const distPierG = this.trackGeom(new THREE.BoxGeometry(3.6, 26, 3.6));
      const distArchG = this.trackGeom(new THREE.BoxGeometry(3.2, 3.2, 18));
      const rockG = this.trackGeom(new THREE.DodecahedronGeometry(2.2, 0));
      const vPierInst = new THREE.InstancedMesh(distPierG, mats.stoneDark, vPiers.length);
      const vArchInst = new THREE.InstancedMesh(distArchG, mats.stoneDark, vArches.length);
      const rRockInst = new THREE.InstancedMesh(rockG, mats.sculptStone, rRocks.length);
      for (let i = 0; i < vPiers.length; i++) {
        d.position.set(vPiers[i][0], vPiers[i][1], vPiers[i][2]); d.rotation.set(0, 0, 0); d.scale.set(1, vPiers[i][3], 1); d.updateMatrix();
        vPierInst.setMatrixAt(i, d.matrix);
      }
      for (let i = 0; i < vArches.length; i++) {
        d.position.set(vArches[i][0], vArches[i][1], vArches[i][2]); d.rotation.set(0, vArches[i][3], 0); d.scale.set(1, 1, 1); d.updateMatrix();
        vArchInst.setMatrixAt(i, d.matrix);
      }
      for (let i = 0; i < rRocks.length; i++) {
        const [rx, ry, rz, sc, ang] = rRocks[i];
        d.position.set(rx, ry, rz); d.rotation.set(0.2, ang, 0.15); d.scale.set(sc * 1.4, sc * 0.65, sc); d.updateMatrix();
        rRockInst.setMatrixAt(i, d.matrix);
      }
      vPierInst.instanceMatrix.needsUpdate = vArchInst.instanceMatrix.needsUpdate = rRockInst.instanceMatrix.needsUpdate = true;
      this.cityGroup.add(vPierInst, vArchInst, rRockInst);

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
          this.addCircleCollider(bx, bz, 0.56);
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
        this.addCircleCollider(16.0, az, 0.56);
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

      const stepG = this.trackGeom(new THREE.BoxGeometry(0.92, 0.44, 9.6));
      for (let s = 0; s < 6; s++) {
        const topY = 0.75 - ((s + 0.5) / 6) * 1.95;
        const st = new THREE.Mesh(stepG, mats.stone); st.position.set(16.85 + s * 0.90, topY - 0.22, -12.6); this.cityGroup.add(st);
      }
      const strG = this.trackGeom(new THREE.BoxGeometry(5.8, 1.6, 0.7));
      const strN = new THREE.Mesh(strG, mats.stoneDark); strN.position.set(19.0, 0.25, -17.7); strN.rotation.z = -0.34;
      const strS = new THREE.Mesh(strG, mats.stoneDark); strS.position.set(19.0, 0.25, -7.5); strS.rotation.z = -0.34;
      this.cityGroup.add(strN, strS);
      this.addBoxCollider(16.1, 21.8, -18.15, -17.25, true, true);
      this.addBoxCollider(16.1, 21.8, -7.95, -7.05, true, true);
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
      this.addBoxCollider(26.0, 29.5, -40.5, -18.0, true, true);
      this.addBoxCollider(26.0, 29.5, -7.2, 40.5, true, true);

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

      // STAGE 1: Three Hydraulic Sluice Valves aligned in one straight, evenly spaced line (x = 22.0)
      const valveSpecs = [
        { wx: 22.0, wz: -16.8, title: 'Sluice Valve I · E · S', msg: '“Some names feel familiar before a single word is even spoken.”' },
        { wx: 22.0, wz: -12.6, title: 'Sluice Valve II · T · E · L', msg: '“You gently brighten every room and quiet channel you pass through.”' },
        { wx: 22.0, wz: -8.4,  title: 'Sluice Valve III · L · E', msg: '“Aqueduct pressure full — the Gate-Opener Wheel & twin capstans are unlatched!”' }
      ];
      const pedG = this.trackGeom(new THREE.CylinderGeometry(0.34, 0.44, 1.08, 8));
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
        this.addCircleCollider(vs.wx, vs.wz, 0.48);
        this.gateState.valveNodes.push({ id: i, ...vs, group: vGrp, mat: vm });
        this.gateState.channelMats.push(chMat);
      }

      // Central Door-Axis Gate-Opener Wheel (exact Gate centre z = -12.60, hand-aligned height; lowers flush once Gate opens)
      const mwGrp = new THREE.Group();
      mwGrp.position.set(25.56, -1.20, -12.60);
      const mwPed = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.28, 0.38, 1.10, 10)), mats.stoneDark);
      mwPed.position.y = 0.55;
      const mwMount = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.24, 0.22, 0.26)), mats.bronze);
      mwMount.position.y = 1.14;
      const mwWheel = new THREE.Group();
      mwWheel.position.set(-0.08, 1.22, 0);
      mwWheel.rotation.y = Math.PI * 0.5;
      const mwCoreMat = this.trackMat(mats.cyanDim.clone());
      mwWheel.add(
        new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.36, 0.048, 10, 28)), mats.bronze),
        new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 12)), mwCoreMat).rotateX(Math.PI * 0.5)
      );
      const mwSpokeG = this.trackGeom(new THREE.CylinderGeometry(0.028, 0.028, 0.70, 8));
      for (let s = 0; s < 4; s++) {
        const sp = new THREE.Mesh(mwSpokeG, mats.gold);
        sp.rotation.z = (s / 4) * Math.PI;
        mwWheel.add(sp);
      }
      mwGrp.add(mwPed, mwMount, mwWheel);
      this.cityGroup.add(mwGrp);
      this.gateState.masterWheelGroup = mwGrp;
      this.gateState.masterWheelMesh = mwWheel;
      this.gateState.masterWheelMat = mwCoreMat;
      this.gateState.masterWheelCollider = this.addCircleCollider(25.56, -12.60, 0.44);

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
        this.addCircleCollider(wx, wz, 0.66);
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

      // White-Golden Portal Radiance Curtains & Halo (zero runtime PointLights!)
      const glowTexC = document.createElement('canvas'); glowTexC.width = 64; glowTexC.height = 64;
      const gtx = glowTexC.getContext('2d');
      const rGrd = gtx.createRadialGradient(32, 32, 2, 32, 32, 30);
      rGrd.addColorStop(0.0, 'rgba(255, 253, 240, 1.0)');
      rGrd.addColorStop(0.35, 'rgba(254, 240, 138, 0.72)');
      rGrd.addColorStop(0.75, 'rgba(245, 196, 81, 0.22)');
      rGrd.addColorStop(1.0, 'rgba(245, 196, 81, 0.0)');
      gtx.fillStyle = rGrd; gtx.fillRect(0, 0, 64, 64);
      const portalTex = this.trackTex(new THREE.CanvasTexture(glowTexC));
      portalTex.encoding = THREE.sRGBEncoding;

      const pGrp = new THREE.Group();
      pGrp.position.set(27.5, 0.0, -12.6);
      pGrp.visible = false;
      const portalGlowMat = this.trackMat(new THREE.MeshBasicMaterial({
        map: portalTex, color: 0xfff8dc, transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const beam1 = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(7.2, 8.6)), portalGlowMat);
      beam1.position.set(0.2, 4.1, 0); beam1.rotation.y = Math.PI * 0.5;
      const beam2 = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(7.6, 8.6)), portalGlowMat);
      beam2.position.set(-0.3, 4.1, 0); beam2.rotation.y = Math.PI * 0.36;
      const beam3 = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(7.6, 8.6)), portalGlowMat);
      beam3.position.set(-0.3, 4.1, 0); beam3.rotation.y = Math.PI * 0.64;
      const floorHalo = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(6.2, 28)), portalGlowMat);
      floorHalo.rotation.x = -Math.PI * 0.5; floorHalo.position.set(-0.8, 0.05, 0);
      pGrp.add(beam1, beam2, beam3, floorHalo);
      this.cityGroup.add(pGrp);
      this.gateState.portalLightGroup = pGrp;
      this.gateState.portalBeams = [beam1, beam2, beam3, floorHalo];
      this.gateState.portalGlowMat = portalGlowMat;

      // Pooled Gate Celebration Fireworks (single additive Points draw call)
      const gFwCount = this.isLowPerf ? 200 : 340;
      const gFwPos = new Float32Array(gFwCount * 3);
      const gFwCol = new Float32Array(gFwCount * 3);
      const gFwVel = [];
      for (let i = 0; i < gFwCount; i++) {
        gFwPos[i * 3] = 0; gFwPos[i * 3 + 1] = -25; gFwPos[i * 3 + 2] = 0;
        gFwCol[i * 3] = 1; gFwCol[i * 3 + 1] = 0.94; gFwCol[i * 3 + 2] = 0.72;
        gFwVel.push({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1.0 });
      }
      const gFwGeo = this.trackGeom(new THREE.BufferGeometry());
      gFwGeo.setAttribute('position', new THREE.BufferAttribute(gFwPos, 3));
      gFwGeo.setAttribute('color', new THREE.BufferAttribute(gFwCol, 3));
      const gFwMat = this.trackMat(new THREE.PointsMaterial({
        size: 0.58, map: portalTex, vertexColors: true, transparent: true, opacity: 0.96,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const gFwPts = new THREE.Points(gFwGeo, gFwMat);
      gFwPts.visible = false; gFwPts.frustumCulled = false;
      this.cityGroup.add(gFwPts);
      this.gateState.fireworks = { pts: gFwPts, geo: gFwGeo, pos: gFwPos, col: gFwCol, vel: gFwVel, cursor: 0, nextBurstIdx: 0 };

      // Symmetrical Guardian Plinths in Front of Living Gate (clear of Capstans & Center Passage)
      const plinthSpecs = [
        { x: 26.2, z: -15.8 },
        { x: 26.2, z: -9.4 }
      ];
      for (let i = 0; i < plinthSpecs.length; i++) {
        const ps = plinthSpecs[i];
        const pl = new THREE.Group();
        pl.position.set(ps.x, 0.0, ps.z);
        const stepA = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.98, 1.08, 0.24, 8)), mats.stoneDark);
        stepA.position.y = 0.12;
        const shaft = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.76, 0.88, 0.42, 8)), mats.stone);
        shaft.position.y = 0.45;
        const cap = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.84, 0.78, 0.14, 8)), mats.sculptStone);
        cap.position.y = 0.73;
        const ringMat = this.trackMat(mats.bronze.clone());
        ringMat.emissive.setHex(0xf59e0b); ringMat.emissiveIntensity = 0.10;
        const ring = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.78, 0.045, 8, 24)), ringMat);
        ring.rotation.x = Math.PI * 0.5; ring.position.y = 0.67;
        const auraMat = this.trackMat(new THREE.MeshBasicMaterial({
          map: portalTex, color: 0xfef3c7, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
        }));
        const aura = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(1.45, 22)), auraMat);
        aura.rotation.x = -Math.PI * 0.5; aura.position.y = 0.04;
        pl.add(stepA, shaft, cap, ring, aura);
        this.cityGroup.add(pl);
        this.addCircleCollider(ps.x, ps.z, 0.72);
        this.gateState.plinths.push({ group: pl, ringMat, auraMat, x: ps.x, z: ps.z });
      }

      // Two Dignified Realistic 3D Mermaid Bodyguards (appear on welcome & transform permanently into plinth statues)
      for (let i = 0; i < 2; i++) {
        const mm = this.buildMermaidBodyguard(i, mats, portalTex);
        mm.group.visible = false;
        this.cityGroup.add(mm.group);
        this.gateState.mermaids.push(mm);
      }
    }

    buildMermaidBodyguard(idx, mats, glowTex) {
      const g = new THREE.Group();
      const sideSign = idx === 0 ? -1 : 1;
      const morphEntries = [];
      const regMorph = (mat, statueHex, sRough, sMetal, sEmissive = 0x1e293b, sEmInt = 0.08) => {
        morphEntries.push({
          mat,
          origMap: mat.map || null,
          livingCol: mat.color.clone(),
          livingEmissive: mat.emissive ? mat.emissive.clone() : new THREE.Color(0x000000),
          livingEmInt: mat.emissiveIntensity || 0,
          livingRough: mat.roughness !== undefined ? mat.roughness : 0.6,
          livingMetal: mat.metalness !== undefined ? mat.metalness : 0.05,
          statueCol: new THREE.Color(statueHex),
          statueEmissive: new THREE.Color(sEmissive),
          statueEmInt: sEmInt,
          statueRough: sRough,
          statueMetal: sMetal
        });
        return this.trackMat(mat);
      };

      // Luminous Pearl-Warm Complexion Face Texture reusing Estelle's sculpted anatomical UV projection
      const fC = document.createElement('canvas'); fC.width = 512; fC.height = 512;
      const fc = fC.getContext('2d');
      const uvPxM = (u, v) => [u * 512, (1.0 - v) * 512];
      fc.fillStyle = '#e6c0b0'; fc.fillRect(0, 0, 512, 512);
      const fGr = fc.createLinearGradient(0, 120, 0, 420);
      fGr.addColorStop(0, 'rgba(248, 222, 208, 0.26)');
      fGr.addColorStop(0.5, 'rgba(230, 192, 176, 0.0)');
      fGr.addColorStop(1, 'rgba(182, 132, 114, 0.24)');
      fc.fillStyle = fGr; fc.fillRect(0, 0, 512, 512);
      for (const sd of [-1, 1]) {
        const [bx, by] = uvPxM(0.5 + sd * 0.080, 0.452);
        const bl = fc.createRadialGradient(bx, by, 2, bx, by, 26);
        bl.addColorStop(0, 'rgba(198, 106, 108, 0.26)'); bl.addColorStop(1, 'rgba(198, 106, 108, 0.0)');
        fc.fillStyle = bl; fc.fillRect(bx - 28, by - 28, 56, 56);
        const [ex, ey] = uvPxM(0.5 + sd * 0.049, 0.525);
        const oSh = fc.createRadialGradient(ex, ey, 3, ex, ey, 17);
        oSh.addColorStop(0, 'rgba(104, 64, 54, 0.36)'); oSh.addColorStop(1, 'rgba(104, 64, 54, 0.0)');
        fc.fillStyle = oSh; fc.fillRect(ex - 18, ey - 18, 36, 36);
        for (let hi = 0; hi < 28; hi++) {
          const ft = hi / 27;
          const uS = 0.5 + sd * (0.023 + ft * 0.056);
          const vB = 0.578 + Math.sin(ft * Math.PI * 0.85) * 0.013 - ft * 0.003;
          const [hx0, hy0] = uvPxM(uS, vB - 0.004);
          const [hx1, hy1] = uvPxM(uS + sd * 0.006, vB + 0.007);
          fc.strokeStyle = 'rgba(22, 34, 48, 0.78)'; fc.lineWidth = 1.6;
          fc.beginPath(); fc.moveTo(hx0, hy0); fc.lineTo(hx1, hy1); fc.stroke();
        }
      }
      const [nmx, nmy] = uvPxM(0.50, 0.485);
      const nHi = fc.createLinearGradient(nmx, nmy - 14, nmx, nmy + 14);
      nHi.addColorStop(0, 'rgba(255, 228, 212, 0.0)');
      nHi.addColorStop(0.5, 'rgba(255, 228, 212, 0.22)');
      nHi.addColorStop(1, 'rgba(148, 88, 72, 0.22)');
      fc.fillStyle = nHi; fc.fillRect(nmx - 4, nmy - 14, 8, 28);
      const [mmx, mmy] = uvPxM(0.50, 0.365);
      fc.save(); fc.translate(mmx, mmy);
      fc.fillStyle = 'rgba(176, 72, 80, 0.92)';
      fc.beginPath();
      fc.moveTo(-16, 0.2); fc.quadraticCurveTo(-8, -5.2, -3, -4.0);
      fc.quadraticCurveTo(0, -2.5, 3, -4.0); fc.quadraticCurveTo(8, -5.2, 16, 0.2);
      fc.quadraticCurveTo(0, 7.6, -16, 0.2); fc.fill();
      fc.strokeStyle = 'rgba(104, 34, 42, 0.72)'; fc.lineWidth = 1.2;
      fc.beginPath(); fc.moveTo(-15, 0.2); fc.quadraticCurveTo(0, 1.8, 15, 0.2); fc.stroke();
      fc.restore();
      const mFaceTex = this.trackTex(new THREE.CanvasTexture(fC)); mFaceTex.encoding = THREE.sRGBEncoding;

      // Sapphire-Teal Realistic Eyeball Texture for Mermaid Guardians
      const mEyeC = document.createElement('canvas'); mEyeC.width = 256; mEyeC.height = 256;
      const mec = mEyeC.getContext('2d');
      mec.fillStyle = '#f2f0ec'; mec.fillRect(0, 0, 256, 256);
      const meI = mec.createRadialGradient(128, 128, 4, 128, 128, 28);
      meI.addColorStop(0, '#070b12'); meI.addColorStop(0.32, '#0a1420');
      meI.addColorStop(0.38, '#2dd4bf'); meI.addColorStop(0.78, '#0f5c7a'); meI.addColorStop(1, '#0b2236');
      mec.fillStyle = meI; mec.beginPath(); mec.arc(128, 128, 28, 0, Math.PI * 2); mec.fill();
      mec.fillStyle = 'rgba(255,255,255,0.95)';
      mec.beginPath(); mec.arc(120, 120, 4.2, 0, Math.PI * 2); mec.fill();
      const mEyeTex = this.trackTex(new THREE.CanvasTexture(mEyeC)); mEyeTex.encoding = THREE.sRGBEncoding;

      // Iridescent Sea-Scale Tail Texture
      const sC = document.createElement('canvas'); sC.width = 256; sC.height = 256;
      const sc = sC.getContext('2d');
      const sBg = sc.createLinearGradient(0, 0, 0, 256);
      sBg.addColorStop(0, '#0f5c63'); sBg.addColorStop(0.55, '#197b74'); sBg.addColorStop(1, '#26a69a');
      sc.fillStyle = sBg; sc.fillRect(0, 0, 256, 256);
      sc.strokeStyle = 'rgba(167, 243, 208, 0.42)'; sc.lineWidth = 1.6;
      for (let r = 0; r < 16; r++) {
        for (let c = 0; c < 14; c++) {
          const sx = c * 20 + (r % 2) * 10, sy = r * 16;
          sc.beginPath(); sc.arc(sx, sy, 9.5, 0.15, Math.PI - 0.15); sc.stroke();
        }
      }
      const scaleTex = this.trackTex(new THREE.CanvasTexture(sC)); scaleTex.encoding = THREE.sRGBEncoding;

      const skinFaceMat = regMorph(new THREE.MeshStandardMaterial({ map: mFaceTex, roughness: 0.52, metalness: 0.04, envMapIntensity: 0.15 }), 0x6c8496, 0.78, 0.08, 0x0f172a, 0.05);
      const mSkinLin = new THREE.Color('#e2baa8').convertSRGBToLinear();
      const skinBodyMat = regMorph(new THREE.MeshStandardMaterial({ color: mSkinLin, roughness: 0.54, metalness: 0.04, envMapIntensity: 0.14 }), 0x6a8294, 0.78, 0.08, 0x0f172a, 0.05);
      const hairColHex = idx === 0 ? 0x162b3b : 0x20273b;
      const hairMat = regMorph(new THREE.MeshStandardMaterial({ color: hairColHex, roughness: 0.36, metalness: 0.14, envMapIntensity: 0.28 }), 0x52697a, 0.80, 0.08, 0x0f172a, 0.04);
      const eyeMat = regMorph(new THREE.MeshStandardMaterial({ map: mEyeTex, roughness: 0.12, metalness: 0.05 }), 0x5d7486, 0.78, 0.08, 0x0f172a, 0.04);
      const lashMatM = regMorph(new THREE.MeshStandardMaterial({ color: 0x132030, roughness: 0.6 }), 0x4b5f70, 0.80, 0.08, 0x0f172a, 0.04);
      const armorMat = regMorph(new THREE.MeshStandardMaterial({ color: 0x185c5e, roughness: 0.32, metalness: 0.56, emissive: 0x0d3d42, emissiveIntensity: 0.14 }), 0x738a9c, 0.72, 0.22, 0x1e293b, 0.06);
      const goldMat = regMorph(new THREE.MeshStandardMaterial({ color: 0xe6bf5e, roughness: 0.28, metalness: 0.78, emissive: 0x7c5812, emissiveIntensity: 0.18 }), 0xa88240, 0.44, 0.68, 0x452c07, 0.12);
      const tailMat = regMorph(new THREE.MeshStandardMaterial({ map: scaleTex, bumpMap: scaleTex, bumpScale: 0.014, color: 0xffffff, roughness: 0.30, metalness: 0.28, emissive: 0x0e4d4f, emissiveIntensity: 0.18 }), 0x667f93, 0.76, 0.10, 0x0f172a, 0.05);
      const finMat = regMorph(new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.28, metalness: 0.18, emissive: 0x14b8a6, emissiveIntensity: 0.24, transparent: true, opacity: 0.86, side: THREE.DoubleSide }), 0x6c8496, 0.72, 0.12, 0x0f172a, 0.06);

      // Mermaid Scale Multiplier (~1.16x human scale so guardians stand regal on stone plinths!)
      const fig = new THREE.Group();
      fig.scale.setScalar(1.16);
      g.add(fig);

      // Hip / Waist Core
      const waistGrp = new THREE.Group();
      waistGrp.position.y = 0.88;
      fig.add(waistGrp);

      // Articulated Mermaid Tail (Waist -> Curved Muscular Mid-Tail -> Fanned Bilobate Caudal Flukes)
      const tailPivot = new THREE.Group();
      const uTailPts = [
        new THREE.Vector2(0.145, 0.04), new THREE.Vector2(0.168, -0.10),
        new THREE.Vector2(0.142, -0.28), new THREE.Vector2(0.105, -0.46)
      ];
      const uTail = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(uTailPts, 28)), tailMat);
      uTail.scale.set(1.06, 1, 0.82);

      // Sculpted Graceful Lateral Hip Fin Crests
      const hipFinSh = new THREE.Shape();
      hipFinSh.moveTo(0, 0.02); hipFinSh.bezierCurveTo(0.09, 0.01, 0.13, -0.09, 0.09, -0.24);
      hipFinSh.bezierCurveTo(0.05, -0.18, 0.01, -0.14, 0, -0.12);
      const hipFinGeo = this.trackGeom(new THREE.ExtrudeGeometry(hipFinSh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, curveSegments: 8 }));
      for (const sdF of [-1, 1]) {
        const hf = new THREE.Mesh(hipFinGeo, finMat);
        hf.position.set(sdF * 0.15, -0.02, 0); hf.scale.x = sdF; hf.rotation.y = sdF * -0.22;
        tailPivot.add(hf);
      }

      const beltG = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.145, 0.015, 8, 22)), goldMat);
      beltG.rotation.x = Math.PI * 0.5; beltG.scale.set(1.08, 0.84, 1); beltG.position.y = 0.03;
      const beltGem = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.024, 0)), finMat);
      beltGem.position.set(0, 0.03, 0.128);
      tailPivot.add(uTail, beltG, beltGem);

      const tailMid = new THREE.Group();
      tailMid.position.set(0, -0.46, 0);
      const lTailPts = [
        new THREE.Vector2(0.105, 0.00), new THREE.Vector2(0.074, -0.18),
        new THREE.Vector2(0.046, -0.34), new THREE.Vector2(0.028, -0.46)
      ];
      const lTail = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(lTailPts, 20)), tailMat);
      lTail.scale.set(0.92, 1, 0.82);
      tailMid.add(lTail);

      // Graceful Bilobate Caudal Tail Flukes
      const flukePivot = new THREE.Group();
      flukePivot.position.set(0, -0.46, 0);
      const fShape = new THREE.Shape();
      fShape.moveTo(0, 0);
      fShape.bezierCurveTo(0.08, -0.04, 0.26, -0.16, 0.24, -0.34);
      fShape.bezierCurveTo(0.16, -0.24, 0.06, -0.16, 0, -0.18);
      fShape.bezierCurveTo(-0.06, -0.16, -0.16, -0.24, -0.24, -0.34);
      fShape.bezierCurveTo(-0.26, -0.16, -0.08, -0.04, 0, 0);
      const flukeGeo = this.trackGeom(new THREE.ExtrudeGeometry(fShape, { depth: 0.014, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, curveSegments: 10 }));
      const flukeMesh = new THREE.Mesh(flukeGeo, finMat);
      flukeMesh.rotation.x = 0.14;
      flukePivot.add(flukeMesh);
      tailMid.add(flukePivot);
      tailPivot.add(tailMid);
      waistGrp.add(tailPivot);

      // Regal Feminine Upper Torso & Armored Cuirass
      const torsoPivot = new THREE.Group();
      waistGrp.add(torsoPivot);
      const mTorsoPts = [
        new THREE.Vector2(0.105, 0.02), new THREE.Vector2(0.102, 0.13),
        new THREE.Vector2(0.142, 0.27), new THREE.Vector2(0.148, 0.37),
        new THREE.Vector2(0.132, 0.45), new THREE.Vector2(0.056, 0.51)
      ];
      const mTorsoSkin = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(mTorsoPts, 24)), skinBodyMat);
      mTorsoSkin.scale.set(1.04, 1, 0.76);
      const armorPts = [
        new THREE.Vector2(0.114, 0.16), new THREE.Vector2(0.151, 0.27),
        new THREE.Vector2(0.156, 0.37), new THREE.Vector2(0.136, 0.445)
      ];
      const armorCorset = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(armorPts, 24)), armorMat);
      armorCorset.scale.set(1.04, 1, 0.78);
      const chestCrest = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.032, 0)), goldMat);
      chestCrest.scale.set(0.85, 1.35, 0.45); chestCrest.position.set(0, 0.34, 0.125);
      const collarTrim = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.068, 0.011, 8, 20)), goldMat);
      collarTrim.rotation.x = Math.PI * 0.46; collarTrim.position.set(0, 0.495, 0.005);
      torsoPivot.add(mTorsoSkin, armorCorset, chestCrest, collarTrim);

      // Head & Sea-Queen Diadem (reuses Estelle's sculpted anatomical head geometry!)
      const headPivot = new THREE.Group();
      headPivot.position.y = 0.495;
      const mNeck = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.038, 0.048, 0.095, 16)), skinBodyMat);
      mNeck.position.y = 0.036;
      const mHead = new THREE.Mesh(this.buildSculptedHeadGeometry(), skinFaceMat);
      const mHairCrown = new THREE.Mesh(this.buildSculptedHairCrownGeometry(), hairMat);
      const mWavePts = [
        new THREE.Vector2(0.001, 0.12), new THREE.Vector2(0.084, 0.07),
        new THREE.Vector2(0.105, -0.06), new THREE.Vector2(0.092, -0.20), new THREE.Vector2(0.004, -0.34)
      ];
      const mHairWave = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(mWavePts, 20)), hairMat);
      mHairWave.scale.set(1.02, 1, 0.44); mHairWave.position.set(0, 0.12, -0.086); mHairWave.rotation.x = 0.08;
      // Royal Sea Diadem Crown
      const diademBand = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.088, 0.009, 8, 22, Math.PI * 1.1)), goldMat);
      diademBand.rotation.x = Math.PI * 0.42; diademBand.rotation.z = -Math.PI * 0.05; diademBand.position.set(0, 0.258, 0.012);
      const diademSpire = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.016, 0.064, 6)), goldMat);
      diademSpire.position.set(0, 0.285, 0.088); diademSpire.rotation.x = 0.22;
      // Realistic Recessed Front-UV Eyes + Almond Lids + Delicate Lash Rim
      const mEyeG = new THREE.SphereGeometry(0.0124, 18, 12);
      const mePos = mEyeG.attributes.position, meUv = mEyeG.attributes.uv;
      for (let i = 0; i < mePos.count; i++) {
        const ex = mePos.getX(i), ey = mePos.getY(i), ez = mePos.getZ(i), l = Math.hypot(ex, ey, ez) || 1;
        meUv.setXY(i, 0.5 + Math.atan2(ex / l, ez / l) / (Math.PI * 2), 0.5 + Math.asin(Math.max(-1, Math.min(1, ey / l))) / Math.PI);
      }
      this.trackGeom(mEyeG);
      for (const sd of [-1, 1]) {
        const ey = new THREE.Mesh(mEyeG, eyeMat);
        ey.scale.set(1.05, 0.92, 0.90); ey.position.set(sd * 0.0285, 0.192, 0.0755); ey.rotation.y = sd * 0.05;
        const ld = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.0136, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.38)), skinBodyMat);
        ld.scale.set(1.12, 0.94, 0.96); ld.rotation.x = -0.24; ld.position.set(sd * 0.0285, 0.194, 0.076);
        const lshC = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sd * 0.018, 0.193, 0.084),
          new THREE.Vector3(sd * 0.0285, 0.1965, 0.088),
          new THREE.Vector3(sd * 0.0395, 0.192, 0.0825)
        ]);
        headPivot.add(ey, ld, new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(lshC, 8, 0.001, 5, false)), lashMatM));
      }
      headPivot.add(mNeck, mHead, mHairCrown, mHairWave, diademBand, diademSpire);
      torsoPivot.add(headPivot);

      // Articulated Pauldron Arms + Ceremonial Trident in Outer Arm
      const makeMermArm = (sd) => {
        const sh = new THREE.Group(); sh.position.set(sd * 0.145, 0.435, 0);
        sh.rotation.z = sd * 0.12;
        const pld = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.044, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), goldMat);
        pld.rotation.z = sd * -0.4;
        const uArm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.026, 0.24, 12)), skinBodyMat);
        uArm.position.y = -0.12;
        const bracer = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.031, 0.025, 0.12, 12)), goldMat);
        bracer.position.y = -0.15;
        const el = new THREE.Group(); el.position.y = -0.24;
        const fArm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.025, 0.019, 0.21, 12)), skinBodyMat);
        fArm.position.y = -0.105;
        const palm = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.022, 10, 8)), skinBodyMat);
        palm.scale.set(0.65, 1.3, 0.95); palm.position.y = -0.22;
        el.add(fArm, palm); sh.add(pld, uArm, bracer, el); torsoPivot.add(sh);
        return { sh, el, palm };
      };
      const armL = makeMermArm(-1);
      const armR = makeMermArm(1);

      // Ceremonial Golden Trident mounted on Outer Arm (left for North, right for South)
      const tridentGroup = new THREE.Group();
      const shaft = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.014, 0.012, 1.72, 10)), goldMat);
      const tipC = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.026, 0.16, 8)), goldMat);
      tipC.position.y = 0.92;
      const tipBar = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.18, 0.022, 0.022)), goldMat);
      tipBar.position.y = 0.79;
      const tipL = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.016, 0.12, 6)), goldMat);
      tipL.position.set(-0.085, 0.86, 0);
      const tipR = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.016, 0.12, 6)), goldMat);
      tipR.position.set(0.085, 0.86, 0);
      const tridentPearl = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.026, 10, 8)), finMat);
      tridentPearl.position.y = 0.79;
      tridentGroup.add(shaft, tipC, tipBar, tipL, tipR, tridentPearl);
      tridentGroup.position.set(0, -0.21, 0.04);
      tridentGroup.rotation.x = Math.PI * 0.44;
      (sideSign < 0 ? armL.el : armR.el).add(tridentGroup);

      // Soft Seal Aura Halo (hidden until statue seal pulse)
      const sealHaloMat = this.trackMat(new THREE.MeshBasicMaterial({
        map: glowTex, color: 0xfde68a, transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sealHalo = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(2.2, 2.2)), sealHaloMat);
      sealHalo.rotation.x = -Math.PI * 0.5; sealHalo.position.y = 0.08;
      g.add(sealHalo);

      return {
        group: g,
        side: sideSign,
        homeX: 26.2,
        homeZ: idx === 0 ? -15.8 : -9.4,
        targetYaw: idx === 0 ? (-Math.PI * 0.5 + 0.24) : (-Math.PI * 0.5 - 0.24),
        parts: { torsoPivot, headPivot, armL, armR, tridentGroup, waistGrp, tailPivot, tailMid, flukePivot, sealHaloMat },
        morphEntries
      };
    }

    applyMermaidMorph(mm, t) {
      const k = Math.max(0, Math.min(1, t));
      const useStone = k >= 0.78;
      for (const e of mm.morphEntries) {
        if (e.origMap && e.mat._stoneCleared !== useStone) {
          e.mat.map = useStone ? null : e.origMap;
          e.mat._stoneCleared = useStone;
          e.mat.needsUpdate = true;
        }
        e.mat.color.copy(e.livingCol).lerp(e.statueCol, k);
        if (e.mat.emissive) {
          e.mat.emissive.copy(e.livingEmissive).lerp(e.statueEmissive, k);
          e.mat.emissiveIntensity = THREE.MathUtils.lerp(e.livingEmInt, e.statueEmInt, k);
        }
        if (e.mat.roughness !== undefined) e.mat.roughness = THREE.MathUtils.lerp(e.livingRough, e.statueRough, k);
        if (e.mat.metalness !== undefined) e.mat.metalness = THREE.MathUtils.lerp(e.livingMetal, e.statueMetal, k);
        if (e.mat.transparent && e.mat.opacity < 0.98) {
          e.mat.opacity = THREE.MathUtils.lerp(0.86, 0.98, k);
          if (k >= 0.99) e.mat.transparent = false;
        }
      }
    }

    spawnGateFireworkBurst(cx, cy, cz, paletteIdx = 0) {
      const fw = this.gateState.fireworks;
      if (!fw) return;
      fw.pts.visible = true;
      const palettes = [
        [[1.0, 0.94, 0.62], [1.0, 0.99, 0.90], [0.98, 0.80, 0.26]], // Gold + Ivory White
        [[1.0, 0.99, 0.94], [0.99, 0.88, 0.54], [0.96, 0.72, 0.38]], // Royal Pearl White + Amber
        [[1.0, 0.92, 0.52], [1.0, 0.97, 0.82], [0.56, 0.88, 0.98]]  // Gold + Aqua Pearl
      ];
      const pal = palettes[paletteIdx % palettes.length];
      const cnt = this.isLowPerf ? 34 : 52;
      for (let i = 0; i < cnt; i++) {
        const idx = fw.cursor;
        fw.cursor = (fw.cursor + 1) % fw.vel.length;
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        const spd = 2.6 + Math.random() * 3.8;
        fw.pos[idx * 3] = cx; fw.pos[idx * 3 + 1] = cy; fw.pos[idx * 3 + 2] = cz;
        const v = fw.vel[idx];
        v.vx = Math.sin(ph) * Math.cos(th) * spd;
        v.vy = Math.cos(ph) * spd + 1.1;
        v.vz = Math.sin(ph) * Math.sin(th) * spd;
        v.maxLife = 1.15 + Math.random() * 0.75;
        v.life = v.maxLife;
        const c = pal[i % pal.length];
        fw.col[idx * 3] = c[0]; fw.col[idx * 3 + 1] = c[1]; fw.col[idx * 3 + 2] = c[2];
      }
      fw.geo.attributes.position.needsUpdate = true;
      fw.geo.attributes.color.needsUpdate = true;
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

      // Six Spatially Spread Quality & Mood Pillars Around the Guardian
      const qualities = [
        { name: 'Happy Days',       dx: -9.5, dz: 4.0,  msg: 'When Happiness Shines — Only good and bright mornings are meant to meet you, Commander; somehow destiny stays gentler when someone quietly walks in your corner.' },
        { name: 'Storm & Anger',    dx: -7.8, dz: 9.8,  msg: 'When Fire & Anger Rise — Even on days patience runs thin and everything feels loud, calm skies always hurry back to keep your heart steady.' },
        { name: 'Quiet Sadness',    dx: -3.2, dz: 11.4, msg: 'When Heavy or Sad — Even if a silent ache ever tries to linger, warm light never lets you stand in the rain alone for long.' },
        { name: 'Kindness',         dx:  3.2, dz: 11.4, msg: 'Gentle Kindness — Someone who brings so much warmth into other lives deserves the softest, safest path guarded ahead of every step.' },
        { name: 'Bright Laughter',  dx:  7.8, dz: 9.8,  msg: 'Laughter — Whenever you laugh without a single worry, a quiet heart miles away smiles right along with the whole sky.' },
        { name: 'Guarded Peace',    dx:  9.5, dz: 4.0,  msg: 'Every Step Ahead — Whatever awaits tomorrow, only good things are meant to reach you, Commander—silently watched over, always.' }
      ];
      const shrinePedG = this.trackGeom(new THREE.CylinderGeometry(0.46, 0.64, 1.48, 10));
      const prismG = this.trackGeom(new THREE.OctahedronGeometry(0.32, 0));
      for (let i = 0; i < qualities.length; i++) {
        const q = qualities[i];
        const ped = new THREE.Mesh(shrinePedG, mats.sculptStone); ped.position.set(q.dx, 0.74, q.dz);
        const pm = this.trackMat(mats.cyanDim.clone());
        const prism = new THREE.Mesh(prismG, pm); prism.position.set(q.dx, 1.84, q.dz);
        ped.userData.clickAction = { type: 'guardian_quality', index: i };
        prism.userData.clickAction = { type: 'guardian_quality', index: i };
        this.interactiveClickables.push(ped, prism);
        grp.add(ped, prism);
        this.addCircleCollider(gx + q.dx, gz + q.dz, 0.74);
        this.guardianState.qualityNodes.push({ id: i, ...q, wx: gx + q.dx, wz: gz + q.dz, mesh: prism, mat: pm });
      }

      // Celestial Halo & Holographic Spellcasting Rings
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

      this.buildGoldenLightManRitual(grp);

      this.cityGroup.add(grp);
      this.addBoxCollider(gx - 4.35, gx + 4.35, gz - 4.35, gz + 4.35, true, true, 0.2, 99);
      this.addCircleCollider(gx, gz, 4.55, true);
    }

    buildGoldenLightManRitual(grp) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      const rg = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
      rg.addColorStop(0.0, 'rgba(255,254,242,1.0)');
      rg.addColorStop(0.32, 'rgba(253,224,71,0.96)');
      rg.addColorStop(0.68, 'rgba(245,158,11,0.44)');
      rg.addColorStop(1.0, 'rgba(245,158,11,0.0)');
      ctx.fillStyle = rg; ctx.fillRect(0, 0, 64, 64);
      const glowTex = this.trackTex(new THREE.CanvasTexture(c));

      // Descending Radiant Beam from Above (placed cleanly at altar front dx=0, dz=7.6)
      const beamGroup = new THREE.Group(); beamGroup.position.set(0, 8.8, 7.6); beamGroup.visible = false;
      const beamMat = this.trackMat(new THREE.MeshBasicMaterial({
        color: 0xfde68a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const outerShaft = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.95, 2.2, 18.0, 20, 1, true)), beamMat);
      const innerShaft = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.38, 0.95, 18.0, 16, 1, true)), beamMat);
      beamGroup.add(outerShaft, innerShaft);
      grp.add(beamGroup);
      this.guardianState.beamGroup = beamGroup;
      this.guardianState.beamMat = beamMat;

      // Sculpted Articulated Golden Stardust Particle Man (luminous amber-gold stardust points matching reference art)
      const lmMat = this.trackMat(new THREE.PointsMaterial({
        color: 0xf59e0b, map: glowTex, size: 0.13, transparent: true, opacity: 0.78,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const lmSparkMat = this.trackMat(new THREE.PointsMaterial({
        color: 0xfde68a, map: glowTex, size: 0.20, transparent: true, opacity: 0.0,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      this.guardianState.lightManMat = lmMat;
      this.guardianState.lightManSparkleMat = lmSparkMat;

      const makeStardustLimb = (count, radiusX, yMin, yMax, radiusZ) => {
        const arr = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = 0.22 + 0.78 * Math.sqrt(Math.random());
          const yy = yMin + Math.random() * (yMax - yMin);
          arr[i * 3]     = Math.cos(a) * r * radiusX;
          arr[i * 3 + 1] = yy;
          arr[i * 3 + 2] = Math.sin(a) * r * radiusZ;
        }
        const geo = this.trackGeom(new THREE.BufferGeometry());
        geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        return new THREE.Points(geo, lmMat);
      };

      const lmGroup = new THREE.Group(); lmGroup.position.set(0, 0, 7.6); lmGroup.visible = false;
      const lmPelvis = new THREE.Group(); lmPelvis.position.y = 0.95;

      const lmSpine = new THREE.Group(); lmSpine.position.y = 0.06;
      lmSpine.add(makeStardustLimb(240, 0.22, 0.0, 0.58, 0.14));
      const lmHead = new THREE.Group(); lmHead.position.y = 0.64;
      lmHead.add(makeStardustLimb(130, 0.11, -0.02, 0.23, 0.12));
      const heartEmber = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.08, 10, 8)), this.trackMat(new THREE.MeshBasicMaterial({
        color: 0xfffbeb, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false
      })));
      heartEmber.position.set(-0.04, 0.37, 0.09);
      lmSpine.add(lmHead, heartEmber);

      const makeLMArm = (side) => {
        const sh = new THREE.Group(); sh.position.set(side * 0.23, 0.50, 0);
        sh.add(makeStardustLimb(65, 0.06, -0.30, 0.02, 0.06));
        const el = new THREE.Group(); el.position.y = -0.30;
        el.add(makeStardustLimb(65, 0.052, -0.30, 0.0, 0.052));
        sh.add(el); lmSpine.add(sh);
        return { sh, el };
      };
      const lmLeftArm = makeLMArm(-1), lmRightArm = makeLMArm(1);

      const makeLMLeg = (side) => {
        const hip = new THREE.Group(); hip.position.set(side * 0.11, 0.0, 0);
        hip.add(makeStardustLimb(75, 0.075, -0.46, 0.0, 0.075));
        const knee = new THREE.Group(); knee.position.y = -0.46;
        knee.add(makeStardustLimb(75, 0.062, -0.48, 0.0, 0.062));
        hip.add(knee); lmPelvis.add(hip);
        return { hip, knee };
      };
      const lmLeftLeg = makeLMLeg(-1), lmRightLeg = makeLMLeg(1);

      lmPelvis.add(lmSpine);
      lmGroup.add(lmPelvis);

      const spArr = new Float32Array(150 * 3);
      for (let i = 0; i < 150; i++) {
        spArr[i * 3]     = (Math.random() - 0.5) * 1.5;
        spArr[i * 3 + 1] = Math.random() * 2.2;
        spArr[i * 3 + 2] = (Math.random() - 0.5) * 1.5;
      }
      const spGeo = this.trackGeom(new THREE.BufferGeometry());
      spGeo.setAttribute('position', new THREE.BufferAttribute(spArr, 3));
      lmGroup.add(new THREE.Points(spGeo, lmSparkMat));

      const handSpark = new THREE.Sprite(this.trackMat(new THREE.SpriteMaterial({
        map: glowTex, color: 0xfbbf24, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
      })));
      handSpark.scale.set(0.62, 0.62, 1);
      handSpark.position.set(0.06, 1.02, 10.05);
      grp.add(lmGroup, handSpark);

      this.guardianState.lightManGroup = lmGroup;
      this.guardianState.lightManParts = { lmPelvis, lmSpine, lmHead, lmLeftArm, lmRightArm, lmLeftLeg, lmRightLeg };
      this.guardianState.handSparkMesh = handSpark;

      // Six Floating Golden Lights + Progressive Connecting Luminous Beams
      const orbG = this.trackGeom(new THREE.SphereGeometry(0.24, 14, 10));
      const orbTargets = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
        const tx = Math.cos(ang) * 2.35;
        const ty = 2.45 + Math.sin(ang) * 0.78 + Math.sin(i * 1.3) * 0.20;
        const tz = 8.4 + Math.sin(ang) * 0.68;
        orbTargets.push(new THREE.Vector3(tx, ty, tz));

        const gNode = new THREE.Group(); gNode.position.set(0, 1.0, 9.6); gNode.visible = false;
        const oMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.0 }));
        const sprMat = this.trackMat(new THREE.SpriteMaterial({ map: glowTex, color: 0xfbbf24, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
        const core = new THREE.Mesh(orbG, oMat);
        const halo = new THREE.Sprite(sprMat); halo.scale.set(1.65, 1.65, 1);
        gNode.add(core, halo);
        grp.add(gNode);
        this.guardianState.glitterNodes.push({ node: gNode, oMat, sprMat, target: orbTargets[i] });
      }

      const pairs = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,3],[1,4],[2,5]];
      const lineVerts = new Float32Array(pairs.length * 2 * 3);
      for (let p = 0; p < pairs.length; p++) {
        const a = orbTargets[pairs[p][0]], b = orbTargets[pairs[p][1]];
        lineVerts[p * 6] = a.x; lineVerts[p * 6 + 1] = a.y; lineVerts[p * 6 + 2] = a.z;
        lineVerts[p * 6 + 3] = b.x; lineVerts[p * 6 + 4] = b.y; lineVerts[p * 6 + 5] = b.z;
      }
      const lineGeo = this.trackGeom(new THREE.BufferGeometry());
      lineGeo.setAttribute('position', new THREE.BufferAttribute(lineVerts, 3));
      lineGeo.setDrawRange(0, 0);
      const lineMat = this.trackMat(new THREE.LineBasicMaterial({
        color: 0xfde68a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending
      }));
      const lSeg = new THREE.LineSegments(lineGeo, lineMat);
      lSeg.visible = false;
      grp.add(lSeg);
      this.guardianState.glitterLineSegments = lSeg;
      this.guardianState.glitterLineMat = lineMat;
      this.guardianState.glitterLineCount = pairs.length * 2;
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

      // Upper Mezzanine Scriptorium Deck (Full Width East-to-West!) + West Upper Reading Side Gallery + East Staircase
      const mezzDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(22.2, 0.55, 5.2)), mats.stone);
      mezzDeck.position.set(0.0, 3.60, -5.6); // spans x = -11.1 .. +11.1, world y top = 2.675 (no East landing gap!)
      const railBar = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(15.2, 0.16, 0.24)), mats.bronze);
      railBar.position.set(-0.2, 4.72, -3.15);
      const postG = this.trackGeom(new THREE.CylinderGeometry(0.10, 0.12, 0.92, 8));
      for (let rx = -7.4; rx <= 7.0; rx += 2.4) {
        const post = new THREE.Mesh(postG, mats.stoneDark); post.position.set(rx, 4.25, -3.15); libGrp.add(post);
      }

      // West Upper Reading Wing / Balcony (fills upper left side overlooking dais!)
      const westWing = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.0, 0.55, 8.2)), mats.stone);
      westWing.position.set(-9.1, 3.60, 1.1); // spans x = -11.1..-7.1, z = -3.0..+5.2, world top = 2.675
      const westCol = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.44, 0.58, 3.4, 12)), mats.stoneDark);
      westCol.position.set(-7.6, 2.0, 4.5);
      const westRailE = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.24, 0.16, 8.2)), mats.bronze);
      westRailE.position.set(-7.22, 4.72, 1.1);
      const westRailS = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(4.0, 0.16, 0.24)), mats.bronze);
      westRailS.position.set(-9.1, 4.72, 5.05);
      for (const rz of [-1.2, 1.2, 3.6, 5.0]) {
        const wp = new THREE.Mesh(postG, mats.stoneDark); wp.position.set(-7.22, 4.25, rz); libGrp.add(wp);
      }
      const wsPost = new THREE.Mesh(postG, mats.stoneDark); wsPost.position.set(-9.1, 4.25, 5.05);
      libGrp.add(mezzDeck, railBar, westWing, westCol, westRailE, westRailS, wsPost);

      // Walkable Solid Tiered Staircase on East side (x = 7.4..10.4, z = 4.2 -> -3.0 climbing dais 0.48 -> mezz 3.875)
      for (let s = 0; s < 9; s++) {
        const topLocal = 0.48 + ((s + 1) / 9) * (3.875 - 0.48);
        const hStep = topLocal - 0.48;
        const st = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(3.0, hStep, 0.90)), mats.stoneDark);
        st.position.set(8.9, 0.48 + hStep * 0.5, 4.2 - s * 0.88);
        libGrp.add(st);
      }
      // Staircase inner stringer/bulkhead wall + Mezzanine & West Wing railings (height-aware!)
      const stairRail = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.35, 3.6, 7.6)), mats.stone);
      stairRail.position.set(7.25, 2.28, 0.4);
      libGrp.add(stairRail);
      this.addBoxCollider(lx + 6.9, lx + 7.55, lz - 3.3, lz + 4.4, true, true);
      this.addBoxCollider(lx - 7.3, lx + 7.2, lz - 3.3, lz - 2.85, true, false, 0.9, 99); // Main mezzanine front rail (keeps West Wing entry open!)
      this.addBoxCollider(lx - 7.45, lx - 6.95, lz - 3.0, lz + 5.2, true, false, 0.9, 99); // West Wing east rail
      this.addBoxCollider(lx - 11.1, lx - 7.0, lz + 4.85, lz + 5.35, true, false, 0.9, 99); // West Wing south rail
      this.addCircleCollider(lx - 7.6, lz + 4.5, 0.65); // West Wing support column
      this.addBoxCollider(lx - 10.8, lx + 6.9, lz - 8.5, lz - 6.3, true, true); // Ground back-shelf depth wall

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
      this.libraryState.libGroup = libGrp;
      this.libraryState.libLight = libLight;

      // Six Interactive Library Instruments & Architectural Wonders
      this.buildLibraryCelestialGlobe(libGrp, lx, lz, mats);
      this.buildLibraryMusicalChandelier(libGrp, lx, lz, mats);
      this.buildLibrarySecretFloor(libGrp, lx, lz, mats);
      this.buildLibraryMechanicalOrrery(libGrp, lx, lz, mats);
      this.buildLibraryEnchantedWindows(libGrp, lx, lz, mats);
      this.buildLibraryHiddenMirror(libGrp, lx, lz, mats);

      // Six Interactive Physical 3D Openable Memory Books (3 Ground Floor + 3 Upper Mezzanine/West Gallery) + Floating Memory Crystals
      const tomeSpecs = [
        { id: 0, dx: -7.6, dy: 0.48, dz:  2.2, col: 0x7c2d12, crystCol: 0xf472b6, title: 'Volume I · Quiet Appreciation',
          sub: 'What I appreciate most about you is how naturally genuine you are. You never had to try to be extraordinary — your kindness, honesty, and steady warmth spoke for themselves in every conversation we shared.' },
        { id: 1, dx: -2.0, dy: 0.48, dz:  3.0, col: 0x1e3a5f, crystCol: 0x38bdf8, title: 'Volume II · Moments Worth Keeping',
          sub: 'Even the simplest conversations with you had a way of staying with me long after they ended. Looking back, I am deeply grateful for the laughter, the quiet comfort, and the time you chose to share.' },
        { id: 2, dx:  3.2, dy: 0.48, dz:  2.0, col: 0x14532d, crystCol: 0x34d399, title: 'Volume III · Words That Helped Me Grow',
          sub: 'You often told me honestly how I could do better and helped me see things more clearly. Even when I was quiet about it, your guidance mattered deeply and helped shape me into a more thoughtful person.' },
        { id: 3, dx: -9.1, dy: 3.85, dz:  1.8, col: 0x581c87, crystCol: 0xc084fc, title: 'Volume IV · An Unforgettable Chapter',
          sub: 'If this entire sanctuary represents a chapter of life, you are the reason it holds so much meaning. Some people enter our lives softly, yet their presence leaves an impression that stays for good.' },
        { id: 4, dx: -2.0, dy: 3.85, dz: -5.4, col: 0x831843, crystCol: 0xfb7185, title: 'Volume V · Memories That Stay',
          sub: 'Time moves forward and seasons change, but the memories created along this road will never fade from my heart. Wherever life carries each of us next, I will always look back on knowing you with gratitude.' },
        { id: 5, dx:  3.5, dy: 3.85, dz: -5.4, col: 0x78350f, crystCol: 0xfbbf24, title: 'Volume VI · Wishes for Tomorrow & Vault Clue',
          sub: 'My sincere wish is that every path ahead brings you peace, good health, and quiet happiness surrounded by those who treasure you. Vault Seal Clue for the Treasure Vault ahead: Align Moon (☽) · Star (✦) · Tide (〰).' }
      ];
      const lectG = this.trackGeom(new THREE.CylinderGeometry(0.38, 0.52, 1.18, 8));
      const crystG = this.trackGeom(new THREE.OctahedronGeometry(0.22, 0));
      const crystHaloG = this.trackGeom(new THREE.TorusGeometry(0.34, 0.022, 6, 22));
      for (const tCfg of tomeSpecs) {
        const lect = new THREE.Mesh(lectG, mats.sculptStone); lect.position.set(tCfg.dx, tCfg.dy + 0.59, tCfg.dz);
        const book3D = this.buildOpenable3DBookMesh(mats, tCfg.col);
        book3D.grp.position.set(tCfg.dx, tCfg.dy + 1.24, tCfg.dz);
        book3D.grp.rotation.x = 0.38;
        book3D.grp.traverse((child) => {
          if (child.isMesh) {
            child.userData.clickAction = { type: 'library_tome', index: tCfg.id };
            this.interactiveClickables.push(child);
          }
        });

        // Floating Luminous Crystal emerging above the book once opened!
        const cGrp = new THREE.Group();
        cGrp.position.set(tCfg.dx, tCfg.dy + 1.48, tCfg.dz);
        cGrp.visible = false;
        const cMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: tCfg.crystCol, emissive: tCfg.crystCol, emissiveIntensity: 1.35, roughness: 0.16, metalness: 0.25, transparent: true, opacity: 0.94
        }));
        const cMesh = new THREE.Mesh(crystG, cMat);
        cMesh.scale.set(0.85, 1.45, 0.85);
        const cHalo = new THREE.Mesh(crystHaloG, mats.gold);
        cHalo.rotation.x = Math.PI * 0.45;
        cMesh.userData.clickAction = { type: 'library_crystal', index: tCfg.id };
        cHalo.userData.clickAction = { type: 'library_crystal', index: tCfg.id };
        this.interactiveClickables.push(cMesh, cHalo);
        cGrp.add(cMesh, cHalo);

        libGrp.add(lect, book3D.grp, cGrp);
        this.addCircleCollider(lx + tCfg.dx, lz + tCfg.dz, 0.78);
        this.libraryState.tomeNodes.push({
          ...tCfg,
          wx: lx + tCfg.dx,
          wy: -1.20 + tCfg.dy,
          wz: lz + tCfg.dz,
          baseY: tCfg.dy + 1.24,
          crystalBaseY: tCfg.dy + 1.48,
          openT: 0,
          crystalT: 0,
          crystalActive: false,
          isOpen: false,
          book: book3D,
          crystalGrp: cGrp,
          crystalMesh: cMesh,
          crystalMat: cMat,
          crystalHalo: cHalo
        });
      }
      this.cityGroup.add(libGrp);
    }

    tagLibraryClickable(obj, meta) {
      if (!obj) return;
      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData.clickAction = meta;
          this.interactiveClickables.push(child);
        }
      });
    }

    createCelestialGlobeTextures() {
      // Realistic Physical Earth Fallback Canvas + Engraved Brass Horizon Dial + Surface Imperfection Map
      const w = this.isLowPerf ? 512 : 1024;
      const h = this.isLowPerf ? 256 : 512;
      const colC = document.createElement('canvas'); colC.width = w; colC.height = h;
      const ctx = colC.getContext('2d');
      const emC = document.createElement('canvas'); emC.width = 256; emC.height = 128;
      const ectx = emC.getContext('2d');

      // Deep ocean bathymetry gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0.00, '#0c284a');
      bg.addColorStop(0.22, '#09315c');
      bg.addColorStop(0.50, '#0f4478');
      bg.addColorStop(0.78, '#09315c');
      bg.addColorStop(1.00, '#0d2b4f');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, 256, 128);

      const toXY = (lon, lat) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];
      const tracePoly = (poly) => {
        ctx.beginPath();
        poly.forEach(([lon, lat], i) => {
          const [px, py] = toXY(lon, lat);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath();
      };

      const continents = [
        [[-168,66],[-162,55],[-140,60],[-128,50],[-124,40],[-117,32],[-110,23],[-105,19],[-96,15],[-84,10],[-78,8],[-82,15],[-88,21],[-97,26],[-94,29],[-82,25],[-80,32],[-75,36],[-70,42],[-60,46],[-56,52],[-64,60],[-78,63],[-92,58],[-112,70],[-156,71]],
        [[-52,60],[-44,60],[-34,68],[-18,74],[-20,82],[-55,82],[-72,77],[-58,70]],
        [[-79,9],[-74,11],[-61,10],[-50,1],[-35,-6],[-38,-14],[-41,-22],[-54,-34],[-67,-50],[-74,-53],[-75,-42],[-70,-18],[-81,-5]],
        [[-17,15],[-12,28],[-6,36],[10,37],[25,31],[32,31],[43,12],[51,12],[48,2],[40,-15],[35,-24],[28,-33],[18,-35],[14,-23],[12,-12],[9,4],[-8,5],[-16,11]],
        [[44,-25],[48,-25],[50,-14],[47,-12]],
        [[-9,37],[-9,43],[-2,44],[-4,48],[8,54],[5,62],[15,69],[28,71],[32,66],[20,54],[14,54],[12,44],[18,40],[3,42]],
        [[28,41],[35,36],[35,30],[42,14],[52,15],[60,22],[68,23],[73,15],[77,8],[80,13],[86,21],[92,21],[97,15],[100,6],[104,2],[109,13],[108,21],[116,22],[122,30],[126,38],[131,42],[140,52],[162,60],[175,66],[135,72],[105,76],[75,72],[42,67],[30,52]],
        [[130,31],[134,34],[140,36],[142,41],[145,44],[140,44],[136,37]],
        [[95,5],[104,-6],[106,-6],[100,1]],
        [[109,-3],[118,-3],[118,6],[110,2]],
        [[132,-2],[148,-8],[146,-10],[136,-5]],
        [[114,-22],[122,-17],[132,-12],[142,-11],[153,-28],[150,-37],[135,-34],[115,-34],[113,-27]],
        [[-180,-70],[-120,-73],[-60,-65],[10,-70],[70,-68],[135,-67],[180,-72],[180,-90],[-180,-90]]
      ];

      // Shallow turquoise continental shelves
      ctx.lineJoin = 'round';
      for (const poly of continents) {
        tracePoly(poly);
        ctx.strokeStyle = 'rgba(32, 162, 188, 0.28)';
        ctx.lineWidth = Math.max(4, w * 0.008);
        ctx.stroke();
      }
      // Natural continental biome colors
      ctx.save();
      ctx.beginPath();
      for (const poly of continents) {
        poly.forEach(([lon, lat], i) => {
          const [px, py] = toXY(lon, lat);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath();
      }
      ctx.clip();
      const landG = ctx.createLinearGradient(0, 0, 0, h);
      landG.addColorStop(0.00, '#e5eef5');
      landG.addColorStop(0.14, '#5a7852');
      landG.addColorStop(0.32, '#4a703f');
      landG.addColorStop(0.50, '#2d6334');
      landG.addColorStop(0.68, '#537345');
      landG.addColorStop(0.84, '#dfe8f0');
      landG.addColorStop(1.00, '#f0f5fa');
      ctx.fillStyle = landG;
      ctx.fillRect(0, 0, w, h);

      const paintBiome = (lon, lat, rx, ry, col) => {
        const [cx, cy] = toXY(lon, lat);
        const rad = ((rx / 360) * w + (ry / 180) * h) * 0.5;
        const g = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(cx, cy, (rx / 360) * w, (ry / 180) * h, 0, 0, Math.PI * 2); ctx.fill();
      };
      paintBiome(14, 23, 28, 12, 'rgba(204, 172, 120, 0.92)');
      paintBiome(46, 23, 14, 10, 'rgba(208, 178, 126, 0.90)');
      paintBiome(88, 40, 22, 9,  'rgba(176, 146, 104, 0.80)');
      paintBiome(133, -25, 16, 9, 'rgba(188, 128, 82, 0.88)');
      paintBiome(86, 33, 15, 7,   'rgba(220, 226, 232, 0.78)');
      ctx.restore();

      // Subtle antique cartographic graticule lines
      ctx.strokeStyle = 'rgba(218, 182, 108, 0.16)'; ctx.lineWidth = 0.8;
      for (let lat = 1; lat < 6; lat++) {
        const y = (lat / 6) * h;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
      }
      for (let lon = 0; lon < 12; lon++) {
        const x = (lon / 12) * w;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }

      // Engraved Brushed Brass Horizon Dial Ring Texture (Degree ticks + Cardinal Points)
      const dSize = this.isLowPerf ? 256 : 512;
      const dC = document.createElement('canvas'); dC.width = dSize; dC.height = dSize;
      const dctx = dC.getContext('2d');
      const dc = dSize * 0.5;
      dctx.fillStyle = '#2a1e12'; dctx.fillRect(0, 0, dSize, dSize);
      const bezelG = dctx.createRadialGradient(dc, dc, dc * 0.68, dc, dc, dc * 0.98);
      bezelG.addColorStop(0, '#3a2916'); bezelG.addColorStop(0.55, '#583f22'); bezelG.addColorStop(1, '#261a0e');
      dctx.fillStyle = bezelG; dctx.fillRect(0, 0, dSize, dSize);

      dctx.strokeStyle = '#d4a853'; dctx.lineWidth = Math.max(1.5, dSize * 0.006);
      dctx.beginPath(); dctx.arc(dc, dc, dc * 0.94, 0, Math.PI * 2); dctx.stroke();
      dctx.beginPath(); dctx.arc(dc, dc, dc * 0.73, 0, Math.PI * 2); dctx.stroke();
      dctx.strokeStyle = 'rgba(212, 168, 83, 0.52)'; dctx.lineWidth = 1;
      dctx.beginPath(); dctx.arc(dc, dc, dc * 0.84, 0, Math.PI * 2); dctx.stroke();

      for (let t = 0; t < 72; t++) {
        const a = (t / 72) * Math.PI * 2;
        const r0 = t % 6 === 0 ? dc * 0.75 : (t % 3 === 0 ? dc * 0.80 : dc * 0.85);
        dctx.strokeStyle = t % 6 === 0 ? '#f3d07a' : 'rgba(212, 168, 83, 0.65)';
        dctx.lineWidth = t % 6 === 0 ? Math.max(1.4, dSize * 0.005) : 1;
        dctx.beginPath();
        dctx.moveTo(dc + Math.cos(a) * r0, dc + Math.sin(a) * r0);
        dctx.lineTo(dc + Math.cos(a) * (dc * 0.92), dc + Math.sin(a) * (dc * 0.92));
        dctx.stroke();
      }
      dctx.fillStyle = '#fde68a';
      dctx.font = `700 ${Math.round(dSize * 0.052)}px Georgia, serif`;
      dctx.textAlign = 'center'; dctx.textBaseline = 'middle';
      [['N', 0], ['E', Math.PI * 0.5], ['S', Math.PI], ['W', Math.PI * 1.5]].forEach(([lbl, a]) => {
        dctx.fillText(lbl, dc + Math.cos(a) * (dc * 0.83), dc + Math.sin(a) * (dc * 0.83));
      });

      // Soft Contact Shadow Disc Texture
      const sC = document.createElement('canvas'); sC.width = 128; sC.height = 128;
      const sCtx = sC.getContext('2d');
      const sG = sCtx.createRadialGradient(64, 64, 14, 64, 64, 62);
      sG.addColorStop(0, 'rgba(3, 8, 18, 0.68)');
      sG.addColorStop(0.65, 'rgba(3, 8, 18, 0.28)');
      sG.addColorStop(1, 'rgba(3, 8, 18, 0)');
      sCtx.fillStyle = sG; sCtx.fillRect(0, 0, 128, 128);

      const map = this.trackTex(new THREE.CanvasTexture(colC));
      map.encoding = THREE.sRGBEncoding;
      const emissiveMap = this.trackTex(new THREE.CanvasTexture(emC));
      emissiveMap.encoding = THREE.sRGBEncoding;
      const horizonMap = this.trackTex(new THREE.CanvasTexture(dC));
      horizonMap.encoding = THREE.sRGBEncoding;
      const shadowMap = this.trackTex(new THREE.CanvasTexture(sC));
      return { map, emissiveMap, horizonMap, shadowMap };
    }

    buildLibraryCelestialGlobe(libGrp, lx, lz, mats) {
      const gx = -5.2, gz = 5.4;
      const root = new THREE.Group();
      root.position.set(gx, 0.48, gz);

      const globeTex = this.createCelestialGlobeTextures();

      // Contact Shadow Beneath Pedestal
      const shadowMat = this.trackMat(new THREE.MeshBasicMaterial({
        map: globeTex.shadowMap, transparent: true, opacity: 0.72, depthWrite: false
      }));
      const contactShadow = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(2.35, 2.35)), shadowMat);
      contactShadow.rotation.x = -Math.PI * 0.5; contactShadow.position.y = 0.015;

      // Stepped Carved Limestone & Mahogany Stand + Turned Antique Brass Column
      const brassPolishedMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xd4a853, roughness: 0.24, metalness: 0.88
      }));
      const brassAntiqueMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0x9f7a38, roughness: 0.38, metalness: 0.82
      }));

      const plinthBase = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.92, 1.02, 0.14, 16)), mats.stoneDark);
      plinthBase.position.y = 0.07;
      const plinth = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.76, 0.88, 0.44, 16)), mats.stoneDark);
      plinth.position.y = 0.36;
      const collar = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.56, 0.68, 0.20, 20)), mats.wood);
      collar.position.y = 0.68;
      const brassFlange = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.28, 0.38, 0.09, 20)), brassAntiqueMat);
      brassFlange.position.y = 0.82;
      const stem = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.11, 0.17, 0.44, 16)), brassPolishedMat);
      stem.position.y = 1.02;
      const stemRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.16, 0.028, 8, 24)), brassPolishedMat);
      stemRing.rotation.x = Math.PI * 0.5; stemRing.position.y = 0.98;
      const hubCap = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.16, 14, 10)), brassAntiqueMat);
      hubCap.position.y = 1.24;

      // 4 Curved Cast-Brass Cradle Arms Structurally Joining Stem to Horizon Ring + Rosette Bolts
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.12, 0.84, 0), new THREE.Vector3(0.66, 1.04, 0), new THREE.Vector3(0.94, 1.44, 0)
      ]);
      const armG = this.trackGeom(new THREE.TubeGeometry(armCurve, 14, 0.034, 8, false));
      const rosetteG = this.trackGeom(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 10));
      for (let i = 0; i < 4; i++) {
        const rotY = (i * Math.PI) * 0.5 + Math.PI * 0.25;
        const arm = new THREE.Mesh(armG, brassAntiqueMat);
        arm.rotation.y = rotY;
        const ros = new THREE.Mesh(rosetteG, brassPolishedMat);
        ros.position.set(Math.cos(rotY) * 0.94, 1.44, -Math.sin(rotY) * 0.94);
        root.add(arm, ros);
      }

      // Engraved Horizon Ring & Brass Cradle Seats (connects Meridian Ring cleanly at ±X)
      const horizonMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: globeTex.horizonMap, roughness: 0.34, metalness: 0.65, side: THREE.DoubleSide
      }));
      const horizonRing = new THREE.Mesh(this.trackGeom(new THREE.RingGeometry(0.84, 1.05, 48)), horizonMat);
      horizonRing.rotation.x = -Math.PI * 0.5; horizonRing.position.y = 1.46;
      const horizonRim = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.05, 0.038, 10, 48)), mats.wood);
      horizonRim.rotation.x = Math.PI * 0.5; horizonRim.position.y = 1.46;
      const horizonInnerRim = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.845, 0.022, 8, 48)), brassPolishedMat);
      horizonInnerRim.rotation.x = Math.PI * 0.5; horizonInnerRim.position.y = 1.46;

      // Meridian Support Saddles (visually anchor the meridian ring into the horizon bezel)
      const saddleG = this.trackGeom(new THREE.BoxGeometry(0.11, 0.09, 0.11));
      const saddleL = new THREE.Mesh(saddleG, brassAntiqueMat); saddleL.position.set(-0.85, 1.46, 0);
      const saddleR = new THREE.Mesh(saddleG, brassAntiqueMat); saddleR.position.set(0.85, 1.46, 0);

      // Graduated Brass Meridian Ring & Connected Polar Pivot Caps (23.4° axial tilt)
      const gimbal = new THREE.Group(); gimbal.position.y = 1.48;
      const meridian = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.84, 0.028, 12, 56)), brassPolishedMat);
      const meridianInner = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.812, 0.011, 8, 56)), brassAntiqueMat);

      const sphereTilt = new THREE.Group(); sphereTilt.rotation.z = 0.408;
      const axisPin = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.020, 0.020, 1.72, 10)), brassPolishedMat);
      const poleCapG = this.trackGeom(new THREE.CylinderGeometry(0.058, 0.076, 0.06, 14));
      const northCap = new THREE.Mesh(poleCapG, brassAntiqueMat); northCap.position.y = 0.745;
      const southCap = new THREE.Mesh(poleCapG, brassAntiqueMat); southCap.position.y = -0.745; southCap.rotation.z = Math.PI;
      const northFinial = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.042, 12, 10)), brassPolishedMat);
      northFinial.position.y = 0.875;
      sphereTilt.add(axisPin, northCap, southCap, northFinial);

      // Realistic Physical Earth Sphere (instant canvas fallback -> high-res Earth Day + Normal Relief Maps)
      const segW = this.isLowPerf ? 36 : 64;
      const segH = this.isLowPerf ? 24 : 44;
      const globePivot = new THREE.Group();
      const sphereMat = this.trackMat(new THREE.MeshPhysicalMaterial({
        map: globeTex.map,
        roughness: 0.44,
        metalness: 0.05,
        clearcoat: 0.28,
        clearcoatRoughness: 0.24,
        normalScale: new THREE.Vector2(0.85, 0.85)
      }));
      const sphere = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.74, segW, segH)), sphereMat);

      // Subtle Transparent Cloud Layer (r = 0.751) + Soft Atmospheric Limb Rim (r = 0.764)
      const dummyNormal = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat);
      dummyNormal.encoding = THREE.LinearEncoding;
      dummyNormal.needsUpdate = true;
      this.trackTex(dummyNormal);
      sphereMat.normalMap = dummyNormal;

      const dummyCloud = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1, THREE.RGBAFormat);
      dummyCloud.encoding = THREE.sRGBEncoding;
      dummyCloud.needsUpdate = true;
      this.trackTex(dummyCloud);

      const cloudMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xffffff, map: dummyCloud, alphaMap: dummyCloud, transparent: true, opacity: 0.0, roughness: 0.9, depthWrite: false
      }));
      const cloudSphere = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.751, this.isLowPerf ? 28 : 48, this.isLowPerf ? 20 : 32)), cloudMat);
      cloudSphere.visible = true;

      const atmoMat = this.trackMat(new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.FrontSide,
        uniforms: { uCol: { value: new THREE.Color(0x93c5fd) } },
        vertexShader: `
          varying vec3 vNorm; varying vec3 vView;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNorm = normalize(normalMatrix * normal);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uCol; varying vec3 vNorm; varying vec3 vView;
          void main() {
            float rim = 1.0 - max(0.0, dot(vNorm, vView));
            float glow = pow(rim, 3.2) * 0.34;
            gl_FragColor = vec4(uCol, glow);
          }
        `
      }));
      const atmoShell = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.765, this.isLowPerf ? 24 : 40, this.isLowPerf ? 16 : 28)), atmoMat);

      // Brass Equator Caliper Accent (thin subtle band around meridian)
      const eqMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xd4a853, roughness: 0.28, metalness: 0.86
      }));
      const outerEq = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.748, 0.005, 6, 48)), eqMat);
      outerEq.rotation.x = Math.PI * 0.5;

      globePivot.add(sphere, cloudSphere, atmoShell, outerEq);

      // Async Load High-Resolution Physical Earth Assets (Day, Normal Relief, Clouds)
      // Pre-upload to GPU via initTexture immediately; NO shader recompile because dummy normal/cloud maps already exist!
      if (typeof THREE.TextureLoader !== 'undefined') {
        const tLoader = new THREE.TextureLoader();
        const aniso = this.isLowPerf ? 2 : 6;
        const preUpload = (tex) => {
          if (this.engine && this.engine.renderer && this.engine.renderer.initTexture) {
            try { this.engine.renderer.initTexture(tex); } catch (e) {}
          }
        };
        tLoader.load('assets/earth_day.jpg', (tex) => {
          tex.encoding = THREE.sRGBEncoding; tex.anisotropy = aniso;
          preUpload(tex);
          const oldMap = sphereMat.map;
          sphereMat.map = tex;
          this.trackTex(tex);
          if (oldMap && oldMap !== tex && oldMap.dispose) oldMap.dispose();
        });
        tLoader.load('assets/earth_normal.jpg', (tex) => {
          tex.encoding = THREE.LinearEncoding; tex.anisotropy = aniso;
          preUpload(tex);
          const oldNorm = sphereMat.normalMap;
          sphereMat.normalMap = tex;
          this.trackTex(tex);
          if (oldNorm && oldNorm !== tex && oldNorm.dispose) oldNorm.dispose();
        });
        tLoader.load('assets/earth_clouds.png', (tex) => {
          tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 2;
          preUpload(tex);
          const oldCloud = cloudMat.map;
          cloudMat.map = tex; cloudMat.alphaMap = tex;
          cloudMat.opacity = 0.26;
          cloudSphere.visible = true;
          this.trackTex(tex);
          if (oldCloud && oldCloud !== tex && oldCloud.dispose) oldCloud.dispose();
        });
      }

      // Warm Focused Library Instrument Light (highlights Earth relief & brass frame without bloom)
      if (!this.isLowPerf) {
        const globeSpot = new THREE.PointLight(0xffdfb0, 1.15, 5.2, 1.8);
        globeSpot.position.set(-1.15, 2.75, 1.45);
        root.add(globeSpot);
      }

      // Geographic Surface Helper: Equirectangular / Spherical Mapping (Vietnam 16N 108E <-> India 21N 79E)
      const latLonVec = (latDeg, lonDeg, r) => {
        const phi = (90 - latDeg) * (Math.PI / 180);
        const theta = (lonDeg + 180) * (Math.PI / 180);
        return new THREE.Vector3(
          -r * Math.sin(phi) * Math.cos(theta),
           r * Math.cos(phi),
           r * Math.sin(phi) * Math.sin(theta)
        );
      };
      const vnPos = latLonVec(16, 108, 0.758);
      const inPos = latLonVec(21, 79, 0.758);

      const gState = this.libraryState.globe;
      gState.guideDots = [];
      gState.arcDots = [];

      const vnMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.25, roughness: 0.25
      }));
      const vnMarker = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.042, 14, 10)), vnMat);
      vnMarker.position.copy(vnPos);
      const vnHalo = new THREE.Mesh(this.trackGeom(new THREE.RingGeometry(0.052, 0.075, 18)), vnMat);
      vnHalo.position.copy(vnPos); vnHalo.lookAt(vnPos.clone().multiplyScalar(2));
      globePivot.add(vnMarker, vnHalo);
      this.tagLibraryClickable(vnMarker, { type: 'lib_globe_vn' });
      this.tagLibraryClickable(vnHalo, { type: 'lib_globe_vn' });

      const inMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.05, roughness: 0.25
      }));
      const inMarker = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.042, 14, 10)), inMat);
      inMarker.position.copy(inPos);
      const inHalo = new THREE.Mesh(this.trackGeom(new THREE.RingGeometry(0.052, 0.075, 18)), inMat);
      inHalo.position.copy(inPos); inHalo.lookAt(inPos.clone().multiplyScalar(2));
      globePivot.add(inMarker, inHalo);
      this.tagLibraryClickable(inMarker, { type: 'lib_globe_in' });
      this.tagLibraryClickable(inHalo, { type: 'lib_globe_in' });

      // Curved Geodesic Surface Path (Dotted Indicator + Progressive Glowing Vietnam -> India Connection)
      const pathPts = 28;
      const gDotGeo = this.trackGeom(new THREE.SphereGeometry(0.011, 6, 6));
      const aDotGeo = this.trackGeom(new THREE.SphereGeometry(0.019, 8, 6));
      const gDotMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.42 }));
      const aDotMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfde68a }));
      for (let i = 1; i < pathPts; i++) {
        const t = i / pathPts;
        const vSurf = vnPos.clone().lerp(inPos, t).normalize().multiplyScalar(0.752);
        const gd = new THREE.Mesh(gDotGeo, gDotMat); gd.position.copy(vSurf);
        const ad = new THREE.Mesh(aDotGeo, aDotMat); ad.position.copy(vSurf.clone().normalize().multiplyScalar(0.758));
        ad.visible = false;
        globePivot.add(gd, ad);
        gState.guideDots.push(gd);
        gState.arcDots.push(ad);
      }

      // Floating Golden Celestial Nameplate ("ESTELLE") revealed ONLY after Vietnam -> India completes
      const eC = document.createElement('canvas'); eC.width = 512; eC.height = 128;
      const eCtx = eC.getContext('2d');
      eCtx.clearRect(0, 0, 512, 128);
      eCtx.strokeStyle = 'rgba(253, 230, 138, 0.85)'; eCtx.lineWidth = 3; eCtx.strokeRect(10, 10, 492, 108);
      eCtx.fillStyle = '#fffbeb'; eCtx.shadowColor = '#f59e0b'; eCtx.shadowBlur = 18;
      eCtx.font = '700 54px Georgia, serif'; eCtx.textAlign = 'center'; eCtx.textBaseline = 'middle';
      eCtx.fillText('E · S · T · E · L · L · E', 256, 66);
      const eTex = this.trackTex(new THREE.CanvasTexture(eC)); eTex.encoding = THREE.sRGBEncoding;
      const estelleMat = this.trackMat(new THREE.MeshBasicMaterial({
        map: eTex, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false
      }));
      const estelleCrest = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(1.75, 0.44)), estelleMat);
      estelleCrest.position.set(0, 2.52, 0);
      estelleCrest.visible = false;
      root.add(estelleCrest);

      sphereTilt.add(globePivot);
      gimbal.add(meridian, meridianInner, sphereTilt);
      root.add(
        contactShadow, plinthBase, plinth, collar, brassFlange, stem, stemRing, hubCap,
        horizonRing, horizonRim, horizonInnerRim, saddleL, saddleR, gimbal
      );
      libGrp.add(root);

      gState.wx = lx + gx; gState.wz = lz + gz; gState.wy = -1.20 + 0.48;
      gState.root = root; gState.pivot = globePivot; gState.meridian = gimbal; gState.outerRing = outerEq;
      gState.sphereMat = sphereMat; gState.cloudMat = cloudMat; gState.ringMat = eqMat;
      gState.vnMarker = vnMarker; gState.vnMat = vnMat;
      gState.inMarker = inMarker; gState.inMat = inMat;
      gState.estelleCrest = estelleCrest; gState.estelleMat = estelleMat;

      this.tagLibraryClickable(root, { type: 'lib_globe' });
      this.addCircleCollider(lx + gx, lz + gz, 1.15);
    }

    buildLibraryMechanicalOrrery(libGrp, lx, lz, mats) {
      const ox = 5.2, oz = 5.4;
      const root = new THREE.Group();
      root.position.set(ox, 0.48, oz);

      // Octagonal Stone & Brushed Bronze Instrument Pedestal
      const plinth = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.92, 1.06, 0.72, 8)), mats.stoneDark);
      plinth.position.y = 0.36;
      const table = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(1.12, 1.02, 0.14, 16)), mats.bronze);
      table.position.y = 0.79;
      const rimTrim = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.12, 0.032, 8, 32)), mats.gold);
      rimTrim.rotation.x = Math.PI * 0.5; rimTrim.position.y = 0.86;
      root.add(plinth, table, rimTrim);

      // Open Brass Gearwork Housing + Turning Hand Crank
      const driveGear = this.buildToothedGearMesh(0.46, 0.09, 14, mats.gold);
      driveGear.rotation.x = Math.PI * 0.5; driveGear.position.y = 0.94;
      const bevelGear = this.buildToothedGearMesh(0.24, 0.08, 10, mats.bronze);
      bevelGear.position.set(-0.56, 0.98, 0); bevelGear.rotation.z = Math.PI * 0.5;

      const crankGrp = new THREE.Group(); crankGrp.position.set(-0.92, 0.98, 0);
      const crankShaft = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 8)), mats.bronze);
      crankShaft.rotation.z = Math.PI * 0.5; crankShaft.position.x = 0.36;
      const crankArm = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.05, 0.34, 0.06)), mats.gold);
      crankArm.position.y = 0.16;
      const crankGrip = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.042, 0.042, 0.20, 10)), mats.wood);
      crankGrip.rotation.z = Math.PI * 0.5; crankGrip.position.set(-0.10, 0.31, 0);
      crankGrp.add(crankShaft, crankArm, crankGrip);

      // Central Brass Spindle & Illuminated Brass Sun Core
      const col = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.065, 0.095, 0.92, 12)), mats.gold);
      col.position.y = 1.38;
      const sunMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.95, roughness: 0.20, metalness: 0.35
      }));
      const sunOrb = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.22, 18, 14)), sunMat);
      sunOrb.position.y = 1.92;
      const sunRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.30, 0.014, 6, 28)), mats.gold);
      sunRing.rotation.x = Math.PI * 0.36; sunOrb.add(sunRing);
      root.add(driveGear, bevelGear, crankGrp, col, sunOrb);

      // Three Independent Controllable Brass Orbital Rings & Alignment Markers ("THE CELESTIAL ALIGNMENT")
      const planetCfgs = [
        { radius: 0.56, size: 0.068, col: 0x38bdf8, speed: 1.0, tilt: 0.04, hasMoon: false, hasRing: false },
        { radius: 0.88, size: 0.088, col: 0xeab308, speed: 1.0, tilt: -0.04, hasMoon: true, hasRing: false },
        { radius: 1.24, size: 0.108, col: 0xf472b6, speed: 1.0, tilt: 0.05, hasMoon: false, hasRing: true }
      ];
      const oState = this.libraryState.orrery;
      // Subtle Visual Hint: Golden Alignment Sight Needle pointing straight along +X (target angle = 0)
      const guideMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.8
      }));
      const alignGuide = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.36, 0.016, 0.024)), guideMat);
      alignGuide.position.set(0.72, 1.56, 0);
      const guideTip = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.048, 0.14, 6)), guideMat);
      guideTip.rotation.z = -Math.PI * 0.5; guideTip.position.set(1.42, 1.56, 0);
      root.add(alignGuide, guideTip);
      oState.alignGuideMat = guideMat;

      planetCfgs.forEach((pc, idx) => {
        const ringY = 1.54 + idx * 0.11;
        const tiltGrp = new THREE.Group();
        tiltGrp.position.y = 1.92;
        tiltGrp.rotation.x = pc.tilt;

        const rMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: 0xb48a3e, emissive: 0x78350f, emissiveIntensity: 0.16, roughness: 0.32, metalness: 0.82
        }));
        const trackRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(pc.radius, 0.016, 8, 38)), rMat);
        trackRing.rotation.x = Math.PI * 0.5;
        tiltGrp.add(trackRing);

        const armPivot = new THREE.Group();
        armPivot.rotation.y = oState.ringAngles[idx] || 0;
        const spoke = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(pc.radius, 0.020, 0.024)), mats.bronze);
        spoke.position.set(pc.radius * 0.5, -(1.92 - ringY), 0);
        const riser = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.014, 0.014, 1.92 - ringY, 6)), mats.bronze);
        riser.position.set(pc.radius, -(1.92 - ringY) * 0.5, 0);

        const pMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: pc.col, roughness: 0.34, metalness: 0.25, emissive: pc.col, emissiveIntensity: 0.24
        }));
        const pMesh = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(pc.size, 16, 12)), pMat);
        pMesh.position.set(pc.radius, 0, 0);
        armPivot.add(spoke, riser, pMesh);

        let moonPivot = null;
        if (pc.hasMoon) {
          moonPivot = new THREE.Group(); moonPivot.position.copy(pMesh.position);
          const moonArm = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.15, 0.008, 0.01)), mats.bronze);
          moonArm.position.x = 0.075;
          const moonOrb = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.026, 8, 8)),
            this.trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5, emissive: 0x94a3b8, emissiveIntensity: 0.18 })));
          moonOrb.position.x = 0.15;
          moonPivot.add(moonArm, moonOrb);
          armPivot.add(moonPivot);
        }
        if (pc.hasRing) {
          const satRing = new THREE.Mesh(this.trackGeom(new THREE.RingGeometry(0.145, 0.22, 22)),
            this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfde68a, side: THREE.DoubleSide, roughness: 0.35, metalness: 0.65 })));
          satRing.rotation.x = Math.PI * 0.42; satRing.position.copy(pMesh.position);
          armPivot.add(satRing);
        }

        tiltGrp.add(armPivot);
        root.add(tiltGrp);
        oState.ringMats.push(rMat);
        oState.planets.push({ armPivot, moonPivot, pMat, baseCol: pc.col, speed: pc.speed });
        this.tagLibraryClickable(trackRing, { type: 'lib_orrery_ring', index: idx });
        this.tagLibraryClickable(pMesh, { type: 'lib_orrery_ring', index: idx });
      });

      // Glowing Celestial Constellation Revealed ONLY Upon Complete Orrery Alignment
      const cGrp = new THREE.Group();
      cGrp.position.set(0, 2.85, 0);
      cGrp.visible = false;
      const cMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.0 }));
      const starPts = [
        new THREE.Vector3(-0.75, 0.25, 0), new THREE.Vector3(-0.32, 0.52, 0.12),
        new THREE.Vector3(0.0, 0.15, 0), new THREE.Vector3(0.36, 0.56, -0.10),
        new THREE.Vector3(0.76, 0.22, 0), new THREE.Vector3(0.0, -0.25, 0.08)
      ];
      const sGeo = this.trackGeom(new THREE.OctahedronGeometry(0.055, 0));
      for (const sp of starPts) {
        const sm = new THREE.Mesh(sGeo, cMat); sm.position.copy(sp); cGrp.add(sm);
      }
      const lGeo = this.trackGeom(new THREE.BufferGeometry().setFromPoints([
        starPts[0], starPts[1], starPts[1], starPts[2], starPts[2], starPts[3], starPts[3], starPts[4],
        starPts[1], starPts[5], starPts[3], starPts[5]
      ]));
      const cLines = new THREE.LineSegments(lGeo, this.trackMat(new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.85 })));
      cGrp.add(cLines);
      root.add(cGrp);
      oState.constellationGroup = cGrp;
      oState.constellationMat = cMat;

      libGrp.add(root);
      oState.wx = lx + ox; oState.wz = lz + oz; oState.wy = -1.20 + 0.48;
      oState.root = root; oState.crankGroup = crankGrp; oState.driveGear = driveGear; oState.bevelGear = bevelGear; oState.sunMat = sunMat;

      this.tagLibraryClickable(root, { type: 'lib_orrery' });
      this.addCircleCollider(lx + ox, lz + oz, 1.24);
    }

    buildLibraryMusicalChandelier(libGrp, lx, lz, mats) {
      const cz = -1.2;
      // Physical Architectural Transverse Stone & Bronze Ceiling Arch supporting the Chandelier
      const archCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-11.4, 5.2, 0),
        new THREE.Vector3(-6.2, 8.3, 0),
        new THREE.Vector3(0, 9.1, 0),
        new THREE.Vector3(6.2, 8.3, 0),
        new THREE.Vector3(11.4, 5.2, 0)
      ]);
      const archRib = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(archCurve, 26, 0.24, 8, false)), mats.stoneDark);
      archRib.position.z = cz;
      const keyBoss = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.46, 0.34, 0.36, 12)), mats.bronze);
      keyBoss.position.set(0, 8.95, cz);
      libGrp.add(archRib, keyBoss);

      const root = new THREE.Group();
      root.position.set(0, 8.85, cz);

      // Central Forged Brass Drop Rod + Double Tier Bronze Crown Frames
      const rod = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.042, 0.042, 2.75, 10)), mats.bronze);
      rod.position.y = -1.38;
      const upperRing = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.88, 0.036, 8, 28)), mats.gold);
      upperRing.rotation.x = Math.PI * 0.5; upperRing.position.y = -1.95;
      const mainHoop = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.76, 0.052, 8, 36)), mats.bronze);
      mainHoop.rotation.x = Math.PI * 0.5; mainHoop.position.y = -2.65;
      const lowerFilial = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.18, 0.42, 8)), mats.gold);
      lowerFilial.rotation.x = Math.PI; lowerFilial.position.y = -2.92;
      root.add(rod, upperRing, mainHoop, lowerFilial);

      // 6 Radial Bronze Struts + Soft Warm Candle Sconces (single shared PointLight for mobile efficiency)
      const candleMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.72 }));
      const flameMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xfffbeb, emissive: 0xf59e0b, emissiveIntensity: 1.35, roughness: 0.25
      }));
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const sx = Math.cos(ang) * 1.72, sz = Math.sin(ang) * 1.72;
        const spoke = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.016, 0.016, 1.72, 6)), mats.bronze);
        spoke.rotation.z = Math.PI * 0.5; spoke.rotation.y = -ang;
        spoke.position.set(sx * 0.5, -2.65, sz * 0.5);
        const candle = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.036, 0.042, 0.22, 8)), candleMat);
        candle.position.set(sx, -2.48, sz);
        const flame = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.028, 0.09, 6)), flameMat);
        flame.position.set(sx, -2.32, sz);
        root.add(spoke, candle, flame);
      }

      const chandLight = new THREE.PointLight(0xfde68a, 0.68, 15, 1.5);
      chandLight.position.set(0, -2.8, 0);
      root.add(chandLight);

      // 7 Faceted Hanging Harmonic Crystals (Individually Touch/Click Interactive -> Distinct Musical Notes)
      const crystalConfigs = [
        { hex: 0xbae6fd, note: 523.25, label: 'Crystal I · C5' },
        { hex: 0xa5f3fc, note: 587.33, label: 'Crystal II · D5' },
        { hex: 0xfde68a, note: 659.25, label: 'Crystal III · E5' },
        { hex: 0xfbcfe8, note: 783.99, label: 'Crystal IV · G5' },
        { hex: 0xddd6fe, note: 880.00, label: 'Crystal V · A5' },
        { hex: 0xa7f3d0, note: 987.77, label: 'Crystal VI · B5' },
        { hex: 0xfed7aa, note: 1174.66, label: 'Crystal VII · D6' }
      ];
      const prismTopG = this.trackGeom(new THREE.CylinderGeometry(0.04, 0.14, 0.22, 6));
      const prismBodyG = this.trackGeom(new THREE.CylinderGeometry(0.14, 0.015, 0.44, 6));
      const wireG = this.trackGeom(new THREE.CylinderGeometry(0.01, 0.01, 1.18, 6));
      const hitCapG = this.trackGeom(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 8));
      const hitCapMat = this.trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.001, depthWrite: false }));

      const cState = this.libraryState.chandelier;
      crystalConfigs.forEach((cc, i) => {
        const ang = (i / 7) * Math.PI * 2 + 0.25;
        const rad = 1.48;
        const dropLen = 1.05 + (i % 2) * 0.26;
        const hangPivot = new THREE.Group();
        hangPivot.position.set(Math.cos(ang) * rad, -2.65, Math.sin(ang) * rad);

        const stem = new THREE.Mesh(wireG, mats.gold);
        stem.scale.y = dropLen / 1.18;
        stem.position.y = -dropLen * 0.5;

        const cMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: cc.hex, emissive: cc.hex, emissiveIntensity: 0.22,
          roughness: 0.10, metalness: 0.22, transparent: true, opacity: 0.90
        }));
        const topCut = new THREE.Mesh(prismTopG, cMat);
        topCut.position.y = -dropLen - 0.11;
        const botCut = new THREE.Mesh(prismBodyG, cMat);
        botCut.position.y = -dropLen - 0.44;
        const ringCap = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.145, 0.012, 6, 16)), mats.gold);
        ringCap.rotation.x = Math.PI * 0.5; ringCap.position.y = -dropLen - 0.22;

        // Generous mobile-friendly raycast target closely enveloping only this crystal drop
        const hitCap = new THREE.Mesh(hitCapG, hitCapMat);
        hitCap.position.y = -dropLen - 0.28;

        hangPivot.add(stem, topCut, botCut, ringCap, hitCap);
        root.add(hangPivot);

        this.tagLibraryClickable(hangPivot, { type: 'lib_chandelier_crystal', index: i });
        cState.crystals.push({
          id: i, hangPivot, mat: cMat, baseColor: cc.hex, note: cc.note, label: cc.label,
          flash: 0, swayX: 0, swayZ: 0, velX: 0, velZ: 0
        });
      });

      libGrp.add(root);
      cState.wx = lx; cState.wz = lz + cz; cState.wy = -1.20 + 0.48;
      cState.root = root; cState.light = chandLight;
    }

    createFloorRuneTexture(symIdx, isEmissive) {
      const sz = 256, mid = 128;
      const c = document.createElement('canvas'); c.width = sz; c.height = sz;
      const ctx = c.getContext('2d');
      ctx.fillStyle = isEmissive ? '#000000' : '#182635';
      ctx.fillRect(0, 0, sz, sz);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';

      const drawGlyphPaths = () => {
        // Outer seal ring (100% continuous around entire perimeter)
        ctx.beginPath(); ctx.arc(mid, mid, 102, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(mid, mid, 88, 0, Math.PI * 2); ctx.stroke();

        if (symIdx === 0) {
          // Hexagon + inner triangle triad
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
            const x = mid + Math.cos(a) * 62, y = mid + Math.sin(a) * 62;
            if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.closePath(); ctx.stroke();
          ctx.beginPath();
          for (let k = 0; k < 6; k += 2) {
            const a = (k / 6) * Math.PI * 2 - Math.PI * 0.5;
            const x = mid + Math.cos(a) * 62, y = mid + Math.sin(a) * 62;
            if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.closePath(); ctx.stroke();
        } else if (symIdx === 1) {
          // Crescent Moon
          ctx.beginPath(); ctx.arc(mid - 10, mid, 50, 0.35, Math.PI * 1.65); ctx.stroke();
          ctx.beginPath(); ctx.arc(mid + 16, mid, 38, 0.50, Math.PI * 1.50); ctx.stroke();
        } else if (symIdx === 2) {
          // 4-Point Compass Star + Inner Ring
          ctx.beginPath();
          ctx.moveTo(mid, 52); ctx.lineTo(mid + 18, mid - 18); ctx.lineTo(204, mid); ctx.lineTo(mid + 18, mid + 18);
          ctx.lineTo(mid, 204); ctx.lineTo(mid - 18, mid + 18); ctx.lineTo(52, mid); ctx.lineTo(mid - 18, mid - 18);
          ctx.closePath(); ctx.stroke();
          ctx.beginPath(); ctx.arc(mid, mid, 20, 0, Math.PI * 2); ctx.stroke();
        } else if (symIdx === 3) {
          // Triple Tide Waves
          for (const oy of [-24, 0, 24]) {
            ctx.beginPath();
            for (let sx = 64; sx <= 192; sx += 4) {
              const wy = mid + oy + Math.sin((sx - 64) * 0.098) * 11;
              if (sx === 64) ctx.moveTo(sx, wy); else ctx.lineTo(sx, wy);
            }
            ctx.stroke();
          }
        } else if (symIdx === 4) {
          // Nested Diamonds & Cardinal Points
          for (const r of [64, 34]) {
            ctx.beginPath();
            ctx.moveTo(mid, mid - r); ctx.lineTo(mid + r, mid); ctx.lineTo(mid, mid + r); ctx.lineTo(mid - r, mid);
            ctx.closePath(); ctx.stroke();
          }
        } else {
          // Sunburst & 8 Rays
          ctx.beginPath(); ctx.arc(mid, mid, 28, 0, Math.PI * 2); ctx.stroke();
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(mid + Math.cos(ang) * 40, mid + Math.sin(ang) * 40);
            ctx.lineTo(mid + Math.cos(ang) * 66, mid + Math.sin(ang) * 66);
            ctx.stroke();
          }
        }
      };

      if (isEmissive) {
        // Soft golden outer glow pass along every curve, then crisp golden-white core stroke!
        ctx.shadowBlur = 18; ctx.shadowColor = '#fde68a';
        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 10;
        drawGlyphPaths();
        ctx.shadowBlur = 8; ctx.shadowColor = '#ffffff';
        ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = 5.5;
        drawGlyphPaths();
      } else {
        ctx.strokeStyle = '#a27b3c'; ctx.lineWidth = 6;
        drawGlyphPaths();
      }

      const tex = this.trackTex(new THREE.CanvasTexture(c));
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createSoftRadialGlowTexture() {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0.0, 'rgba(255, 251, 235, 1.0)');
      g.addColorStop(0.35, 'rgba(253, 230, 138, 0.72)');
      g.addColorStop(0.72, 'rgba(251, 191, 36, 0.24)');
      g.addColorStop(1.0, 'rgba(251, 191, 36, 0.0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
      const tex = this.trackTex(new THREE.CanvasTexture(c));
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    buildLibrarySecretFloor(libGrp, lx, lz, mats) {
      const fx = 0.0, fz = -1.6;
      const root = new THREE.Group();
      root.position.set(fx, 0.484, fz);

      const glowTex = this.createSoftRadialGlowTexture();
      const baseDisc = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(2.68, 2.76, 0.02, 32)), mats.stoneDark);
      root.add(baseDisc);

      // Soft Floor-Wide Golden-White Illumination Wash (activates gradually upon puzzle completion)
      const floorWashMat = this.trackMat(new THREE.MeshBasicMaterial({
        map: glowTex, color: 0xfffbeb, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const floorWash = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(4.8, 32)), floorWashMat);
      floorWash.rotation.x = -Math.PI * 0.5; floorWash.position.y = 0.008;
      root.add(floorWash);

      for (const rRing of [2.62, 1.16, 0.72]) {
        const ringM = this.trackMat(new THREE.MeshStandardMaterial({
          color: 0xa68344, emissive: 0xfde68a, emissiveIntensity: 0.14, roughness: 0.34, metalness: 0.78
        }));
        const ring = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(rRing, 0.032, 6, 40)), ringM);
        ring.rotation.x = Math.PI * 0.5; ring.position.y = 0.018;
        root.add(ring);
        this.libraryState.floorPuzzle.rings.push(ringM);
      }

      // Dedicated Planar Disc for Central Mandala (crisp 1:1 planar UV mapping)
      const centerMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: this.createFloorRuneTexture(2, false),
        emissive: 0xfffbeb,
        emissiveMap: this.createFloorRuneTexture(2, true),
        emissiveIntensity: 0.25,
        roughness: 0.42, metalness: 0.25
      }));
      const centerBase = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.68, 0.70, 0.022, 24)), mats.stoneDark);
      centerBase.position.y = 0.011;
      const centerDisc = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.66, 32)), centerMat);
      centerDisc.rotation.x = -Math.PI * 0.5; centerDisc.position.y = 0.024;
      root.add(centerBase, centerDisc);
      this.tagLibraryClickable(centerDisc, { type: 'lib_floor_start' });

      // 6 Geometric Floor Symbol Seals (dedicated planar top symbol discs + outer soft glow halos + radial channels)
      const fNotes = [329.63, 392.00, 440.00, 493.88, 587.33, 659.25];
      const padBaseG = this.trackGeom(new THREE.CylinderGeometry(0.45, 0.49, 0.022, 8));
      const padDiscG = this.trackGeom(new THREE.CircleGeometry(0.43, 32));
      const padHaloG = this.trackGeom(new THREE.CircleGeometry(0.74, 24));
      const padRimG = this.trackGeom(new THREE.TorusGeometry(0.46, 0.022, 6, 16));
      const spokeG = this.trackGeom(new THREE.BoxGeometry(0.06, 0.012, 0.86));
      const fpState = this.libraryState.floorPuzzle;

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
        const tx = Math.cos(ang) * 1.86, tz = Math.sin(ang) * 1.86;
        const fMap = this.createFloorRuneTexture(i, false);
        const fEmMap = this.createFloorRuneTexture(i, true);
        const tMat = this.trackMat(new THREE.MeshStandardMaterial({
          map: fMap, emissive: 0xfffbeb, emissiveMap: fEmMap,
          emissiveIntensity: 0.16, roughness: 0.40, metalness: 0.22
        }));
        const haloMat = this.trackMat(new THREE.MeshBasicMaterial({
          map: glowTex, color: 0xfde68a, transparent: true, opacity: 0.0,
          blending: THREE.AdditiveBlending, depthWrite: false
        }));
        const spokeMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: 0x7a5f32, emissive: 0xfde68a, emissiveIntensity: 0.12, roughness: 0.38, metalness: 0.72
        }));

        const padBase = new THREE.Mesh(padBaseG, mats.stoneDark);
        padBase.position.set(tx, 0.011, tz); padBase.rotation.y = -ang + Math.PI * 0.5;
        const disc = new THREE.Mesh(padDiscG, tMat);
        disc.rotation.x = -Math.PI * 0.5; disc.rotation.z = ang - Math.PI * 0.5;
        disc.position.set(tx, 0.024, tz);
        const halo = new THREE.Mesh(padHaloG, haloMat);
        halo.rotation.x = -Math.PI * 0.5; halo.position.set(tx, 0.013, tz);
        const rim = new THREE.Mesh(padRimG, mats.bronze);
        rim.rotation.x = Math.PI * 0.5; rim.position.set(tx, 0.022, tz);
        const spoke = new THREE.Mesh(spokeG, spokeMat);
        spoke.position.set(Math.cos(ang) * 1.15, 0.013, Math.sin(ang) * 1.15);
        spoke.rotation.y = -ang + Math.PI * 0.5;

        root.add(padBase, disc, halo, rim, spoke);
        this.tagLibraryClickable(disc, { type: 'lib_floor_tile', index: i });
        this.tagLibraryClickable(padBase, { type: 'lib_floor_tile', index: i });
        fpState.spokes.push(spokeMat);
        fpState.tiles.push({
          id: i, wx: lx + fx + tx, wz: lz + fz + tz, mat: tMat, haloMat, spokeMat, disc,
          flash: 0, lockedLit: false, note: fNotes[i]
        });
      }

      // Pooled Lightweight 3D Fireworks System (upper Library atrium bursts after 6-seal completion)
      const fwCount = this.isLowPerf ? 280 : 480;
      const fwPos = new Float32Array(fwCount * 3);
      const fwCol = new Float32Array(fwCount * 3);
      const fwVel = [];
      for (let i = 0; i < fwCount; i++) {
        fwPos[i * 3] = 0; fwPos[i * 3 + 1] = -20; fwPos[i * 3 + 2] = 0;
        fwCol[i * 3] = 1; fwCol[i * 3 + 1] = 0.9; fwCol[i * 3 + 2] = 0.6;
        fwVel.push({ vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
      }
      const fwGeo = this.trackGeom(new THREE.BufferGeometry());
      fwGeo.setAttribute('position', new THREE.BufferAttribute(fwPos, 3));
      fwGeo.setAttribute('color', new THREE.BufferAttribute(fwCol, 3));
      const fwMat = this.trackMat(new THREE.PointsMaterial({
        size: 0.48, map: glowTex, vertexColors: true, transparent: true, opacity: 0.96,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const fwPoints = new THREE.Points(fwGeo, fwMat);
      fwPoints.visible = false;
      fwPoints.frustumCulled = false;

      const fwLight = new THREE.PointLight(0xfffbeb, 0.0, 32, 1.35);
      fwLight.position.set(0, 6.2, -1.6);
      libGrp.add(root, fwPoints, fwLight);

      fpState.wx = lx + fx; fpState.wz = lz + fz; fpState.wy = -1.20 + 0.48;
      fpState.centerMat = centerMat;
      fpState.floorWashMat = floorWashMat;
      fpState.fireworkLight = fwLight;
      fpState.fireworks = { points: fwPoints, geo: fwGeo, mat: fwMat, pos: fwPos, col: fwCol, vel: fwVel, cursor: 0, count: fwCount };
    }

    buildLibraryEnchantedWindows(libGrp, lx, lz, mats) {
      const winShader = this.trackMat(new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPrevScene: { value: 0 },
          uCurrScene: { value: 0 },
          uBlend: { value: 1.0 }
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = vec2((position.x + 0.95) / 1.90, (position.y + 1.25) / 3.45);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uTime;
          uniform float uPrevScene;
          uniform float uCurrScene;
          uniform float uBlend;

          float hash21(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          float starGrid(vec2 p, float scale) {
            vec2 g = p * vec2(1.0, 1.816) * scale;
            vec2 id = floor(g);
            vec2 f = fract(g) - 0.5;
            float n = hash21(id);
            if (n < 0.80) return 0.0;
            float tw = 0.52 + 0.48 * sin(uTime * (1.5 + n * 2.8) + n * 18.0);
            vec2 ofs = (vec2(fract(n * 19.3), fract(n * 47.1)) - 0.5) * 0.48;
            float d = length(f - ofs);
            return smoothstep(0.11, 0.0, d) * tw;
          }

          float softCloudBand(vec2 uv, float speed, float yBase, float thickness) {
            float x = uv.x * 4.2 + uTime * speed;
            float wave = sin(x) * 0.5 + sin(x * 2.13 + 1.4) * 0.3 + cos(x * 3.7 - 0.8) * 0.2;
            float dy = abs(uv.y - (yBase + wave * 0.035));
            return exp(-pow(dy / thickness, 2.0));
          }

          vec3 evalVista(vec2 uv, float sid) {
            vec2 aspect = vec2(1.0, 1.816);

            // 0: Morning Sunrise
            vec3 cSunrise = mix(vec3(0.92, 0.58, 0.40), vec3(0.28, 0.54, 0.84), smoothstep(0.24, 0.94, uv.y));
            cSunrise = mix(cSunrise, vec3(0.96, 0.76, 0.50), exp(-abs(uv.y - 0.28) * 10.0) * 0.42);
            vec2 sunPos0 = vec2(0.50, 0.41);
            float dSun0 = length((uv - sunPos0) * aspect);
            cSunrise += vec3(0.98, 0.84, 0.54) * exp(-dSun0 * 5.2) * 0.45;
            cSunrise = mix(cSunrise, vec3(1.0, 0.96, 0.80), smoothstep(0.115, 0.092, dSun0));
            float rayAngle = atan(uv.x - sunPos0.x, max(0.02, uv.y - sunPos0.y));
            float rays = (0.5 + 0.5 * sin(rayAngle * 11.0 + uTime * 0.18)) * smoothstep(0.28, 0.68, uv.y) * exp(-dSun0 * 1.9);
            cSunrise += vec3(1.0, 0.86, 0.62) * rays * 0.14;
            float cloud0 = softCloudBand(uv, 0.022, 0.60, 0.048) + softCloudBand(uv + vec2(0.4, 0.0), -0.015, 0.74, 0.042) * 0.7;
            cSunrise = mix(cSunrise, vec3(0.98, 0.86, 0.76), clamp(cloud0 * 0.36, 0.0, 0.48) * smoothstep(0.30, 0.48, uv.y));
            float ridge0 = 0.25 + 0.028 * sin(uv.x * 5.2 + 0.4) + 0.012 * cos(uv.x * 11.5);
            if (uv.y < ridge0) {
              vec3 mistHill = vec3(0.26, 0.31, 0.44);
              vec3 morningWater = mix(vec3(0.18, 0.32, 0.48), vec3(0.40, 0.48, 0.58), uv.y / 0.19);
              float waterBand0 = step(uv.y, 0.185);
              float rip0 = sin(uv.y * 95.0 - uTime * 1.8) * 0.018;
              float spec0 = exp(-abs(uv.x - 0.50 + rip0) * 11.0);
              cSunrise = mix(mistHill, morningWater + vec3(0.98, 0.82, 0.52) * spec0 * 0.55, waterBand0);
            }

            // 1: Evening Sunset
            vec3 cSunset = mix(vec3(0.86, 0.30, 0.24), vec3(0.19, 0.11, 0.34), smoothstep(0.22, 0.94, uv.y));
            cSunset = mix(cSunset, vec3(0.98, 0.52, 0.18), exp(-abs(uv.y - 0.24) * 10.5) * 0.62);
            vec2 sunPos1 = vec2(0.47, 0.33);
            float dSun1 = length((uv - sunPos1) * aspect);
            cSunset += vec3(1.0, 0.56, 0.22) * exp(-dSun1 * 5.8) * 0.68;
            cSunset = mix(cSunset, vec3(1.0, 0.86, 0.48), smoothstep(0.12, 0.095, dSun1));
            float cl1a = softCloudBand(uv, 0.028, 0.50, 0.044);
            float cl1b = softCloudBand(uv + vec2(0.25, 0.0), 0.018, 0.68, 0.048);
            cSunset = mix(cSunset, vec3(0.22, 0.10, 0.25), clamp(cl1a * 0.56 + cl1b * 0.46, 0.0, 0.62));
            cSunset += vec3(0.98, 0.48, 0.20) * cl1a * smoothstep(0.54, 0.44, uv.y) * 0.42;
            float ridge1 = 0.22 + 0.024 * sin(uv.x * 4.5 + 1.8);
            if (uv.y < ridge1) {
              vec3 duskWater = vec3(0.11, 0.07, 0.18);
              float waterBand1 = step(uv.y, 0.175);
              float rip1 = sin(uv.y * 85.0 - uTime * 2.1 + uv.x * 8.0) * 0.022;
              float spec1 = exp(-abs(uv.x - 0.47 + rip1) * 12.0);
              cSunset = mix(vec3(0.09, 0.05, 0.14), duskWater + vec3(0.98, 0.52, 0.20) * spec1 * 0.68, waterBand1);
            }

            // 2: Northern Lights / Aurora Borealis
            vec3 cAurora = mix(vec3(0.015, 0.05, 0.12), vec3(0.01, 0.025, 0.075), uv.y);
            cAurora += vec3(0.84, 0.94, 1.0) * (starGrid(uv, 14.0) + starGrid(uv + 0.31, 22.0) * 0.6) * smoothstep(0.24, 0.46, uv.y) * 0.72;
            float ribbonX = uv.x * 4.4 + sin(uv.y * 2.8 + uTime * 0.32) * 0.65;
            float striate1 = 0.52 + 0.48 * sin(uv.x * 28.0 + uTime * 0.9 + sin(uv.y * 5.0));
            float striate2 = 0.52 + 0.48 * cos(uv.x * 22.0 - uTime * 0.75 + uv.y * 4.0);
            float curtain1 = exp(-pow((uv.y - (0.54 + 0.09 * sin(ribbonX + uTime * 0.42))) * 7.0, 2.0)) * striate1;
            float curtain2 = exp(-pow((uv.y - (0.68 + 0.08 * cos(uv.x * 5.6 - uTime * 0.35))) * 6.2, 2.0)) * striate2;
            float arcMask = smoothstep(0.24, 0.36, uv.y);
            cAurora += vec3(0.10, 0.92, 0.58) * curtain1 * arcMask * 0.92;
            cAurora += vec3(0.18, 0.72, 0.92) * curtain2 * arcMask * 0.62;
            cAurora += vec3(0.56, 0.24, 0.86) * curtain2 * smoothstep(0.56, 0.82, uv.y) * 0.55;
            float fjord = 0.22 + 0.042 * sin(uv.x * 6.8 + 0.9) + 0.020 * cos(uv.x * 16.0);
            if (uv.y < fjord) {
              vec3 darkFjord = vec3(0.02, 0.045, 0.085);
              float waterBand = step(uv.y, 0.145);
              float aurRef = exp(-abs(uv.x - 0.52 + sin(uv.y * 70.0 + uTime) * 0.02) * 6.5) * curtain1;
              cAurora = mix(vec3(0.015, 0.025, 0.05), darkFjord + vec3(0.10, 0.74, 0.50) * aurRef * 0.48, waterBand);
            }

            // 3: Night with Moon and Stars
            vec3 cNight = mix(vec3(0.02, 0.045, 0.14), vec3(0.01, 0.02, 0.065), uv.y);
            float mwBand = exp(-pow((uv.y - (0.48 + uv.x * 0.32)) * 4.5, 2.0));
            cNight += vec3(0.06, 0.09, 0.18) * mwBand * 0.55;
            float stars = starGrid(uv, 13.0) + starGrid(uv + 0.37, 21.0) * 0.8 + starGrid(uv + 0.71, 31.0) * 0.5;
            cNight += vec3(0.92, 0.96, 1.0) * stars * smoothstep(0.22, 0.44, uv.y);
            vec2 mPos = vec2(0.58, 0.71);
            vec2 mDelta = (uv - mPos) * aspect;
            float mDist = length(mDelta);
            cNight += vec3(0.52, 0.72, 0.98) * exp(-mDist * 7.2) * 0.55;
            float mDisc = smoothstep(0.125, 0.112, mDist);
            float mTex = 0.86 + 0.14 * sin(mDelta.x * 38.0 + sin(mDelta.y * 34.0)) * cos(mDelta.y * 28.0);
            cNight = mix(cNight, vec3(0.98, 0.97, 0.90) * mTex, mDisc);
            float mtn = 0.21 + 0.036 * abs(sin(uv.x * 5.0 + 0.3)) + 0.016 * sin(uv.x * 14.0);
            if (uv.y < mtn) {
              vec3 nightSea = vec3(0.015, 0.035, 0.085);
              float waterMask = step(uv.y, 0.155);
              float rip3 = sin(uv.y * 90.0 + uTime * 1.6) * 0.018;
              float mSpec = exp(-abs(uv.x - mPos.x + rip3) * 14.0);
              cNight = mix(vec3(0.015, 0.022, 0.05), nightSea + vec3(0.68, 0.84, 1.0) * mSpec * 0.62, waterMask);
            }

            float w0 = 1.0 - min(1.0, abs(sid - 0.0));
            float w1m = 1.0 - min(1.0, abs(sid - 1.0));
            float w2m = 1.0 - min(1.0, abs(sid - 2.0));
            float w3m = 1.0 - min(1.0, abs(sid - 3.0));
            return cSunrise * w0 + cSunset * w1m + cAurora * w2m + cNight * w3m;
          }

          void main() {
            vec3 colPrev = evalVista(vUv, uPrevScene);
            vec3 colCurr = evalVista(vUv, uCurrScene);
            vec3 col = mix(colPrev, colCurr, smoothstep(0.0, 1.0, uBlend));
            float vignette = smoothstep(0.0, 0.07, vUv.x) * smoothstep(1.0, 0.93, vUv.x) * smoothstep(0.0, 0.06, vUv.y);
            col *= (0.80 + 0.20 * vignette);
            gl_FragColor = vec4(col, 1.0);
          }
        `
      }));

      // Position West Alcove Window cleanly below West Wing ceiling and East Atrium Window clearly above the stair bulkhead
      const winSpecs = [
        { id: 0, dx: -10.98, dy: 1.58, dz: -1.6, rotY: Math.PI * 0.5, scale: 0.66, label: 'West Alcove Window' },
        { id: 1, dx:  10.98, dy: 5.55, dz:  0.8, rotY: -Math.PI * 0.5, scale: 1.0, label: 'East Atrium Window' },
        { id: 2, dx: -10.98, dy: 5.85, dz:  0.4, rotY: Math.PI * 0.5, scale: 1.0, label: 'Upper West Gallery Window' }
      ];

      // Single unified arched ShapeGeometry eliminates UV seams across the arch junction
      const winShape = new THREE.Shape();
      winShape.moveTo(-0.95, -1.25);
      winShape.lineTo(0.95, -1.25);
      winShape.lineTo(0.95, 1.25);
      winShape.absarc(0, 1.25, 0.95, 0, Math.PI, false);
      winShape.lineTo(-0.95, -1.25);
      const unifiedPaneG = this.trackGeom(new THREE.ShapeGeometry(winShape, 24));

      const sideJambG = this.trackGeom(new THREE.BoxGeometry(0.18, 2.55, 0.22));
      const sillG = this.trackGeom(new THREE.BoxGeometry(2.38, 0.18, 0.32));
      const archStoneG = this.trackGeom(new THREE.TorusGeometry(1.04, 0.12, 8, 24, Math.PI));
      const vMullionG = this.trackGeom(new THREE.BoxGeometry(0.045, 3.24, 0.05));
      const hMullionG = this.trackGeom(new THREE.BoxGeometry(1.90, 0.045, 0.05));
      const beamG = this.trackGeom(new THREE.PlaneGeometry(2.0, 5.2));
      const beamMat = this.trackMat(new THREE.MeshBasicMaterial({
        color: 0xffdca0, transparent: true, opacity: 0.20,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      this.libraryState.windows.beamMat = beamMat;

      for (const ws of winSpecs) {
        const wGrp = new THREE.Group();
        wGrp.position.set(ws.dx, ws.dy, ws.dz);
        wGrp.rotation.y = ws.rotY;
        if (ws.scale && ws.scale !== 1.0) wGrp.scale.setScalar(ws.scale);

        const jL = new THREE.Mesh(sideJambG, mats.stoneDark); jL.position.set(-1.04, 0, 0.04);
        const jR = new THREE.Mesh(sideJambG, mats.stoneDark); jR.position.set(1.04, 0, 0.04);
        const sill = new THREE.Mesh(sillG, mats.bronze); sill.position.set(0, -1.32, 0.06);
        const archRim = new THREE.Mesh(archStoneG, mats.stoneDark); archRim.position.set(0, 1.25, 0.04);

        const pane = new THREE.Mesh(unifiedPaneG, winShader); pane.position.set(0, 0, 0.04);

        // Wrought-bronze leaded mullions neatly proud of glass plane (+0.08 vs +0.04)
        const mv1 = new THREE.Mesh(vMullionG, mats.bronze); mv1.position.set(-0.34, 0.42, 0.08);
        const mv2 = new THREE.Mesh(vMullionG, mats.bronze); mv2.position.set(0.34, 0.42, 0.08);
        const mh1 = new THREE.Mesh(hMullionG, mats.bronze); mh1.position.set(0, -0.40, 0.08);
        const mh2 = new THREE.Mesh(hMullionG, mats.bronze); mh2.position.set(0, 0.44, 0.08);
        const mh3 = new THREE.Mesh(hMullionG, mats.bronze); mh3.position.set(0, 1.25, 0.08);

        // Soft interior volumetric light shaft entering from window toward Library hall (+Z local)
        const beam1 = new THREE.Mesh(beamG, beamMat);
        beam1.position.set(0, -0.35, 2.35);
        beam1.rotation.x = Math.PI * 0.36;
        const beam2 = new THREE.Mesh(beamG, beamMat);
        beam2.position.set(0, -0.35, 2.35);
        beam2.rotation.x = Math.PI * 0.36;
        beam2.rotation.z = 0.22;

        wGrp.add(jL, jR, sill, archRim, pane, mv1, mv2, mh1, mh2, mh3, beam1, beam2);
        libGrp.add(wGrp);

        this.tagLibraryClickable(wGrp, { type: 'lib_window', index: ws.id });
        this.libraryState.windows.nodes.push({
          id: ws.id, wx: lx + ws.dx, wy: -1.20 + ws.dy, wz: lz + ws.dz,
          rotY: ws.rotY, scale: ws.scale || 1.0, label: ws.label, mat: winShader
        });
      }
      this.libraryState.windows.shaderMat = winShader;
    }

    buildLibraryHiddenMirror(libGrp, lx, lz, mats) {
      const mx = -5.2, mz = -5.75;
      const root = new THREE.Group();
      root.position.set(mx, 0.48, mz); // Ground floor under Mezzanine facing south (+Z)

      // Carved Plinth, Backboard & Ornate Arch Bronze Mirror Frame
      const plinth = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.56, 0.24, 0.56)), mats.stoneDark);
      plinth.position.y = 0.12;
      const backBoard = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.22, 1.72, 0.08)), mats.wood);
      backBoard.position.set(0, 1.06, -0.02);
      const backArchShape = new THREE.Shape();
      backArchShape.moveTo(-0.61, 0);
      backArchShape.absarc(0, 0, 0.61, Math.PI, 0, true);
      backArchShape.closePath();
      const backArchG = this.trackGeom(new THREE.ExtrudeGeometry(backArchShape, { depth: 0.08, bevelEnabled: false, curveSegments: 20 }));
      backArchG.translate(0, 0, -0.04);
      const backArch = new THREE.Mesh(backArchG, mats.wood);
      backArch.position.set(0, 1.92, -0.02);

      const postL = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.065, 0.075, 1.76, 10)), mats.bronze);
      postL.position.set(-0.62, 1.12, 0.04);
      const postR = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.065, 0.075, 1.76, 10)), mats.bronze);
      postR.position.set(0.62, 1.12, 0.04);
      const archFrame = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.62, 0.062, 8, 24, Math.PI)), mats.bronze);
      archFrame.position.set(0, 1.96, 0.04);
      const crest = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.11, 0)), mats.gold);
      crest.scale.set(0.8, 1.35, 0.6); crest.position.set(0, 2.68, 0.04);

      // Subtle Silvered Glass Shader with Abstract Flowing Light Ribbons on Approach (Zero fake character)
      const mirrorGlassMat = this.trackMat(new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uReveal: { value: 0.08 }
        },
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
          uniform float uReveal;
          void main() {
            vec3 base = mix(vec3(0.07, 0.13, 0.21), vec3(0.18, 0.28, 0.39), vUv.y * 0.75 + 0.15);
            float bevel = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x) * smoothstep(0.0, 0.07, vUv.y);
            float waveA = sin(vUv.y * 9.0 - uTime * 1.15 + sin(vUv.x * 6.0 + uTime * 0.5) * 1.4);
            float waveB = cos(vUv.x * 8.0 + uTime * 0.85 - vUv.y * 5.0);
            float ribbon = smoothstep(0.45, 0.96, 0.5 + 0.5 * waveA) * 0.65 + smoothstep(0.55, 0.98, 0.5 + 0.5 * waveB) * 0.45;
            vec2 ctr = vUv - vec2(0.5, 0.56);
            float halo = exp(-dot(ctr, ctr) * 5.5);
            vec3 lightTint = mix(vec3(0.42, 0.82, 0.96), vec3(0.98, 0.84, 0.48), 0.5 + 0.5 * sin(uTime * 0.4 + vUv.y * 2.5));
            vec3 col = base + lightTint * (ribbon * 0.55 + halo * 0.45) * uReveal;
            col += vec3(0.68, 0.86, 0.98) * (1.0 - bevel) * 0.22;
            gl_FragColor = vec4(col, 1.0);
          }
        `
      }));

      const glassRect = new THREE.Mesh(this.trackGeom(new THREE.PlaneGeometry(1.12, 1.70)), mirrorGlassMat);
      glassRect.position.set(0, 1.11, 0.045);
      const glassArch = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.56, 20, 0, Math.PI)), mirrorGlassMat);
      glassArch.position.set(0, 1.96, 0.045);

      // Cozy Flanking Brass Wall Sconces Illuminating the Alcove Cleanly
      for (const sx of [-0.95, 0.95]) {
        const scStem = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 8)), mats.bronze);
        scStem.position.set(sx, 1.38, 0.06);
        const scOrb = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.068, 10, 8)), mats.amberGlow);
        scOrb.position.set(sx, 1.62, 0.06);
        root.add(scStem, scOrb);
      }
      const alcoveLight = new THREE.PointLight(0xfde68a, 0.48, 9.5, 1.6);
      alcoveLight.position.set(0, 2.05, 1.15);

      root.add(plinth, backBoard, backArch, postL, postR, archFrame, crest, glassRect, glassArch, alcoveLight);
      libGrp.add(root);

      const mState = this.libraryState.mirror;
      mState.wx = lx + mx; mState.wz = lz + mz; mState.wy = -1.20 + 0.48;
      mState.glassMat = mirrorGlassMat; mState.alcoveLight = alcoveLight;

      this.tagLibraryClickable(root, { type: 'lib_mirror' });
      this.addBoxCollider(lx + mx - 0.92, lx + mx + 0.92, lz + mz - 0.45, lz + mz + 0.45, true, true);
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

    createCoralReefTextures() {
      // 1. Tortoiseshell Carapace Scutes + Matching Bump Map
      const sc = document.createElement('canvas'); sc.width = sc.height = 256;
      const sctx = sc.getContext('2d');
      const sb = document.createElement('canvas'); sb.width = sb.height = 256;
      const bctx = sb.getContext('2d');
      sctx.fillStyle = '#33401f'; sctx.fillRect(0, 0, 256, 256);
      bctx.fillStyle = '#404040'; bctx.fillRect(0, 0, 256, 256);
      const scutes = [
        [128, 48, 34], [128, 128, 38], [128, 208, 34],
        [62, 86, 30], [194, 86, 30], [62, 168, 30], [194, 168, 30]
      ];
      for (const [cx, cy, r] of scutes) {
        const g = sctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        g.addColorStop(0.0, '#a67b3d');
        g.addColorStop(0.45, '#6a4622');
        g.addColorStop(0.85, '#3b4f24');
        g.addColorStop(1.0, '#202b14');
        sctx.fillStyle = g;
        sctx.beginPath(); sctx.arc(cx, cy, r, 0, Math.PI * 2); sctx.fill();
        sctx.strokeStyle = '#1b2411'; sctx.lineWidth = 3; sctx.stroke();

        const bg = bctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        bg.addColorStop(0.0, '#d8d8d8'); bg.addColorStop(0.85, '#909090'); bg.addColorStop(1.0, '#282828');
        bctx.fillStyle = bg; bctx.beginPath(); bctx.arc(cx, cy, r, 0, Math.PI * 2); bctx.fill();
      }
      const turtleShellMap = this.trackTex(new THREE.CanvasTexture(sc)); turtleShellMap.encoding = THREE.sRGBEncoding;
      const turtleShellBump = this.trackTex(new THREE.CanvasTexture(sb));

      // 2. Dappled Sea Turtle Skin (olive-sage + sandy scale spots)
      const skC = document.createElement('canvas'); skC.width = skC.height = 128;
      const skx = skC.getContext('2d'); skx.fillStyle = '#586e3b'; skx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 65; i++) {
        skx.fillStyle = i % 3 === 0 ? '#849658' : '#323f20';
        skx.beginPath(); skx.arc((i * 47) % 128, (i * 83) % 128, 3 + (i % 5), 0, Math.PI * 2); skx.fill();
      }
      const turtleSkinMap = this.trackTex(new THREE.CanvasTexture(skC)); turtleSkinMap.encoding = THREE.sRGBEncoding;

      // 3. Fluted Limestone Exterior + Iridescent Rose-Pearl Nacre Interior
      const oyC = document.createElement('canvas'); oyC.width = oyC.height = 256;
      const oyx = oyC.getContext('2d'); oyx.fillStyle = '#6c7a89'; oyx.fillRect(0, 0, 256, 256);
      for (let a = 0; a < 18; a++) {
        const ang = -Math.PI * 0.85 + (a / 17) * Math.PI * 0.7;
        oyx.strokeStyle = a % 2 === 0 ? 'rgba(32,46,58,0.55)' : 'rgba(205,215,224,0.38)';
        oyx.lineWidth = 7;
        oyx.beginPath(); oyx.moveTo(128, 240);
        oyx.lineTo(128 + Math.cos(ang) * 230, 240 + Math.sin(ang) * 230); oyx.stroke();
      }
      const oysterShellMap = this.trackTex(new THREE.CanvasTexture(oyC)); oysterShellMap.encoding = THREE.sRGBEncoding;

      const naC = document.createElement('canvas'); naC.width = naC.height = 256;
      const nax = naC.getContext('2d');
      const nGrad = nax.createRadialGradient(128, 136, 18, 128, 136, 124);
      nGrad.addColorStop(0.0, '#fff7ed'); nGrad.addColorStop(0.45, '#e2e8f0');
      nGrad.addColorStop(0.75, '#ddd6fe'); nGrad.addColorStop(1.0, '#94a3b8');
      nax.fillStyle = nGrad; nax.fillRect(0, 0, 256, 256);
      const oysterNacreMap = this.trackTex(new THREE.CanvasTexture(naC)); oysterNacreMap.encoding = THREE.sRGBEncoding;

      // 4. Pelagic Manta Ray Dorsal Chevrons
      const mnC = document.createElement('canvas'); mnC.width = mnC.height = 256;
      const mnx = mnC.getContext('2d'); mnx.fillStyle = '#16283f'; mnx.fillRect(0, 0, 256, 256);
      mnx.fillStyle = 'rgba(226, 238, 248, 0.72)';
      mnx.beginPath(); mnx.ellipse(86, 98, 36, 16, -0.45, 0, Math.PI * 2); mnx.fill();
      mnx.beginPath(); mnx.ellipse(170, 98, 36, 16, 0.45, 0, Math.PI * 2); mnx.fill();
      for (let i = 0; i < 36; i++) {
        mnx.fillStyle = 'rgba(186, 230, 253, 0.25)';
        mnx.beginPath(); mnx.arc((i * 53 + 20) % 256, (i * 71 + 40) % 256, 2.2, 0, Math.PI * 2); mnx.fill();
      }
      const mantaMap = this.trackTex(new THREE.CanvasTexture(mnC)); mantaMap.encoding = THREE.sRGBEncoding;

      // 5. Jellyfish Scalloped Bioluminescent Bell Map
      const jfC = document.createElement('canvas'); jfC.width = 256; jfC.height = 128;
      const jfx = jfC.getContext('2d');
      const jg = jfx.createLinearGradient(0, 0, 0, 128);
      jg.addColorStop(0.0, '#ffffff'); jg.addColorStop(0.65, '#bae6fd'); jg.addColorStop(1.0, '#7dd3fc');
      jfx.fillStyle = jg; jfx.fillRect(0, 0, 256, 128);
      jfx.strokeStyle = 'rgba(255, 255, 255, 0.45)'; jfx.lineWidth = 2;
      for (let x = 16; x < 256; x += 24) { jfx.beginPath(); jfx.moveTo(x, 0); jfx.lineTo(x, 124); jfx.stroke(); }
      const jellyBellMap = this.trackTex(new THREE.CanvasTexture(jfC)); jellyBellMap.encoding = THREE.sRGBEncoding;

      return { turtleShellMap, turtleShellBump, turtleSkinMap, oysterShellMap, oysterNacreMap, mantaMap, jellyBellMap };
    }

    buildDetailedSeaTurtle(reefTex, mats) {
      const grp = new THREE.Group();
      const shellMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: reefTex.turtleShellMap, bumpMap: reefTex.turtleShellBump, bumpScale: 0.08,
        roughness: 0.48, metalness: 0.06, emissive: 0x1a2810, emissiveIntensity: 0.14
      }));
      const skinMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: reefTex.turtleSkinMap, roughness: 0.56, metalness: 0.04, emissive: 0x1f2e15, emissiveIntensity: 0.10
      }));
      const bellyMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc2b280, roughness: 0.68 }));

      // Curved Scutellated Carapace Dome + Plastron Belly Plate + Marginal Rim
      const shellG = this.trackGeom(new THREE.SphereGeometry(0.95, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55));
      shellG.scale(0.84, 0.44, 1.18);
      const shell = new THREE.Mesh(shellG, shellMat); shell.position.y = 0.02;
      const rim = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.80, 0.065, 8, 24)), shellMat);
      rim.rotation.x = Math.PI * 0.5; rim.scale.set(0.96, 1.38, 0.72); rim.position.y = 0.02;
      const belly = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.82, 16, 10)), bellyMat);
      belly.scale.set(0.82, 0.16, 1.12); belly.position.y = -0.02;
      grp.add(shell, rim, belly);

      // Tapered Head + Neck + Recessed Glossy Eyes
      const neck = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.14, 0.19, 0.34, 10)), skinMat);
      neck.rotation.x = Math.PI * 0.42; neck.position.set(0, 0.05, 1.04);
      const headGrp = new THREE.Group(); headGrp.position.set(0, 0.09, 1.24);
      const headMesh = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.19, 12, 10)), skinMat);
      headMesh.scale.set(0.84, 0.78, 1.32);
      const eyeMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.12, metalness: 0.3 }));
      for (const sx of [-1, 1]) {
        const eye = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.036, 8, 8)), eyeMat);
        eye.position.set(sx * 0.13, 0.05, 0.10);
        headGrp.add(eye);
      }
      headGrp.add(headMesh);
      grp.add(neck, headGrp);

      // Swept Crescent Fore-Flippers (Wing-Like Marine Flippers) + Rear Paddles
      const makeFlipper = (sx, len, chord) => {
        const fShape = new THREE.Shape();
        fShape.moveTo(0, 0);
        fShape.quadraticCurveTo(sx * len * 0.45, chord * 0.55, sx * len, -chord * 0.45);
        fShape.quadraticCurveTo(sx * len * 0.55, -chord * 0.95, 0, -chord * 0.42);
        fShape.closePath();
        const fg = this.trackGeom(new THREE.ExtrudeGeometry(fShape, { depth: 0.055, bevelEnabled: false, curveSegments: 10 }));
        fg.rotateX(Math.PI * 0.5);
        return new THREE.Mesh(fg, skinMat);
      };

      const flippers = [], rearFlippers = [];
      for (const sx of [-1, 1]) {
        const piv = new THREE.Group(); piv.position.set(sx * 0.66, 0.02, 0.58);
        const blade = makeFlipper(sx, 1.08, 0.34); blade.rotation.y = -sx * 0.18;
        piv.add(blade); grp.add(piv);
        flippers.push({ pivot: piv, side: sx });

        const rpiv = new THREE.Group(); rpiv.position.set(sx * 0.42, -0.02, -0.78);
        const rblade = makeFlipper(sx, 0.54, 0.24); rblade.rotation.y = -sx * 0.72;
        rpiv.add(rblade); grp.add(rpiv);
        rearFlippers.push({ pivot: rpiv, side: sx });
      }

      this.tagLibraryClickable(grp, { type: 'coral_turtle' });
      return { group: grp, flippers, rearFlippers, head: headGrp };
    }

    buildDetailedOysterShell(reefTex, mats) {
      const grp = new THREE.Group();
      const extMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: reefTex.oysterShellMap, bumpMap: mats.coralBump, bumpScale: 0.14, roughness: 0.68, metalness: 0.08
      }));
      const nacreMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: reefTex.oysterNacreMap, roughness: 0.22, metalness: 0.26, side: THREE.DoubleSide,
        emissive: 0xcbd5e1, emissiveIntensity: 0.12
      }));

      // Rock Cradle beneath Oyster
      const rockG = this.trackGeom(new THREE.DodecahedronGeometry(0.92, 1));
      const rock = new THREE.Mesh(rockG, mats.stoneDark); rock.scale.set(1.25, 0.42, 1.15); rock.position.y = 0.14;
      grp.add(rock);

      // Fluted Scalloped Valve Helper (cupped fluted fan shell)
      const makeValve = (flipUp) => {
        const vG = this.trackGeom(new THREE.CylinderGeometry(0.92, 0.28, 0.28, 22, 3, false));
        const pos = vG.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const ang = Math.atan2(x, z), r = Math.hypot(x, z);
          const flute = Math.sin(ang * 14.0) * 0.05 * (r / 0.92);
          pos.setY(i, y + flute + (flipUp ? 1 : -1) * (0.14 * (1 - r / 0.95)));
          pos.setZ(i, z + 0.65); // Shift umbo hinge to local z = 0
        }
        vG.computeVertexNormals();
        return vG;
      };

      const botValve = new THREE.Mesh(makeValve(false), extMat); botValve.position.set(0, 0.42, -0.62);
      const botNacre = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.76, 20)), nacreMat);
      botNacre.rotation.x = -Math.PI * 0.5; botNacre.position.set(0, 0.48, 0.02);
      grp.add(botValve, botNacre);

      const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.46, -0.62);
      const topValve = new THREE.Mesh(makeValve(true), extMat); topValve.position.set(0, 0.08, 0);
      const topNacre = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.74, 20)), nacreMat);
      topNacre.rotation.x = Math.PI * 0.5; topNacre.position.set(0, 0.02, 0.64);
      lidPivot.add(topValve, topNacre);
      grp.add(lidPivot);

      // Mantle Cushion + Glowing Luminous Pearl of Wishes
      const mantleMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x314e5e, roughness: 0.78 }));
      const mantle = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.36, 0.09, 8, 20)), mantleMat);
      mantle.rotation.x = Math.PI * 0.5; mantle.position.set(0, 0.50, 0.05);
      const pearlMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xfffaf0, emissive: 0xfef3c7, emissiveIntensity: 0.25, roughness: 0.06, metalness: 0.18
      }));
      const pearl = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.24, 22, 16)), pearlMat);
      pearl.position.set(0, 0.64, 0.06);
      const nacreLight = new THREE.PointLight(0xfffbeb, 0.0, 8.5, 1.6);
      nacreLight.position.set(0, 1.15, 0.12);
      grp.add(mantle, pearl, nacreLight);

      this.tagLibraryClickable(grp, { type: 'coral_oyster' });
      return { group: grp, lidPivot, pearlMat, nacreLight };
    }

    buildDetailedMantaRay(reefTex) {
      const ray = new THREE.Group();
      const bodyMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: reefTex.mantaMap, roughness: 0.34, metalness: 0.14,
        emissive: 0x0c4a6e, emissiveIntensity: 0.22, side: THREE.DoubleSide
      }));
      const bellyMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xdbeafe, roughness: 0.45, emissive: 0x1e3a5f, emissiveIntensity: 0.15
      }));

      const torso = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.72, 16, 12)), bodyMat);
      torso.scale.set(0.95, 0.22, 1.75);
      const belly = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.66, 14, 10)), bellyMat);
      belly.scale.set(0.90, 0.14, 1.62); belly.position.y = -0.05;
      ray.add(torso, belly);

      // Characteristic Paired Cephalic Lobe Horns Flanking Head
      const hornG = this.trackGeom(new THREE.ConeGeometry(0.11, 0.56, 7)); hornG.rotateX(Math.PI * 0.5);
      for (const sx of [-1, 1]) {
        const horn = new THREE.Mesh(hornG, bodyMat);
        horn.position.set(sx * 0.34, -0.02, 1.24); horn.rotation.y = -sx * 0.16;
        ray.add(horn);
      }

      // Swept Cambered Crescent Pectoral Wings
      const wings = [];
      for (const sx of [-1, 1]) {
        const wPiv = new THREE.Group(); wPiv.position.set(sx * 0.40, 0, 0.16);
        const sh = new THREE.Shape();
        sh.moveTo(0, 0.95);
        sh.quadraticCurveTo(sx * 1.45, 0.65, sx * 2.55, -0.42);
        sh.quadraticCurveTo(sx * 1.25, -0.88, 0, -1.02);
        sh.closePath();
        const wg = this.trackGeom(new THREE.ShapeGeometry(sh, 10)); wg.rotateX(-Math.PI * 0.5);
        const wMesh = new THREE.Mesh(wg, bodyMat);
        wPiv.add(wMesh); ray.add(wPiv);
        wings.push({ pivot: wPiv, side: sx });
      }

      const tail = new THREE.Mesh(this.trackGeom(new THREE.ConeGeometry(0.055, 2.75, 6)), bodyMat);
      tail.rotation.x = -Math.PI * 0.5; tail.position.set(0, -0.02, -2.35);
      ray.add(tail);

      return { group: ray, wings };
    }

    buildHeroCoralJellyfish(reefTex, hex, accentHex, idx) {
      const jf = new THREE.Group();
      const bPts = [
        new THREE.Vector2(0.01, 0.62), new THREE.Vector2(0.32, 0.58),
        new THREE.Vector2(0.64, 0.34), new THREE.Vector2(0.72, 0.05),
        new THREE.Vector2(0.68, -0.04)
      ];
      const bellG = this.trackGeom(new THREE.LatheGeometry(bPts, 20));
      const bellMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: hex, map: reefTex.jellyBellMap, emissive: hex, emissiveIntensity: 0.24,
        roughness: 0.14, metalness: 0.10, transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false
      }));
      const bell = new THREE.Mesh(bellG, bellMat);

      const coreMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: accentHex, emissive: accentHex, emissiveIntensity: 0.45, transparent: true, opacity: 0.65
      }));
      const core = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.28, 12, 10)), coreMat);
      core.scale.set(1.0, 0.68, 1.0); core.position.y = 0.26;
      jf.add(bell, core);

      const tentacles = [];
      const tentMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: accentHex, emissive: accentHex, emissiveIntensity: 0.30, transparent: true, opacity: 0.62
      }));
      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2;
        const r = t < 4 ? 0.22 : 0.54;
        const len = t < 4 ? 1.05 : 1.55;
        const tCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(Math.sin(t) * 0.09, -len * 0.35, Math.cos(t) * 0.08),
          new THREE.Vector3(-Math.sin(t) * 0.11, -len * 0.72, Math.sin(t * 2) * 0.09),
          new THREE.Vector3(Math.cos(t) * 0.07, -len, -Math.sin(t) * 0.08)
        ]);
        const tm = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(tCurve, 10, t < 4 ? 0.024 : 0.011, 5, false)), tentMat);
        tm.position.set(Math.cos(ang) * r, 0.06, Math.sin(ang) * r);
        jf.add(tm); tentacles.push(tm);
      }
      this.tagLibraryClickable(jf, { type: 'coral_jellyfish', index: idx });
      return { group: jf, bell, coreMat, bellMat, tentMat, tentacles };
    }

    buildCoralReefFishAssets() {
      const eng = this.engine;
      const foreGeom = this.trackGeom(eng.createLoftedFishBodyGeometry(false));
      const rearGeom = this.trackGeom(eng.createLoftedFishBodyGeometry(true));
      const scaleBumpTex = this.trackTex(eng.createFishScaleBumpTexture());
      const finRayTex = this.trackTex(eng.createFinRayTexture());

      // Helper: rotateY(-Math.PI / 2) ALWAYS maps local -X -> -Z (backward toward tail!)
      const makeSagittalFin = (shape) => {
        const g = new THREE.ShapeGeometry(shape);
        g.rotateY(-Math.PI / 2);
        return this.trackGeom(g);
      };

      // Per-species authentic Dorsal Fin silhouettes (Tang sail, Butterfly high arch, Damselfish notched, Fusilier swept)
      const dorsalTang = (() => {
        const s = new THREE.Shape();
        s.moveTo(0, -0.02); s.quadraticCurveTo(-0.24, 0.34, -0.68, 0.38);
        s.quadraticCurveTo(-1.02, 0.32, -1.08, -0.08); s.quadraticCurveTo(-0.60, -0.16, 0, -0.02); s.closePath();
        return makeSagittalFin(s);
      })();
      const dorsalButterfly = (() => {
        const s = new THREE.Shape();
        s.moveTo(0.02, -0.02); s.quadraticCurveTo(-0.20, 0.56, -0.62, 0.52);
        s.quadraticCurveTo(-0.96, 0.36, -0.98, -0.10); s.quadraticCurveTo(-0.52, -0.16, 0.02, -0.02); s.closePath();
        return makeSagittalFin(s);
      })();
      const dorsalDamselfish = (() => {
        const s = new THREE.Shape();
        s.moveTo(0, -0.02); s.quadraticCurveTo(-0.18, 0.30, -0.44, 0.24);
        s.quadraticCurveTo(-0.52, 0.14, -0.58, 0.28); // subtle natural spiny-to-soft notch
        s.quadraticCurveTo(-0.82, 0.36, -0.96, -0.06); s.quadraticCurveTo(-0.50, -0.14, 0, -0.02); s.closePath();
        return makeSagittalFin(s);
      })();
      const dorsalFusilier = (() => {
        const s = new THREE.Shape();
        s.moveTo(0.04, -0.02); s.quadraticCurveTo(-0.18, 0.34, -0.42, 0.22);
        s.quadraticCurveTo(-0.74, 0.12, -0.92, -0.06); s.quadraticCurveTo(-0.48, -0.12, 0.04, -0.02); s.closePath();
        return makeSagittalFin(s);
      })();

      // Per-species authentic Caudal (Tail) Fin silhouettes
      const tailLunate = (() => {
        const s = new THREE.Shape();
        s.moveTo(0.06, 0.08); s.quadraticCurveTo(-0.34, 0.54, -0.78, 0.62);
        s.quadraticCurveTo(-0.48, 0.18, -0.34, 0.0); s.quadraticCurveTo(-0.48, -0.18, -0.78, -0.62);
        s.quadraticCurveTo(-0.34, -0.54, 0.06, -0.08); s.closePath();
        return makeSagittalFin(s);
      })();
      const tailFan = (() => {
        const s = new THREE.Shape();
        s.moveTo(0.06, 0.08); s.quadraticCurveTo(-0.36, 0.44, -0.66, 0.40);
        s.quadraticCurveTo(-0.74, 0.0, -0.66, -0.40); s.quadraticCurveTo(-0.36, -0.44, 0.06, -0.08); s.closePath();
        return makeSagittalFin(s);
      })();
      const tailForked = (() => {
        const s = new THREE.Shape();
        s.moveTo(0.06, 0.08); s.quadraticCurveTo(-0.44, 0.52, -0.92, 0.60);
        s.quadraticCurveTo(-0.44, 0.12, -0.26, 0.0); s.quadraticCurveTo(-0.44, -0.12, -0.92, -0.60);
        s.quadraticCurveTo(-0.44, -0.52, 0.06, -0.08); s.closePath();
        return makeSagittalFin(s);
      })();

      // Rear-belly Anal Fin (mounted on spinePivot so it bends naturally with rear body!)
      const analShape = new THREE.Shape();
      analShape.moveTo(0, 0.04); analShape.quadraticCurveTo(-0.18, -0.28, -0.56, -0.20);
      analShape.quadraticCurveTo(-0.62, -0.04, -0.48, 0.10); analShape.closePath();
      const analGeom = makeSagittalFin(analShape);

      // Pectoral & Pelvic paired fins extending strictly BACKWARD along -Z
      const pecShape = new THREE.Shape();
      pecShape.moveTo(0, 0.02); pecShape.quadraticCurveTo(-0.26, 0.0, -0.50, -0.18);
      pecShape.quadraticCurveTo(-0.40, -0.32, -0.14, -0.20); pecShape.quadraticCurveTo(-0.02, -0.10, 0, 0.02); pecShape.closePath();
      const pecGeom = makeSagittalFin(pecShape);

      const pelvicShape = new THREE.Shape();
      pelvicShape.moveTo(0, 0.0); pelvicShape.quadraticCurveTo(-0.16, -0.20, -0.36, -0.22);
      pelvicShape.quadraticCurveTo(-0.24, -0.08, 0, -0.02); pelvicShape.closePath();
      const pelvicGeom = makeSagittalFin(pelvicShape);

      const sharedFish = {
        foreGeom, rearGeom, dorsalGeom: dorsalTang, analGeom, pecGeom, pelvicGeom, tailGeom: tailLunate,
        irisGeom: this.trackGeom(new THREE.CircleGeometry(0.064, 12)),
        pupilGeom: this.trackGeom(new THREE.CircleGeometry(0.036, 12)),
        eyeGlintGeom: this.trackGeom(new THREE.CircleGeometry(0.012, 8)),
        eyeMat: this.trackMat(new THREE.MeshBasicMaterial({ color: 0x05080f, side: THREE.FrontSide })),
        eyeGlintMat: this.trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide })),
        irisMat: this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.25, metalness: 0.35, side: THREE.FrontSide }))
      };

      const speciesList = [
        { hexDorsal: '#0369a1', hexBody: '#0ea5e9', hexFlank: '#bae6fd', hexBelly: '#f8fafc', hexAccent: 'rgba(15,23,42,0.72)', finColor: 0x7dd3fc, emissive: 0x075985, pattern: 'tang', widthRatio: 0.88, depthRatio: 1.08, tailScale: 1.02, dorsalGeom: dorsalTang, tailGeom: tailLunate, dorsalZ: 0.44, scale: 0.22 },
        { hexDorsal: '#b45309', hexBody: '#f59e0b', hexFlank: '#fde68a', hexBelly: '#fffbeb', hexAccent: 'rgba(255,251,235,0.75)', finColor: 0xfcd34d, emissive: 0x78350f, pattern: 'butterfly', widthRatio: 0.66, depthRatio: 1.28, tailScale: 0.96, dorsalGeom: dorsalButterfly, tailGeom: tailFan, dorsalZ: 0.40, scale: 0.19 },
        { hexDorsal: '#9d174d', hexBody: '#f43f5e', hexFlank: '#fda4af', hexBelly: '#fff1f2', hexAccent: 'rgba(255,255,255,0.58)', finColor: 0xfda4af, emissive: 0x881337, pattern: 'bars', widthRatio: 0.84, depthRatio: 1.12, tailScale: 0.98, dorsalGeom: dorsalDamselfish, tailGeom: tailFan, dorsalZ: 0.42, scale: 0.17 },
        { hexDorsal: '#0f766e', hexBody: '#14b8a6', hexFlank: '#99f6e4', hexBelly: '#f0fdfa', hexAccent: 'rgba(253,224,71,0.55)', finColor: 0x5eead4, emissive: 0x115e59, pattern: 'fusilier', widthRatio: 0.96, depthRatio: 0.86, tailScale: 1.10, dorsalGeom: dorsalFusilier, tailGeom: tailForked, dorsalZ: 0.46, scale: 0.20 },
        { hexDorsal: '#4338ca', hexBody: '#818cf8', hexFlank: '#ddd6fe', hexBelly: '#f5f3ff', hexAccent: 'rgba(255,255,255,0.48)', finColor: 0xa5b4fc, emissive: 0x3730a3, pattern: 'bars', widthRatio: 0.88, depthRatio: 1.00, tailScale: 1.04, dorsalGeom: dorsalDamselfish, tailGeom: tailForked, dorsalZ: 0.44, scale: 0.18 }
      ];
      for (const sp of speciesList) {
        const tex = this.trackTex(eng.createFishPatternTexture(sp));
        sp.bodyMat = this.trackMat(new THREE.MeshStandardMaterial({
          map: tex, bumpMap: scaleBumpTex, bumpScale: 0.022, color: 0xffffff,
          roughness: 0.34, metalness: 0.08, emissive: sp.emissive, emissiveIntensity: 0.05
        }));
        sp.finMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: sp.finColor, map: finRayTex, alphaMap: finRayTex,
          roughness: 0.38, metalness: 0.04, transparent: true, opacity: 0.80, side: THREE.DoubleSide, depthWrite: false
        }));
      }
      return { sharedFish, speciesList };
    }

    computeHeartCurveLUT() {
      // Uniform arc-length parametric Love Heart centered at Reef Plaza (47, 2.95, 28) facing +Z camera
      const denseN = 240, uniN = 160;
      const raw = [];
      let totalLen = 0;
      const sx = 0.24, sy = 0.215;
      for (let i = 0; i <= denseN; i++) {
        const t = (i / denseN) * Math.PI * 2;
        const hx = Math.pow(Math.sin(t), 3) * 16.0 * sx;
        const hy = (13.0 * Math.cos(t) - 5.0 * Math.cos(2 * t) - 2.0 * Math.cos(3 * t) - Math.cos(4 * t)) * sy;
        if (i > 0) totalLen += Math.hypot(hx - raw[i - 1].x, hy - raw[i - 1].y);
        raw.push({ x: hx, y: hy, s: totalLen });
      }
      const lut = [];
      let ri = 0;
      for (let k = 0; k < uniN; k++) {
        const targetS = (k / uniN) * totalLen;
        while (ri < denseN - 1 && raw[ri + 1].s < targetS) ri++;
        const a = raw[ri], b = raw[ri + 1];
        const segLen = Math.max(0.0001, b.s - a.s);
        const f = Math.max(0, Math.min(1, (targetS - a.s) / segLen));
        const px = THREE.MathUtils.lerp(a.x, b.x, f);
        const py = THREE.MathUtils.lerp(a.y, b.y, f);
        const dx = b.x - a.x, dy = b.y - a.y, dLen = Math.max(0.0001, Math.hypot(dx, dy));
        lut.push({ x: 47.0 + px, y: 4.05 + py, tx: dx / dLen, ty: dy / dLen });
      }
      return lut;
    }

    buildCoralGarden(mats) {
      const cgX = 47, cgZ = 28;
      const cg = new THREE.Group(); cg.position.set(cgX, -1.20, cgZ);
      const reefTex = this.createCoralReefTextures();

      // Preserved 3-Tier Reef Terraces + Reef Underwater Illumination
      const tLow = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(13.0, 14.8, 0.45, 24)), mats.sand); tLow.position.y = 0.08;
      const tMid = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(7.2, 8.6, 0.55, 18)), mats.stoneDark); tMid.position.set(-2.5, 0.42, -1.5);
      const tHigh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(4.2, 5.2, 0.50, 16)), mats.stone); tHigh.position.set(2.2, 0.72, 2.2);
      cg.add(tLow, tMid, tHigh);

      const gLight = new THREE.PointLight(0x2dd4bf, 0.58, 28, 1.45); gLight.position.set(0, 6.2, 0); cg.add(gLight);
      this.coralState.gardenLight = gLight;

      // Surrounding Organic Coral Reef Landscape (Brain Corals, Staghorn Clusters, Sea Fans & Plate Terraces)
      const brainG = this.trackGeom(new THREE.SphereGeometry(1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58));
      const plateTierG = this.trackGeom(new THREE.CylinderGeometry(1.38, 0.32, 0.14, 14));
      const coralPal = [0xd45b6d, 0x1e9e92, 0xd49635, 0x825ab8, 0xe879a8];
      const coralMatList = coralPal.map((hex) => this.trackMat(new THREE.MeshStandardMaterial({
        color: hex, bumpMap: mats.coralBump, bumpScale: 0.20, roughness: 0.62, emissive: hex, emissiveIntensity: 0.12
      })));
      const spireG = this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.16, 0.75, 0.12), new THREE.Vector3(0.42, 1.42, -0.08)
      ]), 10, 0.085, 7, false));

      const ambSpots = [[-10.2, -5.8], [-9.4, 6.8], [0.5, -10.2], [7.8, -9.0], [-4.5, 10.2], [9.4, 7.2], [11.2, -1.8], [-11.0, 1.4]];
      for (let i = 0; i < ambSpots.length; i++) {
        const [ax, az] = ambSpots[i], m = coralMatList[i % coralMatList.length];
        const br = new THREE.Mesh(brainG, m); br.position.set(ax, 0.22, az); br.scale.setScalar(0.82 + (i % 3) * 0.20); cg.add(br);
        const pl = new THREE.Mesh(plateTierG, m); pl.position.set(ax + 0.75, 0.68, az - 0.45); cg.add(pl);
        for (let b = 0; b < 3; b++) {
          const sp = new THREE.Mesh(spireG, coralMatList[(i + b) % coralMatList.length]);
          sp.position.set(ax - 0.35 + b * 0.35, 0.35, az + 0.25);
          sp.rotation.y = b * 2.1; sp.scale.setScalar(0.75 + (b % 2) * 0.35);
          cg.add(sp);
        }
      }

      // STAGE 1: THE LIVING CORAL (Rich Multi-Branch Staghorn & Blossom Polyps at dx = -3.6, dz = -4.2)
      const hc = this.coralState.heroCoral;
      const hcNode = new THREE.Group(); hcNode.position.set(-3.6, 0.66, -4.2);
      const hcRock = new THREE.Mesh(this.trackGeom(new THREE.DodecahedronGeometry(1.38, 1)), mats.stoneDark);
      hcRock.scale.set(1.32, 0.56, 1.25); hcRock.position.y = 0.20;
      hcNode.add(hcRock);

      const hcMatRose = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0xe1516e, bumpMap: mats.coralBump, bumpScale: 0.18, roughness: 0.48, emissive: 0xe1516e, emissiveIntensity: 0.16
      }));
      const hcMatTeal = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0x26b5a5, bumpMap: mats.coralBump, bumpScale: 0.18, roughness: 0.48, emissive: 0x26b5a5, emissiveIntensity: 0.14
      }));
      hc.mats.push(hcMatRose, hcMatTeal);
      const polypBudG = this.trackGeom(new THREE.SphereGeometry(0.048, 8, 6));
      for (let b = 0; b < 7; b++) {
        const ang = (b / 7) * Math.PI * 2;
        const rTip = 0.62 + (b % 2) * 0.28, hTip = 1.48 + (b % 3) * 0.28;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * 0.14, 0.24, Math.sin(ang) * 0.14),
          new THREE.Vector3(Math.cos(ang) * rTip * 0.62, hTip * 0.56, Math.sin(ang) * rTip * 0.62),
          new THREE.Vector3(Math.cos(ang) * rTip, hTip, Math.sin(ang) * rTip)
        ]);
        const forkAng = ang + (b % 2 === 0 ? 0.36 : -0.36);
        const forkCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(ang) * rTip * 0.58, hTip * 0.52, Math.sin(ang) * rTip * 0.58),
          new THREE.Vector3(Math.cos(forkAng) * (rTip * 0.95), hTip * 0.88, Math.sin(forkAng) * (rTip * 0.95))
        ]);
        const brMat = b % 2 === 0 ? hcMatRose : hcMatTeal;
        const brGrp = new THREE.Group();
        const brMesh = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(curve, 12, 0.068 - (b % 2) * 0.014, 7, false)), brMat);
        const forkMesh = new THREE.Mesh(this.trackGeom(new THREE.TubeGeometry(forkCurve, 8, 0.042, 6, false)), brMat);
        const budMat = this.trackMat(new THREE.MeshStandardMaterial({
          color: b % 2 === 0 ? 0xfda4af : 0x99f6e4, emissive: b % 2 === 0 ? 0xf43f5e : 0x2dd4bf, emissiveIntensity: 0.25, roughness: 0.35
        }));
        const bud = new THREE.Mesh(polypBudG, budMat);
        bud.position.set(Math.cos(ang) * rTip, hTip + 0.02, Math.sin(ang) * rTip);
        const budF = new THREE.Mesh(polypBudG, budMat);
        budF.position.set(Math.cos(forkAng) * (rTip * 0.95), hTip * 0.88 + 0.02, Math.sin(forkAng) * (rTip * 0.95));
        brGrp.scale.setScalar(0.82);
        brGrp.add(brMesh, forkMesh, bud, budF);
        hcNode.add(brGrp);
        hc.branches.push(brGrp);
        hc.polyps.push({ mesh: bud, mat: budMat }, { mesh: budF, mat: budMat });
      }
      cg.add(hcNode);
      hc.group = hcNode;
      this.tagLibraryClickable(hcNode, { type: 'coral_living' });
      this.addCircleCollider(cgX - 3.6, cgZ - 4.2, 1.45);

      // STAGE 2: THE GENTLE GUARDIAN (Realistic Sculpted Sea Turtle + Subtle Shadow Disc)
      const turtleBuilt = this.buildDetailedSeaTurtle(reefTex, mats);
      turtleBuilt.group.position.set(-9.8, 2.4, -1.2);
      const tShadowMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x040d1a, transparent: true, opacity: 0.28, depthWrite: false }));
      const tShadow = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(1.12, 16)), tShadowMat);
      tShadow.rotation.x = -Math.PI * 0.5;
      tShadow.position.set(-9.8, 0.36, -1.2);
      cg.add(turtleBuilt.group, tShadow);
      Object.assign(this.coralState.turtle, {
        group: turtleBuilt.group, flippers: turtleBuilt.flippers, rearFlippers: turtleBuilt.rearFlippers,
        head: turtleBuilt.head, shadow: tShadow,
        pos: new THREE.Vector3(cgX - 9.8, 1.2, cgZ - 1.2)
      });

      // STAGE 3: THE PEARL OF WISHES (Fluted Hinged Oyster Shell + Soft Glowing Pearl at dx = +4.4, dz = -3.8)
      const oysterBuilt = this.buildDetailedOysterShell(reefTex, mats);
      oysterBuilt.group.position.set(4.4, 0.36, -3.8);
      oysterBuilt.group.rotation.y = 0.08;
      cg.add(oysterBuilt.group);
      Object.assign(this.coralState.oyster, oysterBuilt);
      this.addCircleCollider(cgX + 4.4, cgZ - 3.8, 1.15);

      // STAGE 4 Anchor Arch (Follow the Fish Lagoon Coral Bed at dx = -4.8, dz = +5.2)
      const schoolRock = new THREE.Mesh(this.trackGeom(new THREE.DodecahedronGeometry(0.95, 1)), mats.stoneDark);
      schoolRock.scale.set(1.2, 0.45, 1.1); schoolRock.position.set(-4.8, 0.24, 5.2);
      const schoolFan = new THREE.Mesh(spireG, coralMatList[1]); schoolFan.position.set(-4.8, 0.45, 5.2);
      cg.add(schoolRock, schoolFan);
      this.tagLibraryClickable(schoolRock, { type: 'coral_fish_school' });
      this.tagLibraryClickable(schoolFan, { type: 'coral_fish_school' });
      this.addCircleCollider(cgX - 4.8, cgZ + 5.2, 1.08);

      // Build 44 Realistic Multi-Species Reef Fish (32 on Mobile): Coral Emerging (10) + Lagoon School (14) + Companions (20)
      const { sharedFish, speciesList } = this.buildCoralReefFishAssets();
      const totalReefFish = this.isLowPerf ? 32 : 44;
      const coralFishCount = 10;
      const schoolFishCount = this.isLowPerf ? 10 : 14;
      this.coralState.heartLUT = this.computeHeartCurveLUT();

      for (let i = 0; i < totalReefFish; i++) {
        const sp = speciesList[i % speciesList.length];
        const fishMesh = this.engine.buildSculptedFish(sp, sharedFish);
        fishMesh.scale.multiplyScalar(1.06 + (i % 4) * 0.14);
        let role = 'companion';
        if (i < coralFishCount) role = 'coral_emerge';
        else if (i < coralFishCount + schoolFishCount) role = 'school';

        const startPos = new THREE.Vector3();
        if (role === 'coral_emerge') {
          startPos.set(hc.wx + Math.cos(i) * 0.4, -0.35 + (i % 3) * 0.22, hc.wz + Math.sin(i) * 0.4);
          fishMesh.visible = false;
        } else if (role === 'school') {
          const ang = i * 0.7;
          startPos.set(cgX - 4.8 + Math.cos(ang) * 1.9, 0.55 + (i % 4) * 0.35, cgZ + 5.2 + Math.sin(ang) * 1.9);
          fishMesh.visible = (i - coralFishCount) < 8; // 8 visible initially; extras emerge cleanly to join!
        } else {
          const ang = i * 1.1;
          startPos.set(cgX + Math.cos(ang) * 7.8, 1.1 + (i % 4) * 0.5, cgZ + Math.sin(ang) * 7.4);
        }
        fishMesh.position.copy(startPos);
        if (role === 'school') this.tagLibraryClickable(fishMesh, { type: 'coral_fish_school' });
        this.cityGroup.add(fishMesh);
        this.coralState.reefFish.push({
          id: i, role, mesh: fishMesh, pos: startPos.clone(), vel: new THREE.Vector3(0.6, 0, 0),
          phase: i * 0.85, orbitAng: i * 0.62, emergT: role === 'coral_emerge' ? 0 : 1,
          joined: role === 'school' ? (i - coralFishCount) < 8 : true,
          joinDelay: role === 'school' ? Math.max(0, (i - coralFishCount - 7) * 0.42) : 0
        });
      }

      // STAGE 5: THE DANCING JELLYFISH (5 Translucent Bioluminescent Jellyfish across East Reef)
      const jfConfigs = [
        { dx:  4.6, dy: 2.15, dz:  2.2, hex: 0x67e8f9, acc: 0xa5f3fc },
        { dx:  7.8, dy: 2.45, dz:  4.6, hex: 0xc4b5fd, acc: 0xe9d5ff },
        { dx:  8.6, dy: 1.95, dz: -0.6, hex: 0xf9a8d4, acc: 0xfce7f3 },
        { dx:  3.2, dy: 2.35, dz:  6.4, hex: 0x99f6e4, acc: 0xccfbf1 },
        { dx:  6.4, dy: 2.65, dz:  7.4, hex: 0xbae6fd, acc: 0xfef3c7 }
      ];
      jfConfigs.forEach((jc, idx) => {
        const jfBuilt = this.buildHeroCoralJellyfish(reefTex, jc.hex, jc.acc, idx);
        jfBuilt.group.position.set(jc.dx, jc.dy, jc.dz);
        cg.add(jfBuilt.group);
        this.coralState.jellyfishNodes.push({
          id: idx, wx: cgX + jc.dx, wz: cgZ + jc.dz, baseDx: jc.dx, baseDy: jc.dy, baseDz: jc.dz,
          active: false, riseT: 0, syncDelay: idx * 0.35, ...jfBuilt
        });
      });

      // STAGE 6: MANTA RAYS (3 Pelagic Manta Rays sweeping gracefully in Finale!)
      for (let m = 0; m < 3; m++) {
        const mBuilt = this.buildDetailedMantaRay(reefTex);
        mBuilt.group.visible = false;
        mBuilt.group.scale.setScalar(1.15 - m * 0.12);
        this.cityGroup.add(mBuilt.group);
        this.coralState.mantaRays.push({
          ...mBuilt,
          ang: m * ((Math.PI * 2) / 3), radius: 11.8 + m * 2.2, yBase: 3.4 + (m % 2) * 1.4, fadeIn: 0
        });
      }

      // Soft Floating Ocean Plankton / Light Dust Specifically Over the Reef (Lightweight Points)
      const rpCount = this.isLowPerf ? 50 : 90;
      const rpArr = new Float32Array(rpCount * 3);
      for (let i = 0; i < rpCount; i++) {
        rpArr[i * 3] = (Math.random() - 0.5) * 24;
        rpArr[i * 3 + 1] = 0.6 + Math.random() * 7.5;
        rpArr[i * 3 + 2] = (Math.random() - 0.5) * 24;
      }
      const rpGeo = this.trackGeom(new THREE.BufferGeometry()); rpGeo.setAttribute('position', new THREE.BufferAttribute(rpArr, 3));
      const rpMat = this.trackMat(new THREE.PointsMaterial({ color: 0xcffafe, size: 0.11, transparent: true, opacity: 0.32, depthWrite: false }));
      const rpPts = new THREE.Points(rpGeo, rpMat);
      cg.add(rpPts);
      this.coralState.reefDust = rpPts;

      // Subtle Central Sanctuary Resonance Ring marking Stage 6 Finale Focal Point (completely flush)
      const cHubMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: 0x2a526e, emissive: 0x0ea5e9, emissiveIntensity: 0.12, roughness: 0.45, metalness: 0.35
      }));
      const cHub = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.15, 0.04, 6, 32)), cHubMat);
      cHub.rotation.x = Math.PI * 0.5; cHub.position.set(0, 0.34, 0);
      cg.add(cHub);
      this.tagLibraryClickable(cHub, { type: 'coral_embrace' });
      this.coralState.centerRingMat = cHubMat;

      // Grotto Passage East + Living Extruded 3D Kelp Barrier + Extending East Causeway Bridge!
      const archL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.4, 2.6)), mats.stoneDark); archL.position.set(16.0, 4.1, -5.0);
      const archR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.6, 8.4, 2.6)), mats.stoneDark); archR.position.set(16.0, 4.1, 5.0);
      const archTop = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(3.2, 2.2, 13.4)), mats.stone); archTop.position.set(16.0, 8.4, 0);
      cg.add(archL, archR, archTop);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ - 12.0, cgZ - 3.6, true, true);
      this.addBoxCollider(cgX + 14.5, cgX + 17.5, cgZ + 3.6, cgZ + 12.0, true, true);

      const bridgeDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(9.5, 0.45, 5.4)), mats.stone);
      bridgeDeck.position.set(21.2, -1.85, 0);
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
      this.addCircleCollider(tx - 4.5, tz - 6.8, 0.60);
      this.addCircleCollider(tx + 6.8, tz - 6.5, 0.60);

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
      this.addCircleCollider(tx + 3.5, tz - 1.8, 1.12);

      // Three Physical Rotatable Carved Stone Seal Pillars (generous walkable gaps between pillars & chests!)
      const sealTex = this.createVaultSealDrumTexture();
      const sealDrumG = this.trackGeom(new THREE.CylinderGeometry(0.52, 0.52, 0.78, 20));
      const sealPlinthG = this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.15, 10));
      const sealPts = [
        { dx: -0.9, dz: -4.8, label: 'Pillar I (Moon)' },
        { dx: -0.9, dz: -1.8, label: 'Pillar II (Star)' },
        { dx: -0.9, dz:  1.2, label: 'Pillar III (Tide)' }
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
        this.addCircleCollider(tx + sp.dx, tz + sp.dz, 0.56);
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
      this.addCircleCollider(tx + 2.0, tz + 3.8, 0.82);

      // Two Rotatable Crystal Reflector Prisms casting real 3D golden light beams toward Small Casket!
      const prismPedG = this.trackGeom(new THREE.CylinderGeometry(0.36, 0.48, 0.88, 8));
      const crystalG = this.trackGeom(new THREE.OctahedronGeometry(0.28, 0));
      const beamG = this.trackGeom(new THREE.CylinderGeometry(0.035, 0.065, 3.85, 8));
      beamG.translate(0, 1.925, 0); beamG.rotateX(Math.PI * 0.5);
      const prismPts = [
        { dx: -1.8, dz: 3.1, name: 'Optical Crystal North' },
        { dx: -1.8, dz: 6.2, name: 'Optical Crystal South' }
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
        this.addCircleCollider(tx + pp.dx, tz + pp.dz, 0.48);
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
      // Solid manifold D-shaped extruded vaulted wood lid (top arch, solid ends, and solid underside with zero Z-fighting)
      const lidShape = new THREE.Shape();
      lidShape.moveTo(-0.655, 0);
      lidShape.absarc(0, 0, 0.655, Math.PI, 0, true);
      lidShape.closePath();
      const lidSolidG = this.trackGeom(new THREE.ExtrudeGeometry(lidShape, {
        depth: 2.08, bevelEnabled: false, curveSegments: 18
      }));
      lidSolidG.translate(0, 0, -1.04);
      lidSolidG.rotateY(Math.PI * 0.5);
      const lidWoodMat = this.trackMat(mats.wood.clone());
      lidWoodMat.side = THREE.DoubleSide;
      const lidMesh = new THREE.Mesh(lidSolidG, lidWoodMat); lidMesh.position.set(0, 0.032, 0.66);
      const lidUnderLiner = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.00, 0.024, 1.20)), lidWoodMat);
      lidUnderLiner.position.set(0, 0.014, 0.66);
      // 4-bar perimeter bronze trim frame (avoids planar overlap with underside liner)
      const rimF = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.16, 0.08, 0.08)), mats.bronze); rimF.position.set(0, 0.04, 1.30);
      const rimB = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(2.16, 0.08, 0.08)), mats.bronze); rimB.position.set(0, 0.04, 0.02);
      const rimL = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.08, 0.08, 1.20)), mats.bronze); rimL.position.set(-1.04, 0.04, 0.66);
      const rimR = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.08, 0.08, 1.20)), mats.bronze); rimR.position.set(1.04, 0.04, 0.66);
      lidPivot.add(lidMesh, lidUnderLiner, rimF, rimB, rimL, rimR);
      for (const sx of [-0.95, 0, 0.95]) {
        const bArc = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.68, 0.055, 8, 18, Math.PI)), mats.bronze);
        bArc.rotation.y = Math.PI * 0.5; bArc.position.set(sx, 0.032, 0.66); lidPivot.add(bArc);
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

      // 2-Level Walkable Galleries: Clean Non-Overlapping Mid-Landing (y = +0.875) & Upper Bell Deck (y = +2.86)
      // MidDeck spans local x in [-0.40, +3.30], z in [-3.80, -1.70], top y = 2.075 (zero intersection with piers or Flight 1/2!)
      const midDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(3.70, 0.38, 2.10)), mats.stone);
      midDeck.position.set(1.45, 1.885, -2.75); bt.add(midDeck);
      const midTrim = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(3.74, 0.08, 2.14)), mats.stoneDark);
      midTrim.position.set(1.45, 1.72, -2.75); bt.add(midTrim);
      // MidDeck structural under-columns anchored to tBase (0.72)
      const colSupportG = this.trackGeom(new THREE.CylinderGeometry(0.24, 0.30, 0.98, 10));
      for (const [sx, sz] of [[-0.08, -3.50], [2.95, -3.50], [2.95, -1.98]]) {
        const sc = new THREE.Mesh(colSupportG, mats.stoneDark);
        sc.position.set(sx, 1.21, sz); bt.add(sc);
      }

      // UpperDeck spans local x in [-3.30, +3.30], z in [-0.10, +3.30], top y = 4.06 (zero intersection with Flight 2!)
      const upperDeck = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(6.60, 0.42, 3.40)), mats.stone);
      upperDeck.position.set(0.0, 3.85, 1.60); bt.add(upperDeck);
      const upperTrim = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(6.66, 0.09, 3.46)), mats.bronze);
      upperTrim.position.set(0.0, 3.66, 1.60); bt.add(upperTrim);
      const corbelG = this.trackGeom(new THREE.BoxGeometry(0.48, 0.95, 0.65));
      for (const [cx, cz] of [[-2.90, 0.25], [2.90, 0.25], [-2.90, 2.95], [2.90, 2.95]]) {
        const cb = new THREE.Mesh(corbelG, mats.stoneDark);
        cb.position.set(cx, 3.16, cz); bt.add(cb);
      }

      // Flight 1 Solid Stone Staircase: strictly x in [-3.20, -0.40], z in [-3.30, -2.10], 5 distinct steps rising cleanly to midDeck (2.075)
      const f1BaseY = 0.72, f1TopY = 2.075, f1Steps = 5, f1Run = 0.56;
      const f1TreadG = this.trackGeom(new THREE.BoxGeometry(f1Run + 0.02, 0.055, 1.24));
      const f1PostG = this.trackGeom(new THREE.CylinderGeometry(0.04, 0.048, 0.76, 8));
      for (let s = 0; s < f1Steps; s++) {
        const topLocal = f1BaseY + ((s + 1) / (f1Steps + 1)) * (f1TopY - f1BaseY);
        const riserBot = f1BaseY;
        const bodyH = Math.max(0.08, (topLocal - 0.05) - riserBot);
        const sx = -3.20 + (s + 0.5) * f1Run;
        const riser = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(f1Run - 0.005, bodyH, 1.18)), mats.stoneDark);
        riser.position.set(sx, riserBot + bodyH * 0.5, -2.70);
        const tread = new THREE.Mesh(f1TreadG, mats.stone);
        tread.position.set(sx - 0.008, topLocal - 0.0275, -2.70);
        bt.add(riser, tread);
        if (s % 2 === 0 || s === f1Steps - 1) {
          for (const rz of [-3.34, -2.06]) {
            const post = new THREE.Mesh(f1PostG, mats.bronze);
            post.position.set(sx, topLocal + 0.36, rz); bt.add(post);
          }
        }
      }
      // Flight 1 Cheek Curbs & Sloped Bronze Handrails
      const f1Slope = Math.atan2(f1TopY - f1BaseY, 2.80);
      const f1Len = Math.hypot(2.80, f1TopY - f1BaseY);
      const f1RailG = this.trackGeom(new THREE.CylinderGeometry(0.036, 0.036, f1Len + 0.16, 8));
      f1RailG.rotateZ(Math.PI * 0.5 + f1Slope);
      const f1CurbG = this.trackGeom(new THREE.BoxGeometry(f1Len + 0.12, 0.24, 0.12));
      f1CurbG.rotateZ(f1Slope);
      for (const rz of [-3.34, -2.06]) {
        const curb = new THREE.Mesh(f1CurbG, mats.stoneDark);
        curb.position.set(-1.80, (f1BaseY + f1TopY) * 0.5 - 0.18, rz);
        const rail = new THREE.Mesh(f1RailG, mats.gold);
        rail.position.set(-1.80, (f1BaseY + f1TopY) * 0.5 + 0.64, rz);
        bt.add(curb, rail);
      }

      // Flight 2 Solid Stone Staircase: clear corridor z in [-1.70, -0.10], x in [+0.10, +1.50], 5 distinct steps rising cleanly to upperDeck (4.06)
      const f2BaseY = 2.075, f2TopY = 4.06, f2Steps = 5, f2Run = 0.32;
      const f2TreadG = this.trackGeom(new THREE.BoxGeometry(1.42, 0.058, f2Run + 0.02));
      const f2PostG = this.trackGeom(new THREE.CylinderGeometry(0.04, 0.048, 0.78, 8));
      for (let s = 0; s < f2Steps; s++) {
        const topLocal = f2BaseY + ((s + 1) / (f2Steps + 1)) * (f2TopY - f2BaseY);
        const stepBot = Math.max(f2BaseY, f2BaseY + (s / (f2Steps + 1)) * (f2TopY - f2BaseY) - 0.26);
        const bodyH = Math.max(0.12, (topLocal - 0.05) - stepBot);
        const sz = -1.70 + (s + 0.5) * f2Run;
        const riser = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(1.38, bodyH, f2Run - 0.005)), mats.stoneDark);
        riser.position.set(0.80, stepBot + bodyH * 0.5, sz);
        const tread = new THREE.Mesh(f2TreadG, mats.stone);
        tread.position.set(0.80, topLocal - 0.029, sz - 0.006);
        bt.add(riser, tread);
        if (s % 2 === 0 || s === f2Steps - 1) {
          for (const rx of [0.04, 1.56]) {
            const post = new THREE.Mesh(f2PostG, mats.bronze);
            post.position.set(rx, topLocal + 0.37, sz); bt.add(post);
          }
        }
      }
      // Flight 2 Sloped Stringer Carriage Beams & Bronze Handrails
      const f2Slope = Math.atan2(f2TopY - f2BaseY, 1.60);
      const f2Len = Math.hypot(1.60, f2TopY - f2BaseY);
      const f2RailG = this.trackGeom(new THREE.CylinderGeometry(0.036, 0.036, f2Len + 0.14, 8));
      f2RailG.rotateX(Math.PI * 0.5 - f2Slope);
      const f2CurbG = this.trackGeom(new THREE.BoxGeometry(0.13, 0.26, f2Len + 0.10));
      f2CurbG.rotateX(-f2Slope);
      for (const rx of [0.04, 1.56]) {
        const curb = new THREE.Mesh(f2CurbG, mats.stoneDark);
        curb.position.set(rx, (f2BaseY + f2TopY) * 0.5 - 0.16, -0.90);
        const rail = new THREE.Mesh(f2RailG, mats.gold);
        rail.position.set(rx, (f2BaseY + f2TopY) * 0.5 + 0.62, -0.90);
        bt.add(curb, rail);
      }

      // Decorative & Protective Bronze Balustrades along open edges of MidDeck & UpperDeck
      const balPostG = this.trackGeom(new THREE.CylinderGeometry(0.042, 0.052, 0.78, 8));
      const addBalustradeRun = (x0, z0, x1, z1, yTop) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const rBar = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.036, 0.036, len, 8)), mats.gold);
        rBar.position.set((x0 + x1) * 0.5, yTop + 0.74, (z0 + z1) * 0.5);
        rBar.rotation.z = Math.PI * 0.5;
        rBar.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
        bt.add(rBar);
        for (const t of [0.05, 0.5, 0.95]) {
          const p = new THREE.Mesh(balPostG, mats.bronze);
          p.position.set(THREE.MathUtils.lerp(x0, x1, t), yTop + 0.39, THREE.MathUtils.lerp(z0, z1, t));
          bt.add(p);
        }
      };
      addBalustradeRun(-0.36, -3.76, 3.26, -3.76, f1TopY);  // MidDeck North
      addBalustradeRun(3.26, -3.76, 3.26, -1.74, f1TopY);   // MidDeck East
      addBalustradeRun(1.60, -1.74, 3.26, -1.74, f1TopY);   // MidDeck South East of Flight 2
      addBalustradeRun(-3.26, -0.06, -0.02, -0.06, f2TopY); // UpperDeck North West of Flight 2
      addBalustradeRun(1.60, -0.06, 3.26, -0.06, f2TopY);   // UpperDeck North East of Flight 2
      addBalustradeRun(-3.26, -0.06, -3.26, 3.26, f2TopY);  // UpperDeck West
      addBalustradeRun(3.26, -0.06, 3.26, 3.26, f2TopY);    // UpperDeck East
      addBalustradeRun(-3.26, 3.26, 3.26, 3.26, f2TopY);    // UpperDeck South

      // Matching Height-Gated Colliders for MidDeck & UpperDeck Drop Edges (leaving Flight 1 & Flight 2 cleanly open!)
      this.addBoxCollider(bx - 0.45, bx + 3.45, bz - 4.10, bz - 3.74, true, false, 0.25, 99);
      this.addBoxCollider(bx + 3.24, bx + 3.85, bz - 3.90, bz - 1.65, true, false, 0.25, 99);
      this.addBoxCollider(bx + 1.56, bx + 3.45, bz - 1.76, bz - 1.28, true, false, 0.25, 99);
      this.addBoxCollider(bx - 3.85, bx - 3.24, bz - 0.16, bz + 3.45, true, false, 1.65, 99);
      this.addBoxCollider(bx + 3.24, bx + 3.85, bz - 0.16, bz + 3.45, true, false, 1.65, 99);
      this.addBoxCollider(bx - 3.45, bx + 3.45, bz + 3.24, bz + 3.85, true, false, 1.65, 99);
      this.addBoxCollider(bx - 3.45, bx + 0.04, bz - 0.45, bz - 0.04, true, false, 1.65, 99);
      this.addBoxCollider(bx + 1.56, bx + 3.45, bz - 0.45, bz - 0.04, true, false, 1.65, 99);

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

      // STAGE 2: Mid-Landing Tension Windlass (cleanly positioned East on MidDeck at local +2.25, -2.75)
      const wPed = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.38, 0.48, 1.1, 10)), mats.stoneDark); wPed.position.set(2.25, 2.55, -2.75);
      const wWheel = this.buildToothedGearMesh(0.55, 0.16, 10, mats.gold); wWheel.rotation.x = Math.PI * 0.5; wWheel.position.set(2.25, 3.15, -2.75);
      bt.add(wPed, wWheel);
      this.bellState.windlassMesh = wWheel;
      this.addCircleCollider(bx + 2.25, bz - 2.75, 0.68, true, 0.25, 2.5);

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

      // Six Sanctuary Convergence Pillars encircling the Center (individually interactive 0/6 -> 6/6)
      const pedG = this.trackGeom(new THREE.CylinderGeometry(0.42, 0.56, 1.55, 10));
      const orbG = this.trackGeom(new THREE.OctahedronGeometry(0.32, 0));
      const streamG = this.trackGeom(new THREE.BoxGeometry(2.6, 0.04, 0.16));
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const cx = Math.cos(ang) * 3.8, cz = Math.sin(ang) * 3.8;
        const ped = new THREE.Mesh(pedG, mats.sculptStone); ped.position.set(cx, 1.35, cz);
        const om = this.trackMat(mats.cyanDim.clone());
        const orb = new THREE.Mesh(orbG, om); orb.position.set(cx, 2.48, cz);
        const sm = this.trackMat(mats.cyanDim.clone());
        const stream = new THREE.Mesh(streamG, sm);
        stream.position.set(Math.cos(ang) * 2.2, 0.78, Math.sin(ang) * 2.2);
        stream.rotation.y = -ang;
        hub.add(ped, orb, stream);
        this.addCircleCollider(px + cx, pz + cz, 0.72);
        this.hubState.streamMats.push(sm);
        this.hubState.pillarOrbs.push({ idx: i, wx: px + cx, wz: pz + cz, orb, mat: om, baseY: 2.48 });
      }

      // Central Celestial Astrolabe Armillary Sphere (rings travel with golden energy when 6/6 unlocked)
      const astro = new THREE.Group(); astro.position.set(0, 3.2, 0);
      const r1Mat = this.trackMat(mats.bronze.clone());
      const r2Mat = this.trackMat(mats.gold.clone());
      const r1 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.45, 0.06, 8, 32)), r1Mat);
      const r2 = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(1.10, 0.05, 8, 28)), r2Mat); r2.rotation.x = Math.PI * 0.35;
      const spOb = new THREE.Mesh(this.trackGeom(new THREE.OctahedronGeometry(0.56, 0)), this.trackMat(mats.cyanDim.clone()));
      const auraMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
      const auraMesh = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.95, 16, 12)), auraMat);
      const noteMesh = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.42, 0.56, 0.05)), mats.gold);
      noteMesh.visible = false; noteMesh.position.y = 0.0;
      astro.add(r1, r2, spOb, auraMesh, noteMesh);
      hub.add(astro);
      this.hubState.astrolabeGroup = astro;
      this.hubState.r1Mat = r1Mat;
      this.hubState.r2Mat = r2Mat;
      this.hubState.spireOrb = spOb;
      this.hubState.auraMesh = auraMesh;
      this.hubState.floatingNoteMesh = noteMesh;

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
    // 12. REALISTIC FEMALE EXPLORER CHARACTER ("Estelle")
    // ------------------------------------------------------------------------
    buildSculptedHeadGeometry() {
      // ONE-PIECE CONTINUOUS HIGH-RES SCULPTED 20YO FEMALE HEAD + JAW + NECK + CLAVICLE BUST
      // (u=0.50 faces +Z front; v=0.0 clavicle base -> v=1.0 crown apex; zero head/neck seam!)
      const uSegs = this.isLowPerf ? 64 : 96;
      const vSegs = this.isLowPerf ? 48 : 72;
      const smooth = (e0, e1, x) => {
        const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };

      // Profile stations: [v, y, rx, rzFront, rzBack, zCenter]
      // Smooth, youthful, soft 20yo female face/jaw/neck bust matching the attached reference photo from every angle:
      //  - Delicate oval-heart silhouette, soft rounded cheeks (NO hollow crease!), refined petite nose, natural chin
      const stations = [
        [0.00, -0.026, 0.094, 0.056, 0.048, -0.004], // base clavicle flare
        [0.09,  0.006, 0.052, 0.042, 0.042, -0.003], // lower neck transition
        [0.20,  0.042, 0.036, 0.036, 0.037, -0.002], // slender mid neck
        [0.30,  0.075, 0.035, 0.037, 0.039, -0.002], // upper neck
        [0.34,  0.086, 0.037, 0.050, 0.042, -0.001], // smooth curved throat-to-jaw transition
        [0.38,  0.098, 0.044, 0.071, 0.049,  0.000], // rounded underside of chin
        [0.42,  0.109, 0.055, 0.083, 0.058,  0.000], // chin apex (aligns smoothly beneath lower lip!)
        [0.48,  0.125, 0.066, 0.085, 0.069,  0.000], // lips / lower cheek
        [0.55,  0.144, 0.074, 0.088, 0.078,  0.000], // soft youthful mid-cheeks
        [0.63,  0.164, 0.078, 0.089, 0.085, -0.001], // eye plane / temples
        [0.71,  0.184, 0.079, 0.090, 0.091, -0.002], // brow / lower forehead dome
        [0.79,  0.204, 0.077, 0.088, 0.093, -0.003], // mid forehead (soft dome)
        [0.87,  0.224, 0.068, 0.077, 0.085, -0.004], // upper forehead / hairline
        [0.94,  0.240, 0.049, 0.055, 0.061, -0.004], // upper crown
        [1.00,  0.250, 0.001, 0.001, 0.001, -0.004]
      ];
      // TRUE C1-CONTINUOUS CATMULL-ROM SPLINE (ZERO horizontal crease bands!)
      const catmull = (p0, p1, p2, p3, t) => {
        const t2 = t * t, t3 = t2 * t;
        return 0.5 * (
          (2 * p1) +
          (-p0 + p2) * t +
          (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
          (-p0 + 3 * p1 - 3 * p2 + p3) * t3
        );
      };
      const sampleStation = (v) => {
        if (v <= 0) return stations[0];
        if (v >= 1) return stations[stations.length - 1];
        const n = stations.length;
        for (let i = 0; i < n - 1; i++) {
          const a = stations[i], b = stations[i + 1];
          if (v >= a[0] && v <= b[0]) {
            const p0 = stations[Math.max(0, i - 1)];
            const p3 = stations[Math.min(n - 1, i + 2)];
            const t = (v - a[0]) / (b[0] - a[0]);
            return [
              v,
              Math.max(-0.03, catmull(p0[1], a[1], b[1], p3[1], t)),
              Math.max(0.001, catmull(p0[2], a[2], b[2], p3[2], t)),
              Math.max(0.001, catmull(p0[3], a[3], b[3], p3[3], t)),
              Math.max(0.001, catmull(p0[4], a[4], b[4], p3[4], t)),
              catmull(p0[5], a[5], b[5], p3[5], t)
            ];
          }
        }
        return stations[n - 1];
      };

      const verts = [], uvs = [], indices = [];
      for (let iv = 0; iv <= vSegs; iv++) {
        const v = iv / vSegs;
        const st = sampleStation(v);
        const yBase = st[1], rx = st[2], rzF = st[3], rzB = st[4], zC = st[5];
        for (let iu = 0; iu <= uSegs; iu++) {
          const u = iu / uSegs;
          const theta = (u - 0.5) * Math.PI * 2; // 0 = straight ahead +Z
          const aT = Math.abs(theta);
          const sinT = Math.sin(theta), cosT = Math.cos(theta);
          const frontBlend = smooth(-0.45, 0.55, cosT);
          const rz = rzB + (rzF - rzB) * frontBlend;

          let x = sinT * rx;
          let z = zC + cosT * rz;
          let y = yBase;

          // Smooth rounded ovoid face cylinder (continuous, baby-smooth curve from nose to ears — ZERO flat wall & ZERO hollow crease!)
          if (v > 0.35 && v < 0.86 && cosT > 0.0) {
            const faceV = smooth(0.35, 0.46, v) * smooth(0.86, 0.72, v);
            // Delicate soft heart-oval taper on lower jaw
            const jawV = smooth(0.55, 0.38, v);
            const frontNarrow = Math.pow(Math.max(0, cosT), 1.45);
            x *= 1.0 - jawV * (1.0 - frontNarrow) * 0.075;
            // Broad gentle forward curvature (keeps cheeks full & soft while curving naturally toward ears!)
            const centerRound = Math.pow(Math.max(0, cosT), 1.55);
            z += faceV * centerRound * 0.0085;
          }

          // 1. Soft Rounded Chin Apex & Smooth Curved Submental Transition (NO 90° boxy shelf!)
          if (v > 0.34 && v < 0.46 && cosT > 0.05) {
            const chinV = Math.exp(-Math.pow((v - 0.406) / 0.036, 2.0));
            const chinA = Math.exp(-Math.pow(aT / 0.32, 2.0));
            z += chinV * chinA * 0.0074;
            y -= chinV * chinA * 0.0038;
          }

          // 2. Smooth Mentolabial Fold -> Fuller Lower Lip -> Soft Seam -> Cupid's Bow -> Philtrum
          if (v > 0.405 && v < 0.535 && aT < 0.44 && cosT > 0.5) {
            const mento = Math.exp(-Math.pow((v - 0.432) / 0.015, 2.0)) * Math.exp(-Math.pow(aT / 0.24, 2.0));
            const lowLip = Math.exp(-Math.pow((v - 0.456) / 0.013, 2.0)) * Math.exp(-Math.pow(aT / 0.19, 2.0));
            const seam = Math.exp(-Math.pow((v - 0.469) / 0.006, 2.0)) * Math.exp(-Math.pow(aT / 0.22, 2.0));
            const bow = 0.86 + 0.14 * Math.cos((aT / 0.068) * Math.PI * 0.5);
            const upLip = Math.exp(-Math.pow((v - 0.483) / 0.011, 2.0)) * Math.exp(-Math.pow(aT / 0.20, 2.0)) * bow;
            const muzzle = Math.exp(-Math.pow((v - 0.470) / 0.044, 2.0)) * Math.exp(-Math.pow(aT / 0.34, 2.0));
            const phV = smooth(0.492, 0.504, v) * smooth(0.532, 0.518, v);
            const philGroove = phV * Math.exp(-Math.pow(aT / 0.030, 2.0));
            z += muzzle * 0.0034 + lowLip * 0.0064 + upLip * 0.0068 - seam * 0.0020 - mento * 0.0028 - philGroove * 0.0012;
          }

          // 3. Soft Full Youthful 20yo Cheeks (wide smooth Gaussian — ZERO angular hollow!)
          if (v > 0.45 && v < 0.66 && cosT > 0.15) {
            const chV = Math.exp(-Math.pow((v - 0.562) / 0.080, 2.0));
            const chA = Math.exp(-Math.pow((aT - 0.52) / 0.42, 2.0));
            x *= 1.0 + chV * chA * 0.020;
            z += chV * chA * 0.0044;
          }

          // 4. Refined Petite 20yo Nose (softly rounded button tip, smooth feminine bridge!)
          if (v > 0.512 && v < 0.688 && aT < 0.29 && cosT > 0.55) {
            let dorsal = 0.0;
            if (v >= 0.558 && v <= 0.660) {
              const dt = (0.660 - v) / (0.660 - 0.558); // 0 at nasion -> 1 at tip
              dorsal = 0.0026 + 0.0108 * Math.pow(dt, 1.08);
            } else if (v > 0.524 && v < 0.558) {
              const st2 = (v - 0.524) / (0.558 - 0.524);
              dorsal = 0.0134 * Math.pow(Math.sin(st2 * Math.PI * 0.5), 0.72);
            } else if (v > 0.660 && v <= 0.688) {
              const nt = (0.688 - v) / (0.688 - 0.660);
              dorsal = 0.0026 * smooth(0.0, 1.0, nt);
            }
            const bridgeW = 0.072 + (1.0 - smooth(0.558, 0.655, v)) * 0.064;
            const bridgeLat = Math.exp(-Math.pow(aT / bridgeW, 2.0));
            // Softer fuller rounded nasal tip (NOT sharp!)
            const tipBulb = Math.exp(-Math.pow((v - 0.557) / 0.025, 2.0)) * Math.exp(-Math.pow(aT / 0.112, 2.0));
            const alae = Math.exp(-Math.pow((v - 0.546) / 0.020, 2.0)) * Math.exp(-Math.pow((aT - 0.118) / 0.054, 2.0));
            const nostrilHollow = Math.exp(-Math.pow((v - 0.537) / 0.011, 2.0)) * Math.exp(-Math.pow((aT - 0.082) / 0.026, 2.0));
            z += dorsal * bridgeLat + tipBulb * 0.0026 + alae * 0.0044 - nostrilHollow * 0.0020;
          }

          // 5. Recessed Orbital Eye Sockets, Gentle Lid Mound & Soft Brow Ridge
          if (v > 0.615 && v < 0.750 && cosT > 0.35) {
            const sockV = Math.exp(-Math.pow((v - 0.668) / 0.038, 2.0));
            const sockA = Math.exp(-Math.pow((aT - 0.365) / 0.195, 2.0));
            const ballV = Math.exp(-Math.pow((v - 0.668) / 0.022, 2.0));
            const ballA = Math.exp(-Math.pow((aT - 0.365) / 0.122, 2.0));
            const nasionDip = Math.exp(-Math.pow((v - 0.668) / 0.026, 2.0)) * Math.exp(-Math.pow(aT / 0.11, 2.0));
            const browV = Math.exp(-Math.pow((v - 0.720) / 0.028, 2.0));
            const browA = Math.exp(-Math.pow((aT - 0.33) / 0.32, 2.0));
            z += -sockV * sockA * 0.0082 + ballV * ballA * 0.0044 - nasionDip * 0.0022 + browV * browA * 0.0038;
          }

          // 6. Gentle SCM neck tendon contour & subtle suprasternal clavicle hollow
          if (v > 0.02 && v < 0.30 && cosT > 0.15) {
            const scmCenter = 0.22 + v * 1.45;
            const scmRidge = Math.exp(-Math.pow((aT - scmCenter) / 0.15, 2.0)) * Math.sin((v / 0.30) * Math.PI);
            const notch = Math.exp(-Math.pow((v - 0.065) / 0.032, 2.0)) * Math.exp(-Math.pow(aT / 0.22, 2.0));
            z += scmRidge * 0.0028 - notch * 0.0042;
          }

          verts.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const stride = uSegs + 1;
      for (let iv = 0; iv < vSegs; iv++) {
        for (let iu = 0; iu < uSegs; iu++) {
          const a = iv * stride + iu;
          const b = a + 1;
          const c = (iv + 1) * stride + iu;
          const d = c + 1;
          indices.push(a, b, c, b, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return this.trackGeom(geo);
    }

    buildSculptedHairCrownGeometry() {
      // One continuous, sculpted hair canopy wrapping cranium, temples & nape with natural soft layering
      const geo = new THREE.SphereGeometry(1.0, 56, 36, 0, Math.PI * 2, 0, Math.PI * 0.90);
      const pos = geo.attributes.position;
      const smooth = (e0, e1, x) => {
        const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };
      for (let i = 0; i < pos.count; i++) {
        const ux = pos.getX(i), uy = pos.getY(i), uz = pos.getZ(i);
        const wave = Math.cos(Math.atan2(ux, uz) * 16.0 + uy * 8.0) * 0.0018
                   + Math.sin(Math.atan2(ux, uz) * 28.0 - uy * 12.0) * 0.0008;
        let x = ux * (0.095 + wave);
        let y = uy * 0.106;
        let z = uz * (0.100 + wave);

        // Smoothly open face front above brows & temples with natural asymmetric sweep
        if (uz > -0.15) {
          const partDist = Math.abs(ux + 0.14);
          const archDrop = smooth(0.0, 0.80, partDist) * 0.24;
          const openLine = 0.52 - archDrop;
          const pullBack = smooth(openLine + 0.08, openLine - 0.54, uy) * smooth(-0.08, 0.42, uz);
          z -= pullBack * 0.082;
          x += (ux >= 0 ? 1 : -1) * pullBack * 0.011;
        }
        // Taper nape gently at lower back (-Z)
        if (y < -0.02 && uz < 0) {
          const bT = Math.min(1.0, (-y - 0.02) / 0.10);
          x *= 1.0 - bT * 0.30;
          z -= bT * 0.006;
        }
        pos.setXYZ(i, x, y + 0.168, z - 0.004);
      }
      geo.computeVertexNormals();
      return this.trackGeom(geo);
    }

    buildFemaleExplorerCharacter(mats) {
      const g = new THREE.Group(); g.visible = false;

      // 1. UV-LOCKED 1024px REALISTIC 20YO FACE ALBEDO + SOBEL NORMAL MAP (matches one-piece bust EXACTLY!)
      //    u=0.50 center front | v=0.672 eyes | v=0.545 nose tip | v=0.468 lips | v=0.39 chin | v=0.06 clavicle hollow
      const skinSz = (this.qualityProfile && this.qualityProfile.st1CharSkinSize) || (this.isLowPerf ? 512 : 1024);
      const skinScale = skinSz / 1024;
      const skinC = document.createElement('canvas'); skinC.width = skinSz; skinC.height = skinSz;
      const skCtx = skinC.getContext('2d');
      const uvPx = (u, v) => [u * 1024, (1.0 - v) * 1024];

      skCtx.save();
      skCtx.scale(skinScale, skinScale);
      // Warm healthy 20yo skin base tone (natural golden-peach undertone — resists white washout under lighting!)
      skCtx.fillStyle = '#d9a585';
      skCtx.fillRect(0, 0, 1024, 1024);

      // Subtle natural vertical tonal shading (smooth fade-in from 0 -> 0.22 -> 0 so ZERO hard line on chin!)
      const nTopY = uvPx(0.5, 0.46)[1];
      const neckShade = skCtx.createLinearGradient(0, nTopY, 0, uvPx(0.5, 0.14)[1]);
      neckShade.addColorStop(0.00, 'rgba(138, 86, 66, 0.0)');
      neckShade.addColorStop(0.24, 'rgba(138, 86, 66, 0.22)');
      neckShade.addColorStop(0.52, 'rgba(154, 100, 78, 0.10)');
      neckShade.addColorStop(1.00, 'rgba(154, 100, 78, 0.0)');
      skCtx.fillStyle = neckShade;
      skCtx.fillRect(0, nTopY, 1024, 360);

      // Soft natural SCM neck tendon highlights & suprasternal clavicle hollow shadow
      const [hX, hY] = uvPx(0.50, 0.085);
      const hollow = skCtx.createRadialGradient(hX, hY, 4, hX, hY, 64);
      hollow.addColorStop(0.0, 'rgba(146, 92, 70, 0.34)');
      hollow.addColorStop(1.0, 'rgba(146, 92, 70, 0.0)');
      skCtx.fillStyle = hollow;
      skCtx.beginPath(); skCtx.ellipse(hX, hY, 54, 38, 0, 0, Math.PI * 2); skCtx.fill();
      for (const side of [-1, 1]) {
        const [s0x, s0y] = uvPx(0.5 + side * 0.11, 0.29);
        const [s1x, s1y] = uvPx(0.5 + side * 0.036, 0.08);
        const scmG = skCtx.createLinearGradient(s0x, s0y, s1x, s1y);
        scmG.addColorStop(0.0, 'rgba(255, 224, 206, 0.0)');
        scmG.addColorStop(0.5, 'rgba(255, 226, 208, 0.18)');
        scmG.addColorStop(1.0, 'rgba(255, 224, 206, 0.0)');
        skCtx.strokeStyle = scmG; skCtx.lineWidth = 18; skCtx.lineCap = 'round';
        skCtx.beginPath(); skCtx.moveTo(s0x, s0y); skCtx.lineTo(s1x, s1y); skCtx.stroke();
        // Subtle lateral collarbone line highlight
        const [c0x, c0y] = uvPx(0.5 + side * 0.045, 0.068);
        const [c1x, c1y] = uvPx(0.5 + side * 0.185, 0.095);
        skCtx.strokeStyle = 'rgba(255, 228, 210, 0.22)'; skCtx.lineWidth = 12;
        skCtx.beginPath(); skCtx.moveTo(c0x, c0y); skCtx.lineTo(c1x, c1y); skCtx.stroke();
      }

      // Soft hairline blend across very top crown only (v > 0.85)
      const hairlineFade = skCtx.createLinearGradient(0, uvPx(0.5, 0.84)[1], 0, 0);
      hairlineFade.addColorStop(0.0, 'rgba(48, 26, 18, 0.0)');
      hairlineFade.addColorStop(0.6, 'rgba(42, 22, 14, 0.45)');
      hairlineFade.addColorStop(1.0, 'rgba(30, 16, 10, 0.90)');
      skCtx.fillStyle = hairlineFade;
      skCtx.fillRect(0, 0, 1024, uvPx(0.5, 0.83)[1]);

      // Warm forehead center glow
      const [fhX, fhY] = uvPx(0.50, 0.77);
      const fhG = skCtx.createRadialGradient(fhX, fhY, 8, fhX, fhY, 96);
      fhG.addColorStop(0.0, 'rgba(255, 228, 212, 0.20)');
      fhG.addColorStop(1.0, 'rgba(255, 228, 212, 0.0)');
      skCtx.fillStyle = fhG; skCtx.beginPath(); skCtx.ellipse(fhX, fhY, 96, 54, 0, 0, Math.PI * 2); skCtx.fill();

      // Soft natural sculpting contour on sides of temples/jawline/under-chin (eliminates flat pancake white appearance!)
      for (const side of [-1, 1]) {
        const [jx, jy] = uvPx(0.5 + side * 0.195, 0.52);
        const jawSh = skCtx.createRadialGradient(jx, jy, 10, jx, jy, 145);
        jawSh.addColorStop(0.0, 'rgba(132, 84, 66, 0.24)');
        jawSh.addColorStop(0.55, 'rgba(148, 96, 76, 0.10)');
        jawSh.addColorStop(1.0, 'rgba(148, 96, 76, 0.0)');
        skCtx.fillStyle = jawSh;
        skCtx.beginPath(); skCtx.ellipse(jx, jy, 118, 178, 0, 0, Math.PI * 2); skCtx.fill();
      }
      // Subtle under-chin shadow separation matching the sculpted jawline overhang
      const [ucX, ucY] = uvPx(0.50, 0.352);
      const ucG = skCtx.createRadialGradient(ucX, ucY, 4, ucX, ucY, 96);
      ucG.addColorStop(0.0, 'rgba(116, 68, 52, 0.38)');
      ucG.addColorStop(0.6, 'rgba(130, 80, 62, 0.16)');
      ucG.addColorStop(1.0, 'rgba(130, 80, 62, 0.0)');
      skCtx.fillStyle = ucG;
      skCtx.beginPath(); skCtx.ellipse(ucX, ucY, 96, 36, 0, 0, Math.PI * 2); skCtx.fill();

      // Natural soft 20yo cheekbones blush & realistic human almond eyes (UV-locked to sculpted eye sockets v=0.668, |theta|=0.365!)
      for (const side of [-1, 1]) {
        const s = side;
        const [bx, by] = uvPx(0.5 + s * 0.082, 0.578);
        const blush = skCtx.createRadialGradient(bx, by, 4, bx, by, 58);
        blush.addColorStop(0.0, 'rgba(210, 112, 108, 0.30)');
        blush.addColorStop(0.6, 'rgba(210, 128, 122, 0.11)');
        blush.addColorStop(1.0, 'rgba(210, 128, 122, 0.0)');
        skCtx.fillStyle = blush;
        skCtx.beginPath(); skCtx.arc(bx, by, 58, 0, Math.PI * 2); skCtx.fill();

        // Orbital eye socket shading (reinforces real 3D recessed eye socket depth!)
        const [ex, ey] = uvPx(0.5 + s * 0.058, 0.668);
        const sock = skCtx.createRadialGradient(ex, ey - 2, 14, ex, ey - 2, 66);
        sock.addColorStop(0.0, 'rgba(124, 76, 58, 0.36)');
        sock.addColorStop(0.6, 'rgba(142, 92, 72, 0.15)');
        sock.addColorStop(1.0, 'rgba(142, 92, 72, 0.0)');
        skCtx.fillStyle = sock;
        skCtx.beginPath(); skCtx.ellipse(ex, ey - 2, 58, 48, 0, 0, Math.PI * 2); skCtx.fill();

        skCtx.save();
        skCtx.translate(ex, ey);
        // Natural delicate double-eyelid crease fold (matches reference!)
        skCtx.strokeStyle = 'rgba(116, 66, 50, 0.48)';
        skCtx.lineWidth = 2.6; skCtx.lineCap = 'round';
        skCtx.beginPath();
        skCtx.moveTo(-34, -30);
        skCtx.bezierCurveTo(-16, -46, 16, -46, 34, -28);
        skCtx.stroke();

        // Natural 20yo almond-rounded human eye opening (matching attached reference photo!)
        const drawAlmond = () => {
          skCtx.beginPath();
          skCtx.moveTo(-s * 34, 5);
          skCtx.bezierCurveTo(-s * 20, -34, s * 17, -36, s * 36, -2);
          skCtx.bezierCurveTo(s * 18, 29, -s * 18, 31, -s * 34, 5);
          skCtx.closePath();
        };
        skCtx.save();
        drawAlmond();
        skCtx.fillStyle = '#f8f2ec';
        skCtx.fill();
        skCtx.clip();

        // Soft upper-lid ambient shadow across top sclera
        const sTop = skCtx.createLinearGradient(0, -36, 0, 30);
        sTop.addColorStop(0.0, 'rgba(104, 72, 64, 0.42)');
        sTop.addColorStop(0.34, 'rgba(248, 242, 236, 0.0)');
        sTop.addColorStop(0.85, 'rgba(186, 142, 134, 0.16)');
        skCtx.fillStyle = sTop; skCtx.fillRect(-44, -44, 88, 84);

        // Soft delicate inner pink tear-duct (caruncle)
        skCtx.fillStyle = 'rgba(202, 124, 118, 0.68)';
        skCtx.beginPath(); skCtx.ellipse(-s * 30, 5, 5.2, 6.0, 0, 0, Math.PI * 2); skCtx.fill();

        // Soft dark-espresso human iris matching attached reference photo (subtle warm brown rim, NOT cartoonish bright orange!)
        const irG = skCtx.createRadialGradient(0, -1, 3, 0, -1, 24);
        irG.addColorStop(0.00, '#070302');
        irG.addColorStop(0.36, '#0b0503');
        irG.addColorStop(0.45, '#462a1d');
        irG.addColorStop(0.78, '#2d1911');
        irG.addColorStop(0.92, '#180c08');
        irG.addColorStop(1.00, '#0d0604');
        skCtx.fillStyle = irG;
        skCtx.beginPath(); skCtx.ellipse(0, -1, 18.8, 27.6, 0, 0, Math.PI * 2); skCtx.fill();

        // Very subtle fine radial iris fibers
        skCtx.strokeStyle = 'rgba(154, 108, 82, 0.22)'; skCtx.lineWidth = 1.0;
        for (let r = 0; r < 24; r++) {
          const ra = (r / 24) * Math.PI * 2;
          skCtx.beginPath();
          skCtx.moveTo(Math.cos(ra) * 7, -1 + Math.sin(ra) * 10);
          skCtx.lineTo(Math.cos(ra) * 17, -1 + Math.sin(ra) * 24);
          skCtx.stroke();
        }
        // Upper-lid realistic drop shadow across top of iris
        const irSh = skCtx.createLinearGradient(0, -34, 0, -4);
        irSh.addColorStop(0.0, 'rgba(10, 5, 4, 0.56)');
        irSh.addColorStop(1.0, 'rgba(10, 5, 4, 0.0)');
        skCtx.fillStyle = irSh; skCtx.fillRect(-24, -36, 48, 34);

        // Clean natural corneal catchlights
        skCtx.fillStyle = 'rgba(255, 252, 248, 0.94)';
        skCtx.beginPath(); skCtx.ellipse(-5.0, -10, 3.8, 5.4, -0.22, 0, Math.PI * 2); skCtx.fill();
        skCtx.fillStyle = 'rgba(255, 248, 238, 0.62)';
        skCtx.beginPath(); skCtx.ellipse(5.8, 9, 1.9, 2.5, 0, 0, Math.PI * 2); skCtx.fill();
        skCtx.restore();

        // Soft feathered dark-brown natural upper lash line (graceful, NOT stamped spiky cartoon lashes!)
        skCtx.strokeStyle = '#1f110c';
        skCtx.lineCap = 'round';
        skCtx.lineWidth = 5.4;
        skCtx.beginPath();
        skCtx.moveTo(-s * 34, 5);
        skCtx.bezierCurveTo(-s * 20, -35, s * 17, -37, s * 37, -3);
        skCtx.stroke();
        // Delicate soft lower lash line shadow
        skCtx.strokeStyle = 'rgba(98, 58, 48, 0.40)'; skCtx.lineWidth = 2.2;
        skCtx.beginPath();
        skCtx.moveTo(-s * 26, 18);
        skCtx.quadraticCurveTo(0, 29, s * 28, 17);
        skCtx.stroke();

        // Soft Feathered Straight-Gentle-Arch Natural Brows (richer soft dark-espresso matching reference!)
        for (let hi = 0; hi < 78; hi++) {
          const ft = hi / 77;
          const hx = -s * 38 + ft * s * 80;
          const hy = -54 - Math.sin(ft * Math.PI * 0.90) * 11.5 + ft * 2;
          const alpha = (0.44 + (1 - Math.abs(ft - 0.40)) * 0.34) * Math.sin(Math.min(1, ft * 4.5) * Math.PI * 0.5);
          skCtx.strokeStyle = `rgba(42, 24, 18, ${alpha.toFixed(2)})`;
          skCtx.lineWidth = 2.4 - ft * 0.6;
          skCtx.beginPath();
          skCtx.moveTo(hx, hy + 4.8);
          skCtx.lineTo(hx + s * 2.8, hy - 7.6);
          skCtx.stroke();
        }
        skCtx.restore();
      }

      // Realistic Petite 20yo Nose Shading (smooth soft vertical gradients — ZERO blotchy cheek dots!)
      const [nX, nY] = uvPx(0.50, 0.557);
      const nbG = skCtx.createLinearGradient(nX, uvPx(0.5, 0.655)[1], nX, nY + 4);
      nbG.addColorStop(0.0, 'rgba(255, 232, 214, 0.0)');
      nbG.addColorStop(0.45, 'rgba(255, 232, 214, 0.14)');
      nbG.addColorStop(0.85, 'rgba(255, 238, 224, 0.24)');
      nbG.addColorStop(1.0, 'rgba(255, 238, 224, 0.0)');
      skCtx.fillStyle = nbG; skCtx.beginPath(); skCtx.ellipse(nX, nY - 28, 6.2, 46, 0, 0, Math.PI * 2); skCtx.fill();
      for (const side of [-1, 1]) {
        const [nsX, nsY] = uvPx(0.5 + side * 0.017, 0.602);
        const nsG = skCtx.createLinearGradient(nsX, nsY - 40, nsX, nsY + 40);
        nsG.addColorStop(0.0, 'rgba(130, 80, 62, 0.0)');
        nsG.addColorStop(0.45, 'rgba(130, 80, 62, 0.14)');
        nsG.addColorStop(0.85, 'rgba(130, 80, 62, 0.10)');
        nsG.addColorStop(1.0, 'rgba(130, 80, 62, 0.0)');
        skCtx.fillStyle = nsG; skCtx.beginPath(); skCtx.ellipse(nsX, nsY, 9.5, 42, side * 0.05, 0, Math.PI * 2); skCtx.fill();
      }
      // Subtle soft tip shadow + delicate tucked nostril ellipses
      const tipSh = skCtx.createRadialGradient(nX, nY + 13, 2, nX, nY + 13, 25);
      tipSh.addColorStop(0.0, 'rgba(118, 66, 52, 0.34)');
      tipSh.addColorStop(1.0, 'rgba(118, 66, 52, 0.0)');
      skCtx.fillStyle = tipSh; skCtx.beginPath(); skCtx.ellipse(nX, nY + 13, 25, 11, 0, 0, Math.PI * 2); skCtx.fill();
      skCtx.fillStyle = 'rgba(84, 42, 34, 0.56)';
      for (const side of [-1, 1]) {
        skCtx.beginPath(); skCtx.ellipse(nX + side * 12.0, nY + 10.5, 5.8, 2.9, side * -0.26, 0, Math.PI * 2); skCtx.fill();
      }
      // Soft rounded nose-tip highlight
      skCtx.fillStyle = 'rgba(255, 240, 228, 0.34)';
      skCtx.beginPath(); skCtx.ellipse(nX, nY - 2, 6.8, 5.0, 0, 0, Math.PI * 2); skCtx.fill();

      // Philtrum Groove -> Soft Coral-Rose Cupid's-Bow Lips -> Mentolabial Fold (balanced width matching reference!)
      const [mX, mY] = uvPx(0.50, 0.469);
      skCtx.fillStyle = 'rgba(138, 82, 66, 0.14)';
      skCtx.beginPath(); skCtx.ellipse(mX, mY - 24, 5.8, 15, 0, 0, Math.PI * 2); skCtx.fill();
      skCtx.save();
      skCtx.translate(mX, mY);
      skCtx.scale(1.30, 1.48);
      // Soft gentle mentolabial shadow (NO dark circle under chin!)
      const lSh = skCtx.createRadialGradient(0, 20, 2, 0, 20, 26);
      lSh.addColorStop(0.0, 'rgba(128, 74, 62, 0.22)');
      lSh.addColorStop(1.0, 'rgba(128, 74, 62, 0.0)');
      skCtx.fillStyle = lSh; skCtx.beginPath(); skCtx.ellipse(0, 20, 26, 9, 0, 0, Math.PI * 2); skCtx.fill();
      // Natural coral-rose upper lip Cupid's bow (matches reference!)
      const ulG = skCtx.createLinearGradient(0, -13, 0, 2);
      ulG.addColorStop(0.0, 'rgba(176, 86, 80, 0.90)');
      ulG.addColorStop(1.0, 'rgba(148, 62, 60, 0.94)');
      skCtx.fillStyle = ulG;
      skCtx.beginPath();
      skCtx.moveTo(-33, 0);
      skCtx.bezierCurveTo(-18, -11, -8, -11, -3, -7.2);
      skCtx.quadraticCurveTo(0, -5.2, 3, -7.2);
      skCtx.bezierCurveTo(8, -11, 18, -11, 33, 0);
      skCtx.quadraticCurveTo(0, 3.2, -33, 0);
      skCtx.fill();
      // Fuller soft lower lip
      const llG = skCtx.createLinearGradient(0, 0, 0, 18);
      llG.addColorStop(0.0, 'rgba(168, 76, 72, 0.88)');
      llG.addColorStop(0.55, 'rgba(196, 104, 96, 0.94)');
      llG.addColorStop(1.0, 'rgba(172, 92, 86, 0.56)');
      skCtx.fillStyle = llG;
      skCtx.beginPath();
      skCtx.moveTo(-29, 0.4);
      skCtx.bezierCurveTo(-15, 19, 15, 19, 29, 0.4);
      skCtx.quadraticCurveTo(0, 3.0, -29, 0.4);
      skCtx.fill();
      // Soft natural lip sheen highlight
      skCtx.fillStyle = 'rgba(255, 224, 214, 0.40)';
      skCtx.beginPath(); skCtx.ellipse(0, 7.6, 12.5, 3.0, 0, 0, Math.PI * 2); skCtx.fill();
      // Crisp delicate softly-parted lip line
      skCtx.strokeStyle = 'rgba(92, 40, 38, 0.72)'; skCtx.lineWidth = 2.1; skCtx.lineCap = 'round';
      skCtx.beginPath();
      skCtx.moveTo(-31, -1.0);
      skCtx.quadraticCurveTo(-12, 2.2, 0, 2.6);
      skCtx.quadraticCurveTo(12, 2.2, 31, -1.0);
      skCtx.stroke();
      skCtx.restore();
      skCtx.restore();

      const skinTex = this.trackTex(new THREE.CanvasTexture(skinC));
      skinTex.encoding = THREE.sRGBEncoding;

      // Bake UV-Locked Tangent-Space Facial Normal Map (Sobel -> delicate eyelid creases, alar wings, philtrum & lip curves!)
      const nSz = this.isLowPerf ? 256 : 512;
      const hBuf = new Float32Array(nSz * nSz);
      for (let py = 0; py < nSz; py++) {
        const v = 1.0 - py / (nSz - 1);
        for (let px = 0; px < nSz; px++) {
          const u = px / (nSz - 1);
          const dx = u - 0.5;
          let ht = 0.0;
          // Nose bridge, tip & nostril wing detail
          ht += 0.65 * Math.exp(-Math.pow((v - 0.556) / 0.022, 2.0) - Math.pow(dx / 0.015, 2.0));
          ht += 0.36 * Math.exp(-Math.pow((v - 0.610) / 0.052, 2.0) - Math.pow(dx / 0.010, 2.0));
          // Lip pillows, seam & philtrum groove (softer mentolabial fold!)
          ht += 0.34 * Math.exp(-Math.pow((v - 0.456) / 0.011, 2.0) - Math.pow(dx / 0.028, 2.0));
          ht += 0.30 * Math.exp(-Math.pow((v - 0.483) / 0.009, 2.0) - Math.pow(dx / 0.029, 2.0));
          ht -= 0.18 * Math.exp(-Math.pow((v - 0.469) / 0.005, 2.0) - Math.pow(dx / 0.030, 2.0));
          ht -= 0.14 * Math.exp(-Math.pow((v - 0.498) / 0.012, 2.0) - Math.pow(dx / 0.008, 2.0));
          ht -= 0.12 * Math.exp(-Math.pow((v - 0.432) / 0.015, 2.0) - Math.pow(dx / 0.028, 2.0));
          // Orbital socket & delicate eyelid crease + cheek volume
          for (const side of [-1, 1]) {
            ht -= 0.28 * Math.exp(-Math.pow((v - 0.668) / 0.030, 2.0) - Math.pow((dx - side * 0.058) / 0.030, 2.0));
            ht -= 0.14 * Math.exp(-Math.pow((v - 0.692) / 0.004, 2.0) - Math.pow((dx - side * 0.058) / 0.028, 2.0));
            ht += 0.22 * Math.exp(-Math.pow((v - 0.578) / 0.048, 2.0) - Math.pow((dx - side * 0.082) / 0.045, 2.0));
            ht -= 0.20 * Math.exp(-Math.pow((v - 0.535) / 0.008, 2.0) - Math.pow((dx - side * 0.013) / 0.006, 2.0));
          }
          hBuf[py * nSz + px] = ht;
        }
      }
      const normC = document.createElement('canvas'); normC.width = nSz; normC.height = nSz;
      const nCtx = normC.getContext('2d');
      const nImg = nCtx.createImageData(nSz, nSz);
      const strength = this.isLowPerf ? 2.0 : 3.2;
      for (let py = 0; py < nSz; py++) {
        for (let px = 0; px < nSz; px++) {
          const xL = Math.max(0, px - 1), xR = Math.min(nSz - 1, px + 1);
          const yU = Math.max(0, py - 1), yD = Math.min(nSz - 1, py + 1);
          const gx = (hBuf[py * nSz + xR] - hBuf[py * nSz + xL]) * strength;
          const gy = (hBuf[yD * nSz + px] - hBuf[yU * nSz + px]) * strength;
          const nz = 1.0, len = Math.hypot(gx, gy, nz) || 1.0;
          const idx = (py * nSz + px) * 4;
          nImg.data[idx]     = Math.round(((-gx / len) * 0.5 + 0.5) * 255);
          nImg.data[idx + 1] = Math.round((( gy / len) * 0.5 + 0.5) * 255);
          nImg.data[idx + 2] = Math.round((( nz / len) * 0.5 + 0.5) * 255);
          nImg.data[idx + 3] = 255;
        }
      }
      nCtx.putImageData(nImg, 0, 0);
      const skinNormalTex = this.trackTex(new THREE.CanvasTexture(normC));
      skinNormalTex.encoding = THREE.LinearEncoding;

      // Placeholder eye texture kept valid for shared material refs
      const eyeC = document.createElement('canvas'); eyeC.width = 64; eyeC.height = 64;
      const eCtx = eyeC.getContext('2d');
      eCtx.fillStyle = '#e2b294'; eCtx.fillRect(0, 0, 64, 64);
      const eyeTex = this.trackTex(new THREE.CanvasTexture(eyeC));
      eyeTex.encoding = THREE.sRGBEncoding;

      // 3. Silky Layered Chestnut-Espresso Hair Texture with Soft Anisotropic Halo Sheen
      const hairC = document.createElement('canvas'); hairC.width = 512; hairC.height = 512;
      const hCtx = hairC.getContext('2d');
      hCtx.fillStyle = '#24130d'; hCtx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 960; i++) {
        const hx = (i * 67) % 512;
        hCtx.strokeStyle = (i % 5 === 0) ? 'rgba(148, 94, 62, 0.52)' : (i % 2 === 0 ? 'rgba(54, 30, 20, 0.62)' : 'rgba(18, 9, 6, 0.68)');
        hCtx.lineWidth = 0.9 + (i % 3) * 0.5;
        hCtx.beginPath(); hCtx.moveTo(hx, 0);
        hCtx.bezierCurveTo(hx + ((i % 2) ? 10 : -10), 170, hx - ((i % 2) ? 9 : -9), 340, hx, 512);
        hCtx.stroke();
      }
      // Subtle glossy horizontal silk halo band ("angel ring") for natural silky hair sheen
      const hSheen = hCtx.createLinearGradient(0, 120, 0, 260);
      hSheen.addColorStop(0.0, 'rgba(214, 158, 122, 0.0)');
      hSheen.addColorStop(0.45, 'rgba(214, 158, 122, 0.16)');
      hSheen.addColorStop(0.55, 'rgba(232, 182, 146, 0.20)');
      hSheen.addColorStop(1.0, 'rgba(214, 158, 122, 0.0)');
      hCtx.fillStyle = hSheen; hCtx.fillRect(0, 120, 512, 140);
      const hairTex = this.trackTex(new THREE.CanvasTexture(hairC)); hairTex.encoding = THREE.sRGBEncoding;

      // 4. Tailored Navy Wool Coat Texture (rich deep sapphire-navy woven fabric)
      const coatC = document.createElement('canvas'); coatC.width = 256; coatC.height = 256;
      const cCtx = coatC.getContext('2d');
      cCtx.fillStyle = '#18304d'; cCtx.fillRect(0, 0, 256, 256);
      cCtx.strokeStyle = 'rgba(8, 18, 32, 0.28)'; cCtx.lineWidth = 1.0;
      for (let i = -256; i < 512; i += 5) {
        cCtx.beginPath(); cCtx.moveTo(i, 0); cCtx.lineTo(i + 256, 256); cCtx.stroke();
      }
      const coatTex = this.trackTex(new THREE.CanvasTexture(coatC)); coatTex.encoding = THREE.sRGBEncoding;

      const coatMat = this.trackMat(new THREE.MeshStandardMaterial({ map: coatTex, bumpMap: coatTex, bumpScale: 0.010, roughness: 0.68, metalness: 0.08, envMapIntensity: 0.24 }));
      const capeMat = this.trackMat(new THREE.MeshStandardMaterial({ map: coatTex, bumpMap: coatTex, bumpScale: 0.008, color: 0x162b46, roughness: 0.64, metalness: 0.10, side: THREE.DoubleSide, envMapIntensity: 0.28 }));
      const skirtMat = this.trackMat(new THREE.MeshStandardMaterial({ map: coatTex, bumpMap: coatTex, bumpScale: 0.012, color: 0x1b3758, roughness: 0.66, metalness: 0.08, side: THREE.DoubleSide, envMapIntensity: 0.24 }));
      const blouseMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f0e4, roughness: 0.72, metalness: 0.02, envMapIntensity: 0.16 }));
      const trouserMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x131d2b, roughness: 0.74, metalness: 0.04, envMapIntensity: 0.18 }));
      const leatherMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x5c321c, roughness: 0.36, metalness: 0.14, envMapIntensity: 0.34 }));
      const soleMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1310, roughness: 0.85, metalness: 0.05 }));
      // Realistic 20yo young woman skin with baked tangent-space normal map (soft matte-satin sheen like studio bust!)
      const skinMat = this.trackMat(new THREE.MeshStandardMaterial({
        map: skinTex,
        normalMap: skinNormalTex,
        normalScale: new THREE.Vector2(0.80, 0.80),
        roughness: 0.60,
        metalness: 0.0,
        emissive: 0x2c170f,
        emissiveIntensity: 0.025,
        envMapIntensity: 0.12
      }));
      const skinPlainColor = new THREE.Color('#d9a585').convertSRGBToLinear();
      const skinPlainMat = this.trackMat(new THREE.MeshStandardMaterial({
        color: skinPlainColor,
        roughness: 0.64,
        metalness: 0.0,
        emissive: 0x351b12,
        emissiveIntensity: 0.06,
        envMapIntensity: 0.12
      }));
      const hairMat = this.trackMat(new THREE.MeshStandardMaterial({ map: hairTex, bumpMap: hairTex, bumpScale: 0.016, roughness: 0.34, metalness: 0.20, emissive: 0x1a0c06, emissiveIntensity: 0.12, side: THREE.DoubleSide, envMapIntensity: 0.34 }));
      const eyeballMat = this.trackMat(new THREE.MeshStandardMaterial({ map: eyeTex, roughness: 0.08, metalness: 0.04, emissive: 0x1a100b, emissiveIntensity: 0.24, envMapIntensity: 0.38 }));
      const lashMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x120906, roughness: 0.60 }));

      // Ground Contact Shadow Disc
      const shadMat = this.trackMat(new THREE.MeshBasicMaterial({ color: 0x040b14, transparent: true, opacity: 0.44, depthWrite: false }));
      const shad = new THREE.Mesh(this.trackGeom(new THREE.CircleGeometry(0.42, 18)), shadMat);
      shad.rotation.x = -Math.PI * 0.5; shad.position.y = 0.02;
      g.add(shad);

      // Pelvis & Double-Tier Graceful Flared Pleated Skirt with Gold Braid & Ivory Underskirt Ruffle
      const pelvis = new THREE.Group(); pelvis.position.y = 0.87;
      const hipPts = [
        new THREE.Vector2(0.156, -0.10), new THREE.Vector2(0.144, -0.02),
        new THREE.Vector2(0.110, 0.06),  new THREE.Vector2(0.098, 0.11)
      ];
      const hipMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(hipPts, 24)), trouserMat);
      hipMesh.scale.set(1.10, 1, 0.86);

      const skirtPts = [
        new THREE.Vector2(0.258, -0.22), new THREE.Vector2(0.220, -0.09),
        new THREE.Vector2(0.160, 0.03),  new THREE.Vector2(0.116, 0.11)
      ];
      const skirtGeo = this.trackGeom(new THREE.LatheGeometry(skirtPts, 40));
      const skPos = skirtGeo.attributes.position;
      for (let i = 0; i < skPos.count; i++) {
        const vx = skPos.getX(i), vz = skPos.getZ(i), vy = skPos.getY(i);
        const pleatT = Math.max(0, (0.10 - vy) / 0.32);
        const ang = Math.atan2(vz, vx), wave = 1.0 + Math.cos(ang * 16.0) * 0.064 * pleatT;
        skPos.setX(i, vx * wave); skPos.setZ(i, vz * wave);
      }
      skirtGeo.computeVertexNormals();
      const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat); skirtMesh.scale.set(1.08, 1, 0.88);
      // Soft ivory underskirt ruffle tier peeking beneath navy pleats
      const underSkirtPts = [
        new THREE.Vector2(0.248, -0.252), new THREE.Vector2(0.232, -0.19)
      ];
      const underSkirtGeo = this.trackGeom(new THREE.LatheGeometry(underSkirtPts, 40));
      const uskPos = underSkirtGeo.attributes.position;
      for (let i = 0; i < uskPos.count; i++) {
        const vx = uskPos.getX(i), vz = uskPos.getZ(i);
        const ang = Math.atan2(vz, vx), wave = 1.0 + Math.sin(ang * 24.0) * 0.032;
        uskPos.setX(i, vx * wave); uskPos.setZ(i, vz * wave);
      }
      underSkirtGeo.computeVertexNormals();
      const underSkirt = new THREE.Mesh(underSkirtGeo, blouseMat); underSkirt.scale.set(1.08, 1, 0.88);
      const skirtGoldTrim = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.248, 0.0055, 6, 40)), mats.gold);
      skirtGoldTrim.rotation.x = Math.PI * 0.5; skirtGoldTrim.position.y = -0.205; skirtGoldTrim.scale.set(1.08, 0.88, 1);

      const belt = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.116, 0.122, 0.044, 24)), leatherMat);
      belt.scale.set(1.08, 1, 0.82); belt.position.y = 0.11;
      const buckle = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.022, 0.006, 8, 16)), mats.gold);
      buckle.position.set(0, 0.11, 0.108);
      pelvis.add(hipMesh, underSkirt, skirtMesh, skirtGoldTrim, belt, buckle);

      // Tailored Feminine Upper Torso, Graceful Naval Capelet & Silk-Ribbon Sailor Collar
      const spine = new THREE.Group(); spine.position.y = 0.11;
      const torsoPts = [
        new THREE.Vector2(0.098, 0.00), new THREE.Vector2(0.094, 0.11),
        new THREE.Vector2(0.148, 0.27), new THREE.Vector2(0.152, 0.37),
        new THREE.Vector2(0.130, 0.452), new THREE.Vector2(0.056, 0.520)
      ];
      const torsoMesh = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(torsoPts, 28)), coatMat);
      torsoMesh.scale.set(1.04, 1, 0.78);

      // Flowing Sculpted 360° Commander Shoulder Capelet / Mantle with Flush Gold Braid Trim (zero floating wire!)
      const capePts = [
        new THREE.Vector2(0.228, 0.31), new THREE.Vector2(0.194, 0.40),
        new THREE.Vector2(0.144, 0.468), new THREE.Vector2(0.072, 0.502)
      ];
      const capeGeo = this.trackGeom(new THREE.LatheGeometry(capePts, 40));
      const cPos = capeGeo.attributes.position;
      for (let i = 0; i < cPos.count; i++) {
        const vx = cPos.getX(i), vz = cPos.getZ(i), vy = cPos.getY(i);
        const ang = Math.atan2(vz, vx);
        const edgeT = Math.max(0, (0.48 - vy) / 0.18);
        const wave = 1.0 + Math.cos(ang * 10.0) * 0.032 * edgeT;
        cPos.setX(i, vx * wave * 1.08); cPos.setZ(i, vz * wave * 0.86);
      }
      capeGeo.computeVertexNormals();
      const capeMesh = new THREE.Mesh(capeGeo, capeMat);
      // Generate exact flush bottom-edge gold braid ring matching cape wave & oval scale
      const trimPts = [];
      for (let s = 0; s < 40; s++) {
        const ang = (s / 40) * Math.PI * 2;
        const wave = 1.0 + Math.cos(ang * 10.0) * 0.032;
        trimPts.push(new THREE.Vector3(Math.cos(ang) * 0.228 * wave * 1.08, 0.312, Math.sin(ang) * 0.228 * wave * 0.86));
      }
      const capeTrim = new THREE.Mesh(
        this.trackGeom(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimPts, true), 48, 0.0055, 6, true)),
        mats.gold
      );
      spine.add(capeMesh, capeTrim);

      // Sculpted V-neck blouse + ivory collar trim + sculpted satin ribbon bow
      const blousePts = [
        new THREE.Vector2(0.074, 0.43), new THREE.Vector2(0.056, 0.472), new THREE.Vector2(0.044, 0.494)
      ];
      const blouseNeck = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(blousePts, 22)), blouseMat);
      blouseNeck.scale.set(0.95, 1, 0.74);

      const collarShaw = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.092, 0.015, 8, 22)), blouseMat);
      collarShaw.rotation.x = Math.PI * 0.48; collarShaw.position.set(0, 0.470, -0.008); collarShaw.scale.set(1.18, 0.96, 0.6);
      spine.add(collarShaw);

      const ribbonMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.40, metalness: 0.14 }));
      const bowKnot = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.015, 10, 8)), ribbonMat);
      bowKnot.position.set(0, 0.448, 0.148);
      for (const side of [-1, 1]) {
        const bowLoop = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.022, 0.007, 8, 16)), ribbonMat);
        bowLoop.position.set(side * 0.025, 0.450, 0.146);
        bowLoop.scale.set(1.25, 0.78, 0.75);
        bowLoop.rotation.z = side * -0.18;
        const bowTail = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.012, 0.068, 0.004)), ribbonMat);
        bowTail.position.set(side * 0.013, 0.412, 0.168);
        bowTail.rotation.set(-0.32, 0, side * 0.24);
        spine.add(bowLoop, bowTail);

        const lapel = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.028, 0.094, 0.010)), coatMat);
        lapel.position.set(side * 0.034, 0.422, 0.096);
        lapel.rotation.set(-0.22, side * 0.16, side * 0.28);
        spine.add(lapel);
      }
      spine.add(bowKnot);

      for (const side of [-1, 1]) {
        for (let bi = 0; bi < 3; bi++) {
          const btn = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.0085, 8, 6)), mats.gold);
          btn.position.set(side * 0.034, 0.09 + bi * 0.105, 0.119 + (bi === 2 ? 0.012 : 0));
          spine.add(btn);
        }
      }
      const lapelPin = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.013, 0.0032, 6, 14, Math.PI * 1.35)), mats.gold);
      lapelPin.position.set(-0.046, 0.425, 0.120); lapelPin.rotation.z = 0.65;

      const xStrap = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.132, 0.0075, 8, 22)), leatherMat);
      xStrap.rotation.set(0.32, 0, 0.52); xStrap.scale.set(0.92, 0.92, 0.72); xStrap.position.set(0, 0.18, 0);
      // Clean waist-mounted vintage leather compass pouch on back right (zero capelet clipping!)
      const pouch = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.095, 0.088, 0.042)), leatherMat);
      pouch.position.set(0.068, 0.068, -0.104); pouch.rotation.y = 0.25;
      const pouchClasp = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.010, 8, 6)), mats.gold);
      pouchClasp.position.set(0.074, 0.068, -0.126);
      spine.add(torsoMesh, blouseNeck, lapelPin, xStrap, pouch, pouchClasp);

      // ONE-PIECE SEAMLESS 20YO HEAD + JAW + NECK + CLAVICLE BUST (zero separate neck cylinder!)
      const headPivot = new THREE.Group(); headPivot.position.y = 0.472;
      const neck = new THREE.Group(); // kept empty for clean group reference
      const cranium = new THREE.Mesh(this.buildSculptedHeadGeometry(), skinMat);

      // Soft delicate realistic ears tucked cleanly at sides of the narrower sculpted head
      const eyelids = [];
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.014, 12, 10)), skinPlainMat);
        ear.scale.set(0.38, 1.12, 0.72); ear.position.set(side * 0.080, 0.152, -0.012);
        ear.rotation.y = side * -0.18;
        headPivot.add(ear);
      }

      // Helper: Tapered Sculpted Hair Ribbon Mesh (wide soft root -> glossy mid -> razor-fine wispy tip!)
      const makeHairRibbon = (ctrlPts, wBase, wMid, thickness = 0.008, segs = 16) => {
        const curve = new THREE.CatmullRomCurve3(ctrlPts);
        const cols = 4;
        const verts = [], uvs = [], indices = [];
        const tmpUp = new THREE.Vector3(0, 1, 0);
        const sideV = new THREE.Vector3(), nrmV = new THREE.Vector3();
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const pt = curve.getPoint(t);
          const tan = curve.getTangent(t).normalize();
          sideV.crossVectors(tan, new THREE.Vector3(pt.x, 0, pt.z).normalize());
          if (sideV.lengthSq() < 0.001) sideV.crossVectors(tan, tmpUp);
          sideV.normalize();
          nrmV.crossVectors(sideV, tan).normalize();
          const w = t < 0.28
            ? THREE.MathUtils.lerp(wBase, wMid, t / 0.28)
            : THREE.MathUtils.lerp(wMid, 0.0008, Math.pow((t - 0.28) / 0.72, 1.35));
          const th = thickness * (1.0 - t * 0.85);
          for (let c = 0; c <= cols; c++) {
            const u = c / cols;
            const sx = (u - 0.5) * 2.0; // -1..1
            const arch = Math.cos(sx * Math.PI * 0.5) * th;
            const vx = pt.x + sideV.x * sx * w + nrmV.x * arch;
            const vy = pt.y + sideV.y * sx * w + nrmV.y * arch;
            const vz = pt.z + sideV.z * sx * w + nrmV.z * arch;
            verts.push(vx, vy, vz);
            uvs.push(u, 1.0 - t);
          }
        }
        const stride = cols + 1;
        for (let s = 0; s < segs; s++) {
          for (let c = 0; c < cols; c++) {
            const a = s * stride + c, b = a + 1, d = (s + 1) * stride + c, e = d + 1;
            indices.push(a, d, b, b, d, e);
          }
        }
        const gR = new THREE.BufferGeometry();
        gR.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        gR.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        gR.setIndex(indices);
        gR.computeVertexNormals();
        return this.trackGeom(gR);
      };

      // Seamless Continuous Sculpted Hair Canopy + Tapered Wispy Forehead Bangs + Cheek-Framing Side Locks + Multi-Ribbon Flowing Ponytail
      const hairCrown = new THREE.Mesh(this.buildSculptedHairCrownGeometry(), hairMat);
      const hairBack = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.100, 26, 20)), hairMat);
      hairBack.scale.set(0.95, 0.98, 0.92); hairBack.position.set(0, 0.156, -0.036);

      // Soft asymmetrical wispy forehead bangs tucked cleanly inside crown (overlapping seamless hairline!)
      const bangSpecs = [
        [new THREE.Vector3(-0.004, 0.264, 0.042), new THREE.Vector3(0.006, 0.238, 0.082), new THREE.Vector3(0.018, 0.198, 0.093)],
        [new THREE.Vector3(-0.028, 0.260, 0.044), new THREE.Vector3(-0.044, 0.232, 0.084), new THREE.Vector3(-0.050, 0.192, 0.090)],
        [new THREE.Vector3(0.022, 0.260, 0.044),  new THREE.Vector3(0.046, 0.230, 0.082),  new THREE.Vector3(0.058, 0.192, 0.082)],
        [new THREE.Vector3(-0.014, 0.262, 0.043), new THREE.Vector3(-0.018, 0.236, 0.083), new THREE.Vector3(-0.012, 0.200, 0.093)]
      ];
      for (const bPts of bangSpecs) {
        headPivot.add(new THREE.Mesh(makeHairRibbon(bPts, 0.032, 0.025, 0.010, 14), hairMat));
      }

      // Graceful tapered cheek-framing side locks hugging temples smoothly
      for (const side of [-1, 1]) {
        const sPts = [
          new THREE.Vector3(side * 0.042, 0.246, 0.048),
          new THREE.Vector3(side * 0.084, 0.210, 0.060),
          new THREE.Vector3(side * 0.094, 0.150, 0.046),
          new THREE.Vector3(side * 0.084, 0.084, 0.024),
          new THREE.Vector3(side * 0.070, 0.036, 0.012)
        ];
        headPivot.add(new THREE.Mesh(makeHairRibbon(sPts, 0.025, 0.022, 0.011, 16), hairMat));
      }

      const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.142, -0.094);
      const hairClasp = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.029, 0.007, 8, 18)), mats.gold);
      const hairRibbonMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.38, metalness: 0.14 }));
      const hKnot = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.014, 10, 8)), hairRibbonMat);
      hKnot.position.set(0, 0.008, -0.029);
      tailPivot.add(hKnot);
      for (const side of [-1, 1]) {
        const hLoop = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.024, 0.007, 8, 18)), hairRibbonMat);
        hLoop.position.set(side * 0.026, 0.010, -0.028);
        hLoop.scale.set(1.22, 0.78, 0.65);
        hLoop.rotation.z = side * -0.18;
        const hTail = new THREE.Mesh(this.trackGeom(new THREE.BoxGeometry(0.013, 0.105, 0.004)), hairRibbonMat);
        hTail.position.set(side * 0.015, -0.046, -0.036);
        hTail.rotation.z = side * 0.24; hTail.rotation.x = 0.26;
        tailPivot.add(hLoop, hTail);
      }

      // Multi-ribbon flowing silky ponytail (drapes gracefully OUTSIDE the back capelet!)
      const tailLocks = [
        [ 0.000, 0.044, -0.45],
        [-0.030, 0.028, -0.35],
        [ 0.030, 0.028, -0.35],
        [-0.016, 0.034, -0.40],
        [ 0.016, 0.034, -0.40]
      ];
      for (const [ox, w, len] of tailLocks) {
        const tPts = [
          new THREE.Vector3(ox * 0.25, 0.01, 0.0),
          new THREE.Vector3(ox * 1.05, -0.06, -0.078),
          new THREE.Vector3(ox * 1.35, len * 0.46, -0.118),
          new THREE.Vector3(ox * 0.85, len * 0.78, -0.095),
          new THREE.Vector3(ox * 0.20, len, -0.068)
        ];
        tailPivot.add(new THREE.Mesh(makeHairRibbon(tPts, w * 0.78, w, 0.016, 20), hairMat));
      }
      const tailMidPivot = new THREE.Group(); tailMidPivot.position.set(0, -0.18, -0.006);
      tailPivot.add(hairClasp, tailMidPivot);

      headPivot.add(neck, cranium, hairCrown, hairBack, tailPivot);
      spine.add(headPivot);

      // Articulated Sleeved Arms & Sculpted 5-Finger Human Hands
      const makeArm = (side) => {
        const shoulder = new THREE.Group(); shoulder.position.set(side * 0.140, 0.432, 0);
        shoulder.rotation.z = side * 0.105;
        const shCap = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.038, 12, 10)), coatMat);
        shCap.scale.set(0.86, 1.04, 0.86);
        shoulder.add(shCap);
        const upper = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.037, 0.030, 0.25, 12)), coatMat); upper.position.y = -0.125;
        const elbowJoint = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.030, 10, 8)), coatMat); elbowJoint.position.y = -0.25;
        const elbow = new THREE.Group(); elbow.position.y = -0.25;
        const forearm = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.029, 0.024, 0.21, 12)), coatMat); forearm.position.y = -0.105;
        const cuff = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.029, 0.031, 0.034, 12)), blouseMat); cuff.position.y = -0.195;

        const handGrp = new THREE.Group(); handGrp.position.y = -0.224;
        const wrist = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.017, 0.019, 0.022, 10)), skinPlainMat);
        const palm = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.022, 12, 10)), skinPlainMat);
        palm.scale.set(0.56, 1.12, 1.02); palm.position.y = -0.024;
        handGrp.add(wrist, palm);

        // Four individual tapered fingers + opposable thumb in natural relaxed pose
        const fingerSpecs = [
          { dz:  0.013, len: 0.040, r: 0.0044 },
          { dz:  0.004, len: 0.044, r: 0.0046 },
          { dz: -0.005, len: 0.041, r: 0.0044 },
          { dz: -0.013, len: 0.033, r: 0.0038 }
        ];
        for (const fs of fingerSpecs) {
          const fMesh = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(fs.r, fs.r * 0.65, fs.len, 7)), skinPlainMat);
          fMesh.position.set(side * -0.002, -0.048 - fs.len * 0.35, fs.dz);
          fMesh.rotation.z = side * -0.09;
          handGrp.add(fMesh);
        }
        const thumb = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.0056, 0.0040, 0.028, 7)), skinPlainMat);
        thumb.position.set(side * -0.003, -0.025, 0.020);
        thumb.rotation.x = 0.55; thumb.rotation.z = side * -0.18;
        handGrp.add(thumb);

        elbow.add(forearm, cuff, handGrp); shoulder.add(upper, elbowJoint, elbow); spine.add(shoulder);
        return { shoulder, elbow };
      };
      const leftArm = makeArm(-1), rightArm = makeArm(1);
      pelvis.add(spine);

      // Anatomically Contoured Legs, Boots & Articulated Ankle Foot Pivot (Exact y = 0.000 ground contact!)
      const thighPts = [
        new THREE.Vector2(0.046, -0.39), new THREE.Vector2(0.057, -0.19), new THREE.Vector2(0.070, 0.00)
      ];
      const thighGeo = this.trackGeom(new THREE.LatheGeometry(thighPts, 16));
      const calfPts = [
        new THREE.Vector2(0.033, -0.33), new THREE.Vector2(0.049, -0.15), new THREE.Vector2(0.045, 0.00)
      ];
      const calfGeo = this.trackGeom(new THREE.LatheGeometry(calfPts, 16));

      const makeLeg = (side) => {
        const hip = new THREE.Group(); hip.position.set(side * 0.086, -0.04, 0);
        const thigh = new THREE.Mesh(thighGeo, trouserMat);
        const kneeJoint = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.046, 12, 10)), trouserMat); kneeJoint.position.y = -0.39;
        const knee = new THREE.Group(); knee.position.y = -0.39;
        const shin = new THREE.Mesh(calfGeo, trouserMat);

        const bootShaftPts = [
          new THREE.Vector2(0.039, -0.35), new THREE.Vector2(0.046, -0.26),
          new THREE.Vector2(0.050, -0.18), new THREE.Vector2(0.048, -0.125)
        ];
        const bootShaft = new THREE.Mesh(this.trackGeom(new THREE.LatheGeometry(bootShaftPts, 18)), leatherMat);
        const bootCuff = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.049, 0.008, 8, 18)), leatherMat);
        bootCuff.rotation.x = Math.PI * 0.5; bootCuff.position.y = -0.125;
        const bootTrim = new THREE.Mesh(this.trackGeom(new THREE.TorusGeometry(0.052, 0.0032, 6, 18)), mats.gold);
        bootTrim.rotation.x = Math.PI * 0.5; bootTrim.position.y = -0.132;

        const ankle = new THREE.Group(); ankle.position.set(0, -0.355, 0);
        const ankleCap = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.040, 12, 10)), leatherMat);
        ankleCap.scale.set(0.94, 1.04, 1.04);
        const vamp = new THREE.Mesh(this.trackGeom(new THREE.SphereGeometry(0.042, 14, 12)), leatherMat);
        vamp.scale.set(0.88, 0.72, 1.92); vamp.position.set(0, -0.046, 0.040);
        const heel = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.025, 0.020, 0.042, 10)), soleMat);
        heel.position.set(0, -0.064, -0.018);
        const sole = new THREE.Mesh(this.trackGeom(new THREE.CylinderGeometry(0.039, 0.039, 0.014, 12)), soleMat);
        sole.scale.set(0.92, 1, 2.02); sole.position.set(0, -0.077, 0.038);
        ankle.add(ankleCap, vamp, heel, sole);

        knee.add(shin, bootShaft, bootCuff, bootTrim, ankle);
        hip.add(thigh, kneeJoint, knee); pelvis.add(hip);
        return { hip, knee, ankle };
      };
      const leftLeg = makeLeg(-1), rightLeg = makeLeg(1);

      const heroLight = new THREE.PointLight(0xffdfca, 0.12, 6.0, 1.8); heroLight.position.set(0.0, 1.98, 1.65);
      g.add(pelvis, heroLight);

      this.playerGroup = g;
      this.playerParts = { pelvis, spine, headPivot, tailPivot, tailMidPivot, eyelids, leftArm, rightArm, leftLeg, rightLeg };
      this.playerMaterials = { skinMat, skinPlainMat, eyeballMat, hairMat, coatMat, skirtMat, blouseMat, trouserMat, leatherMat, soleMat };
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

      const fPts = [new THREE.Vector2(0.002, -0.56), new THREE.Vector2(0.09, -0.36), new THREE.Vector2(0.22, -0.02), new THREE.Vector2(0.19, 0.26), new THREE.Vector2(0.06, 0.49), new THREE.Vector2(0.002, 0.56)];
      const fBodyG = this.trackGeom(new THREE.LatheGeometry(fPts, 10)); fBodyG.rotateX(Math.PI * 0.5); fBodyG.scale(0.46, 0.86, 1.0);
      const ts = new THREE.Shape(); ts.moveTo(0.02, 0.04); ts.quadraticCurveTo(-0.18, 0.28, -0.36, 0.24); ts.quadraticCurveTo(-0.20, 0.04, -0.16, 0); ts.quadraticCurveTo(-0.20, -0.04, -0.36, -0.24); ts.quadraticCurveTo(-0.18, -0.28, 0.02, -0.04); ts.closePath();
      const fTailG = this.trackGeom(new THREE.ShapeGeometry(ts)); fTailG.rotateY(-Math.PI * 0.5);
      const ds = new THREE.Shape(); ds.moveTo(0.0, 0.0); ds.quadraticCurveTo(-0.12, 0.20, -0.34, 0.12); ds.lineTo(-0.40, -0.03); ds.closePath();
      const dorsalG = this.trackGeom(new THREE.ShapeGeometry(ds)); dorsalG.rotateY(-Math.PI * 0.5);
      const fColors = [0xd99b26, 0x38bdf8, 0xe05d72, 0x26b5a5];
      const fMats = fColors.map((c) => this.trackMat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.08, side: THREE.DoubleSide })));

      const fishTotal = this.isLowPerf ? 14 : 24;
      for (let i = 0; i < fishTotal; i++) {
        const fish = new THREE.Group(), m = fMats[i % fMats.length];
        const body = new THREE.Mesh(fBodyG, m), tailPivot = new THREE.Group(); tailPivot.position.z = -0.52;
        tailPivot.add(new THREE.Mesh(fTailG, m));
        const dorsal = new THREE.Mesh(dorsalG, m); dorsal.position.set(0, 0.18, 0.16);
        fish.add(body, tailPivot, dorsal);
        const inCoral = false; // Coral Reef has its own dedicated multi-species sculpted reef ecosystem!
        fish.userData = {
          tailPivot, cx: 56 + (i % 5) * 10, cz: ((i % 4) - 1.5) * 18,
          cy: 4.2 + (i % 5) * 2.1,
          rx: 11 + (i % 4) * 4, rz: 9 + (i % 3) * 4,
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
    prepareOceanBuffer(ctxIn = null) {
      try {
        const ctx = ctxIn || (this.engine && this.engine.getAudioContext ? this.engine.getAudioContext() : null);
        if (!ctx || this._oceanAmbBuffer) return this._oceanAmbBuffer || null;
        const sr = Math.min(22050, ctx.sampleRate || 22050);
        const bufSize = sr * 2, buf = ctx.createBuffer(1, bufSize, sr), data = buf.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufSize; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.5;
        }
        this._oceanAmbBuffer = buf;
        return buf;
      } catch { return null; }
    }

    startOceanAmbience() {
      if (this.ambienceNodes || this.audioMuted) return;
      const runStart = () => {
        if (this.ambienceNodes || this.audioMuted || !this.active) return;
        try {
          const ctx = this.engine.getAudioContext(); if (!ctx) return;
          const buf = this.prepareOceanBuffer(ctx); if (!buf) return;
          const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
          const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 280;
          const gain = ctx.createGain(); gain.gain.value = 0.035;
          src.connect(filter); filter.connect(gain); gain.connect(ctx.destination); src.start();
          this.ambienceNodes = { src, gain };
        } catch {}
      };
      if (this.engine && this.engine.audioCtx && this._oceanAmbBuffer) runStart();
      else setTimeout(runStart, 45);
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
      this.playerPos.set(3.4, 0.75, -12.6); this.playerYaw = Math.PI * 0.5; this.camYaw = 0.0; this.camPitch = 0.22; this.camDist = 6.6; this.camDistTarget = 6.6;
      if (this.heroLight) {
        this.heroLight.position.set(this.playerPos.x + 0.55, this.playerPos.y + 1.98, this.playerPos.z + 1.05);
        this.heroLight.intensity = this.heroLight.userData.baseIntensity || 0.14;
      }
      this.setRimLightActive(true);
      document.body.classList.add('exploring-station1');
      const hud = document.getElementById('stationExploreHud'); if (hud) hud.hidden = false;
      this.startOceanAmbience(); this.updateExplorerHUD(); this.snapExplorerCamera();
    }

    exit() {
      this.active = false;
      document.body.classList.remove('exploring-station1');
      if (this.playerGroup) this.playerGroup.visible = false;
      if (this.heroLight) this.heroLight.intensity = 0;
      this.keys = {}; this.joyVec = { x: 0, y: 0 };
      if (this._activePointers) this._activePointers.clear();
      this._pinchPrevDist = 0;
      if (this.charInspect && this.charInspect.active) this.setCharInspect(false);
      this.stopOceanAmbience(); this.closeOverlays();
      const ids = ['stationExploreHud', 'explorePromptToast', 'btnStationInteract', 'exploreFeedbackPill', 'constellationQuotePill', 'explorerJournalDrawer', 'charInspectBar'];
      for (const id of ids) { const el = document.getElementById(id); if (el) el.hidden = true; }
    }

    setCharInspect(active) {
      if (!this.charInspect) this.charInspect = { active: false, savedDist: 6.6, savedYaw: 0, savedPitch: 0.22 };
      const bar = document.getElementById('charInspectBar');
      const btn = document.getElementById('btnInspectChar');
      if (active) {
        if (!this.charInspect.active) {
          this.charInspect.savedDist = this.camDistTarget || this.camDist || 6.6;
          this.charInspect.savedYaw = this.camYaw;
          this.charInspect.savedPitch = this.camPitch;
        }
        this.charInspect.active = true;
        // Swing smoothly directly in front of Estelle's face while preserving full 360° orbit drag & zoom!
        this.camYaw = Math.atan2(-Math.cos(this.playerYaw), -Math.sin(this.playerYaw));
        this.camPitch = 0.06;
        this.camDistTarget = 1.95;
        if (bar) bar.hidden = false;
        if (btn) { btn.classList.add('active'); btn.textContent = '🔍 Return View'; }
      } else {
        const wasActive = this.charInspect.active;
        this.charInspect.active = false;
        if (wasActive) {
          this.camDistTarget = Math.max(3.6, Math.min(9.0, this.charInspect.savedDist || 6.6));
          this.camYaw = this.charInspect.savedYaw !== undefined ? this.charInspect.savedYaw : this.camYaw;
          this.camPitch = this.charInspect.savedPitch !== undefined ? this.charInspect.savedPitch : 0.22;
        }
        if (bar) bar.hidden = true;
        if (btn) { btn.classList.remove('active'); btn.textContent = '🔍 Inspect'; }
      }
    }

    toggleCharInspect() {
      this.setCharInspect(!(this.charInspect && this.charInspect.active));
    }

    closeOverlays() {
      if (this.charInspect && this.charInspect.active) this.setCharInspect(false);
      for (const id of ['libraryMuralCard', 'explorerJournalDrawer', 'chestCipherModal', 'letterRevealOverlay', 'photoPuzzleOverlay', 'hubPersonalNoteOverlay', 'guardianBlessingOverlay', 'mirrorReflectionOverlay', 'libraryFocusBar', 'coralEmbraceBanner', 'floorFinaleMsgOverlay', 'floorLightBloom']) {
        const el = document.getElementById(id); if (el) el.hidden = true;
      }
      if (this.coralState) this.coralState.finaleCameraActive = false;
      if (this.libraryState) {
        this.libraryState.focusMode = null;
        this.libraryState.dragProp = null;
        if (this.libraryState.floorPuzzle) this.libraryState.floorPuzzle.finaleActive = false;
        if (this.libraryState.tomeNodes) {
          for (const tn of this.libraryState.tomeNodes) tn.isOpen = false;
          this.libraryState.activeTomeIdx = -1;
        }
      }
    }

    reset() {
      this.exit();
      for (const k of Object.keys(this.progress)) this.progress[k] = false;

      // Location 1 Reset
      this.gateState.valves = [false, false, false]; this.gateState.valveAngles = [0, 0, 0];
      this.gateState.wheelProgress = [0, 0]; this.gateState.wheelAngles = [0, 0];
      this.gateState.openT = 0; this.gateState.opening = false; this.gateState.bubbleTimer = 0;
      this.gateState.seqActive = false; this.gateState.seqT = 0; this.gateState.cinematicTimer = 0;
      this.gateState.statuesSettled = false; this.gateState.morphT = 0; this.gateState.stageMsgSent = 0;
      this.gateState.masterWheelAngle = 0;
      if (this.gateState.collider) this.gateState.collider.active = true;
      if (this.gateState.masterWheelCollider) this.gateState.masterWheelCollider.active = true;
      if (this.gateState.masterWheelGroup) {
        this.gateState.masterWheelGroup.visible = true;
        this.gateState.masterWheelGroup.position.set(25.56, -1.20, -12.60);
      }
      if (this.gateState.masterWheelMesh) this.gateState.masterWheelMesh.rotation.z = 0;
      if (this.gateState.masterWheelMat) {
        this.gateState.masterWheelMat.color.setHex(0x2a526e);
        this.gateState.masterWheelMat.emissive.setHex(0x0c4a6e);
        this.gateState.masterWheelMat.emissiveIntensity = 0.18;
      }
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
      if (this.gateState.portalLightGroup) { this.gateState.portalLightGroup.visible = false; }
      if (this.gateState.portalGlowMat) { this.gateState.portalGlowMat.opacity = 0; }
      if (this.gateState.fireworks) {
        this.gateState.fireworks.pts.visible = false;
        this.gateState.fireworks.nextBurstIdx = 0;
        for (const v of this.gateState.fireworks.vel) v.life = 0;
      }
      for (const pl of this.gateState.plinths) {
        pl.ringMat.emissiveIntensity = 0.10;
        pl.auraMat.opacity = 0.0;
      }
      for (const mm of this.gateState.mermaids) {
        mm.group.visible = false;
        this.applyMermaidMorph(mm, 0);
        mm.parts.sealHaloMat.opacity = 0;
      }

      // Location 2 Reset
      this.guardianState.qualitiesFound = [false, false, false, false, false, false];
      this.guardianState.awakened = false; this.guardianState.playingSeq = false;
      this.guardianState.seqPhase = 'idle'; this.guardianState.seqTimer = 0;
      this.guardianState.blessingUnlocked = false;
      for (const q of this.guardianState.qualityNodes) q.mat.emissiveIntensity = 0.18;
      if (this.guardianState.heartMat) this.guardianState.heartMat.emissiveIntensity = 0.06;
      if (this.guardianState.rightArmPivot) { this.guardianState.rightArmPivot.rotation.x = 0.15; this.guardianState.rightArmPivot.rotation.z = 0.08; }
      if (this.guardianState.leftArmPivot) { this.guardianState.leftArmPivot.rotation.x = -0.10; this.guardianState.leftArmPivot.rotation.z = 0; }
      if (this.guardianState.lanternMat) this.guardianState.lanternMat.emissiveIntensity = 0.18;
      for (const mm of this.guardianState.mantleMats) mm.emissiveIntensity = 0.18;
      for (const lp of this.guardianState.laurelPetals) lp.rotation.z = -0.15;
      if (this.guardianState.crownMat) this.guardianState.crownMat.emissiveIntensity = 0.18;
      if (this.guardianState.headPivot) this.guardianState.headPivot.rotation.x = 0;
      for (const em of this.guardianState.eyes) em.emissiveIntensity = 0;
      if (this.guardianState.eyeLight) this.guardianState.eyeLight.intensity = 0;
      if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = false;
      if (this.guardianState.haloGroup) this.guardianState.haloGroup.visible = false;
      if (this.guardianState.beamGroup) this.guardianState.beamGroup.visible = false;
      if (this.guardianState.beamMat) this.guardianState.beamMat.opacity = 0;
      if (this.guardianState.lightManGroup) this.guardianState.lightManGroup.visible = false;
      if (this.guardianState.lightManMat) this.guardianState.lightManMat.opacity = 0.96;
      if (this.guardianState.lightManSparkleMat) this.guardianState.lightManSparkleMat.opacity = 0;
      if (this.guardianState.handSparkMesh) this.guardianState.handSparkMesh.material.opacity = 0;
      for (const gn of this.guardianState.glitterNodes) {
        gn.node.visible = false; gn.oMat.opacity = 0; gn.sprMat.opacity = 0;
      }
      if (this.guardianState.glitterLineSegments) {
        this.guardianState.glitterLineSegments.visible = false;
        this.guardianState.glitterLineSegments.geometry.setDrawRange(0, 0);
      }
      if (this.guardianState.glitterLineMat) this.guardianState.glitterLineMat.opacity = 0;

      // Location 3 Reset
      this.libraryState.tomesRead = [false, false, false, false, false, false];
      this.libraryState.crystalsRaised = [false, false, false, false, false, false];
      this.libraryState.clueUnlocked = false; this.libraryState.activeTomeIdx = -1;
      this.libraryState.focusMode = null; this.libraryState.dragProp = null;
      for (const tn of this.libraryState.tomeNodes) {
        tn.isOpen = false; tn.openT = 0; tn.crystalActive = false; tn.crystalT = 0;
        if (tn.crystalGrp) { tn.crystalGrp.visible = false; tn.crystalGrp.position.y = tn.crystalBaseY; }
        tn.book.glowMat.emissiveIntensity = 0.18;
        tn.book.frontPivot.rotation.z = 0; tn.book.leafPivot.rotation.z = 0;
        tn.book.grp.position.y = tn.baseY;
      }
      const gSt = this.libraryState.globe;
      gSt.yaw = -2.42; gSt.tilt = 0.12; gSt.velYaw = 0; gSt.velTilt = 0; gSt.starPulse = 0; gSt.spunTotal = 0; gSt.unlocked = false;
      gSt.vnSelected = false; gSt.connectProg = 0; gSt.connected = false;
      if (gSt.spinAnim) gSt.spinAnim.active = false;
      if (gSt.arcDots) for (const ad of gSt.arcDots) ad.visible = false;
      if (gSt.estelleCrest) gSt.estelleCrest.visible = false;
      if (gSt.estelleMat) gSt.estelleMat.opacity = 0;
      const oSt = this.libraryState.orrery;
      oSt.ringAngles = [1.08, 3.32, 5.05]; oSt.activeRing = 0; oSt.alignedMask = [false, false, false];
      oSt.alignedComplete = false; oSt.angularVel = 0; oSt.drivenTotal = 0; oSt.unlocked = false;
      if (oSt.constellationGroup) oSt.constellationGroup.visible = false;
      if (oSt.constellationMat) oSt.constellationMat.opacity = 0;
      const cSt = this.libraryState.chandelier;
      cSt.activated = [false, false, false, false, false, false, false];
      cSt.melodyPlaying = false; cSt.melodyStep = 0; cSt.melodyTimer = 0; cSt.melodyDone = false;
      for (const cr of cSt.crystals) { cr.flash = 0; cr.swayX = 0; cr.swayZ = 0; cr.velX = 0; cr.velZ = 0; cr.mat.emissiveIntensity = 0.22; }
      const fSt = this.libraryState.floorPuzzle;
      fSt.round = 0; fSt.step = 0; fSt.phase = 'idle'; fSt.showIdx = 0; fSt.showTimer = 0; fSt.completed = false; fSt.completeGlow = 0;
      fSt.finaleActive = false; fSt.finaleTimer = 0; fSt.msgShown = false; fSt.msgLinesRevealed = 0; fSt.msgDone = false; fSt.fwBurstIdx = 0;
      for (const ft of fSt.tiles) {
        ft.flash = 0; ft.lockedLit = false; ft.mat.emissiveIntensity = 0.16;
        if (ft.haloMat) ft.haloMat.opacity = 0;
        if (ft.spokeMat) ft.spokeMat.emissiveIntensity = 0.12;
      }
      for (const fr of fSt.rings) fr.emissiveIntensity = 0.14;
      if (fSt.floorWashMat) fSt.floorWashMat.opacity = 0;
      if (fSt.fireworks) {
        fSt.fireworks.points.visible = false;
        for (const v of fSt.fireworks.vel) v.life = 0;
      }
      if (fSt.fireworkLight) fSt.fireworkLight.intensity = 0;
      document.querySelectorAll('#floorFinaleTextFlow .ff-line').forEach(el => el.classList.remove('visible'));
      const ffMsg = document.getElementById('floorFinaleMsgOverlay'); if (ffMsg) ffMsg.hidden = true;
      const flBloom = document.getElementById('floorLightBloom'); if (flBloom) { flBloom.hidden = true; flBloom.style.opacity = '0'; }
      const wSt = this.libraryState.windows;
      wSt.sceneIdx = 0; wSt.prevIdx = 0; wSt.blend = 1.0; wSt.unlocked = false; wSt.seenMask = [true, false, false, false];
      if (wSt.shaderMat) {
        wSt.shaderMat.uniforms.uPrevScene.value = 0; wSt.shaderMat.uniforms.uCurrScene.value = 0; wSt.shaderMat.uniforms.uBlend.value = 1.0;
      }
      if (this.libraryState.libLight) this.libraryState.libLight.color.setHex(0xfbbf24);
      const mSt = this.libraryState.mirror;
      mSt.reveal = 0; mSt.nearActive = false; mSt.modalShown = false; mSt.unlocked = false;
      if (mSt.glassMat) mSt.glassMat.uniforms.uReveal.value = 0.08;

      // Location 4 Reset
      const cs = this.coralState;
      cs.stage = 0;
      cs.coralsActivated = [false, false, false, false, false];
      cs.passageOpened = false; cs.passageOpenT = 0;
      cs.bridgeSlideT = 0; cs.gardenBloomT = 0;
      if (cs.passageCollider) cs.passageCollider.active = true;
      if (cs.bridgeDeck) cs.bridgeDeck.position.y = -1.85;
      if (cs.gardenLight) { cs.gardenLight.color.setHex(0x2dd4bf); cs.gardenLight.intensity = 0.58; }
      if (cs.centerRingMat) cs.centerRingMat.emissiveIntensity = 0.12;
      if (cs.heroCoral && cs.heroCoral.group) {
        const hc = cs.heroCoral;
        hc.bloomT = 0; hc.activated = false;
        hc.branches.forEach(br => br.scale.setScalar(0.80));
        hc.polyps.forEach(p => { p.mesh.scale.setScalar(0.45); p.mat.emissiveIntensity = 0.22; });
        hc.mats.forEach(m => m.emissiveIntensity = 0.15);
      }
      if (cs.turtle && cs.turtle.group) {
        cs.turtle.phase = 'hidden'; cs.turtle.interactReady = false; cs.turtle.guided = false; cs.turtle.animT = 0;
        cs.turtle.pos.set(47 - 9.8, 1.2, 28 - 1.2);
        cs.turtle.group.position.set(-9.8, 2.4, -1.2);
        if (cs.turtle.shadow) cs.turtle.shadow.position.set(-9.8, 0.36, -1.2);
      }
      if (cs.oyster && cs.oyster.lidPivot) {
        cs.oyster.openT = 0; cs.oyster.opened = false; cs.oyster.lidPivot.rotation.x = 0;
        if (cs.oyster.pearlMat) cs.oyster.pearlMat.emissiveIntensity = 0.25;
        if (cs.oyster.nacreLight) cs.oyster.nacreLight.intensity = 0;
      }
      cs.schoolAnchor.started = false; cs.schoolAnchor.timer = 0;
      for (const rf of cs.reefFish) {
        rf.emergT = rf.role === 'coral_emerge' ? 0 : 1;
        rf.joined = rf.role === 'school' ? rf.joinDelay === 0 : true;
        rf.mesh.visible = rf.role === 'companion' || (rf.role === 'school' && rf.joined);
        if (rf.role === 'coral_emerge') rf.pos.set(cs.heroCoral.wx + Math.cos(rf.id) * 0.4, -0.35 + (rf.id % 3) * 0.22, cs.heroCoral.wz + Math.sin(rf.id) * 0.4);
      }
      cs.jellyfishTriggered = false; cs.jellyfishSyncT = 0;
      for (const jn of cs.jellyfishNodes) {
        jn.active = false; jn.riseT = 0;
        jn.group.position.set(jn.baseDx, jn.baseDy, jn.baseDz);
        jn.bellMat.emissiveIntensity = 0.24; jn.coreMat.emissiveIntensity = 0.45;
      }
      for (const mr of cs.mantaRays) { mr.group.visible = false; mr.fadeIn = 0; }
      cs.finaleActive = false; cs.finaleTimer = 0; cs.finalePhase = 0; cs.finaleCameraActive = false; cs.bannerShown = false;
      const cBanner = document.getElementById('coralEmbraceBanner'); if (cBanner) cBanner.hidden = true;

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
      this.hubState.activated = [false, false, false, false, false, false];
      this.hubState.pillarActivT = [0, 0, 0, 0, 0, 0];
      this.hubState.seqActive = false; this.hubState.seqT = 0; this.hubState.noteRevealed = false;
      this.hubState.glowIntensity = 0; this.hubState.cityIllumT = 0;
      if (this.hubState.orbitSymbolsGroup) this.hubState.orbitSymbolsGroup.visible = false;
      if (this.hubState.floatingNoteMesh) { this.hubState.floatingNoteMesh.visible = false; this.hubState.floatingNoteMesh.position.y = 0; }
      if (this.hubState.auraMesh) this.hubState.auraMesh.material.opacity = 0;
      if (this.hubState.r1Mat) { this.hubState.r1Mat.emissive.setHex(0x000000); this.hubState.r1Mat.emissiveIntensity = 0; }
      if (this.hubState.r2Mat) { this.hubState.r2Mat.emissive.setHex(0x5c3a08); this.hubState.r2Mat.emissiveIntensity = 0.18; }
      for (const sm of this.hubState.streamMats) { sm.color.setHex(0x2a526e); sm.emissive.setHex(0x0c4a6e); sm.emissiveIntensity = 0.18; }
      for (const po of this.hubState.pillarOrbs) { po.mat.emissive.setHex(0x0c4a6e); po.mat.emissiveIntensity = 0.18; po.orb.position.y = po.baseY; }
      for (const cm of this.conduitMats) { cm.color.setHex(0x2a526e); cm.emissive.setHex(0x0c4a6e); cm.emissiveIntensity = 0.18; }
    }

    bindControls() {
        this._onKeyDown = (e) => {
        if (!this.active) return;
        const code = e.code || e.key;
        this.keys[code] = true;
        if (this.libraryState && this.libraryState.focusMode === 'chandelier' && /^Digit[1-7]$/.test(code)) {
          this.triggerChandelierCrystal(Number(code.slice(-1)) - 1);
          return;
        }
        if (code === 'KeyZ') this.toggleCharInspect();
        else if (code === 'KeyE' || code === 'Enter') this.triggerNearbyAction();
        else if (code === 'Escape') this.closeOverlays();
      };
      this._onKeyUp = (e) => { this.keys[e.code || e.key] = false; };
      window.addEventListener('keydown', this._onKeyDown); window.addEventListener('keyup', this._onKeyUp);

      const canvas = this.engine.renderer && this.engine.renderer.domElement;
      if (canvas) {
        canvas.style.touchAction = 'none';
        this._raycaster = new THREE.Raycaster();
        this._ptrNdc = new THREE.Vector2();
        this._downPos = { x: 0, y: 0 };
        this._onCanvasDown = (e) => {
          if (!this.active) return;
          if (e.button !== undefined && e.button !== 0 && e.button !== 2) return;
          this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (this._activePointers.size === 2) {
            const pts = Array.from(this._activePointers.values());
            this._pinchPrevDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            this.isDraggingLook = false; this.lookPointerId = null;
            return;
          }
          this.lastLook = { x: e.clientX, y: e.clientY };
          this._downPos = { x: e.clientX, y: e.clientY };

          const fm = this.libraryState && this.libraryState.focusMode;
          if (fm === 'floor_finale') return;
          if (fm === 'globe' || fm === 'orrery') {
            this.libraryState.dragProp = { type: fm, pointerId: e.pointerId, moved: 0 };
            return;
          }
          // Outside focus mode, dragging anywhere on canvas smoothly orbits 360° around Estelle (even when walking!); short taps (<7px) handle interactive clicks cleanly.
          this.isDraggingLook = true; this.lookPointerId = e.pointerId;
        };
        this._onCanvasMove = (e) => {
          if (!this.active) return;
          if (this._activePointers.has(e.pointerId)) {
            this._activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            if (this._activePointers.size === 2 && !(this.libraryState && this.libraryState.focusMode)) {
              const pts = Array.from(this._activePointers.values());
              const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
              if (this._pinchPrevDist > 0) {
                const deltaPinch = curDist - this._pinchPrevDist;
                this.camDistTarget = Math.max(1.45, Math.min(9.0, this.camDistTarget - deltaPinch * 0.014));
              }
              this._pinchPrevDist = curDist;
              return;
            }
          }
          const dp = this.libraryState && this.libraryState.dragProp;
          if (dp && dp.pointerId === e.pointerId) {
            const rot = document.documentElement.classList.contains('force-landscape-rot');
            const rawDx = e.clientX - this.lastLook.x, rawDy = e.clientY - this.lastLook.y;
            const dx = rot ? rawDy : rawDx, dy = rot ? -rawDx : rawDy;
            this.lastLook = { x: e.clientX, y: e.clientY };
            dp.moved += Math.hypot(dx, dy);
            if (dp.type === 'globe') this.rotateGlobeDelta(dx, dy);
            else if (dp.type === 'orrery') this.crankOrreryDelta(dx, dy);
            return;
          }
          if (!this.isDraggingLook) return;
          if (this.lookPointerId !== null && e.pointerId !== this.lookPointerId) return;
          const rot = document.documentElement.classList.contains('force-landscape-rot');
          const rawDx = e.clientX - this.lastLook.x, rawDy = e.clientY - this.lastLook.y;
          const dx = rot ? rawDy : rawDx, dy = rot ? -rawDx : rawDy;
          this.lastLook = { x: e.clientX, y: e.clientY };
          this.camYaw -= dx * 0.0068;
          this.camPitch = Math.max(-0.30, Math.min(0.94, this.camPitch + dy * 0.0052));
        };
        this._onCanvasUp = (e) => {
          this._activePointers.delete(e.pointerId);
          if (this._activePointers.size < 2) this._pinchPrevDist = 0;
          const dp = this.libraryState && this.libraryState.dragProp;
          if (dp && dp.pointerId === e.pointerId) {
            const moved = dp.moved;
            const dType = dp.type;
            this.libraryState.dragProp = null;
            if (moved < 7) {
              if (!this.libraryState.focusMode) {
                this.enterLibraryFocus(dType);
              } else {
                const cv = this.engine.renderer && this.engine.renderer.domElement;
                if (cv && this._raycaster) {
                  this.setPointerNdc(cv, e.clientX, e.clientY);
                  this._raycaster.setFromCamera(this._ptrNdc, this.camera);
                  const hits = this._raycaster.intersectObjects(this.interactiveClickables, false);
                  for (const h of hits) {
                    const m = h.object.userData && h.object.userData.libMeta;
                    if (m && m.type === 'lib_globe_vn') { this.selectGlobePoint('vn'); break; }
                    if (m && m.type === 'lib_globe_in') { this.selectGlobePoint('in'); break; }
                    if (m && m.type === 'lib_orrery_ring') { this.setOrreryRing(m.index); break; }
                  }
                }
              }
            }
            return;
          }
          if (this.lookPointerId === e.pointerId) {
            this.isDraggingLook = false; this.lookPointerId = null;
            if (e.type !== 'pointercancel' && this.active && !this.guardianState.playingSeq && this.bellState.cinematicTimer <= 0) {
              const dist = Math.hypot(e.clientX - this._downPos.x, e.clientY - this._downPos.y);
              if (dist < 7) this.handleCanvasTap(e.clientX, e.clientY);
            }
          }
        };
        this._onCanvasWheel = (e) => {
          if (!this.active || (this.libraryState && this.libraryState.focusMode)) return;
          const step = this.camDistTarget < 3.2 ? 0.22 : 0.45;
          this.camDistTarget = Math.max(1.45, Math.min(9.0, this.camDistTarget + Math.sign(e.deltaY) * step));
        };
        canvas.addEventListener('pointerdown', this._onCanvasDown);
        canvas.addEventListener('wheel', this._onCanvasWheel, { passive: true });
        window.addEventListener('pointermove', this._onCanvasMove);
        window.addEventListener('pointerup', this._onCanvasUp);
        window.addEventListener('pointercancel', this._onCanvasUp);
      }

      const joyBase = document.getElementById('joystickBase'), joyKnob = document.getElementById('joystickKnob');
      if (joyBase && joyKnob) {
        const updateJoy = (cxIn, cyIn) => {
          const rot = document.documentElement.classList.contains('force-landscape-rot');
          const rect = joyBase.getBoundingClientRect(), cx = rect.left + rect.width * 0.5, cy = rect.top + rect.height * 0.5, maxR = Math.min(rect.width, rect.height) * 0.38;
          const rdx = cxIn - cx, rdy = cyIn - cy;
          let dx = rot ? rdy : rdx, dy = rot ? -rdx : rdy, len = Math.hypot(dx, dy);
          if (len > maxR && len > 0) { dx = (dx / len) * maxR; dy = (dy / len) * maxR; }
          joyKnob.style.transform = `translate(${dx}px, ${dy}px)`; this.joyVec.x = dx / maxR; this.joyVec.y = dy / maxR;
        };
        this._onJoyDown = (e) => { if (!this.active) return; e.stopPropagation(); this.joyPointerId = e.pointerId; updateJoy(e.clientX, e.clientY); };
        this._onJoyMove = (e) => { if (!this.active || this.joyPointerId !== e.pointerId) return; updateJoy(e.clientX, e.clientY); };
        this._onJoyUp = (e) => { if (this.joyPointerId !== e.pointerId) return; this.joyPointerId = null; joyKnob.style.transform = 'translate(0px, 0px)'; this.joyVec = { x: 0, y: 0 }; };
        joyBase.addEventListener('pointerdown', this._onJoyDown);
        window.addEventListener('pointermove', this._onJoyMove);
        window.addEventListener('pointerup', this._onJoyUp);
        window.addEventListener('pointercancel', this._onJoyUp);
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
      on('btnInspectChar', () => this.toggleCharInspect());
      on('btnExitCharInspect', () => this.setCharInspect(false));
      on('btnToggleJournal', () => { const j = document.getElementById('explorerJournalDrawer'); if (j) { j.hidden = !j.hidden; this.renderJournal(); } });
      on('btnCloseJournal', () => { const j = document.getElementById('explorerJournalDrawer'); if (j) j.hidden = true; });
      on('btnCloseHubNote', () => this.closeHubPersonalNote());
      on('btnCloseHubNoteX', () => this.closeHubPersonalNote());
      on('btnCloseGuardianBlessing', () => this.closeGuardianBlessing());
      on('btnCloseGuardianBlessingX', () => this.closeGuardianBlessing());
      on('btnCloseMirror', () => this.closeMirrorReflection());
      on('btnCloseMirrorX', () => this.closeMirrorReflection());
      on('btnExitLibFocus', () => this.exitLibraryFocus());
      on('btnLibFocusAction', () => this.triggerLibraryFocusAction());
      on('btnCloseCoralEmbrace', () => this.closeCoralEmbraceBanner());
      on('floorFinaleMsgOverlay', () => {
        const fp = this.libraryState && this.libraryState.floorPuzzle;
        if (fp && fp.msgDone) this.closeFloorFinaleMessage();
      });
      document.querySelectorAll('#libWindowModes .lib-win-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-vista') || 0);
          this.setLibraryWindowVista(idx, this.libraryState.focusWindowIdx || 0);
        });
      });
      document.querySelectorAll('#libOrreryModes .lib-win-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.setOrreryRing(Number(btn.getAttribute('data-ring') || 0));
        });
      });
      on('btnLibResetGlobe', () => this.resetGlobeView());
      on('btnLibSelectVietnam', () => this.selectGlobePoint('vn'));
    }

    setPointerNdc(canvas, clientX, clientY) {
      if (document.documentElement.classList.contains('force-landscape-rot')) {
        this._ptrNdc.x = (clientY / window.innerHeight) * 2 - 1;
        this._ptrNdc.y = -((window.innerWidth - clientX) / window.innerWidth) * 2 + 1;
      } else {
        const rect = canvas.getBoundingClientRect();
        this._ptrNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this._ptrNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      }
    }

    handleCanvasTap(clientX, clientY) {
      if (!this._raycaster || !this.interactiveClickables || !this.interactiveClickables.length) return;
      this.setPointerNdc(this.engine.renderer.domElement, clientX, clientY);
      this._raycaster.setFromCamera(this._ptrNdc, this.camera);
      const hits = this._raycaster.intersectObjects(this.interactiveClickables, false);
      if (!hits || !hits.length) return;
      const meta = hits[0].object && hits[0].object.userData && hits[0].object.userData.clickAction;
      if (!meta) return;
      if (meta.type === 'library_tome') {
        const tome = this.libraryState.tomeNodes[meta.index];
        if (tome && Math.hypot(this.playerPos.x - tome.wx, this.playerPos.z - tome.wz) < 5.2 && Math.abs(this.playerPos.y - tome.wy) < 2.8) {
          this.inspectLibraryTome(tome);
        } else if (tome) {
          this.showFeedback('Step a little closer to the book podium to open it.');
        }
      } else if (meta.type === 'library_crystal') {
        const tome = this.libraryState.tomeNodes[meta.index];
        if (tome && tome.crystalActive && Math.hypot(this.playerPos.x - tome.wx, this.playerPos.z - tome.wz) < 5.8 && Math.abs(this.playerPos.y - tome.wy) < 2.8) {
          this.touchLibraryCrystal(tome);
        }
      } else if (meta.type === 'lib_globe') {
        const g = this.libraryState.globe;
        if (Math.hypot(this.playerPos.x - g.wx, this.playerPos.z - g.wz) < 8.5) {
          this.enterLibraryFocus('globe');
        } else {
          this.showFeedback('Walk closer to the Celestial Globe to inspect and turn it.');
        }
      } else if (meta.type === 'lib_orrery') {
        const o = this.libraryState.orrery;
        if (Math.hypot(this.playerPos.x - o.wx, this.playerPos.z - o.wz) < 8.5) {
          this.enterLibraryFocus('orrery');
        } else {
          this.showFeedback('Walk closer to the Mechanical Orrery to turn its crank.');
        }
      } else if (meta.type === 'lib_chandelier_crystal') {
        if (Math.hypot(this.playerPos.x - 86, this.playerPos.z - (-30)) < 16.5) {
          this.triggerChandelierCrystal(meta.index);
        } else {
          this.showFeedback('Step inside the Library atrium to touch the Chandelier crystals.');
        }
      } else if (meta.type === 'lib_floor_start') {
        const fp = this.libraryState.floorPuzzle;
        if (Math.hypot(this.playerPos.x - fp.wx, this.playerPos.z - fp.wz) < 7.5 && Math.abs(this.playerPos.y - fp.wy) < 2.0) {
          this.startSecretFloorSequence();
        }
      } else if (meta.type === 'lib_floor_tile') {
        const fp = this.libraryState.floorPuzzle;
        if (Math.hypot(this.playerPos.x - fp.wx, this.playerPos.z - fp.wz) < 7.5 && Math.abs(this.playerPos.y - fp.wy) < 2.0) {
          if (fp.phase === 'idle') this.startSecretFloorSequence();
          else if (fp.phase === 'input') this.pressSecretFloorTile(meta.index);
          else if (fp.completed) this.pressSecretFloorTile(meta.index);
        }
      } else if (meta.type === 'lib_window') {
        const wn = this.libraryState.windows.nodes[meta.index];
        if (wn && Math.hypot(this.playerPos.x - wn.wx, this.playerPos.z - wn.wz) < 11.5) {
          this.cycleLibraryWindowVista(meta.index);
        } else {
          this.showFeedback('Walk closer to the Library window to gaze outside.');
        }
      } else if (meta.type === 'lib_mirror') {
        const ms = this.libraryState.mirror;
        const inLibRoom = this.playerPos.x >= 70.0 && this.playerPos.x <= 102.0 && this.playerPos.z >= -43.0 && this.playerPos.z <= -16.0;
        if (inLibRoom || Math.hypot(this.playerPos.x - ms.wx, this.playerPos.z - ms.wz) < 16.0) {
          this.openMirrorReflection();
        } else {
          this.showFeedback('Enter the Grand Library to gaze into the Antique Mirror.');
        }
      } else if (meta.type === 'coral_living') {
        if (Math.hypot(this.playerPos.x - 47, this.playerPos.z - 28) < 16.5) this.triggerCoralStage1Living();
      } else if (meta.type === 'coral_turtle') {
        if (Math.hypot(this.playerPos.x - 47, this.playerPos.z - 28) < 16.5) this.triggerCoralStage2Turtle();
      } else if (meta.type === 'coral_oyster') {
        if (Math.hypot(this.playerPos.x - 47, this.playerPos.z - 28) < 16.5) this.triggerCoralStage3Oyster();
      } else if (meta.type === 'coral_fish_school') {
        if (Math.hypot(this.playerPos.x - 47, this.playerPos.z - 28) < 16.5) this.triggerCoralStage4Fish();
      } else if (meta.type === 'coral_jellyfish') {
        if (Math.hypot(this.playerPos.x - 47, this.playerPos.z - 28) < 16.5) this.triggerCoralStage5Jellyfish(meta.index);
      } else if (meta.type === 'coral_embrace') {
        if (Math.hypot(this.playerPos.x - 47, this.playerPos.z - 28) < 16.5) this.triggerCoralStage6Embrace();
      } else if (meta.type === 'guardian_quality') {
        const q = this.guardianState.qualityNodes[meta.index];
        if (q && Math.hypot(this.playerPos.x - q.wx, this.playerPos.z - q.wz) < 5.0) {
          this.activateGuardianQuality(q);
        } else if (q) {
          this.showFeedback(`Walk closer to the ${q.name} pillar around the Guardian.`);
        }
      }
    }

    // ------------------------------------------------------------------------
    // 15. FLOOR HEIGHT (Stairs, Mezzanine, Terraces & Bridges) & COLLISIONS
    // ------------------------------------------------------------------------
    sampleFootprintFloorHeight(x, z, curY = this.playerPos.y) {
      const c = this.computeFloorHeight(x, z, curY);
      const rad = 0.24;
      let best = c;
      const offsets = [[rad, 0], [-rad, 0], [0, rad], [0, -rad]];
      for (const [ox, oz] of offsets) {
        const sy = this.computeFloorHeight(x + ox, z + oz, curY);
        // Step up smoothly onto stairs/ledges within natural 0.85m step height without snapping onto high ceilings
        if (sy > best && sy - curY <= 0.85) best = sy;
      }
      return best;
    }

    computeFloorHeight(x, z, curY = this.playerPos.y) {
      // Station Platform & Entry Steps (deskTop top = 0.75)
      if (x <= 16.4) return 0.75;
      if (x < 21.8 && z > -18.2 && z < -7.0) {
        const s = Math.max(0, Math.min(5, Math.floor((x - 16.4) / 0.90)));
        return Math.max(-1.20, 0.75 - ((s + 0.5) / 6) * 1.95);
      }

      // Location 2 Guardian Outer Circular Step Rim (step1 top = -0.48)
      if (Math.hypot(x - 47.0, z - (-30.0)) <= 5.55) return -0.48;

      // Location 3 Library East Staircase (discrete riser-top envelope!), Full Mezzanine & West Reading Wing (lx=86, lz=-30)
      if (x >= 93.4 && x <= 96.5 && z <= -25.35 && z >= -33.3) {
        const stepIdx = Math.max(0, Math.min(8, Math.floor((-25.35 - z) / 0.88)));
        return -0.72 + ((stepIdx + 1) / 9) * (3.875 - 0.48);
      }
      if (curY > 1.2) {
        // Main Full-Width Upper Mezzanine (x = 74.9..97.1, z = -38.2..-33.0) + West Reading Wing (x = 74.9..78.9, z = -33.0..-24.8)
        if (x >= 74.8 && x <= 97.4 && z >= -38.4 && z <= -32.8) return 2.68;
        if (x >= 74.8 && x <= 79.1 && z >= -33.2 && z <= -24.7) return 2.68;
      }
      if (x >= 73.5 && x <= 98.5 && z >= -39.5 && z <= -20.5) return -0.72;

      // Location 4 Coral Stepped Approach Bridge, 3-Tier Reef Terraces & Extending East Bridge
      if (x >= 44.4 && x <= 49.6 && z >= 9.0 && z <= 18.0) return -0.78;
      if (Math.hypot(x - 49.2, z - 30.2) <= 4.35) return -0.23;
      if (Math.hypot(x - 44.5, z - 26.5) <= 7.45) return -0.50;
      if (Math.hypot(x - 47.0, z - 28.0) <= 13.4) return -0.895;
      if (x >= 62.5 && x <= 73.5 && z >= 25.0 && z <= 31.0 && this.coralState.passageOpened) return -0.88;

      // Central Sanctuary Hub Multi-Tier Dais (64, 0)
      const hubR = Math.hypot(x - 64.0, z);
      if (hubR <= 5.35) return -0.43;
      if (hubR <= 7.45) return -0.82;

      // Location 5 Treasure Vault Daises
      if (Math.hypot(x - 91.5, z - 26.2) <= 2.7) return -0.78;
      if (Math.hypot(x - 90.0, z - 31.8) <= 1.8) return -0.68;

      // Location 6 Bell Tower Base Plinth (-0.48), Flight 1, MidDeck (+0.875), Flight 2 & UpperDeck (+2.86)
      if (x >= 100.75 && x <= 103.65 && z >= -3.34 && z <= -2.06 && curY < 1.35) {
        const s1 = Math.max(0, Math.min(4, Math.floor((x - 100.80) / 0.56)));
        return -0.48 + ((s1 + 1) / 6) * (2.075 - 0.72);
      }
      if (x >= 103.55 && x <= 107.35 && z >= -3.85 && z <= -1.68 && curY > 0.25 && curY < 2.25) return 0.875;
      if (x >= 104.06 && x <= 105.54 && z > -1.72 && z <= -0.08 && curY > 0.45) {
        const s2 = Math.max(0, Math.min(4, Math.floor((z + 1.70) / 0.32)));
        return 0.875 + ((s2 + 1) / 6) * (4.06 - 2.075);
      }
      if (x >= 100.65 && x <= 107.35 && z >= -0.12 && z <= 3.35 && curY > 1.75) return 2.86;
      if (x >= 97.6 && x <= 110.4 && z >= -6.4 && z <= 6.4) return -0.48;

      // Bronze-Curbed Stone Causeways (top y = -1.09 so boots rest cleanly atop!)
      if (Math.abs(x - 64.0) <= 2.3 && (Math.abs(z + 14.0) <= 9.0 || Math.abs(z - 14.0) <= 9.0)) return -1.09;
      if (x >= 69.0 && x <= 98.0 && Math.abs(z) <= 2.6) return -1.09;
      {
        const dx = x - 36.5, dz = z + 6.3;
        const c = Math.cos(0.58), s = Math.sin(0.58);
        const rx = dx * c - dz * s, rz = dx * s + dz * c;
        if (Math.abs(rx) <= 9.0 && Math.abs(rz) <= 2.2) return -1.09;
      }

      return -1.20;
    }

    resolveCollisions(pos) {
      const r = this.playerRadius;
      pos.x = Math.max(2.6, Math.min(111.5, pos.x)); pos.z = Math.max(-39.8, Math.min(39.8, pos.z));
      for (let pass = 0; pass < 4; pass++) {
        for (let i = 0; i < this.colliders.length; i++) {
          const c = this.colliders[i]; if (!c.active) continue;
          if (pos.y < (c.minY !== undefined ? c.minY : -99) || pos.y > (c.maxY !== undefined ? c.maxY : 99)) continue;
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
        if (Math.max(ay, cy) < (b.minY !== undefined ? b.minY : -99) || Math.min(ay, cy) > (b.maxY !== undefined ? b.maxY : 99)) continue;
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
      el.textContent = msg; el.hidden = false;
      this.feedbackTimer = this.isMobile ? Math.max(dur, 6.0) : Math.max(dur, 5.0);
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
      // Location 1B: Twin Multi-Turn Capstan Wheels & Central Gate-Opener Wheel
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
        if (!act && !this.gateState.opening && Math.hypot(px - 25.56, pz - (-12.60)) < 2.35) {
          act = {
            type: 'gate_master_wheel', lockedByValve: !valvesReady,
            name: 'Central Gate-Opener Wheel',
            label: valvesReady ? 'Hold & turn the Gate Wheel at door centre' : 'Open all 3 forecourt sluice valves first'
          };
        }
      }
      // Location 2: Guardian 6 Spatial Mood/Quality Pillars + Re-read Guardian Blessing
      if (!act) {
        for (const q of this.guardianState.qualityNodes) {
          if (!this.guardianState.qualitiesFound[q.id] && Math.hypot(px - q.wx, pz - q.wz) < 2.65) {
            act = { type: 'guardian_quality', quality: q, name: `Guardian Pillar · ${q.name}`, label: 'Channel blessing into the Colossus' };
            break;
          }
        }
        if (!act && this.guardianState.blessingUnlocked && Math.hypot(px - 47.0, pz - (-22.0)) < 3.6) {
          act = { type: 'guardian_blessing', name: 'Six Connected Lights · Guardian Promise', label: 'Read the Light Man’s message again' };
        }
      }
      // Location 3: Library 6 Floating Memory Crystals + 6 Physical 3D Tomes + 6 Grand Interactive Library Wonders
      if (!act) {
        for (const t of this.libraryState.tomeNodes) {
          if (Math.hypot(px - t.wx, pz - t.wz) < 2.55 && Math.abs(py - t.wy) < 2.2) {
            if (t.crystalActive && !this.libraryState.tomesRead[t.id]) {
              act = { type: 'library_crystal', tome: t, name: `✦ Floating Crystal · Tome ${t.id + 1}`, label: 'Touch glowing crystal to read what it whispers' };
            } else {
              act = { type: 'library_tome', tome: t, name: t.title, label: t.crystalActive ? 'Touch floating crystal / tome again' : 'Open book to summon its floating crystal' };
            }
            break;
          }
        }
      }
      if (!act && px >= 72.5 && px <= 99.5 && pz >= -41.0 && pz <= -18.5) {
        const ls = this.libraryState;
        if (Math.hypot(px - ls.mirror.wx, pz - ls.mirror.wz) < 4.2 && Math.abs(py - ls.mirror.wy) < 2.2) {
          act = { type: 'lib_mirror', name: 'Antique Mirror · Hidden Reflection', label: 'Look into the softly lit glass' };
        } else if (Math.hypot(px - ls.globe.wx, pz - ls.globe.wz) < 2.85 && Math.abs(py - ls.globe.wy) < 1.8) {
          act = { type: 'lib_globe', name: 'Celestial Globe', label: 'Inspect and drag to rotate the star sphere' };
        } else if (Math.hypot(px - ls.orrery.wx, pz - ls.orrery.wz) < 2.95 && Math.abs(py - ls.orrery.wy) < 1.8) {
          act = { type: 'lib_orrery', name: 'Mechanical Orrery', label: 'Inspect and turn the planetary brass mechanism' };
        } else {
          // Enchanted Windows (works on both Ground Floor and Upper Gallery!)
          for (const wn of ls.windows.nodes) {
            if (Math.hypot(px - wn.wx, pz - wn.wz) < 3.4 && Math.abs(py - wn.wy) < 2.2) {
              act = { type: 'lib_window', index: wn.id, name: wn.label, label: 'Gaze out and shift the horizon sky' };
              break;
            }
          }
          // Secret Floor Pad (when standing over a tile or near center medallion) or Musical Chandelier Focus
          if (!act && Math.abs(py - ls.floorPuzzle.wy) < 1.8) {
            const fp = ls.floorPuzzle;
            const dFloor = Math.hypot(px - fp.wx, pz - fp.wz);
            if (dFloor < 2.85) {
              if (fp.phase === 'input') {
                let nearestTile = null, bestD = 1.05;
                for (const ft of fp.tiles) {
                  const dt = Math.hypot(px - ft.wx, pz - ft.wz);
                  if (dt < bestD) { bestD = dt; nearestTile = ft; }
                }
                if (nearestTile) {
                  act = { type: 'lib_floor_tile', index: nearestTile.id, name: `Floor Seal ${nearestTile.id + 1}`, label: 'Tap or press E to step onto this glowing symbol' };
                } else {
                  act = { type: 'lib_floor_focus', name: 'Geometric Floor Pattern', label: 'Focus on the floor runes to tap the sequence' };
                }
              } else {
                act = { type: 'lib_floor_focus', name: 'Geometric Floor Pattern', label: fp.completed ? 'View illuminated sanctuary floor mosaic' : 'Begin the illuminated floor sequence' };
              }
            } else if (Math.hypot(px - 86.0, pz - (-28.6)) < 2.35) {
              const lit = ls.chandelier.activated.filter(Boolean).length;
              act = { type: 'lib_chandelier_focus', name: `Crystal Chandelier (${lit}/7)`, label: 'Look upward and touch the singing crystals' };
            }
          }
        }
      }
      // Location 4: Living Ocean Symphony (6 Exact Sequential Interactions in Coral Reef)
      if (!act && Math.hypot(px - 47.0, pz - 28.0) < 15.8) {
        const cs = this.coralState;
        const st = cs.stage;
        if (st === 0) {
          if (Math.hypot(px - cs.heroCoral.wx, pz - cs.heroCoral.wz) < 3.9) {
            act = { type: 'coral_stage1', name: '1. The Living Coral', label: 'Awaken coral branches and tropical reef fish' };
          }
        } else if (st === 1) {
          const td = Math.hypot(px - cs.turtle.pos.x, pz - cs.turtle.pos.z);
          if (td < 5.5 || cs.turtle.phase === 'waiting') {
            act = { type: 'coral_stage2', name: '2. The Gentle Guardian', label: 'Greet the sea turtle swimming beside you' };
          }
        } else if (st === 2) {
          if (Math.hypot(px - cs.oyster.wx, pz - cs.oyster.wz) < 3.6) {
            act = { type: 'coral_stage3', name: '3. The Pearl of Wishes', label: 'Open the oyster shell to reveal the pearl' };
          }
        } else if (st === 3) {
          if (Math.hypot(px - cs.schoolAnchor.wx, pz - cs.schoolAnchor.wz) < 5.4) {
            act = { type: 'coral_stage4', name: '4. Follow the Fish', label: 'Guide the tropical fish school across the reef' };
          }
        } else if (st === 4) {
          for (const jn of cs.jellyfishNodes) {
            if (Math.hypot(px - jn.wx, pz - jn.wz) < 4.5) {
              act = { type: 'coral_stage5', index: jn.id, name: '5. The Dancing Jellyfish', label: 'Touch jellyfish to begin their synchronized rise' };
              break;
            }
          }
        } else if (st === 5 && !cs.finaleActive) {
          if (Math.hypot(px - 47.0, pz - 28.0) < 11.5) {
            act = { type: 'coral_stage6', name: '6. The Ocean’s Embrace', label: 'Gather the manta rays and fish at the heart of the reef' };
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
      // Location 6B: Mid-Landing Tension Windlass (py near 0.875)
      if (!act && !this.bellState.windlassDone && Math.hypot(px - 106.25, pz - (-2.75)) < 2.9 && py > 0.2) {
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
          label: this.bellState.rung ? 'Toll the bronze bell again' : (ready ? 'Pull chain & awaken the My Commander Estelle Constellation' : 'Engage Mid-Landing Windlass first')
        };
      }
      // Central Six Pillars & Golden Mechanism Note Reveal (0/6 -> 6/6)
      if (!act && this.hubState && this.hubState.pillarOrbs) {
        const litCount = this.hubState.activated.filter(Boolean).length;
        for (const po of this.hubState.pillarOrbs) {
          if (!this.hubState.activated[po.idx] && Math.hypot(px - po.wx, pz - po.wz) < 2.25) {
            act = {
              type: 'hub_pillar', index: po.idx,
              meter: litCount / 6,
              name: `Golden Pillar ${po.idx + 1} (${litCount}/6)`,
              label: `Press E to awaken pillar (${litCount}/6 → ${litCount + 1}/6)`
            };
            break;
          }
        }
        if (!act && this.hubState.noteRevealed && Math.hypot(px - 64.0, pz) < 3.6) {
          act = {
            type: 'hub_personal_note',
            name: 'Central Mechanism · Commander’s Note',
            label: 'Read the revealed personal message again'
          };
        }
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
      const blockerIds = ['libraryMuralCard', 'libraryFocusBar', 'coralEmbraceBanner', 'charInspectBar', 'mirrorReflectionOverlay', 'symbolPuzzleModal'];
      const hasBlockingOverlay = blockerIds.some((id) => {
        const el = document.getElementById(id);
        return el && !el.hidden;
      });
      const hudRoot = document.getElementById('stationExploreHud');
      if (hudRoot) hudRoot.classList.toggle('hud-focus-active', hasBlockingOverlay);
      document.documentElement.classList.toggle('hud-focus-active', hasBlockingOverlay);
      const gateLock = (this.gateState.cinematicTimer || 0) > 0;
      if (act && !this.guardianState.playingSeq && this.bellState.cinematicTimer <= 0 && !gateLock && !hasBlockingOverlay) {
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
      if (!this.active || this.guardianState.playingSeq || this.bellState.cinematicTimer > 0 || (this.gateState.cinematicTimer || 0) > 0 || !this.nearbyAction) return;
      const a = this.nearbyAction;
      if (a.type === 'gate_valve') this.turnGateValve(a.valve);
      else if (a.type === 'gate_wheel') this.windGateWheel(a.index);
      else if (a.type === 'gate_master_wheel') {
        if (!this.gateState.valves.every(Boolean)) {
          this.showFeedback('Open all 3 forecourt hydraulic valves first to relieve gate pressure.');
        } else {
          this.gateState.wheelProgress[0] = 1.0;
          this.gateState.wheelProgress[1] = 1.0;
          this.unsealLivingGateCenter();
        }
      }
      else if (a.type === 'guardian_quality') this.activateGuardianQuality(a.quality);
      else if (a.type === 'guardian_blessing') this.openGuardianBlessing();
      else if (a.type === 'library_crystal') this.touchLibraryCrystal(a.tome);
      else if (a.type === 'library_tome') {
        if (a.tome.crystalActive && this.libraryState.tomesRead[a.tome.id]) this.touchLibraryCrystal(a.tome);
        else this.inspectLibraryTome(a.tome);
      }
      else if (a.type === 'lib_mirror') this.openMirrorReflection();
      else if (a.type === 'lib_globe') this.enterLibraryFocus('globe');
      else if (a.type === 'lib_orrery') this.enterLibraryFocus('orrery');
      else if (a.type === 'lib_window') this.cycleLibraryWindowVista(a.index);
      else if (a.type === 'lib_floor_tile') this.pressSecretFloorTile(a.index);
      else if (a.type === 'lib_floor_focus') this.enterLibraryFocus('floor');
      else if (a.type === 'lib_chandelier_focus') this.enterLibraryFocus('chandelier');
      else if (a.type === 'coral_stage1') this.triggerCoralStage1Living();
      else if (a.type === 'coral_stage2') this.triggerCoralStage2Turtle();
      else if (a.type === 'coral_stage3') this.triggerCoralStage3Oyster();
      else if (a.type === 'coral_stage4') this.triggerCoralStage4Fish();
      else if (a.type === 'coral_stage5') this.triggerCoralStage5Jellyfish(a.index || 0);
      else if (a.type === 'coral_stage6') this.triggerCoralStage6Embrace();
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
      else if (a.type === 'hub_pillar') this.activateHubPillar(a.index);
      else if (a.type === 'hub_personal_note') this.openHubPersonalNote();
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
        this.unsealLivingGateCenter();
      } else {
        const pct = Math.round(this.gateState.wheelProgress[idx] * 100);
        this.showFeedback(pct >= 100 ? 'Capstan locked — now wind the opposite wheel or Central Gate Wheel!' : `Capstan ${idx === 0 ? 'North' : 'South'} wound (${pct}%)`);
      }
      this.updateExplorerHUD();
    }

    unsealLivingGateCenter() {
      if (this.gateState.opening || this.gateState.seqActive) return;
      // Align female explorer character at exact centre door axis holding Central Gate-Opener Wheel
      this.playerPos.set(24.98, -1.20, -12.60);
      this.playerYaw = Math.PI * 0.5;
      if (this.playerGroup) {
        this.playerGroup.position.copy(this.playerPos);
        this.playerGroup.rotation.y = this.playerYaw;
      }
      if (this.gateState.masterWheelMat) {
        this.gateState.masterWheelMat.color.setHex(0xfde68a);
        this.gateState.masterWheelMat.emissive.setHex(0xd97706);
        this.gateState.masterWheelMat.emissiveIntensity = 1.05;
      }
      this.startInteractAnim('wheel_turn', 2.15);
      this.gateState.opening = true; this.gateState.bubbleTimer = 3.6;
      this.gateState.seqActive = true; this.gateState.seqT = 0; this.gateState.cinematicTimer = 12.6;
      this.gateState.statuesSettled = false; this.gateState.morphT = 0; this.gateState.stageMsgSent = 1;
      if (this.gateState.fireworks) this.gateState.fireworks.nextBurstIdx = 0;
      this.progress.gate = true; this.playDeepRumble();
      if (this.gateState.nameBannerMat) this.gateState.nameBannerMat.emissiveIntensity = 0.96;
      this.showFeedback('Counterweights locked — holding the centre wheel as the Living Gate unseals!', 4.8);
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
        this.guardianState.seqPhase = 'spellcast';
        this.guardianState.seqTimer = 0;
        if (this.guardianState.holoGroup) this.guardianState.holoGroup.visible = true;
        if (this.guardianState.haloGroup) this.guardianState.haloGroup.visible = true;
        if (this.guardianState.beamGroup) this.guardianState.beamGroup.visible = true;
        // Position Estelle calmly facing the Guardian altar so she meets the descending Light Man!
        this.playerPos.set(47.0, -1.20, -19.2);
        this.playerYaw = Math.PI;
        this.playerGroup.position.copy(this.playerPos);
        this.playerGroup.rotation.y = this.playerYaw;
        this.progress.guardian = true;
        this.playHarmonicChord([220, 329.6, 440, 659.2]);
        this.showFeedback('All 6 Guardian Pillars awakened (6/6) — the Colossus begins weaving an ancient light ritual...', 5.0);
      } else {
        this.showFeedback(`${q.name} (${count}/6): ${q.msg}`, 5.5);
      }
      this.updateExplorerHUD();
    }

    openGuardianBlessing() {
      const ov = document.getElementById('guardianBlessingOverlay');
      if (ov) ov.hidden = false;
      this.guardianState.blessingUnlocked = true;
      this.updateExplorerHUD();
    }

    closeGuardianBlessing() {
      const ov = document.getElementById('guardianBlessingOverlay');
      if (ov) ov.hidden = true;
    }

    // --- Location 3: Library of Little Things (Open Tome -> Floating Crystal -> Whisper) ---
    inspectLibraryTome(tome) {
      this.startInteractAnim('inspect', 0.72);
      tome.book.glowMat.emissive.setHex(0xfbbf24); tome.book.glowMat.emissiveIntensity = 1.15;
      for (const tn of this.libraryState.tomeNodes) tn.isOpen = (tn.id === tome.id);
      this.libraryState.activeTomeIdx = tome.id;
      this.playStoneTurnSound(340 + tome.id * 45);
      if (!tome.crystalActive) {
        tome.crystalActive = true;
        tome.crystalT = 0;
        this.libraryState.crystalsRaised[tome.id] = true;
        if (tome.crystalGrp) tome.crystalGrp.visible = true;
        this.playHarmonicChord([523.25, 659.25, 783.99]);
        this.showFeedback(`✦ A floating crystal rises above Volume ${tome.id + 1} — touch it or press E to read its message.`, 4.8);
      } else {
        this.touchLibraryCrystal(tome);
      }
      this.updateExplorerHUD();
    }

    touchLibraryCrystal(tome) {
      if (!tome) return;
      this.startInteractAnim('hand_seal', 0.72);
      if (!tome.crystalActive) {
        tome.crystalActive = true;
        tome.crystalT = 1.0;
        if (tome.crystalGrp) tome.crystalGrp.visible = true;
      }
      this.libraryState.tomesRead[tome.id] = true;
      this.libraryState.activeTomeIdx = tome.id;
      this.playHarmonicChord([587.33, 739.99, 880.0]);
      if (tome.crystalMat) tome.crystalMat.emissiveIntensity = 1.85;
      if (this.libraryState.tomesRead.every(Boolean) && !this.progress.library) {
        this.libraryState.clueUnlocked = true; this.progress.library = true;
        this.showFeedback('All six books opened — Vault Seal Clue discovered: ☽ · ✦ · 〰', 5.5);
      }
      this.renderMuralCard(tome);
      this.updateExplorerHUD();
    }

    renderMuralCard(tome) {
      this.exitLibraryFocus();
      const card = document.getElementById('libraryMuralCard'), cvs = document.getElementById('muralCanvas');
      if (!card || !cvs) return;
      document.getElementById('muralTag').textContent = `Memory Tome ${tome.id + 1} of 6`;
      document.getElementById('muralTitle').textContent = tome.title;
      document.getElementById('muralCaption').textContent = tome.sub;
      card.hidden = false;

      const ctx = cvs.getContext('2d'), w = cvs.width, h = cvs.height;
      const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#091528'); g.addColorStop(0.55, '#102740'); g.addColorStop(1, '#0b192c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // Fine ornamental gold border
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)'; ctx.lineWidth = 1.25;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.strokeStyle = '#fbbf24'; ctx.fillStyle = 'rgba(251, 191, 36, 0.16)'; ctx.lineWidth = 1.8;

      if (tome.id === 5) {
        const labels = ['I. ☽', 'II. ✦', 'III. 〰'];
        ctx.font = '600 22px serif'; ctx.textAlign = 'center';
        for (let k = 0; k < 3; k++) {
          const cx = 86 + k * 104; ctx.beginPath(); ctx.arc(cx, 73, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fef3c7'; ctx.fillText(labels[k], cx, 81); ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        }
      } else if (tome.id === 0) {
        // Compass & gentle crescent
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 36, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.5 + 8, h * 0.5, 22, 0.45, Math.PI * 1.55); ctx.stroke();
        for (let a = 0; a < 4; a++) {
          const ang = a * Math.PI * 0.5;
          ctx.beginPath(); ctx.moveTo(w * 0.5 + Math.cos(ang) * 40, h * 0.5 + Math.sin(ang) * 40);
          ctx.lineTo(w * 0.5 + Math.cos(ang) * 52, h * 0.5 + Math.sin(ang) * 52); ctx.stroke();
        }
      } else if (tome.id === 1) {
        // Acoustic story ripples
        for (let r = 14; r <= 44; r += 14) { ctx.beginPath(); ctx.arc(w * 0.5, h * 0.52, r, 0, Math.PI * 2); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(74, h * 0.52); ctx.quadraticCurveTo(w * 0.5, h * 0.20, w - 74, h * 0.52); ctx.stroke();
      } else if (tome.id === 2) {
        // Shining horizon flare
        ctx.beginPath(); ctx.moveTo(58, h * 0.68); ctx.lineTo(w - 58, h * 0.68); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.68, 32, Math.PI, 0); ctx.fill(); ctx.stroke();
      } else if (tome.id === 3) {
        // Twin orbiting stars
        ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.5, 68, 26, -0.18, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(w * 0.5 - 42, h * 0.5 + 8, 5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(w * 0.5 + 42, h * 0.5 - 8, 6.5, 0, Math.PI * 2); ctx.fill();
      } else {
        // Peaceful lantern & laurel curve
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 42, -0.9, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, 42, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
      }
    }

    // --- Grand Library Interactive Wonders (Globe, Chandelier, Secret Floor, Orrery, Windows, Mirror) ---
    enterLibraryFocus(mode, windowIdx = 0) {
      if (!this.libraryState) return;
      const muralCard = document.getElementById('libraryMuralCard');
      if (muralCard) muralCard.hidden = true;
      this.libraryState.focusMode = mode;
      if (mode === 'window') this.libraryState.focusWindowIdx = windowIdx;
      this.libraryState.dragProp = null;
      this.moveSpeedCurrent = 0;
      if (mode === 'floor' && this.libraryState.floorPuzzle.phase === 'idle') {
        this.startSecretFloorSequence();
      }
      this.updateLibraryFocusBar();
    }

    exitLibraryFocus() {
      if (!this.libraryState) return;
      this.libraryState.focusMode = null;
      this.libraryState.dragProp = null;
      const bar = document.getElementById('libraryFocusBar');
      if (bar) bar.hidden = true;
      ['libWindowModes', 'libOrreryModes', 'libGlobeControls', 'globeEstelleReveal'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      });
    }

    updateLibraryFocusBar() {
      const bar = document.getElementById('libraryFocusBar');
      if (!bar || !this.libraryState) return;
      const mode = this.libraryState.focusMode;
      const winModesEl = document.getElementById('libWindowModes');
      const orreryModesEl = document.getElementById('libOrreryModes');
      const globeCtrlsEl = document.getElementById('libGlobeControls');
      const estelleRevEl = document.getElementById('globeEstelleReveal');
      if (!mode || mode === 'floor_finale') {
        bar.hidden = true;
        if (winModesEl) winModesEl.hidden = true;
        if (orreryModesEl) orreryModesEl.hidden = true;
        if (globeCtrlsEl) globeCtrlsEl.hidden = true;
        if (estelleRevEl) estelleRevEl.hidden = true;
        return;
      }
      const titleEl = document.getElementById('libFocusTitle');
      const hintEl = document.getElementById('libFocusHint');
      const actBtn = document.getElementById('btnLibFocusAction');
      bar.hidden = false;
      if (winModesEl) winModesEl.hidden = (mode !== 'window');
      if (orreryModesEl) orreryModesEl.hidden = (mode !== 'orrery');
      if (globeCtrlsEl) globeCtrlsEl.hidden = (mode !== 'globe');
      if (estelleRevEl) estelleRevEl.hidden = !(mode === 'globe' && this.libraryState.globe.connected);

      if (mode === 'globe') {
        const g = this.libraryState.globe;
        const spinning = Boolean(g.spinAnim && g.spinAnim.active);
        if (estelleRevEl) estelleRevEl.hidden = !(g.connected && !spinning);
        if (titleEl) {
          titleEl.textContent = spinning
            ? 'Celestial Globe · Turning 360°'
            : (g.connected ? 'Celestial Globe · Connected' : 'Celestial Globe');
        }
        if (hintEl) {
          if (spinning) {
            hintEl.textContent = 'Completing one full revolution back to Vietnam & India...';
          } else if (g.connected) {
            hintEl.textContent = 'Vietnam and India shine together — ESTELLE revealed above the sphere';
          } else {
            hintEl.textContent = 'Drag to explore Earth · Tap Vietnam (or Select Vietnam) for a 360° reveal';
          }
        }
        if (actBtn) {
          actBtn.hidden = false;
          actBtn.textContent = spinning ? 'Turning 360°...' : (g.connected ? 'Reset Globe' : 'Select Vietnam');
        }
      } else if (mode === 'orrery') {
        const o = this.libraryState.orrery;
        const alignedCount = o.alignedMask.filter(Boolean).length;
        if (titleEl) {
          titleEl.textContent = o.alignedComplete
            ? 'The Celestial Alignment · Complete'
            : `Mechanical Orrery · ${alignedCount}/3 Aligned`;
        }
        if (hintEl) {
          if (o.alignedComplete) {
            hintEl.textContent = 'All three orbital rings aligned — a glowing constellation crowns the orrery';
          } else {
            hintEl.textContent = `Ring ${o.activeRing + 1} active — drag horizontally (or hold A/D) to align its planet with the golden sight`;
          }
        }
        if (actBtn) {
          actBtn.hidden = false;
          actBtn.textContent = o.alignedComplete ? 'Admire Alignment' : `Turn Ring ${o.activeRing + 1}`;
        }
        if (orreryModesEl) {
          orreryModesEl.querySelectorAll('.lib-win-pill').forEach((btn) => {
            const idx = Number(btn.getAttribute('data-ring'));
            btn.classList.toggle('active', idx === o.activeRing);
            btn.classList.toggle('aligned', Boolean(o.alignedMask[idx]));
          });
        }
      } else if (mode === 'chandelier') {
        const lit = this.libraryState.chandelier.activated.filter(Boolean).length;
        if (titleEl) titleEl.textContent = `Musical Chandelier (${lit}/7)`;
        if (hintEl) hintEl.textContent = lit >= 7 ? 'All seven crystals tuned — touch any crystal to chime again' : 'Tap or click individual hanging crystals to play each note';
        if (actBtn) { actBtn.hidden = false; actBtn.textContent = lit >= 7 ? 'Replay Melody' : 'Chime Next Crystal'; }
      } else if (mode === 'floor') {
        const fp = this.libraryState.floorPuzzle;
        if (titleEl) titleEl.textContent = fp.completed ? 'Secret Floor (Complete)' : `Secret Floor · Round ${fp.round + 1}/3`;
        if (hintEl) {
          if (fp.completed) hintEl.textContent = 'All geometric floor seals illuminated in harmony';
          else if (fp.phase === 'showing') hintEl.textContent = 'Watch the sequence of illuminated floor symbols...';
          else hintEl.textContent = `Click the floor runes in order (${fp.step}/${fp.sequences[fp.round].length})`;
        }
        if (actBtn) { actBtn.hidden = false; actBtn.textContent = fp.completed ? 'Replay Pattern Glow' : 'Replay Sequence'; }
      } else if (mode === 'window') {
        const names = ['Morning Sunrise', 'Evening Sunset', 'Northern Lights', 'Night Moon & Stars'];
        const ws = this.libraryState.windows;
        if (titleEl) titleEl.textContent = `Enchanted Window · ${names[ws.sceneIdx]}`;
        if (hintEl) hintEl.textContent = 'Choose a scenery below or tap the arched glass to transform the Library light';
        if (actBtn) { actBtn.hidden = false; actBtn.textContent = 'Next Scenery'; }
        if (winModesEl) {
          winModesEl.querySelectorAll('.lib-win-pill').forEach((btn) => {
            btn.classList.toggle('active', Number(btn.getAttribute('data-vista')) === ws.sceneIdx);
          });
        }
      }
    }

    triggerLibraryFocusAction() {
      const mode = this.libraryState && this.libraryState.focusMode;
      if (!mode) return;
      if (mode === 'globe') {
        const g = this.libraryState.globe;
        if (g.spinAnim && g.spinAnim.active) return;
        if (g.connected) {
          this.resetGlobeView();
        } else {
          this.selectGlobePoint('vn');
        }
      } else if (mode === 'orrery') {
        const o = this.libraryState.orrery;
        if (o.alignedComplete) {
          this.playHarmonicChord([523.25, 659.25, 783.99, 1046.5]);
        } else {
          this.crankOrreryDelta(48, 0);
          this.playAstronomicalTick(360);
        }
      } else if (mode === 'chandelier') {
        const ch = this.libraryState.chandelier;
        const nextIdx = ch.activated.findIndex(v => !v);
        if (nextIdx >= 0) this.triggerChandelierCrystal(nextIdx);
        else {
          ch.melodyPlaying = true; ch.melodyStep = 0; ch.melodyTimer = 0.05;
        }
      } else if (mode === 'floor') {
        this.startSecretFloorSequence();
      } else if (mode === 'window') {
        this.cycleLibraryWindowVista(this.libraryState.focusWindowIdx || 0);
      }
    }

    resetGlobeView() {
      const g = this.libraryState && this.libraryState.globe;
      if (!g) return;
      if (g.spinAnim) g.spinAnim.active = false;
      g.yaw = g.origYaw ?? -2.42;
      g.tilt = g.origTilt ?? 0.12;
      g.velYaw = 0;
      g.velTilt = 0;
      g.vnSelected = false;
      g.connectProg = 0;
      g.connected = false;
      g.unlocked = false;
      g.starPulse = 0.35;
      if (g.estelleCrest) g.estelleCrest.visible = false;
      if (g.estelleMat) g.estelleMat.opacity = 0.0;
      if (g.guideDots) g.guideDots.forEach((d) => { d.visible = false; });
      if (g.arcDots) g.arcDots.forEach((d) => { d.visible = false; });
      this.playAstronomicalTick(340);
      this.updateLibraryFocusBar();
    }

    completeGlobeConnection() {
      const g = this.libraryState && this.libraryState.globe;
      if (!g || g.connected) return;
      g.connectProg = 1.0;
      g.connected = true;
      g.unlocked = true;
      g.starPulse = 1.0;
      if (g.estelleCrest) g.estelleCrest.visible = true;
      this.playHarmonicChord([523.25, 659.25, 783.99, 1046.5]);
      this.showFeedback('Vietnam & India linked across the Celestial Globe — ESTELLE revealed!', 5.2);
      this.updateLibraryFocusBar();
    }

    selectGlobePoint(pt) {
      const g = this.libraryState && this.libraryState.globe;
      if (!g) return;
      if (this.libraryState.focusMode !== 'globe') {
        this.enterLibraryFocus('globe');
      }
      if (g.spinAnim && g.spinAnim.active) return;
      if (pt === 'vn') {
        if (g.connected) {
          g.starPulse = 0.9;
          this.playHarmonicChord([523.25, 659.25, 783.99]);
          this.showFeedback('Vietnam & India shine together — ESTELLE is revealed above the globe.', 4.6);
          return;
        }
        const origYaw = g.origYaw ?? -2.42;
        const diff = Math.atan2(Math.sin(origYaw - g.yaw), Math.cos(origYaw - g.yaw));
        g.vnSelected = true;
        g.connectProg = 0;
        g.connected = false;
        g.velYaw = 0;
        g.velTilt = 0;
        g.starPulse = 0.95;
        if (g.estelleCrest) g.estelleCrest.visible = false;
        if (g.estelleMat) g.estelleMat.opacity = 0.0;
        g.spinAnim = {
          active: true,
          t: 0,
          dur: 4.4,
          startYaw: g.yaw,
          startTilt: g.tilt,
          targetYaw: g.yaw + Math.PI * 2 + diff
        };
        this.playHarmonicChord([440, 554.37, 659.25]);
        this.showFeedback('Vietnam selected — turning one full 360° revolution back to India & Vietnam...', 5.0);
        this.updateLibraryFocusBar();
      } else if (pt === 'in') {
        g.starPulse = 0.85;
        if (g.connected) {
          this.playHarmonicChord([523.25, 659.25, 783.99]);
          this.showFeedback('India & Vietnam are united beneath ESTELLE.', 4.4);
        } else {
          this.playAstronomicalTick(300);
          this.showFeedback('Tap the golden Vietnam point to begin the 360° celestial revolution.', 4.4);
        }
      }
    }

    setOrreryRing(idx) {
      const o = this.libraryState && this.libraryState.orrery;
      if (!o) return;
      o.activeRing = Math.max(0, Math.min(2, Number(idx) || 0));
      this.playAstronomicalTick(320 + o.activeRing * 90);
      this.updateLibraryFocusBar();
    }

    rotateGlobeDelta(dx, dy) {
      const g = this.libraryState.globe;
      if (g.spinAnim && g.spinAnim.active) return;
      const dYaw = dx * 0.011;
      const dTilt = dy * 0.007;
      g.yaw += dYaw;
      g.tilt = Math.max(-0.55, Math.min(0.55, g.tilt + dTilt));
      g.velYaw = Math.max(-3.2, Math.min(3.2, dYaw * 18));
      g.velTilt = Math.max(-1.6, Math.min(1.6, dTilt * 14));
      g.starPulse = Math.min(1.0, g.starPulse + Math.hypot(dx, dy) * 0.012);
      g.spunTotal += Math.hypot(dx, dy) * 0.01;
      if (Math.abs(g.yaw - g.lastTickPhase) >= 0.42) {
        g.lastTickPhase = g.yaw;
        this.playAstronomicalTick(420 + (Math.abs(g.yaw) % 1.0) * 140);
      }
    }

    crankOrreryDelta(dx, _dy) {
      const o = this.libraryState.orrery;
      const step = dx * 0.012;
      if (o.alignedComplete) {
        o.phase += step * 0.35;
        return;
      }
      const idx = o.activeRing;
      o.ringAngles[idx] += step;
      o.phase += step;
      o.angularVel = Math.max(-3.6, Math.min(3.6, step * 24));
      o.drivenTotal += Math.abs(step);
      if (Math.abs(o.phase - o.lastTickPhase) >= 0.34) {
        o.lastTickPhase = o.phase;
        this.playAstronomicalTick(260 + idx * 75 + (Math.abs(o.phase) % 1.0) * 60);
      }
      const norm = Math.atan2(Math.sin(o.ringAngles[idx]), Math.cos(o.ringAngles[idx]));
      if (Math.abs(norm) < 0.24) {
        o.ringAngles[idx] = Math.round(o.ringAngles[idx] / (Math.PI * 2)) * (Math.PI * 2);
        if (!o.alignedMask[idx]) {
          o.alignedMask[idx] = true;
          this.playHarmonicChord([440 + idx * 80, 659.25 + idx * 70]);
          const alignedCount = o.alignedMask.filter(Boolean).length;
          if (alignedCount < 3) {
            this.showFeedback(`Ring ${idx + 1} locked onto the golden alignment sight (${alignedCount}/3)!`, 3.4);
            const nextUnaligned = o.alignedMask.findIndex(v => !v);
            if (nextUnaligned >= 0) o.activeRing = nextUnaligned;
          } else {
            o.alignedComplete = true;
            o.unlocked = true;
            if (o.constellationGroup) o.constellationGroup.visible = true;
            this.playHarmonicChord([523.25, 659.25, 783.99, 1046.5]);
            this.showFeedback('The Celestial Alignment complete — all three rings shine as one!', 5.2);
          }
          this.updateLibraryFocusBar();
        }
      }
    }

    triggerChandelierCrystal(idx) {
      const ch = this.libraryState.chandelier;
      const c = ch.crystals[idx];
      if (!c) return;
      this.startInteractAnim('hand_seal', 0.55);
      c.flash = 1.0;
      c.velX += ((idx % 2 === 0 ? 1 : -1) * 0.42);
      c.velZ += 0.34;
      this.playCrystalBellNote(c.note);

      if (!ch.activated[idx]) {
        ch.activated[idx] = true;
      }
      const lit = ch.activated.filter(Boolean).length;
      if (lit >= 7 && !ch.melodyDone) {
        ch.melodyDone = true;
        ch.melodyPlaying = true;
        ch.melodyStep = 0;
        ch.melodyTimer = 0.48;
        this.showFeedback('All 7 crystals awakened — listen to the Chandelier’s melody.', 5.0);
      } else {
        this.showFeedback(`${c.label} (${lit}/7 crystals resonating)`, 2.8);
      }
      this.updateLibraryFocusBar();
    }

    startSecretFloorSequence() {
      const fp = this.libraryState.floorPuzzle;
      if (fp.completed) {
        if (!fp.finaleActive) {
          fp.finaleActive = true; fp.finaleTimer = 0; fp.fwBurstIdx = 0; fp.msgShown = false; fp.msgDone = false;
          this.libraryState.focusMode = 'floor_finale';
        }
        this.playHarmonicChord([329.63, 440.0, 523.25, 659.25]);
        this.updateLibraryFocusBar();
        return;
      }
      fp.phase = 'showing';
      fp.showIdx = 0;
      fp.showTimer = 0.25;
      fp.step = 0;
      for (const ft of fp.tiles) ft.flash = 0;
      this.updateLibraryFocusBar();
    }

    pressSecretFloorTile(idx) {
      const fp = this.libraryState.floorPuzzle;
      const tile = fp.tiles[idx];
      if (!tile) return;
      tile.flash = 1.0;
      this.playCrystalBellNote(tile.note);

      if (fp.completed || fp.phase !== 'input') return;
      const seq = fp.sequences[fp.round];
      if (seq[fp.step] === idx) {
        tile.lockedLit = true; // Keep each activated seal permanently illuminated cleanly along its entire symbol!
        fp.step += 1;
        if (fp.step >= seq.length) {
          if (fp.round < fp.sequences.length - 1) {
            fp.round += 1;
            fp.step = 0;
            this.playHarmonicChord([440.0, 554.37, 659.25]);
            this.showFeedback(`Floor sequence ${fp.round} illuminated — watch pattern ${fp.round + 1}/3.`, 3.4);
            this.startSecretFloorSequence();
          } else {
            fp.completed = true;
            fp.phase = 'solved';
            fp.finaleActive = true;
            fp.finaleTimer = 0;
            fp.fwBurstIdx = 0;
            fp.msgShown = false;
            fp.msgLinesRevealed = 0;
            fp.msgDone = false;
            for (const ft of fp.tiles) { ft.lockedLit = true; ft.flash = 1.0; }
            this.libraryState.focusMode = 'floor_finale';
            this.playHarmonicChord([329.63, 440.0, 523.25, 659.25, 783.99]);
            this.showFeedback('All Six Floor Seals Illuminated!', 4.2);
          }
        }
      } else {
        fp.step = 0;
        this.playStoneTurnSound(165);
        this.showFeedback('Misaligned step — watch the illuminated sequence again.', 3.0);
        this.startSecretFloorSequence();
      }
      this.updateLibraryFocusBar();
    }

    spawnFireworkBurst(cx, cy, cz, colHex) {
      const fw = this.libraryState.floorPuzzle.fireworks;
      if (!fw) return;
      fw.points.visible = true;
      const c = new THREE.Color(colHex);
      const warmWhite = new THREE.Color(0xfffbeb);
      const sparksPerBurst = this.isLowPerf ? 56 : 96;
      for (let k = 0; k < sparksPerBurst; k++) {
        const idx = fw.cursor % fw.count;
        fw.cursor += 1;
        fw.pos[idx * 3] = cx;
        fw.pos[idx * 3 + 1] = cy;
        fw.pos[idx * 3 + 2] = cz;
        const isCore = k % 3 === 0;
        const j = 0.88 + (k % 5) * 0.04;
        const mixC = isCore ? warmWhite : c;
        fw.col[idx * 3] = Math.min(1, mixC.r * j);
        fw.col[idx * 3 + 1] = Math.min(1, mixC.g * j);
        fw.col[idx * 3 + 2] = Math.min(1, mixC.b * j);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = isCore ? (1.4 + Math.random() * 1.4) : (2.9 + Math.random() * 2.2);
        const v = fw.vel[idx];
        v.vx = Math.sin(phi) * Math.cos(theta) * spd;
        v.vy = Math.cos(phi) * spd * 0.88 + 0.72;
        v.vz = Math.sin(phi) * Math.sin(theta) * spd * 0.65;
        v.life = isCore ? (1.4 + Math.random() * 0.5) : (2.1 + Math.random() * 0.75);
        v.maxLife = v.life;
      }
      fw.geo.attributes.position.needsUpdate = true;
      fw.geo.attributes.color.needsUpdate = true;
    }

    closeFloorFinaleMessage() {
      const ov = document.getElementById('floorFinaleMsgOverlay');
      if (ov) ov.hidden = true;
      const bl = document.getElementById('floorLightBloom');
      if (bl) { bl.hidden = true; bl.style.opacity = '0'; }
      if (this.libraryState) {
        this.libraryState.floorPuzzle.finaleActive = false;
        this.libraryState.focusMode = null;
      }
      this.updateLibraryFocusBar();
    }

    setLibraryWindowVista(targetIdx = 0, winIdx = 0) {
      const ws = this.libraryState && this.libraryState.windows;
      if (!ws) return;
      const nextIdx = ((Number(targetIdx) % 4) + 4) % 4;
      ws.prevIdx = ws.sceneIdx;
      ws.sceneIdx = nextIdx;
      ws.seenMask[ws.sceneIdx] = true;
      ws.blend = (ws.prevIdx === ws.sceneIdx) ? 1.0 : 0.0;
      this.libraryState.focusWindowIdx = winIdx;
      if (ws.shaderMat) {
        ws.shaderMat.uniforms.uPrevScene.value = ws.prevIdx;
        ws.shaderMat.uniforms.uCurrScene.value = ws.sceneIdx;
        ws.shaderMat.uniforms.uBlend.value = ws.blend;
      }
      const vistaInfo = [
        { name: 'Morning Sunrise', chord: [293.66, 369.99, 440.00] },
        { name: 'Evening Sunset', chord: [329.63, 415.30, 523.25] },
        { name: 'Northern Lights', chord: [392.00, 493.88, 659.25] },
        { name: 'Night Moon & Stars', chord: [261.63, 392.00, 523.25] }
      ];
      const info = vistaInfo[ws.sceneIdx];
      this.startInteractAnim('inspect', 0.65);
      this.playHarmonicChord(info.chord);
      if (ws.seenMask.every(Boolean) && !ws.unlocked) {
        ws.unlocked = true;
        this.showFeedback(`Window Vista · ${info.name} — every sky across the sanctuary seen.`, 4.2);
      } else {
        this.showFeedback(`Window Vista · ${info.name}`, 3.2);
      }
      this.updateLibraryFocusBar();
    }

    cycleLibraryWindowVista(winIdx = 0) {
      const ws = this.libraryState && this.libraryState.windows;
      const nextIdx = ws ? (ws.sceneIdx + 1) % 4 : 0;
      this.setLibraryWindowVista(nextIdx, winIdx);
    }

    openMirrorReflection() {
      const m = this.libraryState.mirror;
      m.unlocked = true;
      m.modalShown = true;
      this.moveSpeedCurrent = 0;
      this.startInteractAnim('inspect', 0.65);
      this.playCrystalBellNote(659.25);
      const ov = document.getElementById('mirrorReflectionOverlay');
      if (ov) ov.hidden = false;
    }

    closeMirrorReflection() {
      const ov = document.getElementById('mirrorReflectionOverlay');
      if (ov) ov.hidden = true;
    }

    // --- Location 4: The Living Ocean Symphony (6 Exact Sequential Interactions + Fish Heart Finale) ---
    triggerCoralStage1Living() {
      const cs = this.coralState;
      if (cs.stage !== 0) {
        if (cs.stage > 0) this.showFeedback('The Living Coral is already in bloom — follow the Gentle Guardian.', 3.2);
        return;
      }
      cs.stage = 1;
      cs.coralsActivated[0] = true;
      cs.heroCoral.activated = true;
      cs.heroCoral.bloomT = 0.001;
      for (const rf of cs.reefFish) {
        if (rf.role === 'coral_emerge') { rf.mesh.visible = true; rf.emergT = 0.001; }
      }
      // Stage 2 Sea Turtle begins approaching from western reef!
      cs.turtle.phase = 'approaching';
      cs.turtle.animT = 0;
      this.startInteractAnim('inspect', 0.85);
      this.playHarmonicChord([329.63, 392.00, 493.88, 587.33]);
      this.showFeedback('1/6 · The Living Coral blooms — tropical fish emerge and a Sea Turtle swims in from the west reef.', 5.0);
      this.updateExplorerHUD();
    }

    triggerCoralStage2Turtle() {
      const cs = this.coralState;
      if (cs.stage < 1) { this.showFeedback('Awaken Step 1 (The Living Coral) on the north-west terrace first.', 3.4); return; }
      if (cs.stage !== 1) return;
      cs.stage = 2;
      cs.coralsActivated[1] = true;
      cs.turtle.guided = true;
      cs.turtle.phase = 'guiding';
      cs.turtle.animT = 0;
      this.startInteractAnim('hand_seal', 0.75);
      this.playHarmonicChord([293.66, 392.00, 440.00, 587.33]);
      this.showFeedback('2/6 · The Sea Turtle banks gracefully — follow it east toward the Giant Oyster Shell.', 5.0);
      this.updateExplorerHUD();
    }

    triggerCoralStage3Oyster() {
      const cs = this.coralState;
      if (cs.stage < 2) { this.showFeedback('Greet the Sea Turtle (Step 2) before opening the Pearl of Wishes.', 3.4); return; }
      if (cs.stage !== 2) return;
      cs.stage = 3;
      cs.coralsActivated[2] = true;
      cs.oyster.opened = true;
      cs.oyster.openT = 0.001;
      this.startInteractAnim('inspect', 0.80);
      this.playCrystalBellNote(783.99);
      this.playHarmonicChord([440.00, 523.25, 659.25]);
      this.showFeedback('3/6 · The Pearl of Wishes opens softly — seek the Tropical Fish School in the south-west lagoon.', 5.0);
      this.updateExplorerHUD();
    }

    triggerCoralStage4Fish() {
      const cs = this.coralState;
      if (cs.stage < 3) { this.showFeedback('Visit the Pearl of Wishes Oyster (Step 3) first.', 3.4); return; }
      if (cs.stage !== 3) return;
      cs.stage = 4;
      cs.coralsActivated[3] = true;
      cs.schoolAnchor.started = true;
      cs.schoolAnchor.timer = 0;
      this.startInteractAnim('hand_seal', 0.75);
      this.playHarmonicChord([392.00, 493.88, 587.33, 739.99]);
      this.showFeedback('4/6 · The Tropical Fish School glides across the reef as companions join them — touch the Jellyfish east.', 5.2);
      this.updateExplorerHUD();
    }

    triggerCoralStage5Jellyfish(idx = 0) {
      const cs = this.coralState;
      if (cs.stage < 4) { this.showFeedback('Gather the Tropical Fish School (Step 4) before waking the Jellyfish.', 3.4); return; }
      if (cs.stage !== 4) return;
      cs.stage = 5;
      cs.coralsActivated[4] = true;
      cs.jellyfishTriggered = true;
      cs.jellyfishSyncT = 0;
      const firstJ = cs.jellyfishNodes[idx];
      if (firstJ) firstJ.syncDelay = 0; // Touched jellyfish rises first, others join progressively
      this.startInteractAnim('hand_seal', 0.75);
      this.playCrystalBellNote(880.0);
      this.playHarmonicChord([493.88, 587.33, 739.99, 987.77]);
      this.showFeedback('5/6 · Bioluminescent Jellyfish rise in harmony — step toward the reef center for The Ocean’s Embrace.', 5.4);
      this.updateExplorerHUD();
    }

    triggerCoralStage6Embrace() {
      const cs = this.coralState;
      if (cs.stage < 5) { this.showFeedback('Complete the earlier Coral Reef wonders first.', 3.4); return; }
      if (cs.finaleActive) return;
      cs.stage = 6;
      cs.finaleActive = true;
      cs.finaleTimer = 0;
      cs.finaleCameraActive = true;
      cs.bannerShown = false;
      cs.passageOpened = true;
      this.progress.coral = true;
      if (cs.passageCollider) cs.passageCollider.active = false;
      for (const rf of cs.reefFish) {
        rf.mesh.visible = true;
        rf.joined = true;
        rf.emergT = 1.0;
      }
      for (const mr of cs.mantaRays) { mr.group.visible = true; mr.fadeIn = 0; }
      this.playHarmonicChord([261.63, 329.63, 392.00, 523.25, 659.25, 783.99]);
      this.showFeedback('6/6 · Manta rays and every reef fish gather together into The Ocean’s Embrace.', 5.0);
      this.updateExplorerHUD();
    }

    closeCoralEmbraceBanner() {
      const ov = document.getElementById('coralEmbraceBanner');
      if (ov) ov.hidden = true;
      if (this.coralState) this.coralState.finaleCameraActive = false;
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

    // --- Central Hub: Six Interactive Pillars (0/6..6/6) -> Glowing Mechanism & Note Reveal ---
    activateHubPillar(idx) {
      if (!this.hubState || idx < 0 || idx > 5 || this.hubState.activated[idx]) return;
      this.hubState.activated[idx] = true;
      this.startInteractAnim('hand_seal', 0.85);

      const tones = [293.66, 329.63, 392.00, 440.00, 493.88, 587.33];
      const f = tones[idx] || 392.0;
      this.playHarmonicChord([f, f * 1.25, f * 1.5]);

      const po = this.hubState.pillarOrbs[idx];
      if (po) {
        po.mat.emissive.setHex(0xfbbf24);
        po.mat.emissiveIntensity = 1.15;
      }
      const sm = this.hubState.streamMats[idx];
      if (sm) {
        sm.color.setHex(0xe6b655);
        sm.emissive.setHex(0xd97706);
        sm.emissiveIntensity = 0.88;
      }

      const lit = this.hubState.activated.filter(Boolean).length;
      if (lit >= 6) {
        this.hubState.seqActive = true;
        this.hubState.seqT = 0;
        if (this.hubState.orbitSymbolsGroup) this.hubState.orbitSymbolsGroup.visible = true;
        if (this.hubState.floatingNoteMesh) {
          this.hubState.floatingNoteMesh.visible = true;
          this.hubState.floatingNoteMesh.position.y = -0.2;
        }
        this.playHarmonicChord([261.63, 329.63, 392.00, 523.25, 659.25]);
        this.showFeedback('Golden Pillars Awakened (6/6) — The Central Mechanism stirs to life!', 5.0);
      } else {
        this.showFeedback(`Golden Pillar ${idx + 1} awakened (${lit}/6) — ${6 - lit} remaining.`);
      }
      this.updateExplorerHUD();
    }

    openHubPersonalNote() {
      const ov = document.getElementById('hubPersonalNoteOverlay');
      if (ov) ov.hidden = false;
      this.hubState.noteRevealed = true;
      this.hubState.seqActive = false;
      this.playHarmonicChord([329.63, 440.00, 523.25]);
    }

    closeHubPersonalNote() {
      const ov = document.getElementById('hubPersonalNoteOverlay');
      if (ov) ov.hidden = true;
    }

    renderJournal() {
      const list = document.getElementById('journalList'); if (!list) return;
      const qDone = this.guardianState.qualitiesFound.filter(Boolean).length;
      const lDone = this.libraryState.tomesRead.filter(Boolean).length;
      const cDone = this.coralState.stage || 0;
      const mDone = this.puzzles && this.puzzles.mainSolved, sDone = this.puzzles && this.puzzles.smallSolved;
      const items = [
        { done: this.progress.gate, txt: '1. The Living Gate — Open 3 hydraulic valves & wind both bronze capstans.' },
        { done: this.progress.guardian, txt: `2. The Awakening Guardian — Awaken 6 spatial shrines (${qDone}/6).` },
        { done: this.progress.library, txt: `3. The Memory Explorer — Open 6 3D books across both levels (${lDone}/6).` },
        { done: this.progress.coral, txt: `4. Living Ocean Symphony — Complete 6 Coral Reef stages (${cDone}/6).` },
        { done: this.progress.treasure, txt: `5. Personal Treasure — Letter (${mDone ? 'Opened' : '3 Seal Pillars'}) · Photo (${sDone ? 'Restored' : '2 Prisms'}).` },
        { done: this.progress.bell, txt: '6. Bell of a Thousand Stars — Free chains, turn windlass & wake ESTELLE.' }
      ];
      list.innerHTML = items.map(it => `<li class="journal-item${it.done ? ' done' : ''}">${it.done ? '✓ ' : '○ '}${it.txt}</li>`).join('');
    }

    updateExplorerHUD() {
      const doneCount = Object.values(this.progress).filter(Boolean).length;
      const countEl = document.getElementById('sealCountText'); if (countEl) countEl.textContent = `${doneCount} / 6`;
      document.querySelectorAll('#cityMilestoneDots .seal-dot').forEach((d) => d.classList.toggle('awakened', !!this.progress[d.getAttribute('data-task')]));

      // Keep Central Hub 6-pillar orbs strictly tied to individual pillar activations (0/6..6/6)
      if (this.hubState && this.hubState.pillarOrbs) {
        this.hubState.pillarOrbs.forEach((po, idx) => {
          const lit = !!this.hubState.activated[idx];
          po.mat.emissive.setHex(lit ? 0xfbbf24 : 0x0c4a6e);
          po.mat.emissiveIntensity = lit ? 1.15 : 0.18;
        });
        if (this.hubState.orbitSymbolsGroup) {
          this.hubState.orbitSymbolsGroup.visible = this.hubState.activated.every(Boolean);
        }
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
      if (this.gateState.masterWheelMesh) {
        if (this.gateState.opening) {
          this.gateState.masterWheelAngle += delta * Math.max(0, 1.0 - this.gateState.openT) * 5.2;
        }
        this.gateState.masterWheelMesh.rotation.z = this.gateState.masterWheelAngle;
      }
      if (this.gateState.opening && this.gateState.openT < 1.0) {
        this.gateState.openT = Math.min(1.0, this.gateState.openT + delta * 0.42);
        const s = this.gateState.openT * this.gateState.openT * (3 - 2 * this.gateState.openT);
        if (this.gateState.lockBars[0]) this.gateState.lockBars[0].position.z = -14.2 - s * 4.6;
        if (this.gateState.lockBars[1]) this.gateState.lockBars[1].position.z = -11.0 + s * 4.6;
        if (this.gateState.openT > 0.15) {
          const ds = (this.gateState.openT - 0.15) / 0.85;
          this.gateState.doorLeft.position.z = -14.95 - ds * 4.6;
          this.gateState.doorRight.position.z = -10.25 + ds * 4.6;
        }
        if (this.gateState.masterWheelGroup && this.gateState.openT > 0.75) {
          const wt = (this.gateState.openT - 0.75) / 0.25;
          this.gateState.masterWheelGroup.position.y = -1.20 - wt * 1.65;
          if (wt >= 0.99 && this.gateState.masterWheelCollider) this.gateState.masterWheelCollider.active = false;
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

      // Gate Royal Welcome Sequence (Open -> White-Gold Light -> Fireworks -> 2 Mermaid Bodyguards -> Welcome -> Symmetrical Plinths -> Permanent Statues)
      const gateS = this.gateState;
      if (gateS.cinematicTimer > 0) gateS.cinematicTimer = Math.max(0, gateS.cinematicTimer - delta);

      if (gateS.fireworks && gateS.fireworks.pts.visible) {
        const fw = gateS.fireworks;
        let aliveCount = 0;
        for (let i = 0; i < fw.vel.length; i++) {
          const v = fw.vel[i];
          if (v.life > 0) {
            v.life -= delta;
            v.vy -= delta * 2.35;
            v.vx *= (1 - delta * 0.72);
            v.vz *= (1 - delta * 0.72);
            fw.pos[i * 3]     += v.vx * delta;
            fw.pos[i * 3 + 1] += v.vy * delta;
            fw.pos[i * 3 + 2] += v.vz * delta;
            const lf = Math.max(0, v.life / v.maxLife);
            fw.col[i * 3]     = Math.min(1, fw.col[i * 3] * (0.985 + lf * 0.015));
            fw.col[i * 3 + 1] *= (0.982 + lf * 0.016);
            fw.col[i * 3 + 2] *= (0.976 + lf * 0.020);
            if (v.life > 0) aliveCount++;
            else fw.pos[i * 3 + 1] = -30;
          }
        }
        fw.geo.attributes.position.needsUpdate = true;
        fw.geo.attributes.color.needsUpdate = true;
        if (aliveCount === 0 && !gateS.seqActive) fw.pts.visible = false;
      }

      if (gateS.seqActive) {
        gateS.seqT += delta;
        const t = gateS.seqT;
        const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

        // Step 2: Bright White-Golden Light Surge (1.1s .. 4.1s)
        if (gateS.portalLightGroup && gateS.portalGlowMat) {
          if (t >= 1.05 && t <= 12.6) {
            gateS.portalLightGroup.visible = true;
            const rampIn = sm(1.05, 2.25, t);
            const settleDown = 1.0 - sm(3.5, 6.2, t) * 0.84;
            const tailFade = 1.0 - sm(10.6, 12.6, t);
            gateS.portalGlowMat.opacity = Math.max(0, rampIn * settleDown * tailFade * 0.78);
            const pScale = 0.85 + rampIn * 0.25;
            gateS.portalLightGroup.scale.set(pScale, 1.0, pScale);
          } else {
            gateS.portalLightGroup.visible = false;
            gateS.portalGlowMat.opacity = 0;
          }
        }
        const libFin = this.libraryState && this.libraryState.floorPuzzle && this.libraryState.floorPuzzle.finaleActive;
        if (!libFin) {
          const bloomEl = document.getElementById('floorLightBloom');
          if (bloomEl) {
            let bOp = 0;
            if (t >= 1.1 && t < 2.2) bOp = ((t - 1.1) / 1.1) * 0.56;
            else if (t >= 2.2 && t < 3.6) bOp = (1.0 - (t - 2.2) / 1.4) * 0.56;
            if (bOp > 0.01) { bloomEl.hidden = false; bloomEl.style.opacity = bOp.toFixed(3); }
            else { bloomEl.hidden = true; bloomEl.style.opacity = '0'; }
          }
        }
        if (t >= 1.15 && gateS.stageMsgSent < 2) {
          gateS.stageMsgSent = 2;
          this.playHarmonicChord([440.0, 554.37, 659.25, 880.0]);
          this.showFeedback('A radiant white-golden light shines forth from beyond the Gate...', 4.2);
        }

        // Step 3: Celebratory Gold & Ivory Fireworks (2.1s .. 6.2s)
        const burstSpecs = [
          { time: 2.10, x: 30.2, y: 6.2, z: -15.4, pal: 0 },
          { time: 2.75, x: 30.8, y: 6.8, z: -9.8,  pal: 1 },
          { time: 3.40, x: 31.6, y: 7.5, z: -12.6, pal: 0 },
          { time: 4.10, x: 29.8, y: 6.4, z: -16.2, pal: 2 },
          { time: 4.85, x: 29.8, y: 6.5, z: -9.0,  pal: 1 },
          { time: 5.65, x: 31.2, y: 7.4, z: -12.6, pal: 0 }
        ];
        if (gateS.fireworks) {
          while (gateS.fireworks.nextBurstIdx < burstSpecs.length && t >= burstSpecs[gateS.fireworks.nextBurstIdx].time) {
            const b = burstSpecs[gateS.fireworks.nextBurstIdx++];
            this.spawnGateFireworkBurst(b.x, b.y, b.z, b.pal);
            this.playCrystalBellNote(587.33 + gateS.fireworks.nextBurstIdx * 55);
          }
        }
        if (t >= 2.15 && gateS.stageMsgSent < 3) {
          gateS.stageMsgSent = 3;
          this.showFeedback('Golden & pearl fireworks celebrate your passage, Commander!', 4.4);
        }

        // Steps 4–7: Two Realistic 3D Mermaid Bodyguards -> Welcome -> Symmetrical Plinths -> Guardian Statues
        if (t >= 3.8 && gateS.mermaids.length === 2) {
          const swimT = sm(3.8, 6.2, t);
          const bowT = (t >= 6.2 && t <= 8.2) ? Math.sin(sm(6.2, 8.2, t) * Math.PI) : 0;
          const movePlinthT = sm(8.2, 9.9, t);
          const morphK = sm(9.9, 12.6, t);
          gateS.morphT = morphK;

          if (t >= 6.25 && gateS.stageMsgSent < 4) {
            gateS.stageMsgSent = 4;
            this.playHarmonicChord([392.0, 493.88, 587.33, 783.99]);
            this.showFeedback('Twin Mermaid Bodyguards bow in royal welcome to Commander Estelle!', 4.8);
          }
          if (t >= 9.95 && gateS.stageMsgSent < 5) {
            gateS.stageMsgSent = 5;
            this.playStoneTurnSound(165);
            this.showFeedback('Sealed in carved limestone & bronze — your Gate Guardians watch forever.', 5.4);
          }

          for (let i = 0; i < 2; i++) {
            const mm = gateS.mermaids[i];
            mm.group.visible = true;
            const sd = mm.side; // -1 North, +1 South
            // Position interpolation: Gate Interior (34.4) -> Welcome Stage (29.0) -> Plinths (26.2, -15.8 / -9.4)
            const xSw = THREE.MathUtils.lerp(34.4, 29.0, swimT);
            const zSw = THREE.MathUtils.lerp(-12.6 + sd * 1.15, -12.6 + sd * 1.55, swimT);
            const arcOut = Math.sin(movePlinthT * Math.PI) * 1.15 * sd;
            const posX = THREE.MathUtils.lerp(xSw, mm.homeX, movePlinthT) - Math.sin(movePlinthT * Math.PI) * 0.45;
            const posZ = THREE.MathUtils.lerp(zSw, mm.homeZ, movePlinthT) + arcOut * 0.25;
            const swimBob = Math.sin(elapsed * 2.8 + i * 1.2) * 0.14 * (1.0 - morphK);
            const posY = THREE.MathUtils.lerp(0.75 + swimBob, 0.78, Math.max(movePlinthT * 0.65, morphK));
            mm.group.position.set(posX, posY, posZ);

            // Facing yaw: straight -X during entrance/bow -> symmetrical inward guard stance on plinths
            mm.group.rotation.y = THREE.MathUtils.lerp(-Math.PI * 0.5, mm.targetYaw, movePlinthT);

            // Undulating tail kinematics while swimming -> serene coiled pedestal pose on stone plinth
            const tailEnergy = (1.0 - morphK) * (0.28 + (1.0 - Math.min(1, Math.max(swimT >= 1 ? 0 : 1, (t >= 8.2 && t < 9.9) ? 1 : 0))) * 0.45);
            const tailWave = Math.sin(elapsed * 4.8 + i * 0.9) * tailEnergy;
            mm.parts.tailPivot.rotation.x = THREE.MathUtils.lerp(0.10 + tailWave * 0.45, 0.24, morphK);
            mm.parts.tailMid.rotation.x = THREE.MathUtils.lerp(-0.14 + tailWave * 0.70, 0.42, morphK);
            mm.parts.flukePivot.rotation.x = THREE.MathUtils.lerp(0.18 + tailWave * 0.95, 0.48, morphK);

            // Royal Bow & Inner Hand Over Heart Welcome Gesture -> Heroic Guardian Trident Pose
            mm.parts.torsoPivot.rotation.x = bowT * 0.22;
            mm.parts.headPivot.rotation.x = bowT * 0.14;

            const innerArm = sd < 0 ? mm.parts.armR : mm.parts.armL;
            const outerArm = sd < 0 ? mm.parts.armL : mm.parts.armR;
            const innerSign = sd < 0 ? 1 : -1;
            const outerSign = -innerSign;

            // Inner arm: swims smoothly -> crosses over heart during royal bow -> poised heroically at hip/crest
            innerArm.sh.rotation.x = THREE.MathUtils.lerp(-0.18 * (1 - morphK), -0.62, bowT);
            innerArm.sh.rotation.z = THREE.MathUtils.lerp(innerSign * 0.14, innerSign * -0.28, bowT);
            innerArm.el.rotation.x = THREE.MathUtils.lerp(-0.22, -1.05, bowT);
            if (morphK > 0.02) {
              innerArm.sh.rotation.x = THREE.MathUtils.lerp(innerArm.sh.rotation.x, -0.32, morphK);
              innerArm.sh.rotation.z = THREE.MathUtils.lerp(innerArm.sh.rotation.z, innerSign * -0.14, morphK);
              innerArm.el.rotation.x = THREE.MathUtils.lerp(innerArm.el.rotation.x, -0.82, morphK);
            }

            // Outer arm + Ceremonial Trident: held gracefully back -> salutes diagonally -> planted upright on stone plinth
            const tridentStand = Math.max(movePlinthT * 0.55, morphK);
            outerArm.sh.rotation.x = THREE.MathUtils.lerp(-0.25 + bowT * 0.28, -0.58, tridentStand);
            outerArm.sh.rotation.z = THREE.MathUtils.lerp(outerSign * 0.18, outerSign * 0.22, tridentStand);
            outerArm.el.rotation.x = THREE.MathUtils.lerp(-0.42, -0.78, tridentStand);
            mm.parts.tridentGroup.rotation.x = THREE.MathUtils.lerp(Math.PI * 0.44, Math.PI * 0.76, tridentStand);

            // Material transformation: Living Iridescent Mermaid -> Carved Limestone & Antique Bronze Statue
            this.applyMermaidMorph(mm, morphK);

            const sealFlash = (t >= 9.9 && t <= 12.6) ? Math.sin(sm(9.9, 12.6, t) * Math.PI) : 0;
            mm.parts.sealHaloMat.opacity = sealFlash * 0.58;
            if (gateS.plinths[i]) {
              gateS.plinths[i].auraMat.opacity = sealFlash * 0.72 + (morphK > 0.9 ? 0.16 : 0);
              gateS.plinths[i].ringMat.emissiveIntensity = 0.12 + sealFlash * 1.15 + morphK * 0.28;
            }
          }
        }

        if (t >= 12.6) {
          gateS.seqActive = false;
          gateS.statuesSettled = true;
          gateS.morphT = 1.0;
          gateS.cinematicTimer = 0;
          for (const mm of gateS.mermaids) {
            mm.group.visible = true;
            this.applyMermaidMorph(mm, 1.0);
            mm.parts.sealHaloMat.opacity = 0;
          }
        }
      } else if (gateS.statuesSettled && gateS.plinths.length) {
        const gIdle = 0.28 + Math.sin(elapsed * 1.6) * 0.08;
        for (const pl of gateS.plinths) pl.ringMat.emissiveIntensity = gIdle;
      }

      // Location 2: Progressive Guardian Anatomy, Spellcasting, Descending Stardust Light Man & 6 Connected Glitter Lights
      const gs = this.guardianState;
      const gq = gs.qualitiesFound;
      if (gq[0] && gs.heartCrystal) {
        gs.heartCrystal.scale.setScalar(0.92 + Math.sin(elapsed * 3.8) * 0.08);
      }
      if (!gs.playingSeq) {
        if (gq[1] && gs.rightArmPivot) {
          gs.rightArmPivot.rotation.x += (-0.65 - gs.rightArmPivot.rotation.x) * Math.min(1, delta * 3.0);
          gs.rightArmPivot.rotation.z += (-0.18 - gs.rightArmPivot.rotation.z) * Math.min(1, delta * 3.0);
        }
        if (gq[2] && gs.leftArmPivot) {
          gs.leftArmPivot.rotation.x += (-0.82 - gs.leftArmPivot.rotation.x) * Math.min(1, delta * 3.0);
        }
      }
      if (gq[4]) {
        for (const lp of gs.laurelPetals) lp.rotation.z += (0.45 - lp.rotation.z) * Math.min(1, delta * 3.2);
      }
      if (gs.awakened) {
        if (gs.headPivot) gs.headPivot.rotation.x += (0.14 - gs.headPivot.rotation.x) * Math.min(1, delta * 2.2);
        for (const em of gs.eyes) em.emissiveIntensity += (1.6 - em.emissiveIntensity) * Math.min(1, delta * 1.5);
        if (gs.eyeLight) gs.eyeLight.intensity += (1.9 - gs.eyeLight.intensity) * Math.min(1, delta * 1.5);
        if (gs.haloGroup) gs.haloGroup.rotation.z += delta * 0.45;
        if (gs.holoGroup) {
          gs.holoGroup.rotation.y += delta * 1.1;
          gs.holoGroup.children[0].rotation.x += delta * 1.3;
          gs.holoGroup.children[1].rotation.z -= delta * 1.1;
        }
      }

      if (gs.playingSeq) {
        gs.seqTimer += delta;
        const tSeq = gs.seqTimer;
        const lmp = gs.lightManParts;

        if (tSeq < 2.8) {
          // PHASE 1: Guardian Spellcasting ("magic podra maari" weaving arms left & right) + Light Beam opens above
          gs.seqPhase = 'spellcast';
          const castW = Math.sin(tSeq * 5.2);
          if (gs.rightArmPivot) {
            gs.rightArmPivot.rotation.x = -1.18 + Math.sin(tSeq * 3.8) * 0.35;
            gs.rightArmPivot.rotation.z = -0.35 + castW * 0.38;
          }
          if (gs.leftArmPivot) {
            gs.leftArmPivot.rotation.x = -1.18 - Math.sin(tSeq * 3.8) * 0.35;
            gs.leftArmPivot.rotation.z = 0.35 + castW * 0.38;
          }
          if (gs.beamMat) gs.beamMat.opacity = Math.min(0.16, (tSeq / 2.4) * 0.16);
        } else if (tSeq < 5.2) {
          // PHASE 2: Radiant Beam blazes; Golden Stardust Light Man descends & steps forward to Estelle
          gs.seqPhase = 'light_descend';
          const p = Math.max(0, Math.min(1, (tSeq - 2.8) / 2.4));
          const sm = p * p * (3 - 2 * p);
          if (gs.beamMat) gs.beamMat.opacity = 0.16 + Math.sin(tSeq * 4.0) * 0.03;
          if (gs.lightManGroup) {
            gs.lightManGroup.visible = true;
            gs.lightManGroup.position.set(0, (1.0 - sm) * 5.6, 7.6 + sm * 1.85);
            gs.lightManGroup.rotation.y = 0;
          }
          if (gs.lightManMat) gs.lightManMat.opacity = sm * 0.78;
          if (lmp) {
            lmp.lmPelvis.position.y = 0.95;
            lmp.lmLeftLeg.hip.rotation.x = Math.sin(p * Math.PI * 3) * 0.32;
            lmp.lmLeftLeg.knee.rotation.x = Math.max(0, -Math.cos(p * Math.PI * 3)) * 0.45;
            lmp.lmRightLeg.hip.rotation.x = -Math.sin(p * Math.PI * 3) * 0.32;
            lmp.lmRightLeg.knee.rotation.x = Math.max(0, Math.cos(p * Math.PI * 3)) * 0.45;
            lmp.lmRightArm.sh.rotation.x = -0.15; lmp.lmLeftArm.sh.rotation.x = -0.15;
          }
          if (gs.rightArmPivot) gs.rightArmPivot.rotation.x += (-0.65 - gs.rightArmPivot.rotation.x) * Math.min(1, delta * 2.5);
          if (gs.leftArmPivot) gs.leftArmPivot.rotation.x += (-0.82 - gs.leftArmPivot.rotation.x) * Math.min(1, delta * 2.5);
        } else if (tSeq < 8.5) {
          // PHASE 3: Golden Stardust Man kneels on one knee ("mutti pottu") and holds Estelle's hand!
          gs.seqPhase = 'kneel_hold';
          const p = Math.max(0, Math.min(1, (tSeq - 5.2) / 1.5));
          const kEase = p * p * (3 - 2 * p);
          if (gs.beamMat) gs.beamMat.opacity = Math.max(0.08, 0.16 - kEase * 0.06);
          if (gs.lightManGroup) {
            gs.lightManGroup.visible = true;
            gs.lightManGroup.position.set(0, 0, 9.45);
          }
          if (lmp) {
            lmp.lmPelvis.position.y = THREE.MathUtils.lerp(0.95, 0.56, kEase);
            lmp.lmSpine.rotation.x = THREE.MathUtils.lerp(0, 0.14, kEase);
            // Right leg kneels down gently; Left knee bends upright cleanly!
            lmp.lmRightLeg.hip.rotation.x = THREE.MathUtils.lerp(0, 0.35, kEase);
            lmp.lmRightLeg.knee.rotation.x = THREE.MathUtils.lerp(0, 1.38, kEase);
            lmp.lmLeftLeg.hip.rotation.x = THREE.MathUtils.lerp(0, -1.15, kEase);
            lmp.lmLeftLeg.knee.rotation.x = THREE.MathUtils.lerp(0, 1.25, kEase);
            // Arms reach up gently to hold Estelle's right hand!
            lmp.lmRightArm.sh.rotation.x = THREE.MathUtils.lerp(-0.15, -1.25, kEase);
            lmp.lmRightArm.el.rotation.x = THREE.MathUtils.lerp(0, -0.35, kEase);
            lmp.lmLeftArm.sh.rotation.x = THREE.MathUtils.lerp(-0.15, -1.05, kEase);
            lmp.lmLeftArm.el.rotation.x = THREE.MathUtils.lerp(0, -0.45, kEase);
          }
          // Estelle extends her right hand forward so their hands gently clasp!
          if (this.playerParts) {
            this.playerParts.rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(0, -0.82, kEase);
            this.playerParts.rightArm.elbow.rotation.x = THREE.MathUtils.lerp(-0.18, -0.35, kEase);
          }
          if (gs.handSparkMesh) {
            gs.handSparkMesh.position.set(0.06, 1.02, 10.05);
            gs.handSparkMesh.material.opacity = kEase * (0.72 + Math.sin(tSeq * 6.5) * 0.18);
            const scH = 0.52 + kEase * 0.25;
            gs.handSparkMesh.scale.set(scH, scH, 1);
          }
        } else if (tSeq < 10.6) {
          // PHASE 4: Light Man vanishes into golden sparkles -> 6 Floating Golden Lights rise in arc!
          gs.seqPhase = 'dissolve_6lights';
          const p = Math.max(0, Math.min(1, (tSeq - 8.5) / 2.1));
          const sm = p * p * (3 - 2 * p);
          if (gs.lightManMat) gs.lightManMat.opacity = Math.max(0, (1.0 - p * 1.35) * 0.96);
          if (gs.lightManSparkleMat) gs.lightManSparkleMat.opacity = Math.sin(p * Math.PI) * 1.1;
          if (gs.lightManGroup) {
            gs.lightManGroup.position.y = sm * 1.15;
            if (p > 0.85) gs.lightManGroup.visible = false;
          }
          if (gs.handSparkMesh) gs.handSparkMesh.material.opacity = Math.max(0, (1.0 - p * 2.0) * 0.8);
          if (gs.beamMat) gs.beamMat.opacity = Math.max(0, (1.0 - p) * 0.22);
          if (this.playerParts) {
            this.playerParts.rightArm.shoulder.rotation.x = THREE.MathUtils.lerp(-0.82, 0, sm);
          }
          for (let i = 0; i < gs.glitterNodes.length; i++) {
            const gn = gs.glitterNodes[i];
            gn.node.visible = true;
            gn.node.position.lerpVectors(new THREE.Vector3(0, 1.05, 9.6), gn.target, sm);
            gn.oMat.opacity = Math.min(1.0, sm * 1.25);
            gn.sprMat.opacity = Math.min(0.95, sm * 1.2);
          }
        } else if (tSeq < 12.9) {
          // PHASE 5: Connect all 6 floating lights sequentially with luminous golden beams!
          gs.seqPhase = 'connect_6lights';
          const p = Math.max(0, Math.min(1, (tSeq - 10.6) / 2.3));
          if (gs.lightManGroup) gs.lightManGroup.visible = false;
          if (gs.beamGroup) gs.beamGroup.visible = false;
          for (let i = 0; i < gs.glitterNodes.length; i++) {
            const gn = gs.glitterNodes[i];
            gn.node.visible = true;
            gn.node.position.set(gn.target.x, gn.target.y + Math.sin(elapsed * 2.2 + i) * 0.12, gn.target.z);
            gn.oMat.opacity = 1.0; gn.sprMat.opacity = 0.92;
          }
          if (gs.glitterLineSegments && gs.glitterLineMat) {
            gs.glitterLineSegments.visible = true;
            gs.glitterLineMat.opacity = Math.min(0.9, p * 1.4);
            const activeVerts = Math.min(gs.glitterLineCount, Math.floor(p * 9.5) * 2);
            gs.glitterLineSegments.geometry.setDrawRange(0, activeVerts);
          }
        } else {
          // PHASE 6: Ritual Complete -> Reveal affectionate 4-line Guardian message & unlock re-reading!
          gs.seqPhase = 'done';
          gs.playingSeq = false;
          for (let i = 0; i < gs.glitterNodes.length; i++) {
            const gn = gs.glitterNodes[i];
            gn.node.visible = true; gn.oMat.opacity = 1.0; gn.sprMat.opacity = 0.92;
          }
          if (gs.glitterLineSegments && gs.glitterLineMat) {
            gs.glitterLineSegments.visible = true;
            gs.glitterLineSegments.geometry.setDrawRange(0, gs.glitterLineCount);
            gs.glitterLineMat.opacity = 0.88;
          }
          if (!gs.blessingUnlocked) {
            this.openGuardianBlessing();
          }
        }
      } else if (gs.blessingUnlocked && gs.glitterNodes.length) {
        for (let i = 0; i < gs.glitterNodes.length; i++) {
          const gn = gs.glitterNodes[i];
          if (gn.node.visible) {
            gn.node.position.y = gn.target.y + Math.sin(elapsed * 2.0 + i) * 0.12;
          }
        }
      }

      // Location 3: Physical 3D Hinged Tomes Opening + Page Fanning + Floating Luminous Crystal Animation
      for (const tn of this.libraryState.tomeNodes) {
        const tgt = tn.isOpen ? 1.0 : 0.0;
        tn.openT += (tgt - tn.openT) * Math.min(1, delta * 4.5);
        tn.book.frontPivot.rotation.z = tn.openT * 2.15;
        tn.book.leafPivot.rotation.z = tn.openT * (1.05 + Math.sin(elapsed * 2.6 + tn.id) * 0.14);
        tn.book.grp.position.y = tn.baseY + tn.openT * 0.24;
        if (tn.crystalActive && tn.crystalGrp) {
          tn.crystalGrp.visible = true;
          tn.crystalT = Math.min(1.0, (tn.crystalT || 0) + delta * 1.4);
          const easeC = tn.crystalT * tn.crystalT * (3 - 2 * tn.crystalT);
          tn.crystalGrp.position.y = tn.crystalBaseY + easeC * 0.65 + Math.sin(elapsed * 2.6 + tn.id) * 0.09;
          if (tn.crystalMesh) tn.crystalMesh.rotation.y += delta * 1.35;
          if (tn.crystalHalo) tn.crystalHalo.rotation.z -= delta * 1.1;
        }
      }

      // Grand Library 6 Interactive Wonders Animation & Physics
      const ls = this.libraryState;
      if (ls && ls.globe && ls.globe.pivot) {
        const g = ls.globe;
        if (g.spinAnim && g.spinAnim.active) {
          g.spinAnim.t = Math.min(1.0, g.spinAnim.t + delta / g.spinAnim.dur);
          const u = g.spinAnim.t;
          const ease = u * u * u * (u * (u * 6 - 15) + 10);
          g.yaw = THREE.MathUtils.lerp(g.spinAnim.startYaw, g.spinAnim.targetYaw, ease);
          g.tilt = THREE.MathUtils.lerp(g.spinAnim.startTilt, g.origTilt ?? 0.12, ease);
          g.velYaw = 0;
          g.velTilt = 0;
          if (g.estelleCrest) g.estelleCrest.visible = false;
          if (u >= 1.0) {
            g.spinAnim.active = false;
            g.yaw = g.origYaw ?? -2.42;
            g.tilt = g.origTilt ?? 0.12;
            this.completeGlobeConnection();
          }
        } else {
          const draggingGlobe = ls.dragProp && ls.dragProp.type === 'globe';
          if (!draggingGlobe) {
            g.velYaw *= Math.exp(-delta * 6.0);
            g.velTilt *= Math.exp(-delta * 6.5);
            if (Math.abs(g.velYaw) < 0.004) g.velYaw = 0;
            if (Math.abs(g.velTilt) < 0.004) g.velTilt = 0;
            g.yaw += g.velYaw * delta;
            g.tilt = Math.max(-0.55, Math.min(0.55, g.tilt + g.velTilt * delta));
          }
        }
        g.pivot.rotation.y = g.yaw;
        g.meridian.rotation.x = g.tilt;
        g.starPulse = Math.max(0, g.starPulse - delta * 0.75);
        if (g.sphereMat) g.sphereMat.emissiveIntensity = 0.42 + g.starPulse * 0.65 + (g.connected ? 0.14 : 0);

        // Pulse Vietnam & India beacons + geodesic guide / progressive connection arc
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4);
        if (g.vnMat) {
          g.vnMat.emissiveIntensity = g.vnSelected ? 1.55 : (0.85 + pulse * 0.45);
        }
        if (g.inMat) {
          g.inMat.emissiveIntensity = g.connected ? 1.6 : (g.vnSelected ? (0.95 + pulse * 0.6) : 0.62);
        }
        if (g.guideDots && g.guideDots.length) {
          const showGuide = g.vnSelected && !g.connected;
          for (let i = 0; i < g.guideDots.length; i++) {
            g.guideDots[i].visible = showGuide;
          }
        }
        if (g.arcDots && g.arcDots.length) {
          const litN = g.connected ? g.arcDots.length : Math.floor(g.connectProg * g.arcDots.length);
          for (let i = 0; i < g.arcDots.length; i++) {
            g.arcDots[i].visible = (g.vnSelected || g.connected) && i < litN;
          }
        }
        if (g.estelleCrest) {
          g.estelleCrest.visible = Boolean(g.connected);
          if (g.connected) {
            g.estelleCrest.position.y = 2.52 + Math.sin(elapsed * 1.9) * 0.04;
            if (g.estelleMat) g.estelleMat.opacity += (1.0 - g.estelleMat.opacity) * Math.min(1, delta * 3.5);
          } else if (g.estelleMat) {
            g.estelleMat.opacity = 0.0;
          }
        }
      }

      if (ls && ls.orrery && ls.orrery.planets.length) {
        const o = ls.orrery;
        o.angularVel *= Math.exp(-delta * 6.5);
        if (Math.abs(o.angularVel) < 0.004) o.angularVel = 0;
        if (o.crankGroup) o.crankGroup.rotation.x = o.phase * 4.0;
        if (o.driveGear) o.driveGear.rotation.z = -o.phase * 1.6;
        if (o.bevelGear) o.bevelGear.rotation.x = o.phase * 4.0;
        for (let i = 0; i < o.planets.length; i++) {
          const pl = o.planets[i];
          const targetA = o.ringAngles[i];
          pl.armPivot.rotation.y += (targetA - pl.armPivot.rotation.y) * Math.min(1, delta * 14.0);
          if (pl.rMat) {
            const aligned = Boolean(o.alignedMask[i]);
            const active = !o.alignedComplete && i === o.activeRing;
            pl.rMat.emissiveIntensity = aligned ? 0.92 : (active ? 0.42 + Math.sin(elapsed * 4.0) * 0.14 : 0.14);
          }
          if (pl.pMat) {
            pl.pMat.emissiveIntensity = o.alignedMask[i] ? 0.68 : 0.22;
          }
        }
        if (o.alignGuideMat) {
          o.alignGuideMat.emissiveIntensity = o.alignedComplete ? 1.55 : (0.55 + (o.alignedMask[o.activeRing] ? 0.55 : 0.12));
        }
        if (o.sunMat) {
          o.sunMat.emissiveIntensity = (o.alignedComplete ? 1.52 : 0.85) + Math.sin(elapsed * 2.2) * 0.07;
        }
        if (o.constellationGroup) {
          o.constellationGroup.visible = Boolean(o.alignedComplete);
          if (o.alignedComplete) {
            o.constellationGroup.position.y = 2.85 + Math.sin(elapsed * 1.6) * 0.04;
            if (o.constellationMat) o.constellationMat.opacity += (0.95 - o.constellationMat.opacity) * Math.min(1, delta * 2.6);
          } else if (o.constellationMat) {
            o.constellationMat.opacity = 0.0;
          }
        }
      }

      if (ls && ls.chandelier && ls.chandelier.crystals.length) {
        const ch = ls.chandelier;
        let litTotal = 0;
        for (let i = 0; i < ch.crystals.length; i++) {
          const cr = ch.crystals[i];
          const isLit = ch.activated[i];
          if (isLit) litTotal += 1;
          // Natural damped pendulum spring sway
          cr.velX += (-cr.swayX * 14.0 - cr.velX * 2.2) * delta;
          cr.velZ += (-cr.swayZ * 14.0 - cr.velZ * 2.2) * delta;
          cr.swayX += cr.velX * delta;
          cr.swayZ += cr.velZ * delta;
          cr.hangPivot.rotation.x = cr.swayX + Math.sin(elapsed * 0.9 + i) * 0.015;
          cr.hangPivot.rotation.z = cr.swayZ + Math.cos(elapsed * 0.8 + i) * 0.015;
          cr.flash = Math.max(0, cr.flash - delta * 1.35);
          cr.mat.emissiveIntensity = (isLit ? 0.62 : 0.20) + cr.flash * 1.35;
        }
        if (ch.light) ch.light.intensity = 0.65 + (litTotal / 7) * 0.42 + Math.sin(elapsed * 2.4) * 0.04;
        if (ch.melodyPlaying) {
          ch.melodyTimer -= delta;
          if (ch.melodyTimer <= 0) {
            const seq = [0, 2, 4, 6, 5, 3, 4, 2, 0];
            if (ch.melodyStep < seq.length) {
              const ci = seq[ch.melodyStep];
              const cr = ch.crystals[ci];
              if (cr) {
                cr.flash = 1.0;
                cr.velZ += 0.28;
                this.playCrystalBellNote(cr.note);
              }
              ch.melodyStep += 1;
              ch.melodyTimer = 0.34;
            } else {
              ch.melodyPlaying = false;
            }
          }
        }
      }

      if (ls && ls.floorPuzzle && ls.floorPuzzle.tiles.length) {
        const fp = ls.floorPuzzle;
        if (fp.phase === 'showing') {
          fp.showTimer -= delta;
          if (fp.showTimer <= 0) {
            const seq = fp.sequences[fp.round];
            if (fp.showIdx < seq.length) {
              const tid = seq[fp.showIdx];
              const tObj = fp.tiles[tid];
              if (tObj) {
                tObj.flash = 1.0;
                this.playCrystalBellNote(tObj.note);
              }
              fp.showIdx += 1;
              fp.showTimer = 0.68;
            } else {
              fp.phase = 'input';
              fp.step = 0;
              this.updateLibraryFocusBar();
            }
          }
        }

        // Keep every activated seal illuminated uniformly along every curve & line with golden-white glow!
        if (fp.completed) fp.completeGlow = Math.min(1.0, fp.completeGlow + delta * 0.72);
        const cgGlow = fp.completeGlow;
        for (const ft of fp.tiles) {
          ft.flash = Math.max(0, ft.flash - delta * 1.15);
          const lit = ft.lockedLit || fp.completed;
          const baseI = lit ? (1.05 + Math.sin(elapsed * 2.0 + ft.id * 0.7) * 0.14) : 0.14;
          ft.mat.emissive.setHex(lit || ft.flash > 0.08 ? 0xfff8dc : 0x38bdf8);
          ft.mat.emissiveIntensity = baseI + ft.flash * 1.35 + cgGlow * 0.45;
          if (ft.haloMat) {
            ft.haloMat.opacity = (lit ? 0.56 : 0.0) + ft.flash * 0.45 + cgGlow * 0.28;
          }
          if (ft.spokeMat) {
            ft.spokeMat.emissiveIntensity = (lit ? 0.72 : 0.12) + ft.flash * 0.5 + cgGlow * 0.55;
          }
        }
        for (const rm of fp.rings) {
          rm.emissiveIntensity = 0.14 + cgGlow * (0.95 + Math.sin(elapsed * 1.9) * 0.12);
        }
        if (fp.centerMat) fp.centerMat.emissiveIntensity = 0.25 + cgGlow * 1.15;
        if (fp.floorWashMat) fp.floorWashMat.opacity = cgGlow * (0.36 + (fp.finaleActive && fp.finaleTimer < 4.5 ? 0.25 : 0));

        // Six-Seal Completion Finale: Symbols Glow -> Bright White-Golden Light -> Fireworks Show -> Fade -> Final Emotional Message
        if (fp.finaleActive) {
          fp.finaleTimer += delta;
          const ft = fp.finaleTimer;

          // Bright white-golden light bloom (1.5s .. 4.3s) smoothly fading into fireworks
          const bloomEl = document.getElementById('floorLightBloom');
          let bloomOp = 0;
          if (ft >= 1.5 && ft < 2.9) {
            bloomOp = ((ft - 1.5) / 1.4) * 0.78;
          } else if (ft >= 2.9 && ft < 4.3) {
            bloomOp = (1.0 - (ft - 2.9) / 1.4) * 0.78;
          }
          if (bloomEl) {
            if (bloomOp > 0.01) {
              bloomEl.hidden = false;
              bloomEl.style.opacity = bloomOp.toFixed(3);
            } else if (!bloomEl.hidden) {
              bloomEl.style.opacity = '0';
              bloomEl.hidden = true;
            }
          }

          // Coordinated 9-Burst Atrium Fireworks Schedule (3.2s .. 10.6s) visible cleanly above the Secret Floor
          const bursts = [
            { t: 3.2,  x: -3.2, y: 5.0, z: -2.2, col: 0xfef08a, notes: [523.25, 659.25, 783.99] },
            { t: 4.1,  x:  3.2, y: 5.5, z: -2.4, col: 0xfffbeb, notes: [587.33, 739.99, 880.00] },
            { t: 5.0,  x:  0.0, y: 6.2, z: -1.8, col: 0xfde68a, notes: [659.25, 783.99, 987.77] },
            { t: 5.9,  x: -4.2, y: 5.8, z: -2.8, col: 0xfecdd3, notes: [523.25, 659.25, 880.00] },
            { t: 6.8,  x:  4.2, y: 5.4, z: -2.6, col: 0xfbbf24, notes: [587.33, 783.99, 1046.5] },
            { t: 7.7,  x: -1.8, y: 6.4, z: -2.0, col: 0xfffbeb, notes: [659.25, 880.00, 1174.6] },
            { t: 8.6,  x:  2.0, y: 6.0, z: -2.2, col: 0xfde68a, notes: [523.25, 783.99, 1046.5] },
            { t: 9.5,  x: -2.6, y: 5.4, z: -1.8, col: 0xfecdd3, notes: [587.33, 739.99, 987.77] },
            { t: 10.4, x:  0.4, y: 6.6, z: -2.0, col: 0xfef08a, notes: [659.25, 783.99, 1046.5] }
          ];
          while (fp.fwBurstIdx < bursts.length && ft >= bursts[fp.fwBurstIdx].t) {
            const b = bursts[fp.fwBurstIdx];
            this.spawnFireworkBurst(b.x, b.y, b.z, b.col);
            this.playHarmonicChord(b.notes);
            if (fp.fireworkLight) {
              fp.fireworkLight.color.setHex(b.col);
              fp.fireworkLight.intensity = 2.6;
              const lb = fp.fireworkLight.userData && fp.fireworkLight.userData.libBase;
              if (lb) fp.fireworkLight.position.set(lb.x + b.x, lb.y + b.y, lb.z + b.z);
              else fp.fireworkLight.position.set(b.x, b.y, b.z);
            }
            fp.fwBurstIdx += 1;
          }

          // Update pooled 3D firework particles cleanly with gentle drag & gravity
          const fw = fp.fireworks;
          if (fw && fw.points.visible) {
            let aliveCount = 0;
            const drag = Math.exp(-delta * 1.45);
            for (let i = 0; i < fw.count; i++) {
              const v = fw.vel[i];
              if (v.life <= 0) continue;
              aliveCount += 1;
              v.life -= delta;
              v.vx *= drag; v.vy = v.vy * drag - delta * 1.35; v.vz *= drag;
              fw.pos[i * 3] += v.vx * delta;
              fw.pos[i * 3 + 1] += v.vy * delta;
              fw.pos[i * 3 + 2] += v.vz * delta;
              if (v.life <= 0) fw.pos[i * 3 + 1] = -25;
            }
            fw.geo.attributes.position.needsUpdate = true;
            fw.mat.opacity = ft > 11.4 ? Math.max(0, 1.0 - (ft - 11.4) / 1.5) : 0.95;
            if (aliveCount === 0 && ft > 11.8) fw.points.visible = false;
          }
          if (fp.fireworkLight) {
            fp.fireworkLight.intensity = Math.max(0, fp.fireworkLight.intensity - delta * 2.1);
          }

          // After Fireworks Fade (>= 13.4s), Reveal Exact Emotional Message Gradually Line by Line!
          if (ft >= 13.4) {
            if (!fp.msgShown) {
              fp.msgShown = true;
              const ov = document.getElementById('floorFinaleMsgOverlay');
              if (ov) ov.hidden = false;
            }
            const msgElapsed = ft - 13.4;
            const lineThresholds = [0.1, 1.15, 2.35, 3.55, 4.85, 6.15];
            const lines = document.querySelectorAll('#floorFinaleTextFlow .ff-line');
            for (let li = 0; li < lineThresholds.length; li++) {
              if (msgElapsed >= lineThresholds[li] && lines[li] && !lines[li].classList.contains('visible')) {
                lines[li].classList.add('visible');
                fp.msgLinesRevealed = Math.max(fp.msgLinesRevealed, li + 1);
              }
            }
            if (fp.msgLinesRevealed >= 6 && msgElapsed >= 7.2) {
              fp.msgDone = true;
            }
          }
        }
      }

      if (ls && ls.windows && ls.windows.shaderMat) {
        const ws = ls.windows;
        ws.shaderMat.uniforms.uTime.value = elapsed;
        if (ws.blend < 1.0) {
          ws.blend = Math.min(1.0, ws.blend + delta * 0.72);
          ws.shaderMat.uniforms.uBlend.value = ws.blend;
        }
        if (!this._vistaColors) {
          // 0: Morning Sunrise, 1: Evening Sunset, 2: Northern Lights, 3: Night Moon & Stars
          this._vistaColors = [new THREE.Color(0xffe3a8), new THREE.Color(0xff9458), new THREE.Color(0x4adeb5), new THREE.Color(0x93c5fd)];
          this._vistaIntensities = [1.55, 1.32, 1.15, 0.98];
          this._vistaBeamOpacities = [0.10, 0.12, 0.10, 0.08];
          this._vistaMix = new THREE.Color();
        }
        const cA = this._vistaColors[ws.prevIdx] || this._vistaColors[0];
        const cB = this._vistaColors[ws.sceneIdx] || this._vistaColors[0];
        const t = ws.blend;
        this._vistaMix.copy(cA).lerp(cB, t);
        if (ls.libLight) {
          ls.libLight.color.copy(this._vistaMix);
          const iA = this._vistaIntensities[ws.prevIdx] ?? 1.3;
          const iB = this._vistaIntensities[ws.sceneIdx] ?? 1.3;
          const baseI = iA + (iB - iA) * t;
          const finaleBoost = (ls.floorPuzzle && ls.floorPuzzle.finaleActive && ls.floorPuzzle.floorWashMat)
            ? ls.floorPuzzle.floorWashMat.opacity * 1.45
            : 0;
          ls.libLight.intensity = baseI + finaleBoost;
        }
        if (ws.beamMat) {
          ws.beamMat.color.copy(this._vistaMix);
          const oA = this._vistaBeamOpacities[ws.prevIdx] ?? 0.2;
          const oB = this._vistaBeamOpacities[ws.sceneIdx] ?? 0.2;
          ws.beamMat.opacity = (oA + (oB - oA) * t) * (0.94 + Math.sin(elapsed * 0.9) * 0.06);
        }
      }

      if (ls && ls.mirror && ls.mirror.glassMat) {
        const m = ls.mirror;
        m.glassMat.uniforms.uTime.value = elapsed;
        const distM = this.active ? Math.hypot(this.playerPos.x - m.wx, this.playerPos.z - m.wz) : 99;
        const onGround = this.active && Math.abs(this.playerPos.y - m.wy) < 1.5;
        const nearNow = onGround && distM < 4.0;
        const tgtRev = nearNow ? 1.0 : 0.08;
        m.reveal += (tgtRev - m.reveal) * Math.min(1, delta * 2.8);
        m.glassMat.uniforms.uReveal.value = m.reveal;
        if (m.alcoveLight) m.alcoveLight.intensity = 0.42 + m.reveal * 0.85;
        if (onGround && distM < 2.35 && !m.modalShown) {
          this.openMirrorReflection();
        }
      }

      // Location 4: The Living Ocean Symphony (Coral Reef 6-Stage Animation, Marine Ecosystem & Heart Finale)
      const cs = this.coralState;
      const dt = Math.min(0.05, delta);

      // Reef Plankton shimmer
      if (cs.reefDust) cs.reefDust.rotation.y += dt * 0.04;

      // Stage 1: Hero Living Coral Expansion & Bioluminescence
      if (cs.heroCoral && cs.heroCoral.activated) {
        const hc = cs.heroCoral;
        if (hc.bloomT < 1.0) hc.bloomT = Math.min(1.0, hc.bloomT + dt * 0.55);
        const es = hc.bloomT * hc.bloomT * (3 - 2 * hc.bloomT);
        for (let b = 0; b < hc.branches.length; b++) {
          hc.branches[b].scale.setScalar(0.80 + es * 0.36 + Math.sin(elapsed * 1.4 + b) * 0.015 * es);
        }
        for (const p of hc.polyps) {
          p.mesh.scale.setScalar(0.45 + es * 0.68);
          p.mat.emissiveIntensity = 0.22 + es * 0.85;
        }
        for (const m of hc.mats) m.emissiveIntensity = 0.15 + es * 0.52;
      }

      // Stage 2: Realistic Sea Turtle Swimming + Shadow + Figure-8 Wing-Flipper Strokes
      if (cs.turtle && cs.turtle.group) {
        const tr = cs.turtle;
        tr.animT += dt;
        const tp = tr.pos;
        if (!this._vTurtleGoal) this._vTurtleGoal = new THREE.Vector3();
        const tGoal = this._vTurtleGoal;
        let speedT = 1.6;
        if (tr.phase === 'hidden') {
          const ang = elapsed * 0.28;
          tGoal.set(47.0 - 9.8 + Math.cos(ang) * 2.2, 1.35 + Math.sin(elapsed * 0.8) * 0.25, 28.0 - 1.2 + Math.sin(ang) * 2.2);
          speedT = 1.1;
        } else if (tr.phase === 'approaching') {
          const toReefX = Math.max(38.0, Math.min(54.0, this.playerPos.x + Math.sin(this.playerYaw) * 2.4));
          const toReefZ = Math.max(20.0, Math.min(35.0, this.playerPos.z + Math.cos(this.playerYaw) * 2.4));
          tGoal.set(toReefX, 1.25 + Math.sin(elapsed * 1.1) * 0.16, toReefZ);
          speedT = 2.6;
          if (Math.hypot(tp.x - tGoal.x, tp.z - tGoal.z) < 1.35 || tr.animT > 5.0) {
            tr.phase = 'waiting'; tr.interactReady = true;
          }
        } else if (tr.phase === 'waiting') {
          const hoverAng = tr.animT * 0.45;
          tGoal.set(47.0 - 1.8 + Math.cos(hoverAng) * 1.4, 1.28 + Math.sin(elapsed * 1.3) * 0.16, 28.0 - 1.4 + Math.sin(hoverAng) * 1.2);
          speedT = 1.2;
        } else if (tr.phase === 'guiding') {
          tGoal.set(47.0 + 4.2, 1.15 + Math.sin(tr.animT * 1.5) * 0.22, 28.0 - 1.6);
          speedT = 2.8;
          if (Math.hypot(tp.x - tGoal.x, tp.z - tGoal.z) < 1.4 || tr.animT > 4.2) {
            tr.phase = 'circling_oyster'; tr.animT = 0;
          }
        } else {
          const oa = elapsed * 0.48;
          tGoal.set(47.0 + 4.8 + Math.cos(oa) * 2.2, 2.35 + Math.sin(elapsed * 1.1) * 0.20, 28.0 - 5.2 + Math.sin(oa) * 2.0);
          speedT = 1.5;
        }
        const dx = tGoal.x - tp.x, dy = tGoal.y - tp.y, dz = tGoal.z - tp.z;
        const distT = Math.hypot(dx, dy, dz);
        if (distT > 0.04) {
          const stepT = Math.min(distT, speedT * dt);
          tp.x += (dx / distT) * stepT; tp.y += (dy / distT) * stepT; tp.z += (dz / distT) * stepT;
          const targetYaw = Math.atan2(dx, dz);
          let df = targetYaw - tr.yaw;
          while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
          tr.yaw += df * Math.min(1, dt * 3.8);
          tr.group.rotation.y = tr.yaw;
          tr.group.rotation.x = THREE.MathUtils.clamp(-dy * 0.18, -0.25, 0.25);
          tr.group.rotation.z = THREE.MathUtils.clamp(-df * 0.28, -0.26, 0.26);
        }
        tr.group.position.set(tp.x - 47.0, tp.y + 1.20, tp.z - 28.0);
        if (tr.shadow) {
          tr.shadow.position.set(tp.x - 47.0, 0.36, tp.z - 28.0);
          tr.shadow.scale.setScalar(Math.max(0.55, 1.15 - (tp.y + 0.5) * 0.14));
        }
        const flRate = 2.6 + speedT * 0.65;
        for (const fl of tr.flippers) {
          fl.pivot.rotation.z = fl.side * Math.sin(elapsed * flRate) * 0.46;
          fl.pivot.rotation.y = -fl.side * Math.cos(elapsed * flRate) * 0.22;
        }
        for (const rf of tr.rearFlippers) {
          rf.pivot.rotation.z = rf.side * Math.sin(elapsed * flRate - 0.8) * 0.24;
        }
        if (tr.head) tr.head.rotation.y = Math.sin(elapsed * 0.9) * 0.10;
      }

      // Stage 3: Giant Fluted Oyster Shell Slow Hinged Opening & Luminous Pearl
      if (cs.oyster && cs.oyster.opened && cs.oyster.lidPivot) {
        const oy = cs.oyster;
        if (oy.openT < 1.0) oy.openT = Math.min(1.0, oy.openT + dt * 0.52);
        const s = oy.openT * oy.openT * (3 - 2 * oy.openT);
        oy.lidPivot.rotation.x = -s * 1.18;
        if (oy.pearlMat) oy.pearlMat.emissiveIntensity = 0.25 + s * (0.92 + Math.sin(elapsed * 2.2) * 0.12);
        if (oy.nacreLight) oy.nacreLight.intensity = s * 1.15;
      }

      // Stage 4 School Timer + Extra Coral Joiners
      if (cs.schoolAnchor.started) {
        cs.schoolAnchor.timer += dt;
        for (const rf of cs.reefFish) {
          if (rf.role === 'school' && !rf.joined && cs.schoolAnchor.timer >= rf.joinDelay) {
            rf.joined = true;
            rf.mesh.visible = true;
            rf.emergT = 0.001;
          }
        }
      }

      // Stage 5: Synchronized Bioluminescent Dancing Jellyfish
      if (cs.jellyfishTriggered) cs.jellyfishSyncT += dt;
      for (let i = 0; i < cs.jellyfishNodes.length; i++) {
        const jn = cs.jellyfishNodes[i];
        if (cs.jellyfishTriggered && !jn.active && cs.jellyfishSyncT >= jn.syncDelay) {
          jn.active = true;
        }
        if (jn.active && jn.riseT < 1.0) jn.riseT = Math.min(1.0, jn.riseT + dt * 0.42);
        const syncPhase = cs.jellyfishTriggered ? elapsed * 2.3 : elapsed * 1.5 + i * 1.1;
        const pulse = Math.max(0, Math.sin(syncPhase));
        jn.bell.scale.set(1.0 - pulse * 0.14, 1.0 + pulse * 0.18, 1.0 - pulse * 0.14);
        const riseY = jn.riseT * jn.riseT * (3 - 2 * jn.riseT) * 2.25;
        const driftX = jn.active ? Math.sin(elapsed * 0.55 + i) * 0.45 : Math.sin(elapsed * 0.4 + i) * 0.18;
        const driftZ = jn.active ? Math.cos(elapsed * 0.48 + i) * 0.45 : Math.cos(elapsed * 0.35 + i) * 0.18;
        jn.group.position.set(jn.baseDx + driftX, jn.baseDy + riseY + pulse * 0.22, jn.baseDz + driftZ);
        jn.bellMat.emissiveIntensity = 0.24 + jn.riseT * 0.42 + pulse * 0.14;
        jn.coreMat.emissiveIntensity = 0.45 + jn.riseT * 0.55;
        for (let t = 0; t < jn.tentacles.length; t++) {
          jn.tentacles[t].rotation.x = Math.sin(syncPhase - t * 0.4) * 0.12;
          jn.tentacles[t].rotation.z = Math.cos(syncPhase - t * 0.3) * 0.10;
        }
      }

      // Stage 6 Finale Timer, 3 Sweeping Manta Rays (circling rear/upper lagoon behind Heart), White-Golden Light & Symmetrical Fish Heart Stream!
      if (cs.finaleActive) {
        cs.finaleTimer += dt;
        for (let m = 0; m < cs.mantaRays.length; m++) {
          const mr = cs.mantaRays[m];
          mr.fadeIn = Math.min(1.0, mr.fadeIn + dt * 0.65);
          mr.ang += dt * (0.30 + m * 0.04);
          // Elliptical orbit kept north/high of camera lens (z <= 29.5) so Manta Rays frame the Heart cleanly!
          const mx = 47.0 + Math.cos(mr.ang) * (10.5 + m * 1.6);
          const mz = 22.8 + Math.sin(mr.ang) * (5.8 + m * 0.8);
          const my = 5.4 + m * 1.15 + Math.sin(elapsed * 0.75 + m * 2.1) * 0.65;
          const vx = -Math.sin(mr.ang) * (10.5 + m * 1.6);
          const vz = Math.cos(mr.ang) * (5.8 + m * 0.8);
          mr.group.position.set(mx, my, mz);
          mr.group.rotation.y = Math.atan2(vx, vz);
          mr.group.rotation.z = -0.18;
          mr.group.scale.setScalar((1.08 - m * 0.10) * mr.fadeIn);
          for (const w of mr.wings) {
            w.pivot.rotation.z = w.side * Math.sin(elapsed * 1.9 + m * 1.4) * 0.38;
          }
        }
        if (cs.gardenLight) {
          const glowT = Math.min(1.0, cs.finaleTimer * 0.35);
          if (!this._coralWhiteGold) this._coralWhiteGold = new THREE.Color(0xfff7d6);
          if (!this._coralTeal) this._coralTeal = new THREE.Color(0x2dd4bf);
          cs.gardenLight.color.copy(this._coralTeal).lerp(this._coralWhiteGold, glowT);
          cs.gardenLight.intensity = 0.65 + glowT * 1.65;
        }
        if (cs.centerRingMat) cs.centerRingMat.emissiveIntensity = 0.92;
        if (cs.finaleTimer >= 5.0 && !cs.bannerShown) {
          cs.bannerShown = true;
          const banner = document.getElementById('coralEmbraceBanner');
          if (banner) banner.hidden = false;
        }
      }

      // Sculpted Multi-Species Reef Fish Swimming & Stage 6 Love Heart Formation Steering
      const lut = cs.heartLUT;
      const totalF = cs.reefFish.length;
      for (let i = 0; i < totalF; i++) {
        const rf = cs.reefFish[i];
        if (!rf.mesh.visible) continue;
        if (rf.emergT < 1.0) rf.emergT = Math.min(1.0, rf.emergT + dt * 0.85);

        let tx, ty, tz, blendRate = 2.8, tailHz = 6.5;
        if (cs.finaleActive && lut && lut.length) {
          // Uniform arc-length travel along crisp upright Love Heart silhouette
          const lutN = lut.length;
          const rawIdx = ((i / totalF) * lutN + cs.finaleTimer * 4.2) % lutN;
          const idx0 = Math.floor(rawIdx) % lutN;
          const idx1 = (idx0 + 1) % lutN;
          const frac = rawIdx - Math.floor(rawIdx);
          const p0 = lut[idx0], p1 = lut[idx1];
          tx = THREE.MathUtils.lerp(p0.x, p1.x, frac);
          ty = THREE.MathUtils.lerp(p0.y, p1.y, frac);
          tz = 28.0 + Math.sin(rf.phase + cs.finaleTimer * 0.9) * 0.42;
          blendRate = cs.finaleTimer < 3.6 ? 2.1 : 5.4;
          tailHz = 7.4;

          const prevX = rf.pos.x, prevY = rf.pos.y, prevZ = rf.pos.z;
          rf.pos.x += (tx - rf.pos.x) * Math.min(1, dt * blendRate);
          rf.pos.y += (ty - rf.pos.y) * Math.min(1, dt * blendRate);
          rf.pos.z += (tz - rf.pos.z) * Math.min(1, dt * blendRate);
          const moveDx = rf.pos.x - prevX, moveDy = rf.pos.y - prevY, moveDz = rf.pos.z - prevZ;
          const tWeight = Math.min(1, Math.max(0, (cs.finaleTimer - 2.6) * 0.45));
          const aimX = THREE.MathUtils.lerp(moveDx, p0.tx * 0.2, tWeight);
          const aimY = THREE.MathUtils.lerp(moveDy, p0.ty * 0.2, tWeight);
          const aimZ = THREE.MathUtils.lerp(moveDz, 0.0, tWeight);
          rf.mesh.position.copy(rf.pos);
          if (aimX * aimX + aimY * aimY + aimZ * aimZ > 0.00001) {
            rf.mesh.lookAt(rf.pos.x + aimX, rf.pos.y + aimY, rf.pos.z + aimZ);
          }
        } else {
          if (rf.role === 'coral_emerge') {
            rf.orbitAng += dt * 0.72;
            const rad = 1.6 + (rf.id % 4) * 0.75;
            tx = cs.heroCoral.wx + Math.cos(rf.orbitAng) * rad;
            ty = 0.25 + (rf.id % 4) * 0.35 + Math.sin(elapsed * 1.4 + rf.phase) * 0.22;
            tz = cs.heroCoral.wz + Math.sin(rf.orbitAng) * rad;
            blendRate = 2.2;
          } else if (rf.role === 'school') {
            if (!cs.schoolAnchor.started) {
              rf.orbitAng += dt * 0.65;
              tx = 42.2 + Math.cos(rf.orbitAng) * 2.2;
              ty = 0.65 + (rf.id % 3) * 0.32 + Math.sin(elapsed * 1.3 + rf.phase) * 0.16;
              tz = 33.2 + Math.sin(rf.orbitAng) * 2.0;
            } else {
              const pAng = cs.schoolAnchor.timer * 0.52 - (rf.id % 14) * 0.18;
              tx = 47.0 + Math.sin(pAng) * 7.6;
              ty = 1.45 + Math.sin(pAng * 2.0) * 0.75 + (rf.id % 3) * 0.24;
              tz = 28.0 + Math.cos(pAng * 0.85) * 6.8;
              tailHz = 8.4;
            }
            blendRate = 2.6;
          } else {
            rf.orbitAng += dt * 0.38;
            const radX = 7.4 + (rf.id % 4) * 1.3, radZ = 6.8 + (rf.id % 3) * 1.4;
            tx = 47.0 + Math.cos(rf.orbitAng) * radX;
            ty = 1.15 + (rf.id % 4) * 0.45 + Math.sin(elapsed * 1.0 + rf.phase) * 0.26;
            tz = 28.0 + Math.sin(rf.orbitAng) * radZ;
            blendRate = 1.8;
          }
          const prevX = rf.pos.x, prevY = rf.pos.y, prevZ = rf.pos.z;
          rf.pos.x += (tx - rf.pos.x) * Math.min(1, dt * blendRate);
          rf.pos.y += (ty - rf.pos.y) * Math.min(1, dt * blendRate);
          rf.pos.z += (tz - rf.pos.z) * Math.min(1, dt * blendRate);
          rf.mesh.position.copy(rf.pos);
          const dx = rf.pos.x - prevX, dy = rf.pos.y - prevY, dz = rf.pos.z - prevZ;
          if (dx * dx + dy * dy + dz * dz > 0.00001) {
            rf.mesh.lookAt(rf.pos.x + dx, rf.pos.y + dy, rf.pos.z + dz);
          }
        }

        const sw = elapsed * tailHz + rf.phase;
        if (rf.mesh.userData.spinePivot) rf.mesh.userData.spinePivot.rotation.y = Math.sin(sw) * 0.18;
        if (rf.mesh.userData.tailPivot) rf.mesh.userData.tailPivot.rotation.y = Math.sin(sw - 0.65) * 0.34;
        if (rf.mesh.userData.pecPivots) {
          const pFlutter = 0.06 + (Math.sin(sw * 0.85) * 0.5 + 0.5) * 0.24;
          for (const pc of rf.mesh.userData.pecPivots) {
            pc.pivot.rotation.y = -pc.side * pFlutter;
          }
        }
        if (rf.mesh.userData.pelvicPivots) {
          for (const pv of rf.mesh.userData.pelvicPivots) {
            pv.pivot.rotation.x = 0.08 + Math.sin(sw * 0.65 + pv.side * 0.5) * 0.08;
          }
        }
      }

      if (cs.passageOpened) {
        if (cs.passageOpenT < 1.0) {
          cs.passageOpenT = Math.min(1.0, cs.passageOpenT + dt * 0.65);
          cs.gardenBloomT = Math.min(1.0, cs.gardenBloomT + dt * 0.5);
        }
        if (cs.bridgeSlideT < 1.0 && cs.bridgeDeck) {
          cs.bridgeSlideT = Math.min(1.0, cs.bridgeSlideT + dt * 0.75);
          const bs = cs.bridgeSlideT * cs.bridgeSlideT * (3 - 2 * cs.bridgeSlideT);
          cs.bridgeDeck.position.y = -1.85 + bs * 1.85;
        }
      }
      for (const kb of cs.kelpCurtain) {
        const s = cs.passageOpenT;
        kb.position.z = kb.userData.baseZ + kb.userData.side * s * 3.4;
        kb.rotation.x = kb.userData.side * s * 0.5 + Math.sin(elapsed * 1.4 + kb.userData.phase) * 0.08;
      }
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

      // Sanctuary Hub: Individual 6-Pillar Activation + Travelling Golden Ring Energy + Note Emergence
      if (this.hubState && this.hubState.astrolabeGroup) {
        const litCount = this.hubState.activated.filter(Boolean).length;
        for (let i = 0; i < 6; i++) {
          const tgt = this.hubState.activated[i] ? 1.0 : 0.0;
          this.hubState.pillarActivT[i] += (tgt - this.hubState.pillarActivT[i]) * Math.min(1, delta * 4.2);
          const po = this.hubState.pillarOrbs[i];
          if (po) {
            const pt = this.hubState.pillarActivT[i];
            po.orb.position.y = po.baseY + pt * 0.24 + (pt > 0.1 ? Math.sin(elapsed * 2.2 + i) * 0.06 * pt : 0);
            po.orb.rotation.y += delta * (0.4 + pt * 1.4);
          }
        }

        if (litCount >= 6) {
          this.hubState.glowIntensity = Math.min(1.0, this.hubState.glowIntensity + delta * 0.42);
        }
        const g = this.hubState.glowIntensity;
        const spd = 0.28 + litCount * 0.12 + g * 1.15;
        this.hubState.astrolabeGroup.rotation.y += delta * spd;

        if (this.hubState.r1Mat) {
          const pulse1 = Math.sin(elapsed * 3.4) * 0.25 + 0.75;
          this.hubState.r1Mat.emissive.setHex(litCount >= 6 ? 0xd97706 : 0x3f2a08);
          this.hubState.r1Mat.emissiveIntensity = (litCount / 6) * 0.25 + g * (0.85 * pulse1);
        }
        if (this.hubState.r2Mat) {
          const pulse2 = Math.sin(elapsed * 3.4 - 1.2) * 0.28 + 0.72;
          this.hubState.r2Mat.emissive.setHex(0xfbbf24);
          this.hubState.r2Mat.emissiveIntensity = 0.18 + g * (1.25 * pulse2);
        }
        if (this.hubState.spireOrb) {
          this.hubState.spireOrb.material.emissive.setHex(litCount >= 6 ? 0xfde68a : 0x0ea5e9);
          this.hubState.spireOrb.material.emissiveIntensity = 0.22 + (litCount / 6) * 0.45 + g * 1.25;
        }
        if (this.hubState.auraMesh) {
          this.hubState.auraMesh.material.opacity = g * (0.28 + Math.sin(elapsed * 3.0) * 0.08);
          this.hubState.auraMesh.scale.setScalar(0.85 + g * 0.55);
        }
        if (this.hubState.floatingNoteMesh && this.hubState.floatingNoteMesh.visible) {
          this.hubState.floatingNoteMesh.position.y = Math.min(0.65, -0.2 + g * 0.85) + Math.sin(elapsed * 2.0) * 0.05;
          this.hubState.floatingNoteMesh.rotation.y += delta * 0.9;
        }
        if (this.hubState.orbitSymbolsGroup && this.hubState.orbitSymbolsGroup.visible) {
          this.hubState.orbitSymbolsGroup.rotation.y += delta * 0.75;
        }

        if (this.hubState.seqActive) {
          this.hubState.seqT += delta;
          if (this.hubState.seqT >= 2.35 && !this.hubState.noteRevealed) {
            this.openHubPersonalNote();
          }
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

      // Cinematic Gate Royal Welcome Camera + Centre-Axis Gate-Opener Wheel Pose (Female Explorer at exact door centre)
      if (this.gateState && this.gateState.cinematicTimer > 0) {
        const gt = this.gateState.seqT || 0;
        const p = this.playerParts;
        if (this.playerGroup && p) {
          if (gt < 2.15) {
            // Stand firmly at exact door centre behind Central Gate Wheel (24.98, -1.20, -12.60) with both hands gripping & turning rim
            this.playerPos.set(24.98, -1.20, -12.60);
            this.playerYaw = Math.PI * 0.5;
            const turnOsc = Math.sin(gt * 5.2) * 0.16;
            p.spine.rotation.set(0.06, turnOsc * 0.35, 0);
            p.leftArm.shoulder.rotation.set(-1.22 + turnOsc, 0, -0.06);
            p.rightArm.shoulder.rotation.set(-1.22 - turnOsc, 0, 0.06);
            p.leftArm.elbow.rotation.x = -0.34;
            p.rightArm.elbow.rotation.x = -0.34;
            p.leftLeg.hip.rotation.x = 0; p.rightLeg.hip.rotation.x = 0;
            p.leftLeg.knee.rotation.x = 0; p.rightLeg.knee.rotation.x = 0;
            if (p.tailPivot) p.tailPivot.rotation.set(-0.06, 0, 0);
          } else {
            // Step gracefully back along exact centre axis to witness white-golden light, fireworks & Mermaid Royal Guardians
            const stepT = Math.min(1.0, (gt - 2.15) / 1.15);
            const smSt = stepT * stepT * (3 - 2 * stepT);
            this.playerPos.set(THREE.MathUtils.lerp(24.98, 23.45, smSt), -1.20, -12.60);
            this.playerYaw = Math.PI * 0.5;
            p.spine.rotation.set(0, 0, 0);
            p.leftArm.shoulder.rotation.set(0, 0, -0.105);
            p.rightArm.shoulder.rotation.set(0, 0, 0.105);
            p.leftArm.elbow.rotation.x = -0.16; p.rightArm.elbow.rotation.x = -0.16;
            if (p.tailPivot) p.tailPivot.rotation.set(-0.06, 0, 0);
          }
          this.playerGroup.position.copy(this.playerPos);
          this.playerGroup.rotation.y = this.playerYaw;
        }
        if (gt < 2.2) {
          this._vCamTarget.set(18.6, 1.55, -12.6).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(26.5, 1.15, -12.6).applyMatrix4(this.cityMatrix);
        } else if (gt < 6.0) {
          this._vCamTarget.set(15.2, 2.7, -12.6).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(28.5, 4.4, -12.6).applyMatrix4(this.cityMatrix);
        } else {
          this._vCamTarget.set(15.8, 2.55, -12.6).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(27.0, 2.15, -12.6).applyMatrix4(this.cityMatrix);
        }
        const dg = 1.0 - Math.exp(-3.8 * delta);
        this.camCurrentWorld.lerp(this._vCamTarget, dg);
        this.camLookWorld.lerp(this._vLookTarget, dg);
        this.camera.position.copy(this.camCurrentWorld);
        this.camera.lookAt(this.camLookWorld);
        this.evaluateNearbyInteraction();
        return;
      }

      // Cinematic Guardian Spellcast -> Light Man -> Kneel & Hold Hand -> 6 Connected Glitter Lights Camera
      if (this.guardianState.playingSeq) {
        const ph = this.guardianState.seqPhase;
        if (ph === 'spellcast') {
          this._vCamTarget.set(41.5, 4.8, -14.2).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(47.0, 5.2, -26.8).applyMatrix4(this.cityMatrix);
        } else if (ph === 'light_descend' || ph === 'kneel_hold') {
          this._vCamTarget.set(44.2, 0.48, -17.5).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(47.0, -0.25, -20.6).applyMatrix4(this.cityMatrix);
        } else {
          this._vCamTarget.set(44.2, 1.35, -14.8).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(47.0, 1.15, -21.6).applyMatrix4(this.cityMatrix);
        }
        const d = 1.0 - Math.exp(-3.8 * delta);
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

      // Cinematic Pull-Back Reveal for Coral Reef Finale ("The Ocean's Embrace")
      if (this.coralState && this.coralState.finaleCameraActive) {
        this._vCamTarget.set(47.0, 2.55, 38.8).applyMatrix4(this.cityMatrix);
        this._vLookTarget.set(47.0, 3.85, 27.6).applyMatrix4(this.cityMatrix);
        const dC = 1.0 - Math.exp(-1.8 * delta);
        this.camCurrentWorld.lerp(this._vCamTarget, dC);
        this.camLookWorld.lerp(this._vLookTarget, dC);
        this.camera.position.copy(this.camCurrentWorld);
        this.camera.lookAt(this.camLookWorld);
        this.evaluateNearbyInteraction();
        return;
      }

      // Grand Library Interactive Instrument Focus Camera + Direct Keyboard Instrument Control
      if (this.libraryState && this.libraryState.focusMode) {
        const fm = this.libraryState.focusMode;
        const ls = this.libraryState;
        if (fm === 'floor_finale') {
          this._vCamTarget.set(86.0, 2.75, -21.8).applyMatrix4(this.cityMatrix);
          this._vLookTarget.set(86.0, 2.15, -31.6).applyMatrix4(this.cityMatrix);
          const dampFF = 1.0 - Math.exp(-3.2 * delta);
          this.camCurrentWorld.lerp(this._vCamTarget, dampFF);
          this.camLookWorld.lerp(this._vLookTarget, dampFF);
          this.camera.position.copy(this.camCurrentWorld);
          this.camera.lookAt(this.camLookWorld);
          return;
        } else if (fm === 'globe' || fm === 'orrery') {
          let kd = 0, kt = 0;
          if (this.keys['KeyD'] || this.keys['ArrowRight']) kd += 1;
          if (this.keys['KeyA'] || this.keys['ArrowLeft']) kd -= 1;
          if (this.keys['KeyW'] || this.keys['ArrowUp']) kt -= 1;
          if (this.keys['KeyS'] || this.keys['ArrowDown']) kt += 1;
          if (kd !== 0 || kt !== 0) {
            if (fm === 'globe') this.rotateGlobeDelta(kd * 28 * delta, kt * 20 * delta);
            else if (fm === 'orrery') this.crankOrreryDelta(kd * 38 * delta, 0);
          }
          if (fm === 'globe') {
            if (this.isMobile) {
              this._vCamTarget.set(ls.globe.wx + 2.45, ls.globe.wy + 2.18, ls.globe.wz + 2.35).applyMatrix4(this.cityMatrix);
              this._vLookTarget.set(ls.globe.wx, ls.globe.wy + 1.24, ls.globe.wz).applyMatrix4(this.cityMatrix);
            } else {
              this._vCamTarget.set(ls.globe.wx + 2.15, ls.globe.wy + 2.05, ls.globe.wz + 2.05).applyMatrix4(this.cityMatrix);
              this._vLookTarget.set(ls.globe.wx, ls.globe.wy + 1.48, ls.globe.wz).applyMatrix4(this.cityMatrix);
            }
          } else {
            if (this.isMobile) {
              this._vCamTarget.set(ls.orrery.wx - 2.75, ls.orrery.wy + 2.42, ls.orrery.wz + 2.35).applyMatrix4(this.cityMatrix);
              this._vLookTarget.set(ls.orrery.wx, ls.orrery.wy + 1.32, ls.orrery.wz).applyMatrix4(this.cityMatrix);
            } else {
              this._vCamTarget.set(ls.orrery.wx - 2.45, ls.orrery.wy + 2.25, ls.orrery.wz + 2.05).applyMatrix4(this.cityMatrix);
              this._vLookTarget.set(ls.orrery.wx, ls.orrery.wy + 1.55, ls.orrery.wz).applyMatrix4(this.cityMatrix);
            }
          }
        } else {
          // Moving with WASD or joystick smoothly leaves chandelier/floor/window view
          if (this.keys['KeyW'] || this.keys['KeyS'] || this.keys['KeyA'] || this.keys['KeyD'] || Math.hypot(this.joyVec.x, this.joyVec.y) > 0.25) {
            this.exitLibraryFocus();
          } else if (fm === 'chandelier') {
            this._vCamTarget.set(86.0, 1.35, -26.8).applyMatrix4(this.cityMatrix);
            this._vLookTarget.set(86.0, 4.95, -31.2).applyMatrix4(this.cityMatrix);
          } else if (fm === 'floor') {
            this._vCamTarget.set(86.0, 3.85, -27.2).applyMatrix4(this.cityMatrix);
            this._vLookTarget.set(86.0, -0.70, -31.6).applyMatrix4(this.cityMatrix);
          } else if (fm === 'window') {
            const wn = ls.windows.nodes[ls.focusWindowIdx || 0] || ls.windows.nodes[0];
            const nx = Math.sin(wn.rotY), nz = Math.cos(wn.rotY);
            const distW = wn.id === 0 ? 3.4 : 4.8;
            const yOfs = 0.25 * (wn.scale || 1.0);
            this._vCamTarget.set(wn.wx + nx * distW, wn.wy + yOfs, wn.wz + nz * distW).applyMatrix4(this.cityMatrix);
            this._vLookTarget.set(wn.wx, wn.wy + yOfs, wn.wz).applyMatrix4(this.cityMatrix);
          }
        }
        if (this.libraryState.focusMode) {
          const dampF = 1.0 - Math.exp(-6.5 * delta);
          this.camCurrentWorld.lerp(this._vCamTarget, dampF);
          this.camLookWorld.lerp(this._vLookTarget, dampF);
          this.camera.position.copy(this.camCurrentWorld);
          this.camera.lookAt(this.camLookWorld);
          this.evaluateNearbyInteraction();
          return;
        }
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
      const targetSpd = len > 0.08 ? (isRun ? 7.4 : 4.2) : 0.0;
      this.moveSpeedCurrent += (targetSpd - this.moveSpeedCurrent) * Math.min(1, delta * 9.0);

      let turnDelta = 0;
      if (len > 0.08) {
        const nf = inFwd / Math.max(1, len), ns = inStrafe / Math.max(1, len);
        const fX = Math.cos(this.camYaw), fZ = Math.sin(this.camYaw);
        const vx = fX * nf + (-fZ) * ns, vz = fZ * nf + fX * ns;

        // Sub-stepped swept horizontal motion + collision solving prevents wall clipping or corner snags
        const moveDist = this.moveSpeedCurrent * delta;
        const subSteps = Math.max(1, Math.min(5, Math.ceil(moveDist / 0.16)));
        const stepX = (vx * moveDist) / subSteps, stepZ = (vz * moveDist) / subSteps;
        for (let st = 0; st < subSteps; st++) {
          this.playerPos.x += stepX;
          this.playerPos.z += stepZ;
          this.resolveCollisions(this.playerPos);
        }

        const targetYaw = Math.atan2(vx, vz);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
        turnDelta = diff;
        this.playerYaw += diff * Math.min(1, delta * 10.5);
        this.walkCycle += delta * this.moveSpeedCurrent * 1.95;
      } else if (this.moveSpeedCurrent > 0.15) {
        this.walkCycle += delta * this.moveSpeedCurrent * 1.95;
      }

      const floorY = this.sampleFootprintFloorHeight(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      const aheadY = this.sampleFootprintFloorHeight(
        this.playerPos.x + Math.sin(this.playerYaw) * 0.44,
        this.playerPos.z + Math.cos(this.playerYaw) * 0.44,
        Math.max(this.playerPos.y, floorY)
      );
      if (floorY > this.playerPos.y) {
        // Immediate step-up support so boots & legs strictly stay ON TOP of every stair riser and terrace
        this.playerPos.y = floorY - this.playerPos.y > 0.02 ? THREE.MathUtils.lerp(this.playerPos.y, floorY, Math.min(1, delta * 28.0)) : floorY;
        if (this.playerPos.y < floorY - 0.04) this.playerPos.y = floorY - 0.04;
      } else {
        this.playerPos.y += (floorY - this.playerPos.y) * Math.min(1, delta * 16.0);
      }
      this.playerGroup.position.copy(this.playerPos); this.playerGroup.rotation.y = this.playerYaw;

      const p = this.playerParts;
      const moveRatio = Math.min(1.0, this.moveSpeedCurrent / 4.2);
      const runRatio = Math.max(0.0, (this.moveSpeedCurrent - 4.2) / 3.2);
      const slope = Math.max(-0.6, Math.min(0.85, (aheadY - floorY) / 0.44));
      const climbRatio = Math.max(0.0, slope) * moveRatio;
      const descRatio = Math.max(0.0, -slope) * moveRatio;

      // Natural Human Locomotion Gait (matched stride length + swing-phase knee flexion + pelvic weight shift)
      const swingAmp = 0.56 + runRatio * 0.24 + climbRatio * 0.14;
      const phi = this.walkCycle;
      const sWave = Math.sin(phi), cWave = Math.cos(phi);
      const bankTilt = Math.max(-0.14, Math.min(0.14, turnDelta * 0.20 * moveRatio));

      p.spine.rotation.x = THREE.MathUtils.lerp(Math.sin(elapsed * 1.9) * 0.015, 0.04 + runRatio * 0.10 + climbRatio * 0.12, moveRatio);
      p.spine.rotation.z = -sWave * 0.022 * moveRatio - bankTilt;
      p.pelvis.position.y = 0.87 - (Math.abs(sWave) * 0.018 * moveRatio) + Math.abs(cWave) * 0.022 * moveRatio + climbRatio * 0.03 + Math.sin(elapsed * 1.9) * 0.004 * (1 - moveRatio);
      p.pelvis.rotation.z = sWave * 0.032 * moveRatio + bankTilt * 0.5;
      p.pelvis.rotation.y = cWave * 0.055 * moveRatio;
      p.headPivot.rotation.y = Math.sin(elapsed * 0.65) * 0.045 * (1 - moveRatio) + Math.max(-0.22, Math.min(0.22, turnDelta * 0.35 * moveRatio));
      p.headPivot.rotation.x = Math.sin(elapsed * 1.05) * 0.02 * (1 - moveRatio) - p.spine.rotation.x * 0.45 - climbRatio * 0.08;
      if (p.eyelids) {
        const blinkPhase = elapsed % 3.9;
        const blinkClose = (blinkPhase > 3.74) ? Math.sin(((blinkPhase - 3.74) / 0.16) * Math.PI) : 0;
        for (const lid of p.eyelids) lid.rotation.x = -0.36 + blinkClose * 0.68;
      }
      if (p.tailPivot) {
        p.tailPivot.rotation.x = -0.06 + moveRatio * 0.12 + Math.sin(phi * 2.0) * 0.05 * moveRatio + Math.sin(elapsed * 1.5) * 0.02 * (1 - moveRatio);
        p.tailPivot.rotation.z = sWave * 0.05 * moveRatio - bankTilt * 0.45;
      }
      if (p.tailMidPivot) {
        p.tailMidPivot.rotation.x = moveRatio * 0.06 + Math.sin(phi * 2.0 - 0.85) * 0.04 * moveRatio;
        p.tailMidPivot.rotation.z = Math.sin(phi - 0.85) * 0.04 * moveRatio;
      }

      // Three.js +Z Forward Gait Math: negative hip.rotation.x = leg swings FORWARD (+Z); positive knee.rotation.x = anatomical bend!
      const swingL = Math.max(0, -cWave), swingR = Math.max(0, cWave);
      p.leftLeg.hip.rotation.x = (-sWave * swingAmp - climbRatio * 0.16 * swingL) * moveRatio;
      p.rightLeg.hip.rotation.x = (sWave * swingAmp - climbRatio * 0.16 * swingR) * moveRatio;
      p.leftLeg.knee.rotation.x = (0.06 + swingL * (0.64 + runRatio * 0.32 + climbRatio * 0.52 + descRatio * 0.26)) * moveRatio;
      p.rightLeg.knee.rotation.x = (0.06 + swingR * (0.64 + runRatio * 0.32 + climbRatio * 0.52 + descRatio * 0.26)) * moveRatio;
      if (p.leftLeg.ankle) {
        p.leftLeg.ankle.rotation.x = (sWave * 0.22 - climbRatio * 0.20 * swingL) * moveRatio;
      }
      if (p.rightLeg.ankle) {
        p.rightLeg.ankle.rotation.x = (-sWave * 0.22 - climbRatio * 0.20 * swingR) * moveRatio;
      }

      if (this.interactAnim.type && this.interactAnim.timer < this.interactAnim.duration) {
        this.interactAnim.timer += delta;
        const it = Math.sin((this.interactAnim.timer / this.interactAnim.duration) * Math.PI);
        if (this.interactAnim.type === 'hand_seal' || this.interactAnim.type === 'inspect') { p.rightArm.shoulder.rotation.x = -it * 1.35; p.rightArm.elbow.rotation.x = -it * 0.30; }
        else if (this.interactAnim.type === 'wheel_turn') { p.leftArm.shoulder.rotation.x = -it * 1.2; p.rightArm.shoulder.rotation.x = -it * 1.2; p.spine.rotation.y = Math.sin(it * 4.0) * 0.22; }
        else if (this.interactAnim.type === 'pull_bell') { p.rightArm.shoulder.rotation.x = -it * 2.2; p.leftArm.shoulder.rotation.x = -it * 1.8; }
      } else {
        this.interactAnim.type = null;
        p.spine.rotation.y = sWave * 0.08 * moveRatio;
        p.leftArm.shoulder.rotation.x = (sWave * swingAmp * 0.62) * moveRatio;
        p.rightArm.shoulder.rotation.x = (-sWave * swingAmp * 0.62) * moveRatio;
        p.leftArm.elbow.rotation.x = -0.16 - Math.max(0, -sWave) * 0.34 * moveRatio;
        p.rightArm.elbow.rotation.x = -0.16 - Math.max(0, sWave) * 0.34 * moveRatio;
      }

      this.camDist += (this.camDistTarget - this.camDist) * Math.min(1, delta * 10.0);
      const fwdX = Math.cos(this.camYaw), fwdZ = Math.sin(this.camYaw);
      const inspectBlend = Math.max(0, Math.min(1, (3.8 - this.camDist) / 2.2));
      const ax = this.playerPos.x, ay = this.playerPos.y + THREE.MathUtils.lerp(1.50, 1.44, inspectBlend), az = this.playerPos.z;
      const desY = this.playerPos.y + THREE.MathUtils.lerp(1.90, 1.54, inspectBlend) + Math.sin(this.camPitch) * this.camDist * THREE.MathUtils.lerp(0.72, 0.85, inspectBlend);
      const safe = this.clampCameraAgainstWalls(ax, ay, az, ax - fwdX * this.camDist, desY, az - fwdZ * this.camDist);
      // Guarantee camera never clips inside Estelle's character mesh when zoomed in near walls
      const dSafe = Math.hypot(safe.x - ax, safe.z - az);
      if (dSafe > 0.001 && dSafe < 1.25) {
        const sc = 1.25 / dSafe;
        safe.x = ax + (safe.x - ax) * sc;
        safe.z = az + (safe.z - az) * sc;
      }
      const camFloor = this.computeFloorHeight(safe.x, safe.z, this.playerPos.y + 0.5);
      const safeCamY = Math.max(safe.y, camFloor + 0.36);
      this._vCamTarget.set(safe.x, safeCamY, safe.z).applyMatrix4(this.cityMatrix);

      const lookAhead = (1.0 - inspectBlend) * 1.6;
      if (this.hubState && this.hubState.seqActive) {
        // Focus gently toward the glowing central golden mechanism during the 6/6 reveal without taking away player control!
        const playerLookX = ax + fwdX * lookAhead, playerLookY = ay, playerLookZ = az + fwdZ * lookAhead;
        const focusX = THREE.MathUtils.lerp(playerLookX, 64.0, 0.78);
        const focusY = THREE.MathUtils.lerp(playerLookY, 2.25, 0.78);
        const focusZ = THREE.MathUtils.lerp(playerLookZ, 0.0, 0.78);
        this._vLookTarget.set(focusX, focusY, focusZ).applyMatrix4(this.cityMatrix);
      } else {
        this._vLookTarget.set(ax + fwdX * lookAhead, ay, az + fwdZ * lookAhead).applyMatrix4(this.cityMatrix);
      }

      if (this.heroLight) {
        this.heroLight.position.set(this.playerPos.x + 0.55, this.playerPos.y + 1.98, this.playerPos.z + 1.05);
      }
      if (this._dynamicZoneLight) {
        this._dynamicZoneLight.position.set(this.playerPos.x, this.playerPos.y + 5.8, this.playerPos.z);
        this._dynamicZoneLight.intensity = 1.15;
      }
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

    playCrystalBellNote(freq = 659.25) {
      if (this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1800, now);
        lp.connect(ctx.destination);
        for (const [mult, amp, dur] of [[1.0, 0.055, 2.2], [2.0, 0.020, 1.3], [3.0, 0.008, 0.75]]) {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq * mult, now);
          g.gain.setValueAtTime(0.0005, now);
          g.gain.linearRampToValueAtTime(amp, now + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
          osc.connect(g); g.connect(lp);
          osc.start(now); osc.stop(now + dur + 0.04);
        }
      } catch {}
    }

    playAstronomicalTick(freq = 320) {
      if (this.audioMuted) return;
      try {
        const ctx = this.engine.getAudioContext(); if (!ctx) return;
        const now = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.06);
        g.gain.setValueAtTime(0.038, now);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.07);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.08);
      } catch {}
    }

    dispose() {
      this.disposed = true;
      this.stopOceanAmbience();
      window.removeEventListener('keydown', this._onKeyDown); window.removeEventListener('keyup', this._onKeyUp);
      const canvas = this.engine.renderer && this.engine.renderer.domElement;
      if (canvas && this._onCanvasDown) canvas.removeEventListener('pointerdown', this._onCanvasDown);
      if (canvas && this._onCanvasWheel) canvas.removeEventListener('wheel', this._onCanvasWheel);
      if (this._onCanvasMove) window.removeEventListener('pointermove', this._onCanvasMove);
      if (this._onCanvasUp) {
        window.removeEventListener('pointerup', this._onCanvasUp);
        window.removeEventListener('pointercancel', this._onCanvasUp);
      }
      const joyBase = document.getElementById('joystickBase');
      if (joyBase && this._onJoyDown) joyBase.removeEventListener('pointerdown', this._onJoyDown);
      if (this._onJoyMove) window.removeEventListener('pointermove', this._onJoyMove);
      if (this._onJoyUp) {
        window.removeEventListener('pointerup', this._onJoyUp);
        window.removeEventListener('pointercancel', this._onJoyUp);
      }

      for (const g of this.disposables.geoms) g.dispose();
      for (const m of this.disposables.mats) m.dispose();
      for (const t of this.disposables.texs) t.dispose();
      if (this.cityGroup && this.cityGroup.parent) this.cityGroup.parent.remove(this.cityGroup);
      if (this.cityLightsGroup && this.cityLightsGroup.parent) this.cityLightsGroup.parent.remove(this.cityLightsGroup);
    }
  }

  window.LostCityStation = LostCityStation;
})();
