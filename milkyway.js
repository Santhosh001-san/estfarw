/**
 * THE CINEMATIC FAREWELL JOURNEY — PHASE 1 ENGINE (v13.0)
 * Start the Journey -> Milky Way Galaxy -> Starfield -> Earth -> Underwater Aquarium
 *
 * Highlights:
 * - Bright Studio + Nebula PMREM Reflections & 3-Point Celestial Lighting (no dark silhouettes)
 * - Right-handed C2-smooth spline (det = +1) with flat-grade zones reserved for 2 future Earth stations
 * - Stone-ballast Railway Viaduct with split-normal bright steel rails, oak sleepers & iron rail chairs
 * - Express Steam Locomotive, Tender & Luxury Coaches with 12-spoke wheels, counterweights,
 *   coupled rods, crosshead pistons, brass pipework, recessed amber cabin windows & tail markers
 * - 5 live user-selectable Camera Views (Cinematic, Chase, Front, Side, Overhead) synced across all scenes
 * - Painted Logarithmic-Spiral Milky Way Nebula & Dust Disc + 60,000+ multi-magnitude stars & clusters
 * - Massive 155m-radius Domain-Warped Earth + Companion Moon + Stratospheric Cloud Descent
 * - Spacious 44m x 26m Panoramic Glass Aquarium Tunnel (pattern 3D fish, manta rays, sea turtles,
 *   curved-tentacle jellyfish, 3D Fresnel sunbeams, coral reefs, kelp & observation dome)
 */

(function () {
  'use strict';

  class MilkyWayGalaxy {
    constructor(containerId, options = {}) {
      this.container = document.getElementById(containerId);
      if (!this.container) {
        console.error(`[MilkyWay] Container #${containerId} not found.`);
        return;
      }

      this.isMobile = /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) || window.innerWidth < 768;
      this.qualityProfile = this.detectQualityProfile();
      this.qualityTier = this.qualityProfile.tier;
      this.frameIntervalMs = this.qualityProfile.frameIntervalMs;
      this._lastAnimTs = 0;
      this._perfMonitor = { avgMs: 16.7, slowFrames: 0, cooldownFrames: 0 };

      this.options = Object.assign({
        galaxyStarCount: this.qualityProfile.starCount,
        coreStarCount: this.qualityProfile.coreCount,
        deepStarCount: this.qualityProfile.deepCount,
        galaxyRadius: 330,
        galaxyHeight: 34,
        arms: 4,
        armSwirl: 3.35,
        onEngage: null
      }, options);

      // Core Three.js state
      this.scene = null;
      this.camera = null;
      this.renderer = null;
      this.envRenderTarget = null;
      this.clock = typeof THREE !== 'undefined' ? new THREE.Clock() : null;
      this.animId = null;
      this.isDisposed = false;
      this.useFallback2D = false;
      this.fallbackEngaged = false;

      // Audio
      this.audioCtx = null;

      // Camera & Interaction
      this.cameraMode = 'cinematic'; // 'cinematic' | 'chase' | 'front' | 'side' | 'overhead'
      this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
      this.camPosCurrent = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
      this.camLookCurrent = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
      this.camPosTarget = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
      this.camLookTarget = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;

      // Journey State Machine:
      // 'parked' | 'activating' | 'milkyway' | 'starfield' | 'earth' | 'aquarium' | 'paused_station' | 'completed'
      this.journeyState = 'parked';
      this.isEngaged = false;
      this.isPausedAtStation = false;
      this.activationTimer = 0;

      // Station 1 Exploration State (The Lost Underwater City)
      this.stationOneVisited = false;
      this.stationOneMode = 'idle'; // 'idle' | 'arriving' | 'docked' | 'exploring'
      this.station1Door = null;
      this.station1DoorOpen = 0;
      this.lostCity = null;

      // Track & Physical Kinematics
      this.masterCurve = null;
      this.totalTrackLength = 1;
      this.trainProgress = 0.088;
      this.parkedProgress = 0.088;
      this.currentLinearSpeed = 0;
      this.driveWheelRadius = 1.00;
      this.bogieWheelRadius = 0.48;
      this.driveWheelAngle = 0;
      this.bogieWheelAngle = 0;

      // Journey Landmarks & Station 1 Anchor (Station 2 replaced by continuous Underwater Fish Farewell)
      this.landmarks = {
        starfieldStart: 0.30,
        earthStart: 0.47,
        descentStart: 0.65,
        aquariumPortal: 0.74,
        aquariumEnd: 0.992
      };
      this.stationHooks = {
        stationOneU: 0.585, // Station 1 · The Lost Underwater City
        farewellStartU: 0.875 // Trigger point after Station 1 for coordinated Fish Farewell
      };

      // Scene Groups
      this.milkyWayGroup = null;
      this.galaxyDiscGroup = null;
      this.trackGroup = null;
      this.trainRoot = null;
      this.earthGroup = null;
      this.aquariumGroup = null;

      // Train Parts
      this.locomotive = null;
      this.tender = null;
      this.coaches = [];
      this.driveWheels = [];
      this.bogieWheels = [];
      this.sideRods = [];
      this.mainRods = [];
      this.crossheads = [];
      this.headlightSpot = null;
      this.headlightLensMat = null;
      this.headlightBeamMat = null;
      this.fireboxLight = null;
      this.fireboxMat = null;
      this.steamPuffs = [];

      // Celestial & Marine Refs
      this.galaxyMaterial = null;
      this.deepStarMaterial = null;
      this.clusterMaterial = null;
      this.nebulaSprites = [];
      this.dustSprites = [];
      this.galaxyPlaneMat = null;
      this.earthMesh = null;
      this.earthMat = null;
      this.cloudMesh = null;
      this.cloudMat = null;
      this.atmoMat = null;
      this.moonMesh = null;
      this.earthPos = typeof THREE !== 'undefined' ? new THREE.Vector3(740, -540, -490) : null;
      this.earthRadius = 520;
      this.cloudVeilSprites = [];
      this.cloudDescentGroup = null;
      this.cloudDeckMeshes = [];
      this.oceanSurfaceMesh = null;
      this.oceanSurfaceMat = null;
      this.fishSchools = [];
      this.mantaRays = [];
      this.seaTurtles = [];
      this.jellyfish = [];
      this.kelpBlades = [];
      this.causticBeams = [];
      this.marineParticles = null;
      this.seabedCausticTex = null;
      this.oceanChimePlayed = false;
      this.farewellState = {
        active: false,
        completed: false,
        timer: 0,
        linesShown: [false, false, false],
        whiteout: 0,
        redirected: false,
        escortFish: [],
        lightGroup: null,
        lightCoreMat: null,
        lightHaloMat: null,
        lightOuterMat: null,
        pointLight: null
      };

      // Lighting
      this.ambientLight = null;
      this.hemiLight = null;
      this.sunLight = null;
      this.rimLight = null;
      this.trainFollowLight = null;

      // Reusable temporaries
      if (typeof THREE !== 'undefined') {
        this._vPos = new THREE.Vector3();
        this._vTan = new THREE.Vector3();
        this._vLeft = new THREE.Vector3();
        this._vUp = new THREE.Vector3();
        this._vWorldUp = new THREE.Vector3(0, 1, 0);
        this._matBasis = new THREE.Matrix4();
        this._fogSpaceColor = new THREE.Color(0x02040c);
        this._fogStratColor = new THREE.Color(0x0c3468);
        this._fogSkyColor = new THREE.Color(0x165e96);
        this._fogOceanColor = new THREE.Color(0x021428);
        this._ambSpaceColor = new THREE.Color(0x465482);
        this._ambSkyColor = new THREE.Color(0x64addb);
        this._ambOceanColor = new THREE.Color(0x0c4266);
      }

      this.init();
    }

    init() {
      if (typeof THREE === 'undefined') {
        console.warn('[MilkyWay] Three.js missing; activating 2D fallback.');
        this.initCanvasFallback();
        return;
      }

      try {
        this.initRendererAndScene();
        this.createEnvironmentReflections();
        this.buildMasterTrackCurve();
        this.createMilkyWayAndStarfield();
        this.createRailwayInfrastructure();
        this.createExpressTrain();
        this.createEarthSystem();
        this.createAtmosphericCloudDeck();
        this.createOceanEntryAndAquariumWorld();

        if (!this.lostCity && typeof window.LostCityStation !== 'undefined') {
          this.lostCity = new window.LostCityStation(this);
        }

        this.updateTrainTransform(0);
        this.snapCameraToCurrentView();
        this.prewarmShaders();
        this.updateSceneVisibilityAndAtmosphere(0);

        this.bindEvents();
        this.animate();
        console.log('[MilkyWay] Phase 1 Cinematic Engine v13.0 initialized.');
      } catch (err) {
        console.warn('[MilkyWay] WebGL unavailable or failed, switching to 2D fallback:', err);
        this.initCanvasFallback();
      }
    }

    // ========================================================================
    // 1. RENDERER, 3-POINT LIGHTING & BRIGHT STUDIO/COSMIC PMREM MAP
    // ========================================================================
    getQualityPreset(tier) {
      const presets = {
        high: {
          tier: 'high', starCount: 42000, coreCount: 12000, deepCount: 5500, clusterCount: 3800,
          cloudNebula: 64, cloudDust: 56, cloudDeck: 24, reefClusters: 40, fishMult: 0.62, jellyCount: 10,
          aquariumParticles: 900, trackSamples: 780, tieStep: 1.55, earthSegs: [96, 72], cloudSegs: [80, 60],
          maxDpr: 1.5, frameIntervalMs: 0, maxAniso: 8, antialias: true,
          st1Lights: 'full', st1TexSize: 512, st1CharSkinSize: 1024
        },
        balanced: {
          tier: 'balanced', starCount: 14000, coreCount: 3800, deepCount: 2000, clusterCount: 1400,
          cloudNebula: 28, cloudDust: 24, cloudDeck: 16, reefClusters: 22, fishMult: 0.38, jellyCount: 7,
          aquariumParticles: 520, trackSamples: 700, tieStep: 1.80, earthSegs: [64, 48], cloudSegs: [52, 40],
          maxDpr: 1.25, frameIntervalMs: 20, maxAniso: 2, antialias: false,
          st1Lights: 'balanced', st1TexSize: 256, st1CharSkinSize: 512
        },
        performance: {
          tier: 'performance', starCount: 8000, coreCount: 2200, deepCount: 1100, clusterCount: 800,
          cloudNebula: 16, cloudDust: 14, cloudDeck: 10, reefClusters: 14, fishMult: 0.28, jellyCount: 5,
          aquariumParticles: 320, trackSamples: 640, tieStep: 2.05, earthSegs: [48, 36], cloudSegs: [40, 30],
          maxDpr: 1.0, frameIntervalMs: 32, maxAniso: 1, antialias: false,
          st1Lights: 'performance', st1TexSize: 256, st1CharSkinSize: 512
        }
      };
      return presets[tier] || presets.balanced;
    }

    detectQualityProfile() {
      const mem = Number(navigator.deviceMemory || 0);
      const cores = Number(navigator.hardwareConcurrency || 0);
      const dpr = window.devicePixelRatio || 1;
      const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (reduced) return this.getQualityPreset('performance');
      if (this.isMobile) {
        if ((mem > 0 && mem <= 3) || (cores > 0 && cores <= 4) || (cores === 0 && dpr <= 2 && window.innerWidth <= 420)) {
          return this.getQualityPreset('performance');
        }
        return this.getQualityPreset('balanced');
      }
      if ((mem > 0 && mem <= 2) || (cores > 0 && cores <= 2)) {
        return this.getQualityPreset('performance');
      }
      if ((mem > 0 && mem <= 4) || (cores > 0 && cores <= 4)) {
        return this.getQualityPreset('balanced');
      }
      return this.getQualityPreset('high');
    }

    setQualityTier(tier) {
      const next = this.getQualityPreset(tier);
      this.qualityProfile = next;
      this.qualityTier = next.tier;
      this.frameIntervalMs = next.frameIntervalMs;
      if (this.renderer) {
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, next.maxDpr));
        const pr = this.renderer.getPixelRatio();
        if (this.galaxyMaterial) this.galaxyMaterial.uniforms.uPixelRatio.value = pr;
        if (this.deepStarMaterial) this.deepStarMaterial.uniforms.uPixelRatio.value = pr;
        if (this.clusterMaterial) this.clusterMaterial.uniforms.uPixelRatio.value = pr;
      }
      // Adjust decorative reef/cloud particle visibility cleanly without ever modifying track or character geometry!
      if (this.nebulaSprites) {
        for (let i = 0; i < this.nebulaSprites.length; i++) {
          this.nebulaSprites[i].visible = i < next.cloudNebula + 6;
        }
      }
      if (this.dustSprites) {
        for (let i = 0; i < this.dustSprites.length; i++) {
          this.dustSprites[i].visible = i < next.cloudDust;
        }
      }
      if (this.lostCity && typeof this.lostCity.applyQualityTier === 'function') {
        this.lostCity.applyQualityTier(next.tier);
      }
      return this.qualityTier;
    }

    initRendererAndScene() {
      if (typeof THREE !== 'undefined' && THREE.Cache) THREE.Cache.enabled = true;
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x02040c);
      this.scene.fog = new THREE.FogExp2(0x02040c, 0.00014);

      this.camera = new THREE.PerspectiveCamera(48, width / height, 0.5, 7600);

      // CRITICAL: Always use precision:'highp' even on mobile — WebGL mediump (10-bit mantissa)
      // quantizes distant world vertices around x=1100, breaking train rails, wheels & 3D architecture!
      this.renderer = new THREE.WebGLRenderer({
        antialias: this.qualityProfile.antialias,
        alpha: false,
        powerPreference: 'high-performance',
        precision: 'highp'
      });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.qualityProfile.maxDpr));
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.24;

      this.renderer.domElement.id = 'milkyWayCanvas';
      this.renderer.domElement.style.position = 'absolute';
      this.renderer.domElement.style.inset = '0';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.renderer.domElement.style.display = 'block';
      this.container.appendChild(this.renderer.domElement);

      // Balanced 3-Point Celestial + Fill Lighting so train metals & Earth terrain look crisp
      this.ambientLight = new THREE.AmbientLight(0x465482, 1.15);
      this.scene.add(this.ambientLight);

      this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x241d4a, 0.95);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight(0xfff7e8, 2.45);
      this.sunLight.position.set(420, 480, -140);
      this.scene.add(this.sunLight);

      // Opposite Galactic Rim Fill so shadow flank of locomotive & coaches still shows rich sculpted depth
      this.rimLight = new THREE.DirectionalLight(0x93c5fd, 1.15);
      this.rimLight.position.set(-280, 140, -240);
      this.scene.add(this.rimLight);

      // Dynamic localized warm key-fill tracking alongside the locomotive
      this.trainFollowLight = new THREE.PointLight(0xfef3c7, 1.75, 130, 1.25);
      this.scene.add(this.trainFollowLight);

      this.milkyWayGroup = new THREE.Group();
      this.trackGroup = new THREE.Group();
      this.trainRoot = new THREE.Group();
      this.earthGroup = new THREE.Group();
      this.cloudDescentGroup = new THREE.Group();
      this.aquariumGroup = new THREE.Group();

      this.scene.add(this.milkyWayGroup);
      this.scene.add(this.trackGroup);
      this.scene.add(this.trainRoot);
      this.scene.add(this.earthGroup);
      this.scene.add(this.cloudDescentGroup);
      this.scene.add(this.aquariumGroup);
    }

    createEnvironmentReflections() {
      if (typeof THREE.PMREMGenerator === 'undefined') return;
      try {
        const w = 512;
        const h = 256;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');

        // Rich luminous sky/galactic horizon reflection bands so chrome & brass gleam realistically!
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0.0, '#1e3a8a');
        grad.addColorStop(0.28, '#3b82f6');
        grad.addColorStop(0.45, '#bae6fd');
        grad.addColorStop(0.50, '#fef3c7');
        grad.addColorStop(0.56, '#7c3aed');
        grad.addColorStop(0.76, '#1e1b4b');
        grad.addColorStop(1.0, '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        const drawBloom = (x, y, r, color) => {
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          g.addColorStop(0, color);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        };
        drawBloom(110, 96, 85, 'rgba(255, 250, 230, 0.95)');
        drawBloom(380, 108, 90, 'rgba(186, 230, 253, 0.85)');
        drawBloom(256, 145, 70, 'rgba(216, 180, 254, 0.65)');

        const envTex = new THREE.CanvasTexture(canvas);
        envTex.mapping = THREE.EquirectangularReflectionMapping;
        envTex.encoding = THREE.sRGBEncoding;

        const pmrem = new THREE.PMREMGenerator(this.renderer);
        pmrem.compileEquirectangularShader();
        this.envRenderTarget = pmrem.fromEquirectangular(envTex);
        this.scene.environment = this.envRenderTarget.texture;
        envTex.dispose();
        pmrem.dispose();
      } catch (pmremErr) {
        console.warn('[MilkyWay] Environment reflection map skipped; using direct 3-point lights:', pmremErr);
      }
    }

    // ========================================================================
    // 2. CONTINUOUS SPLINE & RIGHT-HANDED BASIS (DET = +1, STATION HOOKS)
    // ========================================================================
    buildMasterTrackCurve() {
      const waypoints = [
        // 1. Staging & Parked Start (Milky Way Outer Rim)
        new THREE.Vector3(-235, 34, 245),
        new THREE.Vector3(-165, 29, 186),
        new THREE.Vector3(-96,  24, 128), // Parked locomotive sits cleanly here
        new THREE.Vector3(-14,  21,  70), // Sweeps below tilted Milky Way core

        // 2. Milky Way Traverse
        new THREE.Vector3(76,   24,  10),
        new THREE.Vector3(175,  32, -65),

        // 3. Deep Starfield & Open Clusters -> Earth Horizon Reveal
        new THREE.Vector3(275,  44, -155),
        new THREE.Vector3(368,  46, -255),

        // 4. Giant Earth Orbital Railway (Earth centered at (740, -540, -490), R=520 -> stays over planet silhouette)
        new THREE.Vector3(460,   10, -370),
        new THREE.Vector3(645,   55, -555), // Level orbital overlook crest (future Station 1 zone)
        new THREE.Vector3(865,   15, -595), // Curving cleanly over sunlit planet (r = 578m, no overshoot past horizon)
        new THREE.Vector3(1030, -100, -525), // Touching down toward clouds (r = 528m)
        new THREE.Vector3(1110, -230, -435), // Piercing Earth surface (r = 486m < 520m, inside Earth!)

        // 5. Continuous Smooth Spiral Inside Earth Through Clouds to Interior Ocean
        new THREE.Vector3(1105, -360, -345), // r = 432m inside Earth clouds
        new THREE.Vector3(1025, -460, -290), // r = 357m above interior Ocean Horizon
        new THREE.Vector3(905,  -512, -295), // Subsea Ocean Caisson Portal INSIDE Earth (r = 257m)

        // 6. Panoramic 44m x 26m Coral Canyon Glass Aquarium Tunnel (Open Ocean Horizon Ahead)
        new THREE.Vector3(775, -526, -345),  // r = 150m
        new THREE.Vector3(650, -526, -430),  // r = 109m deep Earth interior sanctuary
        new THREE.Vector3(555, -526, -540),  // r = 192m
        new THREE.Vector3(495, -526, -660),  // r = 298m continuous underwater farewell corridor
        new THREE.Vector3(465, -526, -770)   // r = 393m open deep ocean light horizon inside Earth
      ];

      this.masterCurve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.5);
      this.masterCurve.arcLengthDivisions = 1200;
      this.totalTrackLength = this.masterCurve.getLength();

      const findNearestU = (targetVec) => {
        let bestU = 0;
        let bestDist = Infinity;
        const steps = 600;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const p = this.masterCurve.getPointAt(u);
          const d = p.distanceToSquared(targetVec);
          if (d < bestDist) {
            bestDist = d;
            bestU = u;
          }
        }
        return bestU;
      };

      this.parkedProgress = findNearestU(waypoints[2]);
      this.trainProgress = this.parkedProgress;
      this.landmarks.starfieldStart = findNearestU(waypoints[6]);
      this.landmarks.earthStart = findNearestU(waypoints[7]);
      this.landmarks.descentStart = findNearestU(waypoints[10]);
      this.landmarks.surfaceCrossU = findNearestU(waypoints[11]);
      this.landmarks.aquariumPortal = findNearestU(waypoints[15]);
      this.landmarks.aquariumEnd = 0.992;

      // Station 1 located in underwater aquarium sanctuary; followed continuously by Underwater Fish Farewell
      this.stationHooks.stationOneU = findNearestU(waypoints[17]);
      this.stationHooks.farewellStartU = Math.min(0.90, this.stationHooks.stationOneU + 0.015);
    }

    /**
     * Strictly right-handed orthonormal frame:
     *   local +X = targetLeft = normalize(worldUp x tan)
     *   local +Y = targetUp   = normalize(tan x left)
     *   local +Z = targetTan
     * det([left, up, tan]) === +1.0000
     */
    getCurveBasis(u, targetPos, targetTan, targetLeft, targetUp) {
      const cu = Math.max(0.0005, Math.min(0.9995, u));
      this.masterCurve.getPointAt(cu, targetPos);
      this.masterCurve.getTangentAt(cu, targetTan).normalize();
      targetLeft.crossVectors(this._vWorldUp, targetTan);
      if (targetLeft.lengthSq() < 0.0001) {
        targetLeft.set(1, 0, 0);
      } else {
        targetLeft.normalize();
      }
      targetUp.crossVectors(targetTan, targetLeft).normalize();
    }

    // ========================================================================
    // 3. PAINTED LOGARITHMIC-SPIRAL MILKY WAY + STARFIELD CLUSTERS
    // ========================================================================
    createMilkyWayAndStarfield() {
      const discGroup = new THREE.Group();
      discGroup.position.set(-10, -14, -55);
      discGroup.rotation.set(0.45, 0.22, -0.24);
      this.milkyWayGroup.add(discGroup);
      this.galaxyDiscGroup = discGroup;

      // A. Continuous High-Resolution Painted Spiral Nebula & Dark Dust-Lane Disc Plane
      this.createPaintedSpiralNebulaDisc(discGroup);

      // B. Deep Sky-Vault Background Stars
      const deepCount = this.options.deepStarCount;
      const deepPos = new Float32Array(deepCount * 3);
      const deepCol = new Float32Array(deepCount * 3);
      const deepSize = new Float32Array(deepCount);
      const deepSeed = new Float32Array(deepCount);

      const vaultPalette = [
        new THREE.Color(0xdbeafe),
        new THREE.Color(0xfef9c3),
        new THREE.Color(0xffffff),
        new THREE.Color(0xfdba74),
        new THREE.Color(0xd8b4fe),
        new THREE.Color(0xbae6fd)
      ];

      for (let i = 0; i < deepCount; i++) {
        const i3 = i * 3;
        const r = 1400 + Math.random() * 1500;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        deepPos[i3]     = r * Math.sin(phi) * Math.cos(theta) + 280;
        deepPos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        deepPos[i3 + 2] = r * Math.cos(phi) - 320;

        const c = vaultPalette[i % vaultPalette.length];
        deepCol[i3] = c.r;
        deepCol[i3 + 1] = c.g;
        deepCol[i3 + 2] = c.b;
        deepSize[i] = 1.5 + Math.pow(Math.random(), 2.8) * 5.2;
        deepSeed[i] = Math.random() * 60.0;
      }

      const deepGeom = new THREE.BufferGeometry();
      deepGeom.setAttribute('position', new THREE.BufferAttribute(deepPos, 3));
      deepGeom.setAttribute('color', new THREE.BufferAttribute(deepCol, 3));
      deepGeom.setAttribute('aSize', new THREE.BufferAttribute(deepSize, 1));
      deepGeom.setAttribute('aSeed', new THREE.BufferAttribute(deepSeed, 1));

      this.deepStarMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: this.renderer.getPixelRatio() },
          uOpacity: { value: 1.0 }
        },
        vertexShader: `
          uniform float uTime;
          uniform float uPixelRatio;
          attribute float aSize;
          attribute float aSeed;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vColor = color;
            vTwinkle = 0.72 + 0.28 * sin(uTime * 1.85 + aSeed);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(aSize * uPixelRatio * (1350.0 / max(220.0, -mv.z)), 1.5, 14.0);
          }
        `,
        fragmentShader: `
          uniform float uOpacity;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vec2 uv = gl_PointCoord - 0.5;
            float d = length(uv);
            if (d > 0.5) discard;
            float core = exp(-d * d * 42.0);
            float halo = exp(-d * d * 10.0) * 0.38;
            float intensity = (core + halo) * vTwinkle * uOpacity;
            gl_FragColor = vec4(mix(vColor * 1.35, vec3(1.0), core * 0.55) * intensity, intensity);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true
      });
      const deepVault = new THREE.Points(deepGeom, this.deepStarMaterial);
      deepVault.frustumCulled = false;
      this.milkyWayGroup.add(deepVault);

      // C. Multi-Scale Spiral Milky Way Starfield + Galactic Core Bulge
      const total = this.options.galaxyStarCount + this.options.coreStarCount;
      const pos = new Float32Array(total * 3);
      const col = new Float32Array(total * 3);
      const sizes = new Float32Array(total);
      const seeds = new Float32Array(total);
      const speeds = new Float32Array(total);
      const flareFlag = new Float32Array(total);

      const cCoreHot   = new THREE.Color(0xfffbeb);
      const cCoreGold  = new THREE.Color(0xfbbf24);
      const cCoreAmber = new THREE.Color(0xf97316);
      const cArmCyan   = new THREE.Color(0x7dd3fc);
      const cArmBlue   = new THREE.Color(0x93c5fd);
      const cArmViolet = new THREE.Color(0xc4b5fd);
      const cArmRose   = new THREE.Color(0xf472b6);

      const radius = this.options.galaxyRadius;
      const arms = this.options.arms;
      const swirl = this.options.armSwirl;

      for (let i = 0; i < this.options.galaxyStarCount; i++) {
        const i3 = i * 3;
        const distNorm = Math.pow(Math.random(), 1.48);
        const r = 12 + distNorm * radius;
        const armIndex = i % arms;
        const armBase = (armIndex * Math.PI * 2) / arms;
        const theta = armBase + Math.log(r / 12 + 1) * swirl;

        const scatterAngle = (Math.random() - 0.5) * (0.24 + distNorm * 0.42);
        const finalAngle = theta + scatterAngle;
        const radialJitter = (Math.random() - 0.5) * (8 + r * 0.13);
        const rr = Math.max(6, r + radialJitter);
        const y = (Math.random() - 0.5) * this.options.galaxyHeight * Math.exp(-distNorm * 1.2);

        pos[i3]     = Math.cos(finalAngle) * rr;
        pos[i3 + 1] = y;
        pos[i3 + 2] = Math.sin(finalAngle) * rr;

        const starCol = new THREE.Color();
        const hueRand = Math.random();
        if (distNorm < 0.25) {
          starCol.copy(cCoreGold).lerp(cArmViolet, (distNorm / 0.25) * 0.55);
        } else if (hueRand < 0.36) {
          starCol.copy(cArmCyan).lerp(cArmBlue, Math.random());
        } else if (hueRand < 0.72) {
          starCol.copy(cArmBlue).lerp(cArmViolet, Math.random());
        } else if (hueRand < 0.90) {
          starCol.copy(cArmRose).lerp(cArmViolet, 0.45);
        } else {
          starCol.copy(cCoreHot);
        }

        col[i3] = starCol.r;
        col[i3 + 1] = starCol.g;
        col[i3 + 2] = starCol.b;

        const isBeacon = Math.random() > 0.974;
        sizes[i] = isBeacon ? (4.8 + Math.random() * 4.2) : (1.2 + Math.pow(Math.random(), 2.2) * 3.2);
        flareFlag[i] = isBeacon ? 1.0 : 0.0;
        seeds[i] = Math.random() * 100.0;
        speeds[i] = 0.052 / (Math.sqrt(rr * 0.04) + 0.5);
      }

      const coreOffset = this.options.galaxyStarCount;
      for (let j = 0; j < this.options.coreStarCount; j++) {
        const idx = (coreOffset + j) * 3;
        const rr = Math.pow(Math.random(), 2.2) * 58;
        const phi = Math.acos(2 * Math.random() - 1);
        const lam = Math.random() * Math.PI * 2;

        pos[idx]     = rr * Math.sin(phi) * Math.cos(lam) * 1.25;
        pos[idx + 1] = rr * Math.sin(phi) * Math.sin(lam) * 0.48;
        pos[idx + 2] = rr * Math.cos(phi) * 1.25;

        const cMix = Math.random();
        const c = cMix < 0.48 ? cCoreHot : (cMix < 0.82 ? cCoreGold : cCoreAmber);
        col[idx] = c.r;
        col[idx + 1] = c.g;
        col[idx + 2] = c.b;

        sizes[coreOffset + j] = 1.8 + Math.random() * 3.8;
        flareFlag[coreOffset + j] = Math.random() > 0.97 ? 1.0 : 0.0;
        seeds[coreOffset + j] = Math.random() * 100.0;
        speeds[coreOffset + j] = 0.032;
      }

      const galGeom = new THREE.BufferGeometry();
      galGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      galGeom.setAttribute('color', new THREE.BufferAttribute(col, 3));
      galGeom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      galGeom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
      galGeom.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
      galGeom.setAttribute('aFlare', new THREE.BufferAttribute(flareFlag, 1));

      this.galaxyMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: this.renderer.getPixelRatio() },
          uFade: { value: 1.0 }
        },
        vertexShader: `
          uniform float uTime;
          uniform float uPixelRatio;
          attribute float aSize;
          attribute float aSeed;
          attribute float aSpeed;
          attribute float aFlare;
          varying vec3 vColor;
          varying float vTwinkle;
          varying float vFlare;
          void main() {
            vColor = color;
            vFlare = aFlare;
            float ang = uTime * aSpeed * 0.11;
            float ca = cos(ang);
            float sa = sin(ang);
            vec3 p = vec3(position.x * ca - position.z * sa, position.y, position.x * sa + position.z * ca);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            vTwinkle = 0.78 + 0.22 * sin(uTime * 2.1 + aSeed);
            float pt = aSize * uPixelRatio * (310.0 / max(18.0, -mv.z)) * vTwinkle;
            gl_PointSize = clamp(pt, 1.2, 26.0);
          }
        `,
        fragmentShader: `
          uniform float uFade;
          varying vec3 vColor;
          varying float vTwinkle;
          varying float vFlare;
          void main() {
            vec2 uv = gl_PointCoord - 0.5;
            float d = length(uv);
            if (d > 0.5) discard;
            float core = exp(-d * d * 48.0);
            float halo = exp(-d * d * 11.5) * 0.34;
            float spike = 0.0;
            if (vFlare > 0.5) {
              float sx = exp(-abs(uv.y) * 32.0) * exp(-abs(uv.x) * 5.2);
              float sy = exp(-abs(uv.x) * 32.0) * exp(-abs(uv.y) * 5.2);
              spike = (sx + sy) * 0.55;
            }
            float brightness = (core + halo + spike) * vTwinkle * uFade;
            vec3 finalCol = mix(vColor * 1.38, vec3(1.0), core * 0.55);
            gl_FragColor = vec4(finalCol * brightness, brightness);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true
      });

      const galaxyPoints = new THREE.Points(galGeom, this.galaxyMaterial);
      galaxyPoints.frustumCulled = false;
      discGroup.add(galaxyPoints);

      // D. Volumetric 3D Nebula Pockets + Dark Cosmic Dust Lanes + Foreground Open Star Clusters
      this.createSpiralNebulaAndDust(discGroup);
      this.createStarfieldClusters();
    }

    createPaintedSpiralNebulaDisc(discGroup) {
      // Smooth continuous procedural galactic spiral & dust rifts on translucent horizontal disc layers
      const size = 512;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      const img = ctx.createImageData(size, size);
      const half = size * 0.5;

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const dx = (x - half) / half;
          const dy = (y - half) / half;
          const r = Math.hypot(dx, dy);
          if (r >= 1.0) continue;

          const ang = Math.atan2(dy, dx);
          const armPhase = Math.cos(4.0 * (ang - Math.log(r * 14.0 + 1.0) * 0.85));
          const filament = Math.sin(ang * 8.0 - r * 12.0) * 0.35 + Math.cos(dx * 16.0 + dy * 14.0) * 0.25;
          const radialFade = Math.pow(1.0 - r, 1.55);
          const coreGlow = Math.exp(-r * r * 14.0);
          const armMask = Math.max(0, 0.45 + 0.55 * armPhase + filament * 0.25) * radialFade;

          const rr = Math.min(255, Math.floor(coreGlow * 255 + armMask * (110 + 95 * Math.max(0, 1 - r * 1.4))));
          const gg = Math.min(255, Math.floor(coreGlow * 215 + armMask * (135 + 45 * Math.sin(r * 4.0))));
          const bb = Math.min(255, Math.floor(coreGlow * 150 + armMask * (225 - r * 60)));
          const aa = Math.min(220, Math.floor((coreGlow * 0.85 + armMask * 0.42) * 255 * (1.0 - r)));

          const idx = (y * size + x) * 4;
          img.data[idx] = rr;
          img.data[idx + 1] = gg;
          img.data[idx + 2] = bb;
          img.data[idx + 3] = aa;
        }
      }
      ctx.putImageData(img, 0, 0);

      const discTex = new THREE.CanvasTexture(c);
      discTex.encoding = THREE.sRGBEncoding;

      this.galaxyPlaneMat = new THREE.MeshBasicMaterial({
        map: discTex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });

      const diameter = this.options.galaxyRadius * 2.15;
      const layer1 = new THREE.Mesh(new THREE.PlaneGeometry(diameter, diameter), this.galaxyPlaneMat);
      layer1.rotation.x = -Math.PI / 2;
      discGroup.add(layer1);

      const layer2 = new THREE.Mesh(new THREE.PlaneGeometry(diameter * 0.78, diameter * 0.78), this.galaxyPlaneMat);
      layer2.rotation.x = -Math.PI / 2;
      layer2.rotation.z = 0.35;
      layer2.position.y = 2.0;
      discGroup.add(layer2);
    }

    createSpiralNebulaAndDust(discGroup) {
      const makeCloudTex = (innerColor, midColor, seedOffset) => {
        const size = 256;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, size, size);

        for (let b = 0; b < 14; b++) {
          const ang = (b * 2.4 + seedOffset) % (Math.PI * 2);
          const dist = (b === 0) ? 0 : (14 + ((b * 19) % 48));
          const cx = size / 2 + Math.cos(ang) * dist;
          const cy = size / 2 + Math.sin(ang) * dist;
          const rad = 42 + ((b * 13) % 52);
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          g.addColorStop(0.0, innerColor);
          g.addColorStop(0.45, midColor);
          g.addColorStop(1.0, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.encoding = THREE.sRGBEncoding;
        return tex;
      };

      const nebulaTextures = [
        makeCloudTex('rgba(255, 224, 150, 0.20)', 'rgba(245, 158, 11, 0.06)', 0.4),
        makeCloudTex('rgba(167, 139, 250, 0.16)', 'rgba(79, 70, 229, 0.05)', 1.7),
        makeCloudTex('rgba(103, 232, 249, 0.15)', 'rgba(14, 116, 144, 0.05)', 3.1),
        makeCloudTex('rgba(244, 114, 182, 0.14)', 'rgba(157, 23, 77, 0.04)', 4.5)
      ];

      const mats = nebulaTextures.map(t => new THREE.SpriteMaterial({
        map: t,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));

      for (let k = 0; k < 6; k++) {
        const sp = new THREE.Sprite(mats[0]);
        const s = 100 + k * 15;
        sp.scale.set(s * 1.4, s * 0.85, 1);
        sp.position.set((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 24);
        this.nebulaSprites.push(sp);
        discGroup.add(sp);
      }

      const cloudCount = this.qualityProfile.cloudNebula;
      for (let i = 0; i < cloudCount; i++) {
        const arm = i % this.options.arms;
        const distNorm = 0.14 + Math.random() * 0.82;
        const r = distNorm * this.options.galaxyRadius;
        const theta = (arm * Math.PI * 2) / this.options.arms + Math.log(r / 12 + 1) * this.options.armSwirl;
        const sp = new THREE.Sprite(mats[(i % 3) + 1]);
        const sc = 46 + Math.random() * 62;
        sp.scale.set(sc * 1.35, sc * 0.85, 1);
        sp.position.set(
          Math.cos(theta) * r + (Math.random() - 0.5) * 24,
          (Math.random() - 0.5) * 14,
          Math.sin(theta) * r + (Math.random() - 0.5) * 24
        );
        this.nebulaSprites.push(sp);
        discGroup.add(sp);
      }

      const dustTex = makeCloudTex('rgba(4, 6, 16, 0.62)', 'rgba(8, 11, 26, 0.25)', 2.9);
      const dustMat = new THREE.SpriteMaterial({
        map: dustTex,
        transparent: true,
        opacity: 0.65,
        blending: THREE.NormalBlending,
        depthWrite: false
      });
      const dustCount = this.qualityProfile.cloudDust;
      for (let d = 0; d < dustCount; d++) {
        const arm = d % this.options.arms;
        const distNorm = 0.12 + Math.random() * 0.72;
        const r = distNorm * this.options.galaxyRadius;
        const theta = (arm * Math.PI * 2) / this.options.arms + Math.log(r / 12 + 1) * this.options.armSwirl - 0.16;
        const dsp = new THREE.Sprite(dustMat);
        const sc = 38 + Math.random() * 52;
        dsp.scale.set(sc * 1.4, sc * 0.75, 1);
        dsp.position.set(
          Math.cos(theta) * r + (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 8,
          Math.sin(theta) * r + (Math.random() - 0.5) * 14
        );
        this.dustSprites.push(dsp);
        discGroup.add(dsp);
      }
    }

    createStarfieldClusters() {
      const count = this.qualityProfile.clusterCount;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const seeds = new Float32Array(count);

      const clusterCenters = [
        new THREE.Vector3(145, 48, -28),
        new THREE.Vector3(245, 72, -110),
        new THREE.Vector3(315, 36, -195),
        new THREE.Vector3(395, 98, -270),
        new THREE.Vector3(455, 150, -310)
      ];

      const colors = [
        new THREE.Color(0x93c5fd),
        new THREE.Color(0xe0f2fe),
        new THREE.Color(0xfef08a),
        new THREE.Color(0xd8b4fe),
        new THREE.Color(0x67e8f9)
      ];

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        if (i < count * 0.48) {
          const center = clusterCenters[i % clusterCenters.length];
          const rr = Math.pow(Math.random(), 1.55) * 78;
          const th = Math.random() * Math.PI * 2;
          const ph = Math.acos(2 * Math.random() - 1);
          pos[i3]     = center.x + rr * Math.sin(ph) * Math.cos(th);
          pos[i3 + 1] = center.y + rr * Math.sin(ph) * Math.sin(th) * 0.72;
          pos[i3 + 2] = center.z + rr * Math.cos(ph);
        } else {
          const u = 0.05 + Math.random() * 0.65;
          const pt = this.masterCurve.getPointAt(u);
          const angle = Math.random() * Math.PI * 2;
          const dist = 28 + Math.random() * 165;
          pos[i3]     = pt.x + Math.cos(angle) * dist;
          pos[i3 + 1] = pt.y + Math.sin(angle) * dist * 0.78;
          pos[i3 + 2] = pt.z + (Math.random() - 0.5) * 85;
        }

        const c = colors[i % colors.length];
        col[i3] = c.r;
        col[i3 + 1] = c.g;
        col[i3 + 2] = c.b;
        sizes[i] = 2.0 + Math.pow(Math.random(), 2.1) * 5.6;
        seeds[i] = Math.random() * 60.0;
      }

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

      this.clusterMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: this.renderer.getPixelRatio() },
          uFade: { value: 1.0 }
        },
        vertexShader: `
          uniform float uTime;
          uniform float uPixelRatio;
          attribute float aSize;
          attribute float aSeed;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vColor = color;
            vTwinkle = 0.75 + 0.25 * sin(uTime * 2.5 + aSeed);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = clamp(aSize * uPixelRatio * (270.0 / max(12.0, -mv.z)) * vTwinkle, 1.4, 26.0);
          }
        `,
        fragmentShader: `
          uniform float uFade;
          varying vec3 vColor;
          varying float vTwinkle;
          void main() {
            vec2 uv = gl_PointCoord - 0.5;
            float d = length(uv);
            if (d > 0.5) discard;
            float core = exp(-d * d * 42.0);
            float halo = exp(-d * d * 10.0) * 0.40;
            float b = (core + halo) * vTwinkle * uFade;
            gl_FragColor = vec4(mix(vColor * 1.4, vec3(1.0), core * 0.5) * b, b);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true
      });

      const pts = new THREE.Points(geom, this.clusterMaterial);
      pts.frustumCulled = false;
      this.milkyWayGroup.add(pts);
    }

    // ========================================================================
    // 4. ARCHITECTURAL BALLAST VIADUCT TRACK & SPLIT-NORMAL STEEL RAILS
    // ========================================================================
    createSleeperTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4e3928';
      ctx.fillRect(0, 0, 256, 64);

      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 20, 13, 0.45)' : 'rgba(98, 72, 50, 0.35)';
        ctx.fillRect(0, (i * 3.1) % 64, 256, 2);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createBallastTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#242b38';
      ctx.fillRect(0, 0, 256, 256);

      for (let i = 0; i < 650; i++) {
        const x = (i * 73) % 256;
        const y = (i * 139) % 256;
        const shade = 30 + (i % 35);
        ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
        ctx.fillRect(x, y, 4, 4);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createRailwayInfrastructure() {
      const GAUGE = 2.0; // Wheels sit centered on x = +/- 1.0
      const halfG = GAUGE * 0.5;
      const samples = this.qualityProfile ? this.qualityProfile.trackSamples : 820;

      const buildSweptBoxStrip = (xOffset, halfW, yBottom, yTop, includeUV) => {
        const profile = [
          [xOffset - halfW, yBottom],
          [xOffset + halfW, yBottom],
          [xOffset + halfW, yTop],
          [xOffset - halfW, yTop]
        ];
        const faceCount = 4;
        const pos = new Float32Array(samples * faceCount * 6 * 3);
        const uvs = includeUV ? new Float32Array(samples * faceCount * 6 * 2) : null;
        const p0 = new THREE.Vector3(), t0 = new THREE.Vector3(), l0 = new THREE.Vector3(), u0 = new THREE.Vector3();
        const p1 = new THREE.Vector3(), t1 = new THREE.Vector3(), l1 = new THREE.Vector3(), u1 = new THREE.Vector3();
        let ptr = 0;
        let uvPtr = 0;

        const pushTri = (a, b, c) => {
          pos[ptr++] = a.x; pos[ptr++] = a.y; pos[ptr++] = a.z;
          pos[ptr++] = b.x; pos[ptr++] = b.y; pos[ptr++] = b.z;
          pos[ptr++] = c.x; pos[ptr++] = c.y; pos[ptr++] = c.z;
        };

        const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3(), vD = new THREE.Vector3();

        for (let i = 0; i < samples; i++) {
          this.getCurveBasis(i / samples, p0, t0, l0, u0);
          this.getCurveBasis((i + 1) / samples, p1, t1, l1, u1);

          for (let f = 0; f < 4; f++) {
            const fn = (f + 1) % 4;
            const lxA = profile[f][0], uyA = profile[f][1];
            const lxB = profile[fn][0], uyB = profile[fn][1];

            vA.copy(p0).addScaledVector(l0, lxA).addScaledVector(u0, uyA);
            vB.copy(p0).addScaledVector(l0, lxB).addScaledVector(u0, uyB);
            vC.copy(p1).addScaledVector(l1, lxA).addScaledVector(u1, uyA);
            vD.copy(p1).addScaledVector(l1, lxB).addScaledVector(u1, uyB);

            pushTri(vA, vB, vD);
            pushTri(vA, vD, vC);
            if (includeUV) {
              const u0v = (i / samples) * 180.0;
              const u1v = ((i + 1) / samples) * 180.0;
              uvs[uvPtr++] = 0; uvs[uvPtr++] = u0v;
              uvs[uvPtr++] = 1; uvs[uvPtr++] = u0v;
              uvs[uvPtr++] = 1; uvs[uvPtr++] = u1v;
              uvs[uvPtr++] = 0; uvs[uvPtr++] = u0v;
              uvs[uvPtr++] = 1; uvs[uvPtr++] = u1v;
              uvs[uvPtr++] = 0; uvs[uvPtr++] = u1v;
            }
          }
        }

        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        if (includeUV) geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
        geom.computeVertexNormals();
        return geom;
      };

      // Crushed Basalt Track Ballast & Viaduct Deck (grounds the sleepers physically, zero floating ties!)
      const ballastMat = new THREE.MeshStandardMaterial({
        map: this.createBallastTexture(),
        roughness: 0.90,
        metalness: 0.12
      });
      const ballastDeck = new THREE.Mesh(buildSweptBoxStrip(0, 2.15, -0.78, -0.44, true), ballastMat);
      ballastDeck.frustumCulled = false;
      this.trackGroup.add(ballastDeck);

      // Brushed Dark-Steel Viaduct Side Curbs & Longitudinal Girders
      const girderMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.72,
        roughness: 0.36
      });
      for (const side of [-2.28, 2.28]) {
        const curb = new THREE.Mesh(buildSweptBoxStrip(side, 0.16, -0.92, -0.34, false), girderMat);
        curb.frustumCulled = false;
        this.trackGroup.add(curb);
      }

      // Twin Precision I-Beam Steel Rails (Running head top sits exactly at y = 0.00!)
      const brightRailMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        metalness: 0.92,
        roughness: 0.15,
        envMapIntensity: 1.75
      });
      const webMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.78,
        roughness: 0.44
      });

      for (const side of [-halfG, halfG]) {
        const headMesh = new THREE.Mesh(buildSweptBoxStrip(side, 0.095, -0.075, 0.00, false), brightRailMat);
        const webMesh = new THREE.Mesh(buildSweptBoxStrip(side, 0.045, -0.26, -0.075, false), webMat);
        const footMesh = new THREE.Mesh(buildSweptBoxStrip(side, 0.145, -0.33, -0.26, false), webMat);
        headMesh.frustumCulled = false;
        webMesh.frustumCulled = false;
        footMesh.frustumCulled = false;
        this.trackGroup.add(headMesh, webMesh, footMesh);
      }

      // Instanced Oak Timber Sleepers + Iron Rail Chairs
      const tieCount = Math.min(2400, Math.floor(this.totalTrackLength / (this.qualityProfile ? this.qualityProfile.tieStep : 1.45)));
      const tieGeom = new THREE.BoxGeometry(3.32, 0.16, 0.40);
      const tieMat = new THREE.MeshStandardMaterial({
        map: this.createSleeperTexture(),
        roughness: 0.84,
        metalness: 0.10
      });
      const tieInst = new THREE.InstancedMesh(tieGeom, tieMat, tieCount);
      tieInst.frustumCulled = false;

      const clipGeom = new THREE.BoxGeometry(0.40, 0.06, 0.44);
      const clipMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.84,
        roughness: 0.28
      });
      const clipInstL = new THREE.InstancedMesh(clipGeom, clipMat, tieCount);
      const clipInstR = new THREE.InstancedMesh(clipGeom, clipMat, tieCount);
      clipInstL.frustumCulled = false;
      clipInstR.frustumCulled = false;

      const markerCount = Math.floor(tieCount / 12);
      const markerGeom = new THREE.CylinderGeometry(0.06, 0.08, 0.10, 8);
      const markerMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const markerInstL = new THREE.InstancedMesh(markerGeom, markerMat, markerCount);
      const markerInstR = new THREE.InstancedMesh(markerGeom, markerMat, markerCount);
      markerInstL.frustumCulled = false;
      markerInstR.frustumCulled = false;

      const dummy = new THREE.Object3D();
      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      const bMat = new THREE.Matrix4();

      for (let i = 0; i < tieCount; i++) {
        const frac = (i + 0.5) / tieCount;
        this.getCurveBasis(frac, p, t, l, u);
        bMat.makeBasis(l, u, t);
        dummy.quaternion.setFromRotationMatrix(bMat);

        dummy.position.copy(p).addScaledVector(u, -0.40);
        dummy.updateMatrix();
        tieInst.setMatrixAt(i, dummy.matrix);

        dummy.position.copy(p).addScaledVector(u, -0.32).addScaledVector(l, halfG);
        dummy.updateMatrix();
        clipInstL.setMatrixAt(i, dummy.matrix);

        dummy.position.copy(p).addScaledVector(u, -0.32).addScaledVector(l, -halfG);
        dummy.updateMatrix();
        clipInstR.setMatrixAt(i, dummy.matrix);
      }

      for (let m = 0; m < markerCount; m++) {
        const frac = ((m * 12) + 0.5) / tieCount;
        this.getCurveBasis(frac, p, t, l, u);
        bMat.makeBasis(l, u, t);
        dummy.quaternion.setFromRotationMatrix(bMat);

        dummy.position.copy(p).addScaledVector(u, -0.29).addScaledVector(l, 2.28);
        dummy.updateMatrix();
        markerInstL.setMatrixAt(m, dummy.matrix);

        dummy.position.copy(p).addScaledVector(u, -0.29).addScaledVector(l, -2.28);
        dummy.updateMatrix();
        markerInstR.setMatrixAt(m, dummy.matrix);
      }

      tieInst.instanceMatrix.needsUpdate = true;
      clipInstL.instanceMatrix.needsUpdate = true;
      clipInstR.instanceMatrix.needsUpdate = true;
      markerInstL.instanceMatrix.needsUpdate = true;
      markerInstR.instanceMatrix.needsUpdate = true;
      this.trackGroup.add(tieInst, clipInstL, clipInstR, markerInstL, markerInstR);
    }

    // ========================================================================
    // 5. HIGH-CRAFT 3D EXPRESS LOCOMOTIVE, TENDER & PASSENGER COACHES
    // ========================================================================
    createHullDetailTexture(baseHex, accentStripe) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);

      for (let x = 0; x < 256; x += 64) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.fillRect(x, 0, 2, 256);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
        ctx.fillRect(x + 2, 0, 2, 256);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        for (let y = 12; y < 256; y += 20) {
          ctx.fillRect(x + 6, y, 2, 2);
          ctx.fillRect(x + 56, y, 2, 2);
        }
      }

      if (accentStripe) {
        ctx.fillStyle = accentStripe;
        ctx.fillRect(0, 212, 256, 10);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createExpressTrain() {
      const navyTex = this.createHullDetailTexture('#1e3a8a', '#fbbf24');
      const boilerTex = this.createHullDetailTexture('#172554', null);

      // Painted automotive lacquer uses moderate metalness (0.28) so directional & fill light show rich color!
      const mats = {
        navyEnamel: new THREE.MeshStandardMaterial({
          map: navyTex,
          color: 0xffffff,
          metalness: 0.28,
          roughness: 0.28,
          envMapIntensity: 1.35
        }),
        boilerEnamel: new THREE.MeshStandardMaterial({
          map: boilerTex,
          color: 0xffffff,
          metalness: 0.34,
          roughness: 0.26,
          envMapIntensity: 1.45
        }),
        gunmetal: new THREE.MeshStandardMaterial({
          color: 0x3b4458,
          metalness: 0.72,
          roughness: 0.32,
          envMapIntensity: 1.45
        }),
        crimsonTrim: new THREE.MeshStandardMaterial({
          color: 0xb91c1c,
          metalness: 0.26,
          roughness: 0.30,
          envMapIntensity: 1.3
        }),
        brass: new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          metalness: 0.88,
          roughness: 0.18,
          envMapIntensity: 1.8
        }),
        copperPipe: new THREE.MeshStandardMaterial({
          color: 0xd97706,
          metalness: 0.85,
          roughness: 0.22,
          envMapIntensity: 1.6
        }),
        chrome: new THREE.MeshStandardMaterial({
          color: 0xf1f5f9,
          metalness: 0.92,
          roughness: 0.14,
          envMapIntensity: 1.75
        }),
        coal: new THREE.MeshStandardMaterial({
          color: 0x161c28,
          metalness: 0.18,
          roughness: 0.88
        }),
        slateRoof: new THREE.MeshStandardMaterial({
          color: 0x2a364a,
          metalness: 0.32,
          roughness: 0.48
        }),
        warmGlass: new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.65,
          roughness: 0.10,
          metalness: 0.15
        }),
        rubyGlow: new THREE.MeshStandardMaterial({
          color: 0xfca5a5,
          emissive: 0xef4444,
          emissiveIntensity: 1.9,
          roughness: 0.18
        })
      };

      this.locomotive = this.buildDetailedLocomotive(mats);
      this.tender = this.buildDetailedTender(mats);
      const coach1 = this.buildDetailedCoach(mats, false);
      const coach2 = this.buildDetailedCoach(mats, true);

      this.coaches = [coach1, coach2];
      this.trainRoot.add(this.locomotive, this.tender, coach1, coach2);
    }

    buildWheelPair(radius, width, mats, isDriving) {
      const pair = new THREE.Group();
      const HALF_GAUGE = 1.0;

      const makeWheel = (sideSign) => {
        const wGroup = new THREE.Group();

        const tire = new THREE.Mesh(
          new THREE.CylinderGeometry(radius, radius, width, 28, 1, true),
          mats.chrome
        );
        tire.rotation.z = Math.PI / 2;
        wGroup.add(tire);

        const rimRing = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 0.90, radius * 0.09, 8, 28),
          isDriving ? mats.crimsonTrim : mats.gunmetal
        );
        rimRing.rotation.y = Math.PI / 2;
        wGroup.add(rimRing);

        const spokeCount = isDriving ? 12 : 8;
        const spokeLen = radius * 0.86;
        const spokeGeom = new THREE.BoxGeometry(width * 0.45, spokeLen * 2, 0.058);
        for (let s = 0; s < spokeCount / 2; s++) {
          const sp = new THREE.Mesh(spokeGeom, isDriving ? mats.crimsonTrim : mats.gunmetal);
          sp.rotation.x = (s / (spokeCount / 2)) * Math.PI;
          wGroup.add(sp);
        }

        const flange = new THREE.Mesh(
          new THREE.TorusGeometry(radius + 0.035, 0.045, 6, 28),
          mats.chrome
        );
        flange.rotation.y = Math.PI / 2;
        flange.position.x = -sideSign * (width * 0.46);
        wGroup.add(flange);

        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, width * 0.92, 16),
          isDriving ? mats.crimsonTrim : mats.gunmetal
        );
        hub.rotation.z = Math.PI / 2;
        wGroup.add(hub);

        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.14, radius * 0.14, width + 0.05, 14),
          mats.brass
        );
        cap.rotation.z = Math.PI / 2;
        wGroup.add(cap);

        if (isDriving) {
          const cw = new THREE.Mesh(
            new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, width * 0.72, 14, 1, false, -0.75, 1.5),
            mats.crimsonTrim
          );
          cw.rotation.z = Math.PI / 2;
          wGroup.add(cw);

          const crankBoss = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.15, width * 0.85, 12),
            mats.crimsonTrim
          );
          crankBoss.rotation.z = Math.PI / 2;
          crankBoss.position.set(0, -0.46, 0);
          wGroup.add(crankBoss);

          const pin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.068, 0.068, 0.20, 12),
            mats.chrome
          );
          pin.rotation.z = Math.PI / 2;
          pin.position.set(sideSign * (width * 0.5 + 0.07), -0.46, 0);
          wGroup.add(pin);
        }

        wGroup.position.x = sideSign * HALF_GAUGE;
        return wGroup;
      };

      const wL = makeWheel(1);
      const wR = makeWheel(-1);
      const axle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, HALF_GAUGE * 2, 12),
        mats.gunmetal
      );
      axle.rotation.z = Math.PI / 2;

      pair.add(wL, wR, axle);
      return pair;
    }

    buildDetailedLocomotive(mats) {
      const loco = new THREE.Group();

      // Chassis Frame & Smokebox Saddle
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.60, 11.4), mats.gunmetal);
      chassis.position.set(0, 1.18, 0.5);
      loco.add(chassis);

      const saddle = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.78, 1.65), mats.gunmetal);
      saddle.position.set(0, 1.52, 4.95);
      loco.add(saddle);

      const frontBufferBeam = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.54, 0.38), mats.crimsonTrim);
      frontBufferBeam.position.set(0, 1.02, 6.26);
      loco.add(frontBufferBeam);

      for (const sx of [-0.95, 0.95]) {
        const bufStem = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.44, 12), mats.brass);
        bufStem.rotation.x = Math.PI / 2;
        bufStem.position.set(sx, 1.02, 6.56);
        loco.add(bufStem);
        const bufPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16), mats.chrome);
        bufPlate.rotation.x = Math.PI / 2;
        bufPlate.position.set(sx, 1.02, 6.78);
        loco.add(bufPlate);
      }

      // Cowcatcher Pilot
      const pilotGroup = new THREE.Group();
      pilotGroup.position.set(0, 0.52, 6.38);
      const pilotBase = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.12, 0.98), mats.gunmetal);
      pilotBase.position.set(0, -0.26, 0.36);
      pilotGroup.add(pilotBase);
      for (let b = -4; b <= 4; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 1.18), mats.gunmetal);
        bar.position.set(b * 0.26, 0.02, 0.28);
        bar.rotation.x = 0.48;
        bar.rotation.y = b * -0.045;
        pilotGroup.add(bar);
      }
      loco.add(pilotGroup);

      // Belpaire Firebox, Tapered Boiler & Smokebox
      const fireboxWrap = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.98, 2.38), mats.navyEnamel);
      fireboxWrap.position.set(0, 2.52, -0.2);
      loco.add(fireboxWrap);

      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.25, 4.78, 32), mats.boilerEnamel);
      boiler.rotation.x = Math.PI / 2;
      boiler.position.set(0, 2.44, 1.78);
      loco.add(boiler);

      const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.05, 32), mats.gunmetal);
      smokebox.rotation.x = Math.PI / 2;
      smokebox.position.set(0, 2.44, 5.00);
      loco.add(smokebox);

      const sbDoor = new THREE.Mesh(
        new THREE.SphereGeometry(1.24, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.38),
        mats.gunmetal
      );
      sbDoor.rotation.x = Math.PI / 2;
      sbDoor.position.set(0, 2.44, 5.60);
      loco.add(sbDoor);

      const sbRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 10, 28), mats.brass);
      sbRing.position.set(0, 2.44, 6.14);
      loco.add(sbRing);

      const sbDart = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.20, 12), mats.brass);
      sbDart.rotation.x = Math.PI / 2;
      sbDart.position.set(0, 2.44, 6.82);
      loco.add(sbDart);

      for (const bz of [0.95, 2.05, 3.15, 4.02]) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(1.23, 0.044, 8, 32), mats.brass);
        band.position.set(0, 2.44, bz);
        loco.add(band);
      }

      // Smokestack, Steam Dome, Sand Dome, Safety Valves & Brass Bell
      const stackBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.45, 20), mats.gunmetal);
      stackBase.position.set(0, 3.74, 5.02);
      const stackPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 1.25, 20), mats.gunmetal);
      stackPipe.position.set(0, 4.42, 5.02);
      const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.058, 10, 24), mats.brass);
      stackRim.rotation.x = Math.PI / 2;
      stackRim.position.set(0, 5.05, 5.02);
      loco.add(stackBase, stackPipe, stackRim);

      const steamDome = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.82, 20), mats.brass);
      steamDome.position.set(0, 3.78, 2.45);
      const steamCap = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.brass);
      steamCap.position.set(0, 4.19, 2.45);
      loco.add(steamDome, steamCap);

      const sandDome = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.62, 20), mats.navyEnamel);
      sandDome.position.set(0, 3.71, 0.85);
      const sandCap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mats.brass);
      sandCap.position.set(0, 4.02, 0.85);
      loco.add(sandDome, sandCap);

      // Locomotive Brass Bell & Twin Pop Safety Valves
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 14), mats.brass);
      bell.position.set(0, 3.85, 3.65);
      loco.add(bell);
      for (const vx of [-0.15, 0.15]) {
        const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.38, 10), mats.brass);
        valve.position.set(vx, 3.66, -0.35);
        loco.add(valve);
      }

      // Running Boards, Copper Feedwater Pipes & Brass Handrails
      for (const sx of [-1.26, 1.26]) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 7.6), mats.gunmetal);
        board.position.set(sx, 1.66, 2.15);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.10, 7.6), mats.brass);
        trim.position.set(sx + Math.sign(sx) * 0.24, 1.66, 2.15);
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 6.2, 8), mats.brass);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(sx * 1.04, 2.82, 2.35);
        const feedPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 5.4, 8), mats.copperPipe);
        feedPipe.rotation.x = Math.PI / 2;
        feedPipe.position.set(sx * 0.94, 1.90, 2.1);
        loco.add(board, trim, rail, feedPipe);
      }

      // Twin Outside Steam Cylinders & Reciprocating Crossheads
      for (const sx of [-1.26, 1.26]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.48, 18), mats.gunmetal);
        cyl.rotation.x = Math.PI / 2;
        cyl.position.set(sx, 1.00, 4.95);
        const cylFront = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 18), mats.brass);
        cylFront.rotation.x = Math.PI / 2;
        cylFront.position.set(sx, 1.00, 5.70);
        const slideTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.45), mats.chrome);
        slideTop.position.set(sx, 1.16, 3.55);
        const slideBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.45), mats.chrome);
        slideBot.position.set(sx, 0.84, 3.55);
        loco.add(cyl, cylFront, slideTop, slideBot);

        const crossGroup = new THREE.Group();
        crossGroup.position.set(sx, 1.00, 3.65);
        const block = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.32), mats.gunmetal);
        const pRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.25, 8), mats.chrome);
        pRod.rotation.x = Math.PI / 2;
        pRod.position.z = 0.62;
        crossGroup.add(block, pRod);
        loco.add(crossGroup);
        this.crossheads.push({ group: crossGroup, sx, baseZ: 3.65 });
      }

      // Engineer's Cab with Overhanging Arched Slate Roof & Recessed Warm Side Windows
      const cabGroup = new THREE.Group();
      cabGroup.position.set(0, 2.50, -2.70);

      const cabBody = new THREE.Mesh(new THREE.BoxGeometry(2.96, 2.42, 3.25), mats.navyEnamel);
      cabGroup.add(cabBody);

      const cabSkirt = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.56, 3.28), mats.crimsonTrim);
      cabSkirt.position.y = -0.94;
      cabGroup.add(cabSkirt);

      const cabRoof = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.75, 3.72, 22, 1, false, -Math.PI * 0.34, Math.PI * 0.68),
        mats.slateRoof
      );
      cabRoof.rotation.x = Math.PI / 2;
      cabRoof.scale.set(1.0, 1.0, 0.42);
      cabRoof.position.set(0, 0.66, -0.08);
      cabGroup.add(cabRoof);

      for (const sx of [-1.05, 1.05]) {
        const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 18), mats.brass);
        bezel.position.set(sx, 0.68, 1.63);
        const glass = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), mats.warmGlass);
        glass.position.set(sx, 0.68, 1.64);
        cabGroup.add(bezel, glass);
      }

      for (const sx of [-1.49, 1.49]) {
        for (const wz of [-0.66, 0.66]) {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.98, 0.84), mats.brass);
          frame.position.set(sx, 0.32, wz);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.84, 0.70), mats.warmGlass);
          pane.position.set(sx + Math.sign(sx) * 0.02, 0.32, wz);
          cabGroup.add(frame, pane);
        }
        const grab = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.5, 8), mats.brass);
        grab.position.set(sx + Math.sign(sx) * 0.04, -0.15, -1.55);
        cabGroup.add(grab);
      }

      const drawbar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 1.85), mats.gunmetal);
      drawbar.position.set(0, -1.42, -2.05);
      cabGroup.add(drawbar);

      this.fireboxMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 0.25), this.fireboxMat);
      firebox.position.set(0, -0.5, 0.9);
      this.fireboxLight = new THREE.PointLight(0xff7b29, 0.8, 16, 1.5);
      this.fireboxLight.position.set(0, 0.1, -0.2);
      cabGroup.add(firebox, this.fireboxLight);

      loco.add(cabGroup);

      // Driving Wheels (3 coupled axles, R = 1.00 -> center at y = 1.00)
      for (const dz of [-0.2, 1.8, 3.8]) {
        const wp = this.buildWheelPair(this.driveWheelRadius, 0.24, mats, true);
        wp.position.set(0, this.driveWheelRadius, dz);
        loco.add(wp);
        this.driveWheels.push(wp);
      }

      for (const bz of [4.95, 5.88]) {
        const bp = this.buildWheelPair(this.bogieWheelRadius, 0.20, mats, false);
        bp.position.set(0, this.bogieWheelRadius, bz);
        loco.add(bp);
        this.bogieWheels.push(bp);
      }

      const tp = this.buildWheelPair(0.52, 0.22, mats, false);
      tp.position.set(0, 0.52, -3.15);
      loco.add(tp);
      this.bogieWheels.push(tp);

      // Coupling Rods & Main Connecting Rods
      const rodGeom = new THREE.BoxGeometry(0.08, 0.16, 4.35);
      for (const sx of [-1.19, 1.19]) {
        const rod = new THREE.Mesh(rodGeom, mats.chrome);
        rod.position.set(sx, this.driveWheelRadius - 0.46, 1.8);
        loco.add(rod);
        this.sideRods.push({ mesh: rod, baseY: this.driveWheelRadius, baseZ: 1.8 });

        const mainRodGeom = new THREE.BoxGeometry(0.07, 0.14, 1.95);
        const mainRod = new THREE.Mesh(mainRodGeom, mats.chrome);
        mainRod.position.set(sx * 1.07, this.driveWheelRadius - 0.23, 2.72);
        loco.add(mainRod);
        this.mainRods.push({ mesh: mainRod, sx });
      }

      // Front Brass Headlamp & Soft Volumetric Beam
      const lampMount = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.5), mats.gunmetal);
      lampMount.position.set(0, 3.74, 5.92);
      const lampBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.70, 20), mats.brass);
      lampBody.rotation.x = Math.PI / 2;
      lampBody.position.set(0, 3.98, 5.98);
      loco.add(lampMount, lampBody);

      this.headlightLensMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.1
      });
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), this.headlightLensMat);
      lens.position.set(0, 3.98, 6.34);
      loco.add(lens);

      this.headlightSpot = new THREE.SpotLight(0xfff4d6, 0, 175, Math.PI / 7, 0.55, 1.25);
      this.headlightSpot.position.set(0, 3.98, 6.45);
      const spotTarget = new THREE.Object3D();
      spotTarget.position.set(0, 1.0, 68.0);
      loco.add(spotTarget);
      this.headlightSpot.target = spotTarget;
      loco.add(this.headlightSpot);

      const beamLen = 36;
      const beamGeom = new THREE.CylinderGeometry(0.36, 5.0, beamLen, 24, 1, true);
      beamGeom.translate(0, -beamLen / 2, 0);
      beamGeom.rotateX(-Math.PI / 2);

      this.headlightBeamMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(0xfef08a) },
          uIntensity: { value: 0.0 }
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vNormalView = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uIntensity;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            float along = vUv.y;
            float lengthFade = smoothstep(0.0, 0.85, along) * pow(along, 1.4);
            float rim = abs(dot(normalize(vNormalView), normalize(vViewPos)));
            float softEdge = pow(rim, 1.35);
            float alpha = lengthFade * softEdge * uIntensity * 0.34;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const beamMesh = new THREE.Mesh(beamGeom, this.headlightBeamMat);
      beamMesh.position.set(0, 3.98, 6.36);
      loco.add(beamMesh);

      const steamTex = this.createSoftParticleTexture('rgba(226, 232, 240, 0.55)');
      for (let s = 0; s < 10; s++) {
        const sm = new THREE.Sprite(new THREE.SpriteMaterial({
          map: steamTex,
          transparent: true,
          opacity: 0,
          depthWrite: false
        }));
        sm.userData = { phase: s / 10 };
        sm.position.set(0, 5.25, 5.02);
        loco.add(sm);
        this.steamPuffs.push(sm);
      }

      return loco;
    }

    buildDetailedTender(mats) {
      const tender = new THREE.Group();

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.60, 0.38, 6.2), mats.gunmetal);
      chassis.position.set(0, 0.98, 0);
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.72, 1.66, 5.88), mats.navyEnamel);
      body.position.set(0, 1.92, 0);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.14, 5.90), mats.brass);
      stripe.position.set(0, 1.66, 0);
      const flaredRim = new THREE.Mesh(new THREE.BoxGeometry(2.90, 0.18, 6.02), mats.navyEnamel);
      flaredRim.position.set(0, 2.75, 0);
      const coalBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 3.5, 10), mats.coal);
      coalBase.rotation.x = Math.PI / 2;
      coalBase.scale.set(1.05, 0.45, 1.0);
      coalBase.position.set(0, 2.78, 0.4);
      const coupler = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.9), mats.gunmetal);
      coupler.position.set(0, 0.98, -3.35);
      tender.add(chassis, body, stripe, flaredRim, coalBase, coupler);

      for (const bCenterZ of [-1.75, 1.75]) {
        for (const sx of [-1.22, 1.22]) {
          const sf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 1.85), mats.gunmetal);
          sf.position.set(sx, 0.56, bCenterZ);
          tender.add(sf);
        }
        const bolster = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.20, 0.45), mats.gunmetal);
        bolster.position.set(0, 0.72, bCenterZ);
        tender.add(bolster);

        for (const az of [-0.62, 0.62]) {
          const wp = this.buildWheelPair(this.bogieWheelRadius, 0.20, mats, false);
          wp.position.set(0, this.bogieWheelRadius, bCenterZ + az);
          tender.add(wp);
          this.bogieWheels.push(wp);
        }
      }

      return tender;
    }

    buildDetailedCoach(mats, isObservationTail) {
      const coach = new THREE.Group();

      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.70, 0.36, 10.65), mats.gunmetal);
      sill.position.set(0, 1.02, 0);
      coach.add(sill);

      for (const sx of [-0.6, 0.6]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.4, 12), mats.gunmetal);
        tank.rotation.x = Math.PI / 2;
        tank.position.set(sx, 0.68, 0);
        coach.add(tank);
      }

      const body = new THREE.Mesh(new THREE.BoxGeometry(2.90, 2.38, 10.25), mats.navyEnamel);
      body.position.set(0, 2.36, 0);
      const crimsonBand = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.46, 10.27), mats.crimsonTrim);
      crimsonBand.position.set(0, 1.48, 0);
      const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.08, 10.29), mats.brass);
      brassTrim.position.set(0, 1.77, 0);
      coach.add(body, crimsonBand, brassTrim);

      for (const ez of [-5.32, 5.32]) {
        const bellow = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.24, 0.52), mats.gunmetal);
        bellow.position.set(0, 2.32, ez);
        coach.add(bellow);
      }

      const mainRoof = new THREE.Mesh(
        new THREE.CylinderGeometry(1.65, 1.65, 10.50, 22, 1, false, -Math.PI * 0.34, Math.PI * 0.68),
        mats.slateRoof
      );
      mainRoof.rotation.x = Math.PI / 2;
      mainRoof.scale.set(1.0, 1.0, 0.36);
      mainRoof.position.set(0, 3.06, 0);
      const clerestory = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.32, 8.85), mats.navyEnamel);
      clerestory.position.set(0, 3.74, 0);
      const clereRoof = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.10, 9.0), mats.slateRoof);
      clereRoof.position.set(0, 3.92, 0);
      coach.add(mainRoof, clerestory, clereRoof);

      for (const vz of [-3.2, -1.1, 1.1, 3.2]) {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.18, 10), mats.brass);
        vent.position.set(0, 4.04, vz);
        coach.add(vent);
      }

      // 3D Recessed Glowing Passenger Windows with Brass Frames & Transom Dividers
      const winZ = [-3.65, -2.2, -0.75, 0.75, 2.2, 3.65];
      for (const wz of winZ) {
        for (const sx of [-1.46, 1.46]) {
          // Reserve front-right vestibule bay of Coach 0 for animated Station 1 Passenger Door
          if (!isObservationTail && sx > 0 && wz > 3.2) continue;
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.08, 0.98), mats.brass);
          frame.position.set(sx, 2.52, wz);
          const innerLit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.90, 0.82), mats.warmGlass);
          innerLit.position.set(sx + Math.sign(sx) * 0.025, 2.52, wz);
          const sillBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 1.02), mats.brass);
          sillBar.position.set(sx + Math.sign(sx) * 0.02, 2.02, wz);
          const transom = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.84), mats.brass);
          transom.position.set(sx + Math.sign(sx) * 0.03, 2.74, wz);
          coach.add(frame, innerLit, sillBar, transom);
        }
      }

      if (!isObservationTail) {
        // Articulated Vestibule Passenger Door on Left Side (+X) of Coach 0 — non-coplanar layers eliminate Z-fighting flicker
        const doorFrameGrp = new THREE.Group();
        const stileG = new THREE.BoxGeometry(0.06, 2.12, 0.11);
        const railG = new THREE.BoxGeometry(0.06, 0.10, 1.18);
        const stileF = new THREE.Mesh(stileG, mats.brass); stileF.position.set(1.48, 2.24, 4.68);
        const stileR = new THREE.Mesh(stileG, mats.brass); stileR.position.set(1.48, 2.24, 3.62);
        const railT = new THREE.Mesh(railG, mats.brass); railT.position.set(1.48, 3.26, 4.15);
        const railB = new THREE.Mesh(railG, mats.brass); railB.position.set(1.48, 1.22, 4.15);
        doorFrameGrp.add(stileF, stileR, railT, railB);

        const innerStepLight = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.94, 0.94), mats.warmGlass);
        innerStepLight.position.set(1.462, 2.24, 4.15);

        const doorPivot = new THREE.Group();
        doorPivot.position.set(1.495, 2.24, 4.63);
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.96, 0.96), mats.navyEnamel);
        doorLeaf.position.set(0, 0, -0.48);
        const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.72, 0.56), mats.warmGlass);
        doorWin.position.set(0.022, 0.32, -0.48);
        const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.08, 0.94), mats.brass);
        doorTrim.position.set(0.024, -0.42, -0.48);
        doorPivot.add(doorLeaf, doorWin, doorTrim);
        coach.add(doorFrameGrp, innerStepLight, doorPivot);
        this.station1Door = doorPivot;
      }

      if (isObservationTail) {
        for (const sx of [-1.05, 1.05]) {
          const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12), mats.brass);
          housing.rotation.x = Math.PI / 2;
          housing.position.set(sx, 2.95, -5.22);
          const lens = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mats.rubyGlow);
          lens.position.set(sx, 2.95, -5.34);
          coach.add(housing, lens);
        }
      }

      for (const bz of [-3.35, 3.35]) {
        for (const sx of [-1.22, 1.22]) {
          const sf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 2.0), mats.gunmetal);
          sf.position.set(sx, 0.56, bz);
          coach.add(sf);
        }
        const bolster = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.20, 0.5), mats.gunmetal);
        bolster.position.set(0, 0.72, bz);
        coach.add(bolster);

        for (const az of [-0.66, 0.66]) {
          const wp = this.buildWheelPair(this.bogieWheelRadius, 0.20, mats, false);
          wp.position.set(0, this.bogieWheelRadius, bz + az);
          coach.add(wp);
          this.bogieWheels.push(wp);
        }
      }

      return coach;
    }

    createSoftParticleTexture(colorStr) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, colorStr);
      g.addColorStop(0.5, colorStr.replace(/[\d.]+\)$/, '0.2)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    }

    // ========================================================================
    // 6. PHOTOREALISTIC SATELLITE EARTH (R=520), CLOUDS, RAYLEIGH ATMOSPHERE & MOON
    // ========================================================================
    createEarthSystem() {
      this.earthGroup.position.copy(this.earthPos);
      // Tilt Earth so equatorial & mid-latitude continents/oceans sit beneath the orbital viaduct (no polar pinch overhead)
      this.earthGroup.rotation.set(1.22, 0.45, -0.35);

      const { dayTex, specTex, nightTex, cloudTex } = this.generateEarthTextureSet();
      const [eSegW, eSegH] = this.qualityProfile.earthSegs;
      const earthGeom = new THREE.SphereGeometry(this.earthRadius, eSegW, eSegH);
      const sunDirWorld = this.sunLight.position.clone().normalize();

      this.earthMat = new THREE.ShaderMaterial({
        uniforms: {
          uDayTex: { value: dayTex },
          uNormalTex: { value: specTex },
          uHasNormalTex: { value: 0.0 },
          uSpecTex: { value: specTex },
          uNightTex: { value: nightTex },
          uCloudTex: { value: cloudTex },
          uCloudShift: { value: 0.0 },
          uSunDir: { value: sunDirWorld },
          uTexelSize: { value: new THREE.Vector2(1.0 / 2048, 1.0 / 1024) },
          uGlobalOpacity: { value: 1.0 }
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalWorld;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform sampler2D uDayTex;
          uniform sampler2D uNormalTex;
          uniform float uHasNormalTex;
          uniform sampler2D uSpecTex;
          uniform sampler2D uNightTex;
          uniform sampler2D uCloudTex;
          uniform float uCloudShift;
          uniform vec3 uSunDir;
          uniform vec2 uTexelSize;
          uniform float uGlobalOpacity;
          varying vec2 vUv;
          varying vec3 vNormalWorld;
          varying vec3 vWorldPos;
          void main() {
            vec3 N = normalize(vNormalWorld);
            vec3 L = normalize(uSunDir);
            vec3 V = normalize(cameraPosition - vWorldPos);

            vec3 dayCol = texture2D(uDayTex, vUv).rgb;
            vec3 nightLights = texture2D(uNightTex, vUv).rgb;
            vec3 sp = texture2D(uSpecTex, vUv).rgb;
            float oceanMask = sp.r;

            // Right-handed tangent-space mountain relief normal perturbation
            vec3 worldUp = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
            vec3 tangentE = normalize(cross(worldUp, N));
            vec3 bitangentN = normalize(cross(N, tangentE));
            vec3 Np = N;
            if (uHasNormalTex > 0.5) {
              vec3 nMap = texture2D(uNormalTex, vUv).xyz * 2.0 - 1.0;
              nMap.xy *= 1.15 * (1.0 - oceanMask * 0.7);
              Np = normalize(tangentE * nMap.x + bitangentN * nMap.y + N * nMap.z);
            } else {
              float hC = sp.g;
              float hR = texture2D(uSpecTex, vUv + vec2(uTexelSize.x * 2.0, 0.0)).g;
              float hU = texture2D(uSpecTex, vUv + vec2(0.0, uTexelSize.y * 2.0)).g;
              float shoreFade = smoothstep(0.16, 0.42, hC);
              float bumpAmt = (1.0 - oceanMask) * shoreFade * 0.85;
              Np = normalize(N + tangentE * ((hC - hR) * bumpAmt) + bitangentN * ((hC - hU) * bumpAmt));
            }

            // Physical soft cloud shadow projected onto continents & oceans below (use rgb*a so black space in PNG is 0)
            vec2 shadowUv = vec2(fract(vUv.x - uCloudShift - 0.0035), clamp(vUv.y + 0.0020, 0.001, 0.999));
            vec4 cloudSample = texture2D(uCloudTex, shadowUv);
            float cloudShadow = cloudSample.r * cloudSample.a;
            float shade = 1.0 - cloudShadow * 0.46;

            float NdotL = dot(Np, L);
            float baseNdotL = dot(N, L);
            float dayFactor = smoothstep(-0.12, 0.22, baseNdotL);
            float twilight = smoothstep(-0.18, 0.02, baseNdotL) * (1.0 - smoothstep(0.02, 0.26, baseNdotL));

            // Crisp solar ocean glitter & vivid NASA Blue Marble daylight bounce
            vec3 H = normalize(L + V);
            float spec = pow(max(0.0, dot(Np, H)), 58.0) * oceanMask * max(0.0, NdotL) * shade;
            float NdotV = max(0.0, dot(N, V));
            float viewFresnel = pow(1.0 - NdotV, 3.8);

            vec3 albedo = pow(max(vec3(0.0), dayCol), vec3(0.92));
            albedo = mix(albedo, albedo * vec3(0.78, 0.94, 1.22), oceanMask * 0.55);
            vec3 sunlit = albedo * (0.05 + 1.02 * max(0.0, NdotL) * shade) + vec3(1.0, 0.96, 0.88) * spec * 0.68;
            vec3 cityGlow = max(vec3(0.0), nightLights - vec3(0.14)) * 2.4;
            vec3 darkSide = dayCol * 0.015 + cityGlow * (1.0 - dayFactor) * (1.0 - cloudShadow * 0.55);
            vec3 atmoTwilight = mix(vec3(0.18, 0.52, 0.96), vec3(0.95, 0.46, 0.18), twilight) * twilight * 0.28;
            vec3 aerialScatter = vec3(0.24, 0.62, 0.98) * viewFresnel * (0.14 + 0.86 * max(0.0, baseNdotL + 0.18));

            vec3 finalCol = mix(darkSide, sunlit, dayFactor) + atmoTwilight + aerialScatter * 0.72;
            gl_FragColor = vec4(finalCol, uGlobalOpacity);
          }
        `,
        transparent: true,
        depthWrite: true
      });
      this.earthMesh = new THREE.Mesh(earthGeom, this.earthMat);
      this.earthMesh.rotation.y = 1.15;
      this.earthGroup.add(this.earthMesh);

      // Sunlit Cloud Sphere Shader (dark on Earth night side, crisp snow-white on sunlit side!)
      const [cSegW, cSegH] = this.qualityProfile.cloudSegs;
      const cloudGeom = new THREE.SphereGeometry(this.earthRadius + 5.2, cSegW, cSegH);
      this.cloudMat = new THREE.ShaderMaterial({
        uniforms: {
          uCloudTex: { value: cloudTex },
          uSunDir: { value: sunDirWorld },
          uGlobalOpacity: { value: 1.0 }
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalWorld;
          void main() {
            vUv = uv;
            vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uCloudTex;
          uniform vec3 uSunDir;
          uniform float uGlobalOpacity;
          varying vec2 vUv;
          varying vec3 vNormalWorld;
          void main() {
            vec4 tex = texture2D(uCloudTex, vUv);
            float poleFade = smoothstep(0.0, 0.075, vUv.y) * smoothstep(1.0, 0.925, vUv.y);
            float cloudMask = tex.r * tex.a * poleFade;
            float alpha = clamp(cloudMask * 1.15, 0.0, 0.95) * uGlobalOpacity;
            if (alpha < 0.015) discard;
            vec3 N = normalize(vNormalWorld);
            vec3 L = normalize(uSunDir);
            float NdotL = dot(N, L);
            float lit = smoothstep(-0.14, 0.34, NdotL);
            float twilight = smoothstep(-0.18, 0.0, NdotL) * (1.0 - smoothstep(0.0, 0.18, NdotL));
            vec3 nightCloud = vec3(0.015, 0.025, 0.055);
            vec3 dayCloud = vec3(0.98, 0.99, 1.0) * (0.38 + 0.72 * max(0.0, NdotL));
            vec3 col = mix(nightCloud, dayCloud, lit) + vec3(0.95, 0.52, 0.28) * twilight * 0.24;
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false
      });
      this.cloudMesh = new THREE.Mesh(cloudGeom, this.cloudMat);
      this.cloudMesh.rotation.y = 1.15;
      this.earthGroup.add(this.cloudMesh);

      // Seamless BackSide Rayleigh Atmosphere Halo (vanishes cleanly to 0.0 at outer edge — NO outer shell step!)
      const atmoGeom = new THREE.SphereGeometry(this.earthRadius + 24.0, 64, 48);
      this.atmoMat = new THREE.ShaderMaterial({
        uniforms: {
          uSunDir: { value: sunDirWorld },
          uGlobalOpacity: { value: 1.0 }
        },
        vertexShader: `
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vNormalWorld;
          void main() {
            vNormalView = normalize(normalMatrix * normal);
            vNormalWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uSunDir;
          uniform float uGlobalOpacity;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          varying vec3 vNormalWorld;
          void main() {
            vec3 N = normalize(vNormalView);
            vec3 V = normalize(vViewPos);
            float limb = abs(dot(N, V));
            // Strictly 0.0 at outer space boundary (limb == 0.0), peaking cleanly right along Earth's surface limb
            float halo = pow(smoothstep(0.0, 0.295, limb), 2.6);
            float sunDot = dot(normalize(vNormalWorld), normalize(uSunDir));
            float sunSide = smoothstep(-0.30, 0.48, sunDot);
            float sunsetBand = smoothstep(-0.24, 0.0, sunDot) * (1.0 - smoothstep(0.0, 0.22, sunDot));
            vec3 blueScatter = mix(vec3(0.05, 0.18, 0.52), vec3(0.36, 0.80, 1.0), sunSide);
            vec3 col = mix(blueScatter, vec3(0.96, 0.50, 0.24), sunsetBand * 0.45);
            gl_FragColor = vec4(col, halo * (0.14 + 0.82 * sunSide) * uGlobalOpacity);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
      });
      this.earthGroup.add(new THREE.Mesh(atmoGeom, this.atmoMat));

      // Companion Moon with Lunar Map
      const moonMat = new THREE.MeshStandardMaterial({
        map: this.generateMoonTexture(),
        roughness: 0.92,
        metalness: 0.03,
        transparent: true,
        opacity: 1.0
      });
      this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(56, 36, 28), moonMat);
      this.moonMesh.position.set(-760, 410, -340);
      this.earthGroup.add(this.moonMesh);

      // Upgrade asynchronously to genuine 2048x1024 NASA Blue Marble + Black Marble + Normal + Specular + Clouds in Browser
      if (typeof THREE.TextureLoader !== 'undefined' && typeof Image !== 'undefined') {
        const loader = new THREE.TextureLoader();
        const maxAniso = this.renderer && this.renderer.capabilities ? Math.min(this.qualityProfile.maxAniso, this.renderer.capabilities.getMaxAnisotropy()) : 2;
        const configureTex = (tex, isColor, wrapX) => {
          tex.encoding = isColor ? THREE.sRGBEncoding : THREE.LinearEncoding;
          tex.anisotropy = maxAniso;
          if (wrapX) tex.wrapS = THREE.RepeatWrapping;
          if (this.renderer && this.renderer.initTexture) {
            try { this.renderer.initTexture(tex); } catch (e) {}
          }
          return tex;
        };

        loader.load('assets/earth_day.jpg', (tex) => {
          configureTex(tex, true, false);
          const prev = this.earthMat.uniforms.uDayTex.value;
          this.earthMat.uniforms.uDayTex.value = tex;
          if (prev && prev !== tex && prev.dispose) prev.dispose();
        });
        loader.load('assets/earth_normal.jpg', (tex) => {
          configureTex(tex, false, false);
          this.earthMat.uniforms.uNormalTex.value = tex;
          this.earthMat.uniforms.uHasNormalTex.value = 1.0;
        });
        loader.load('assets/earth_specular.jpg', (tex) => {
          configureTex(tex, false, false);
          const prev = this.earthMat.uniforms.uSpecTex.value;
          this.earthMat.uniforms.uSpecTex.value = tex;
          if (prev && prev !== tex && prev !== this.earthMat.uniforms.uNormalTex.value && prev.dispose) prev.dispose();
        });
        loader.load('assets/earth_lights.png', (tex) => {
          configureTex(tex, true, false);
          const prev = this.earthMat.uniforms.uNightTex.value;
          this.earthMat.uniforms.uNightTex.value = tex;
          if (prev && prev !== tex && prev.dispose) prev.dispose();
        });
        loader.load('assets/earth_clouds.png', (tex) => {
          configureTex(tex, true, true);
          const prev = this.earthMat.uniforms.uCloudTex.value;
          this.earthMat.uniforms.uCloudTex.value = tex;
          this.cloudMat.uniforms.uCloudTex.value = tex;
          if (prev && prev !== tex && prev.dispose) prev.dispose();
        });
        loader.load('assets/moon.jpg', (tex) => {
          configureTex(tex, true, false);
          const prev = moonMat.map;
          moonMat.map = tex;
          moonMat.needsUpdate = true;
          if (prev && prev !== tex && prev.dispose) prev.dispose();
        });
      }
    }

    createAtmosphericCloudDeck() {
      // Multi-layered volumetric 3D cloud banks along atmospheric entry corridor (u = descentStart -> portal)
      const mistTex = this.createSoftParticleTexture('rgba(241, 248, 255, 0.62)');
      const warmMistTex = this.createSoftParticleTexture('rgba(224, 242, 254, 0.54)');
      const count = this.qualityProfile.cloudDeck;
      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();

      for (let i = 0; i < count; i++) {
        const frac = this.landmarks.descentStart + 0.008 + (i / (count - 1)) * 0.095;
        this.getCurveBasis(frac, p, t, l, u);

        const ringSign = i % 2 === 0 ? 1 : -1;
        const latOffset = ringSign * (14 + (i % 5) * 9.5);
        const upOffset = ((i % 4) - 1.5) * 8.5 + (frac > this.landmarks.aquariumPortal - 0.025 ? 8.0 : 0.0);

        const mat = new THREE.SpriteMaterial({
          map: i % 3 === 0 ? warmMistTex : mistTex,
          transparent: true,
          opacity: 0.0,
          depthWrite: false
        });
        const sp = new THREE.Sprite(mat);
        sp.position.copy(p).addScaledVector(l, latOffset).addScaledVector(u, upOffset);
        const wScale = 44 + (i % 6) * 11;
        const hScale = 22 + (i % 4) * 5;
        sp.scale.set(wScale, hScale, 1);
        sp.userData = {
          baseFrac: frac,
          baseOpacity: 0.36 + (i % 3) * 0.14,
          driftPhase: i * 0.71
        };
        this.cloudDeckMeshes.push(sp);
        this.cloudVeilSprites.push(sp);
        this.cloudDescentGroup.add(sp);
      }
    }

    generateMoonTexture() {
      const w = 256, h = 128;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 0, w, h);

      // Dark basalt lunar maria patches
      const maria = [
        [72, 48, 34, 22], [116, 40, 26, 20], [148, 52, 30, 18],
        [52, 72, 24, 16], [178, 66, 22, 16], [104, 78, 20, 14]
      ];
      for (const [mx, my, rx, ry] of maria) {
        const g = ctx.createRadialGradient(mx, my, 2, mx, my, Math.max(rx, ry));
        g.addColorStop(0, 'rgba(71, 85, 105, 0.78)');
        g.addColorStop(0.6, 'rgba(100, 116, 139, 0.45)');
        g.addColorStop(1, 'rgba(148, 163, 184, 0.0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(mx, my, rx, ry, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle rayed impact craters
      for (let i = 0; i < 42; i++) {
        const cx = (i * 59 + 17) % w;
        const cy = 14 + ((i * 37 + 11) % (h - 28));
        const r = 2 + (i % 5) * 1.4;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(226, 232, 240, 0.42)' : 'rgba(51, 65, 85, 0.35)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    generateEarthTextureSet() {
      const w = 256;
      const h = 128;

      const dayC = document.createElement('canvas'); dayC.width = w; dayC.height = h;
      const specC = document.createElement('canvas'); specC.width = w; specC.height = h;
      const nightC = document.createElement('canvas'); nightC.width = w; nightC.height = h;
      const cloudC = document.createElement('canvas'); cloudC.width = w; cloudC.height = h;
      const maskC = document.createElement('canvas'); maskC.width = w; maskC.height = h;

      const dCtx = dayC.getContext('2d');
      const sCtx = specC.getContext('2d');
      const nCtx = nightC.getContext('2d');
      const cCtx = cloudC.getContext('2d');
      const mCtx = maskC.getContext('2d');

      const toXY = (lon, lat) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];
      const buildOrganicPts = (pts) => {
        const organicPts = [];
        for (let i = 0; i < pts.length; i++) {
          const [lonA, latA] = pts[i];
          const [lonB, latB] = pts[(i + 1) % pts.length];
          const segLen = Math.hypot(lonB - lonA, latB - latA);
          const sub = Math.max(3, Math.min(10, Math.ceil(segLen / 2.6)));
          for (let s = 0; s < sub; s++) {
            const f = s / sub;
            let lo = lonA + (lonB - lonA) * f;
            let la = latA + (latB - latA) * f;
            const edgeAmp = Math.sin(f * Math.PI);
            const wob1 = Math.sin(lo * 0.34 + la * 0.27) * 2.1 + Math.cos(lo * 0.62 - la * 0.51) * 1.1;
            const wob2 = Math.cos(lo * 0.29 - la * 0.41) * 1.6 + Math.sin(lo * 0.71 + la * 0.38) * 0.85;
            lo += wob1 * edgeAmp;
            la += wob2 * edgeAmp;
            organicPts.push([lo, Math.max(-89.5, Math.min(89.5, la))]);
          }
        }
        return organicPts;
      };
      const appendSubPath = (ctx, organicPts) => {
        for (let i = 0; i < organicPts.length; i++) {
          const [px, py] = toXY(organicPts[i][0], organicPts[i][1]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      };

      // Geographic Continental Polygons (lon, lat)
      const continents = [
        // North America
        [[-168,66],[-162,55],[-140,60],[-128,50],[-124,40],[-117,32],[-110,23],[-105,19],[-96,15],[-84,10],[-78,8],[-82,15],[-88,21],[-90,21],[-97,26],[-94,29],[-88,30],[-82,25],[-80,32],[-75,36],[-70,42],[-65,45],[-60,46],[-64,51],[-56,52],[-64,60],[-78,63],[-82,54],[-92,58],[-95,67],[-112,70],[-136,70],[-156,71]],
        // Greenland
        [[-52,60],[-44,60],[-34,68],[-18,74],[-20,82],[-55,82],[-72,77],[-58,70]],
        // South America
        [[-79,9],[-74,11],[-68,12],[-61,10],[-50,1],[-35,-6],[-38,-14],[-41,-22],[-48,-28],[-54,-34],[-62,-41],[-67,-50],[-69,-55],[-74,-53],[-75,-42],[-72,-30],[-70,-18],[-78,-12],[-81,-5]],
        // Africa
        [[-17,15],[-12,28],[-6,36],[10,37],[11,33],[25,31],[32,31],[43,12],[51,12],[48,2],[41,-4],[40,-15],[35,-24],[28,-33],[18,-35],[14,-23],[12,-12],[9,4],[2,6],[-8,5],[-16,11]],
        // Madagascar
        [[44,-25],[48,-25],[50,-14],[47,-12],[44,-18]],
        // Europe
        [[-9,37],[-9,43],[-2,44],[-4,48],[2,51],[8,54],[8,58],[5,62],[15,69],[28,71],[32,66],[28,60],[22,59],[20,54],[14,54],[12,44],[18,40],[15,38],[12,42],[8,44],[3,42],[-5,36]],
        // Great Britain & Ireland
        [[-6,50],[-5,55],[-6,58],[-2,58],[1,52],[-2,50]],
        // Eurasia (Arabia, Asia, India, SE Asia, Siberia)
        [[28,41],[35,36],[35,30],[42,14],[52,15],[60,22],[56,26],[62,25],[68,23],[73,15],[77,8],[80,13],[86,21],[92,21],[97,15],[100,6],[104,2],[104,10],[109,13],[108,21],[116,22],[122,30],[120,38],[126,38],[128,35],[131,42],[140,52],[142,60],[162,60],[175,66],[168,70],[135,72],[105,76],[75,72],[58,69],[42,67],[34,62],[30,52]],
        // Japan Islands
        [[130,31],[134,34],[140,36],[142,41],[145,44],[140,44],[136,37],[131,34]],
        // Sumatra / Java / Borneo / New Guinea
        [[95,5],[104,-6],[106,-6],[100,1]],
        [[109,-3],[118,-3],[118,6],[110,2]],
        [[132,-2],[148,-8],[146,-10],[136,-5]],
        // Australia & New Zealand
        [[114,-22],[122,-17],[132,-12],[137,-15],[142,-11],[147,-19],[153,-28],[150,-37],[142,-38],[135,-34],[124,-34],[115,-34],[113,-27]],
        [[167,-46],[172,-43],[178,-38],[175,-35],[171,-41],[166,-45]],
        // Antarctica
        [[-180,-70],[-120,-73],[-60,-65],[-40,-72],[10,-70],[70,-68],[135,-67],[180,-72],[180,-90],[-180,-90]]
      ];

      // 1. Deep Ocean Bathymetry Base
      const ocGrad = dCtx.createLinearGradient(0, 0, 0, h);
      ocGrad.addColorStop(0.00, '#0a2548');
      ocGrad.addColorStop(0.22, '#06264d');
      ocGrad.addColorStop(0.50, '#09386b');
      ocGrad.addColorStop(0.78, '#06264d');
      ocGrad.addColorStop(1.00, '#0c2a4f');
      dCtx.fillStyle = ocGrad;
      dCtx.fillRect(0, 0, w, h);

      // Subtle submarine mid-ocean ridges & trenches
      dCtx.strokeStyle = 'rgba(26, 95, 148, 0.24)';
      dCtx.lineWidth = Math.max(4, w * 0.012);
      dCtx.beginPath();
      dCtx.moveTo(w * 0.39, h * 0.14);
      dCtx.quadraticCurveTo(w * 0.42, h * 0.48, w * 0.45, h * 0.82);
      dCtx.stroke();
      dCtx.beginPath();
      dCtx.moveTo(w * 0.67, h * 0.56);
      dCtx.quadraticCurveTo(w * 0.62, h * 0.70, w * 0.52, h * 0.76);
      dCtx.stroke();

      // Precompute organic coastal shapes so all layers match accurately
      const organicContinents = continents.map(buildOrganicPts);

      // 2. Soft Turquoise Continental Shelf Shallow-Water Halos
      dCtx.lineJoin = 'round';
      for (const orgPoly of organicContinents) {
        dCtx.beginPath();
        appendSubPath(dCtx, orgPoly);
        dCtx.strokeStyle = 'rgba(20, 148, 178, 0.22)';
        dCtx.lineWidth = Math.max(6, w * 0.010);
        dCtx.stroke();
        dCtx.strokeStyle = 'rgba(42, 198, 214, 0.18)';
        dCtx.lineWidth = Math.max(3, w * 0.004);
        dCtx.stroke();
      }

      // 3. Solid Landmass Mask (White over Black) & Regional Biome Painting
      mCtx.fillStyle = '#000000';
      mCtx.fillRect(0, 0, w, h);
      mCtx.fillStyle = '#ffffff';
      for (const orgPoly of organicContinents) {
        mCtx.beginPath();
        appendSubPath(mCtx, orgPoly);
        mCtx.fill();
      }

      dCtx.save();
      dCtx.beginPath();
      for (const orgPoly of organicContinents) {
        appendSubPath(dCtx, orgPoly);
      }
      dCtx.clip();

      // Base Continental Latitude Biome Gradient (Forest -> Boreal -> Polar)
      const landGrad = dCtx.createLinearGradient(0, 0, 0, h);
      landGrad.addColorStop(0.00, '#eef5fc');
      landGrad.addColorStop(0.10, '#cfdbe6');
      landGrad.addColorStop(0.18, '#38593c');
      landGrad.addColorStop(0.32, '#436e38');
      landGrad.addColorStop(0.50, '#22592c');
      landGrad.addColorStop(0.68, '#466c3a');
      landGrad.addColorStop(0.84, '#dfe8f2');
      landGrad.addColorStop(1.00, '#f4f8fc');
      dCtx.fillStyle = landGrad;
      dCtx.fillRect(0, 0, w, h);

      // Paint Realistic Desert Belts, Rain Forests & Alpine Snow Chains
      const paintRegion = (lon, lat, rLon, rLat, innerCol, outerCol) => {
        const [cx, cy] = toXY(lon, lat);
        const rad = ((rLon / 360) * w + (rLat / 180) * h) * 0.5;
        const g = dCtx.createRadialGradient(cx, cy, rad * 0.12, cx, cy, rad);
        g.addColorStop(0, innerCol);
        g.addColorStop(1, outerCol);
        dCtx.fillStyle = g;
        dCtx.beginPath();
        dCtx.ellipse(cx, cy, (rLon / 360) * w, (rLat / 180) * h, 0, 0, Math.PI * 2);
        dCtx.fill();
      };
      // Sahara, Arabian, Gobi, Australian & SW US deserts
      paintRegion(12, 23, 28, 12, 'rgba(210, 178, 126, 0.96)', 'rgba(210, 178, 126, 0)');
      paintRegion(46, 23, 14, 10, 'rgba(216, 184, 132, 0.95)', 'rgba(216, 184, 132, 0)');
      paintRegion(88, 41, 22, 9,  'rgba(182, 152, 108, 0.85)', 'rgba(182, 152, 108, 0)');
      paintRegion(133, -25, 16, 9, 'rgba(198, 132, 84, 0.92)', 'rgba(198, 132, 84, 0)');
      paintRegion(-110, 34, 11, 8, 'rgba(184, 148, 102, 0.85)', 'rgba(184, 148, 102, 0)');
      // Amazon, Congo & SE Asia dense rainforests
      paintRegion(-60, -5, 18, 12, 'rgba(22, 74, 34, 0.90)', 'rgba(22, 74, 34, 0)');
      paintRegion(21, -1, 14, 10,  'rgba(24, 78, 36, 0.88)', 'rgba(24, 78, 36, 0)');
      paintRegion(78, 18, 8, 8,    'rgba(52, 104, 52, 0.85)', 'rgba(52, 104, 52, 0)');
      // Himalayas/Tibetan Plateau, Andes & Rockies snowy ridges
      paintRegion(86, 33, 15, 7,   'rgba(224, 230, 236, 0.86)', 'rgba(130, 122, 112, 0)');
      paintRegion(-70, -20, 5, 22, 'rgba(218, 224, 230, 0.78)', 'rgba(130, 122, 112, 0)');
      paintRegion(-114, 48, 7, 16, 'rgba(214, 222, 230, 0.72)', 'rgba(120, 116, 108, 0)');
      dCtx.restore();

      // 4. Seamless Spherical 3D fBM Grid (224x112 upsampled smoothly -> fast & zero grid artifacts!)
      const gw = 224, gh = 112;
      const landGrid = new Float32Array(gw * gh);
      const cloudGrid = new Float32Array(gw * gh);
      const hash3 = (ix, iy, iz) => {
        let n = (ix * 374761393 + iy * 668265263 + iz * 1274126177) | 0;
        n = (n ^ (n >> 13)) * 1274126177;
        return ((n ^ (n >> 16)) >>> 0) / 4294967295;
      };
      const val3 = (x, y, z) => {
        const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
        const fx = x - ix, fy = y - iy, fz = z - iz;
        const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), uz = fz * fz * (3 - 2 * fz);
        const c000 = hash3(ix, iy, iz),       c100 = hash3(ix + 1, iy, iz);
        const c010 = hash3(ix, iy + 1, iz),   c110 = hash3(ix + 1, iy + 1, iz);
        const c001 = hash3(ix, iy, iz + 1),   c101 = hash3(ix + 1, iy, iz + 1);
        const c011 = hash3(ix, iy + 1, iz + 1), c111 = hash3(ix + 1, iy + 1, iz + 1);
        const x00 = c000 + (c100 - c000) * ux;
        const x10 = c010 + (c110 - c010) * ux;
        const x01 = c001 + (c101 - c001) * ux;
        const x11 = c011 + (c111 - c011) * ux;
        const y0 = x00 + (x10 - x00) * uy;
        const y1 = x01 + (x11 - x01) * uy;
        return y0 + (y1 - y0) * uz;
      };
      const fbm3 = (x, y, z, oct) => {
        let s = 0, a = 0.52, f = 1.0;
        for (let o = 0; o < oct; o++) {
          s += val3(x * f, y * f, z * f) * a;
          f *= 2.08;
          a *= 0.48;
        }
        return s;
      };
      for (let gy = 0; gy < gh; gy++) {
        const lat = (gy / gh - 0.5) * Math.PI;
        const cl = Math.cos(lat), sl = Math.sin(lat);
        const shear = Math.sin(lat * 3.0) * 0.42;
        for (let gx = 0; gx < gw; gx++) {
          const lon = (gx / gw) * Math.PI * 2;
          const nx = cl * Math.cos(lon), ny = sl, nz = cl * Math.sin(lon);
          landGrid[gy * gw + gx] = fbm3(nx * 5.2 + 3.1, ny * 5.2 - 1.4, nz * 5.2 + 2.2, 4);

          const swX = fbm3(nx * 2.6, ny * 2.6, nz * 2.6, 2) * 0.95;
          const lonW = lon + shear + swX;
          const cx = cl * Math.cos(lonW), cz = cl * Math.sin(lonW);
          cloudGrid[gy * gw + gx] = fbm3(cx * 4.4 + 11.2, ny * 5.6 + swX * 0.5, cz * 4.4 - 7.3, 4);
        }
      }

      const dImg = dCtx.getImageData(0, 0, w, h);
      const mData = mCtx.getImageData(0, 0, w, h).data;
      const sImg = sCtx.createImageData(w, h);
      const cImg = cCtx.createImageData(w, h);
      const gwM1 = gw, ghM1 = gh - 1;
      const jitterW = w * 0.012, jitterH = h * 0.012;

      for (let y = 0; y < h; y++) {
        const vNorm = y / h;
        const gy1 = vNorm * ghM1;
        const iy0 = gy1 | 0;
        const iy1 = iy0 < ghM1 ? iy0 + 1 : ghM1;
        const fy = gy1 - iy0;
        const row0 = iy0 * gw, row1 = iy1 * gw;

        const gy2 = ((vNorm * 3.1 + 0.09) % 1.0) * ghM1;
        const jy0 = gy2 | 0;
        const jy1 = jy0 < ghM1 ? jy0 + 1 : ghM1;
        const jfy = gy2 - jy0;
        const jrow0 = jy0 * gw, jrow1 = jy1 * gw;

        const cy2 = ((vNorm * 2.7 + 0.14) % 1.0) * ghM1;
        const ky0 = cy2 | 0;
        const ky1 = ky0 < ghM1 ? ky0 + 1 : ghM1;
        const kfy = cy2 - ky0;
        const krow0 = ky0 * gw, krow1 = ky1 * gw;

        const lat = (vNorm - 0.5) * Math.PI;
        const latEnv = 0.78 + 0.22 * Math.cos(lat * 4.2) + 0.12 * Math.sin(lat * 2.0);

        for (let x = 0; x < w; x++) {
          const uNorm = x / w;
          const idx = (y * w + x) * 4;

          const gx1 = uNorm * gwM1;
          const ix0 = gx1 | 0;
          const ix1 = (ix0 + 1) % gw;
          const fx = gx1 - ix0;
          const lA = landGrid[row0 + ix0], lB = landGrid[row0 + ix1];
          const lC = landGrid[row1 + ix0], lD = landGrid[row1 + ix1];
          const nf = (lA + (lB - lA) * fx) + ((lC + (lD - lC) * fx) - (lA + (lB - lA) * fx)) * fy;

          const cA = cloudGrid[row0 + ix0], cB = cloudGrid[row0 + ix1];
          const cC = cloudGrid[row1 + ix0], cD = cloudGrid[row1 + ix1];
          const c1 = (cA + (cB - cA) * fx) + ((cC + (cD - cC) * fx) - (cA + (cB - cA) * fx)) * fy;

          const gx2 = ((uNorm * 3.1 + 0.17) % 1.0) * gwM1;
          const jx0 = gx2 | 0, jx1 = (jx0 + 1) % gw;
          const jfx = gx2 - jx0;
          const fA = landGrid[jrow0 + jx0], fB = landGrid[jrow0 + jx1];
          const fC = landGrid[jrow1 + jx0], fD = landGrid[jrow1 + jx1];
          const fine = (fA + (fB - fA) * jfx) + ((fC + (fD - fC) * jfx) - (fA + (fB - fA) * jfx)) * jfy;

          const cx2 = ((uNorm * 2.7 + 0.31) % 1.0) * gwM1;
          const kx0 = cx2 | 0, kx1 = (kx0 + 1) % gw;
          const kfx = cx2 - kx0;
          const ccA = cloudGrid[krow0 + kx0], ccB = cloudGrid[krow0 + kx1];
          const ccC = cloudGrid[krow1 + kx0], ccD = cloudGrid[krow1 + kx1];
          const c2 = (ccA + (ccB - ccA) * kfx) + ((ccC + (ccD - ccC) * kfx) - (ccA + (ccB - ccA) * kfx)) * kfy;

          const jx = Math.max(0, Math.min(w - 1, (x + (nf - 0.5) * jitterW) | 0));
          const jy = Math.max(0, Math.min(h - 1, (y + (fine - 0.5) * jitterH) | 0));
          const isLand = mData[(jy * w + jx) * 4] > 128;

          if (isLand) {
            const mod = (nf - 0.5) * 42 + (fine - 0.5) * 20;
            dImg.data[idx]     = Math.max(0, Math.min(255, dImg.data[idx] + mod));
            dImg.data[idx + 1] = Math.max(0, Math.min(255, dImg.data[idx + 1] + mod));
            dImg.data[idx + 2] = Math.max(0, Math.min(255, dImg.data[idx + 2] + mod));
            sImg.data[idx] = 0;
            sImg.data[idx + 1] = Math.min(255, Math.floor(72 + nf * 130 + fine * 52));
            sImg.data[idx + 2] = 0;
            sImg.data[idx + 3] = 255;
          } else {
            const oMod = (nf - 0.5) * 16;
            dImg.data[idx]     = Math.max(0, Math.min(255, dImg.data[idx] + oMod));
            dImg.data[idx + 1] = Math.max(0, Math.min(255, dImg.data[idx + 1] + oMod));
            dImg.data[idx + 2] = Math.max(0, Math.min(255, dImg.data[idx + 2] + oMod * 1.25));
            sImg.data[idx] = 255;
            sImg.data[idx + 1] = 48;
            sImg.data[idx + 2] = 0;
            sImg.data[idx + 3] = 255;
          }

          const cov = (c1 * 0.66 + c2 * 0.34) * latEnv;
          if (cov > 0.36) {
            const alpha = Math.min(242, Math.floor((cov - 0.36) * 860));
            cImg.data[idx] = 252; cImg.data[idx + 1] = 253; cImg.data[idx + 2] = 255;
            cImg.data[idx + 3] = alpha;
          }
        }
      }
      dCtx.putImageData(dImg, 0, 0);
      sCtx.putImageData(sImg, 0, 0);
      cCtx.putImageData(cImg, 0, 0);

      // 5. Realistic Coastal Metropolis City Lights (nightC)
      nCtx.fillStyle = '#000000';
      nCtx.fillRect(0, 0, w, h);
      const cityHubs = [
        [-74,40.7,4.2], [-87,41.8,3.2], [-118,34,3.0], [-99,19.4,2.8], [-46,-23.5,3.2], [-58,-34.6,2.8],
        [0,51.5,3.8], [2.3,48.8,3.6], [12.5,41.9,3.2], [37.6,55.7,3.4], [31.2,30.0,3.6], [6.5,45.5,3.4],
        [72.8,19.1,4.0], [77.2,28.6,4.2], [80.2,13.1,3.2], [88.3,22.5,3.5], [77.6,12.9,3.2],
        [103.8,1.3,3.2], [100.5,13.7,2.8], [106.8,-6.2,3.4], [114.1,22.3,4.2], [121.4,31.2,4.4],
        [116.4,39.9,4.0], [127.0,37.5,3.6], [139.7,35.7,4.6], [135.5,34.7,3.4], [151.2,-33.8,2.6]
      ];
      for (const [clon, clat, mag] of cityHubs) {
        const [cx, cy] = toXY(clon, clat);
        const rad = mag * (w * 0.0065);
        const g = nCtx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, 'rgba(255, 222, 130, 0.96)');
        g.addColorStop(0.42, 'rgba(255, 178, 72, 0.65)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        nCtx.fillStyle = g;
        nCtx.beginPath();
        nCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        nCtx.fill();
        for (let k = 0; k < 10; k++) {
          const ang = k * 2.399 + clon;
          const dist = (0.35 + (k % 4) * 0.35) * rad;
          const sx = cx + Math.cos(ang) * dist;
          const sy = cy + Math.sin(ang) * dist * 0.7;
          nCtx.fillStyle = 'rgba(255, 210, 118, 0.78)';
          nCtx.fillRect(sx, sy, 2, 2);
        }
      }

      const maxAniso = this.renderer && this.renderer.capabilities ? Math.min(4, this.renderer.capabilities.getMaxAnisotropy()) : 1;
      const dayTex = new THREE.CanvasTexture(dayC);
      dayTex.encoding = THREE.sRGBEncoding;
      dayTex.anisotropy = maxAniso;

      const specTex = new THREE.CanvasTexture(specC);
      specTex.anisotropy = maxAniso;

      const nightTex = new THREE.CanvasTexture(nightC);
      nightTex.encoding = THREE.sRGBEncoding;

      const cloudTex = new THREE.CanvasTexture(cloudC);
      cloudTex.encoding = THREE.sRGBEncoding;
      cloudTex.wrapS = THREE.RepeatWrapping;

      return { dayTex, specTex, nightTex, cloudTex };
    }

    // ========================================================================
    // 7. SPACIOUS 44m x 26m PANORAMIC AQUARIUM TUNNEL & MARINE ECOSYSTEM
    // ========================================================================
    createOceanEntryAndAquariumWorld() {
      const uStart = this.landmarks.aquariumPortal; // ~0.74
      const uEnd = 0.996;
      const tunnelSamples = 200;

      // Expansive Ocean Surface Wave Sheet spanning entry dive & aquarium canopy
      const pPortal = new THREE.Vector3(), pMid = new THREE.Vector3(), tP = new THREE.Vector3(), lP = new THREE.Vector3(), uP = new THREE.Vector3();
      this.getCurveBasis(uStart, pPortal, tP, lP, uP);
      this.getCurveBasis((uStart + uEnd) * 0.5, pMid, tP, lP, uP);

      this.oceanSurfaceMat = new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            float wave1 = sin(vWorldPos.x * 0.08 + uTime * 1.4) * cos(vWorldPos.z * 0.07 - uTime * 1.1);
            float wave2 = sin((vWorldPos.x + vWorldPos.z) * 0.12 - uTime * 1.8) * 0.5;
            float shimmer = smoothstep(0.35, 0.95, 0.5 + (wave1 + wave2) * 0.45);
            vec3 deepCol = vec3(0.02, 0.17, 0.34);
            vec3 sunCol  = vec3(0.32, 0.78, 0.96);
            vec3 col = mix(deepCol, sunCol, shimmer * 0.62);
            float distFade = 1.0 - smoothstep(0.28, 0.50, length(vUv - 0.5));
            gl_FragColor = vec4(col, 0.72 * distFade);
          }
        `,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.oceanSurfaceMesh = new THREE.Mesh(new THREE.CircleGeometry(1150, 56), this.oceanSurfaceMat);
      this.oceanSurfaceMesh.rotation.x = -Math.PI / 2;
      this.oceanSurfaceMesh.position.set(pMid.x - 40, pPortal.y + 34, pMid.z - 40);
      this.aquariumGroup.add(this.oceanSurfaceMesh);

      // Grand Panoramic Crystal Glass Arch Vault: 44m wide (halfW = 22.0) x 26m tall (crownH = 26.0)
      // Spacious enough for Side View, Front View, Overhead View, Chase & Cinematic inside!
      const archPts = [];
      const archSegments = 24;
      const halfW = 22.0;
      const crownH = 26.0;
      for (let k = 0; k <= archSegments; k++) {
        const ang = (k / archSegments) * Math.PI;
        archPts.push([Math.cos(ang) * halfW, -1.0 + Math.sin(ang) * (crownH + 1.0)]);
      }

      const pLen = archPts.length;
      const gPos = new Float32Array((tunnelSamples + 1) * pLen * 3);
      const gUv = new Float32Array((tunnelSamples + 1) * pLen * 2);
      const gIdx = [];

      const bedProfile = [
        [-24.0, -5.8],
        [ 24.0, -5.8],
        [ 22.4, -1.0],
        [-22.4, -1.0]
      ];
      const bPos = new Float32Array((tunnelSamples + 1) * 4 * 3);
      const bIdx = [];

      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      for (let i = 0; i <= tunnelSamples; i++) {
        const frac = uStart + (i / tunnelSamples) * (uEnd - uStart);
        this.getCurveBasis(frac, p, t, l, u);

        for (let j = 0; j < pLen; j++) {
          const lx = archPts[j][0];
          const uy = archPts[j][1];
          const k = (i * pLen + j) * 3;
          gPos[k]     = p.x + l.x * lx + u.x * uy;
          gPos[k + 1] = p.y + l.y * lx + u.y * uy;
          gPos[k + 2] = p.z + l.z * lx + u.z * uy;
          const uvK = (i * pLen + j) * 2;
          gUv[uvK]     = (j / archSegments) * 2.5;
          gUv[uvK + 1] = (i / tunnelSamples) * 48.0;
        }

        const st1U = this.stationHooks.stationOneU;
        const st1MinU = st1U - 30.0 / this.totalTrackLength;
        const st1MaxU = st1U + 4.0 / this.totalTrackLength;
        for (let j = 0; j < 4; j++) {
          const lx = bedProfile[j][0];
          let uy = bedProfile[j][1];
          if (lx > 0 && frac >= st1MinU && frac <= st1MaxU) {
            uy = Math.min(uy, -2.5);
          }
          const k = (i * 4 + j) * 3;
          bPos[k]     = p.x + l.x * lx + u.x * uy;
          bPos[k + 1] = p.y + l.y * lx + u.y * uy;
          bPos[k + 2] = p.z + l.z * lx + u.z * uy;
        }
      }

      for (let i = 0; i < tunnelSamples; i++) {
        for (let j = 0; j < pLen - 1; j++) {
          const a = i * pLen + j, b = i * pLen + j + 1, c = (i + 1) * pLen + j, d = (i + 1) * pLen + j + 1;
          gIdx.push(a, c, b, b, c, d);
        }
        for (let j = 0; j < 4; j++) {
          const jn = (j + 1) % 4;
          const a = i * 4 + j, b = i * 4 + jn, c = (i + 1) * 4 + j, d = (i + 1) * 4 + jn;
          bIdx.push(a, c, b, b, c, d);
        }
      }

      const glassTex = this.createGlassPanelTexture();
      const glassGeom = new THREE.BufferGeometry();
      glassGeom.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
      glassGeom.setAttribute('uv', new THREE.BufferAttribute(gUv, 2));
      glassGeom.setIndex(gIdx);
      glassGeom.computeVertexNormals();

      const glassMat = new THREE.MeshStandardMaterial({
        map: glassTex,
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.20,
        roughness: 0.08,
        metalness: 0.25,
        envMapIntensity: 1.85,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const tunnelGlass = new THREE.Mesh(glassGeom, glassMat);
      tunnelGlass.frustumCulled = false;
      this.aquariumGroup.add(tunnelGlass);

      const bedGeom = new THREE.BufferGeometry();
      bedGeom.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
      bedGeom.setIndex(bIdx);
      bedGeom.computeVertexNormals();
      const bedMat = new THREE.MeshStandardMaterial({
        color: 0x16243a,
        roughness: 0.78,
        metalness: 0.18
      });
      const bedMesh = new THREE.Mesh(bedGeom, bedMat);
      bedMesh.frustumCulled = false;
      this.aquariumGroup.add(bedMesh);

      // Longitudinal Glass Mullion Purlins + Architectural Arch Ribs + Promenade Sconces
      const ribMat = new THREE.MeshStandardMaterial({
        color: 0x243247,
        metalness: 0.85,
        roughness: 0.28,
        envMapIntensity: 1.55
      });

      for (const angFrac of [0.22, 0.50, 0.78]) {
        const ang = angFrac * Math.PI;
        const mPos = new Float32Array((tunnelSamples + 1) * 2 * 3);
        const mIdx = [];
        const mx = Math.cos(ang) * (halfW + 0.08);
        const my = -1.0 + Math.sin(ang) * (crownH + 1.08);
        for (let i = 0; i <= tunnelSamples; i++) {
          const frac = uStart + (i / tunnelSamples) * (uEnd - uStart);
          this.getCurveBasis(frac, p, t, l, u);
          const k = i * 6;
          mPos[k]     = p.x + l.x * (mx - 0.15) + u.x * my;
          mPos[k + 1] = p.y + l.y * (mx - 0.15) + u.y * my;
          mPos[k + 2] = p.z + l.z * (mx - 0.15) + u.z * my;
          mPos[k + 3] = p.x + l.x * (mx + 0.15) + u.x * my;
          mPos[k + 4] = p.y + l.y * (mx + 0.15) + u.y * my;
          mPos[k + 5] = p.z + l.z * (mx + 0.15) + u.z * my;
        }
        for (let i = 0; i < tunnelSamples; i++) {
          const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
          mIdx.push(a, c, b, b, c, d);
        }
        const mg = new THREE.BufferGeometry();
        mg.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
        mg.setIndex(mIdx);
        mg.computeVertexNormals();
        const mullion = new THREE.Mesh(mg, ribMat);
        mullion.frustumCulled = false;
        this.aquariumGroup.add(mullion);
      }

      const ribCount = 38;
      const ribTubePts = [];
      for (let k = 0; k <= 20; k++) {
        const ang = (k / 20) * Math.PI;
        ribTubePts.push(new THREE.Vector3(Math.cos(ang) * (halfW + 0.28), -1.0 + Math.sin(ang) * (crownH + 1.28), 0));
      }
      const ribCurve = new THREE.CatmullRomCurve3(ribTubePts);
      const ribGeom = new THREE.TubeGeometry(ribCurve, 26, 0.38, 8, false);

      const sconceGeom = new THREE.BoxGeometry(0.32, 0.22, 0.72);
      const sconceMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const ribInst = new THREE.InstancedMesh(ribGeom, ribMat, ribCount);
      const sconceInstL = new THREE.InstancedMesh(sconceGeom, sconceMat, ribCount);
      const sconceInstR = new THREE.InstancedMesh(sconceGeom, sconceMat, ribCount);
      ribInst.frustumCulled = false;
      sconceInstL.frustumCulled = false;
      sconceInstR.frustumCulled = false;

      const dummy = new THREE.Object3D();
      const mBasis = new THREE.Matrix4();
      const st1U = this.stationHooks.stationOneU;
      const st1BayMinU = st1U - 27.0 / this.totalTrackLength;
      const st1BayMaxU = st1U + 2.0 / this.totalTrackLength;
      for (let i = 0; i < ribCount; i++) {
        const frac = uStart + (i / (ribCount - 1)) * (uEnd - uStart - 0.006);
        this.getCurveBasis(frac, p, t, l, u);
        mBasis.makeBasis(l, u, t);
        dummy.quaternion.setFromRotationMatrix(mBasis);

        const inStationBay = frac >= st1BayMinU && frac <= st1BayMaxU;
        dummy.position.copy(p);
        dummy.scale.setScalar(inStationBay ? 0 : 1);
        dummy.updateMatrix();
        ribInst.setMatrixAt(i, dummy.matrix);

        dummy.position.copy(p).addScaledVector(u, -0.78).addScaledVector(l, 15.0);
        dummy.updateMatrix();
        sconceInstL.setMatrixAt(i, dummy.matrix);

        dummy.scale.setScalar(1);
        dummy.position.copy(p).addScaledVector(u, -0.78).addScaledVector(l, -15.0);
        dummy.updateMatrix();
        sconceInstR.setMatrixAt(i, dummy.matrix);
      }
      ribInst.instanceMatrix.needsUpdate = true;
      sconceInstL.instanceMatrix.needsUpdate = true;
      sconceInstR.instanceMatrix.needsUpdate = true;
      this.aquariumGroup.add(ribInst, sconceInstL, sconceInstR);

      // Monumental Ocean Dive Caisson Portal Ring (scaled to match 44m x 26m vault)
      const portalGeom = new THREE.TorusGeometry(24.0, 2.2, 16, 44);
      const portalMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.88,
        roughness: 0.26,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45
      });
      this.getCurveBasis(uStart + 0.004, p, t, l, u);
      mBasis.makeBasis(l, u, t);
      const portal = new THREE.Mesh(portalGeom, portalMat);
      portal.position.copy(p).addScaledVector(u, 4.0);
      portal.quaternion.setFromRotationMatrix(mBasis);
      this.aquariumGroup.add(portal);

      // Open Observation Arch Portal into Deep Ocean Horizon Ahead
      this.getCurveBasis(uEnd, p, t, l, u);
      mBasis.makeBasis(l, u, t);
      const endFrameRing = new THREE.Mesh(new THREE.TorusGeometry(23.5, 1.1, 12, 36), ribMat);
      endFrameRing.position.copy(p);
      endFrameRing.quaternion.setFromRotationMatrix(mBasis);
      this.aquariumGroup.add(endFrameRing);

      // Ocean Terrain, Reefs, Volumetric 3D Sunbeams, Patterned Fish, Manta Rays, Turtles & Jellyfish
      this.createSculptedSeabed(Math.max(0.01, uStart - 0.025), uEnd);
      this.createRealisticReefAndKelp(uStart, uEnd);
      this.createVolumetricWaterRays(uStart, uEnd);
      this.createDetailedMarineLife(uStart, uEnd);
      this.createUnderwaterParticles(uStart, uEnd);
    }

    createGlassPanelTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 252, 252);
      ctx.beginPath();
      ctx.moveTo(128, 0); ctx.lineTo(128, 256);
      ctx.moveTo(0, 128); ctx.lineTo(256, 128);
      ctx.stroke();

      const g = ctx.createLinearGradient(0, 0, 256, 256);
      g.addColorStop(0.0, 'rgba(255,255,255,0.20)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
      g.addColorStop(1.0, 'rgba(103,232,249,0.14)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    createSculptedSeabed(uStart, uEnd) {
      const segU = 74;
      const segW = 28;
      const halfSpan = 165;
      const pos = new Float32Array((segU + 1) * (segW + 1) * 3);
      const uvs = new Float32Array((segU + 1) * (segW + 1) * 2);
      const idx = [];

      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      const st1U = this.stationHooks.stationOneU;
      for (let i = 0; i <= segU; i++) {
        const frac = uStart + (i / segU) * (uEnd - uStart);
        this.getCurveBasis(frac, p, t, l, u);
        const duCity = Math.abs(frac - st1U);
        const cityFactor = duCity <= 0.068
          ? 1.0
          : (duCity < 0.105 ? 0.5 + 0.5 * Math.cos(((duCity - 0.068) / 0.037) * Math.PI) : 0.0);

        for (let j = 0; j <= segW; j++) {
          const latFrac = (j / segW) * 2 - 1;
          const latDist = latFrac * halfSpan;
          const rawWall = Math.pow(Math.max(0, (Math.abs(latDist) - 24) / (halfSpan - 24)), 1.65) * 44.0;
          // Carve wide deep-ocean basin on +X side of Station 1 so background horizons fade into water naturally
          let latBasin = 0.0;
          if (latDist >= 16 && latDist <= 156) {
            latBasin = 1.0;
          } else if (latDist > 8 && latDist < 16) {
            latBasin = (latDist - 8) / 8;
          } else if (latDist > 156 && latDist < 165) {
            latBasin = 1.0 - (latDist - 156) / 9;
          }
          const basinMask = cityFactor * latBasin;
          const canyonWall = rawWall * (1.0 - basinMask * 0.98);
          const sandRipple = Math.sin(i * 0.65 + j * 0.5) * 1.8 + Math.cos(i * 0.35 - j * 0.9) * 1.2;
          const yOff = THREE.MathUtils.lerp(-4.6 + canyonWall + (Math.abs(latDist) > 26 ? sandRipple : 0), -2.45, basinMask);

          const vx = p.x + l.x * latDist;
          const vy = p.y + yOff;
          const vz = p.z + l.z * latDist;

          const k = (i * (segW + 1) + j) * 3;
          pos[k] = vx; pos[k + 1] = vy; pos[k + 2] = vz;
          const uvK = (i * (segW + 1) + j) * 2;
          uvs[uvK] = j / segW * 10.0;
          uvs[uvK + 1] = i / segU * 26.0;
        }
      }

      for (let i = 0; i < segU; i++) {
        for (let j = 0; j < segW; j++) {
          const a = i * (segW + 1) + j;
          const b = a + 1;
          const c = (i + 1) * (segW + 1) + j;
          const d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }

      // Procedural Wave-Interference Water Caustics on Deep Ocean Sand (zero flat ring outlines!)
      const cw = 256, ch = 256;
      const sandC = document.createElement('canvas');
      sandC.width = cw; sandC.height = ch;
      const ctx = sandC.getContext('2d');
      const sImg = ctx.createImageData(cw, ch);
      const tau = Math.PI * 2;
      for (let py = 0; py < ch; py++) {
        const v = (py / ch) * tau;
        for (let px = 0; px < cw; px++) {
          const u = (px / cw) * tau;
          const w1 = Math.sin(u * 2.0 + Math.cos(v * 2.0)) + Math.cos(v * 3.0 + Math.sin(u * 2.0));
          const w2 = Math.sin(u * 3.0 - v * 2.0) + Math.cos(v * 4.0 + u * 2.0);
          const ridge1 = Math.pow(Math.max(0, 1.0 - Math.abs(w1) * 0.92), 4.0);
          const ridge2 = Math.pow(Math.max(0, 1.0 - Math.abs(w2) * 0.95), 4.5);
          const caustic = Math.min(1.0, ridge1 * 0.65 + ridge2 * 0.45);
          const ripple = 0.5 + 0.5 * Math.sin(v * 6.0 + Math.sin(u * 2.0) * 1.4);
          const idx = (py * cw + px) * 4;
          sImg.data[idx]     = Math.min(255, Math.floor(8 + ripple * 9 + caustic * 36));
          sImg.data[idx + 1] = Math.min(255, Math.floor(28 + ripple * 12 + caustic * 78));
          sImg.data[idx + 2] = Math.min(255, Math.floor(52 + ripple * 16 + caustic * 96));
          sImg.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(sImg, 0, 0);
      this.seabedCausticTex = new THREE.CanvasTexture(sandC);
      this.seabedCausticTex.wrapS = THREE.RepeatWrapping;
      this.seabedCausticTex.wrapT = THREE.RepeatWrapping;
      this.seabedCausticTex.encoding = THREE.sRGBEncoding;

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geom.setIndex(idx);
      geom.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: this.seabedCausticTex,
        roughness: 0.85,
        metalness: 0.08
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.frustumCulled = false;
      this.aquariumGroup.add(mesh);
    }

    createRealisticReefAndKelp(uStart, uEnd) {
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x0c1e33,
        roughness: 0.90,
        metalness: 0.08
      });
      const coralPal = [0xf43f5e, 0xfb923c, 0x14b8a6, 0xa855f7, 0xf59e0b, 0x0ea5e9];
      const coralMats = coralPal.map(c => new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.58,
        emissive: c,
        emissiveIntensity: 0.36
      }));

      const rockGeom = new THREE.IcosahedronGeometry(4.2, 1);
      const brainGeom = new THREE.SphereGeometry(2.6, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65);
      const stalkGeom = new THREE.CylinderGeometry(0.18, 0.44, 5.2, 8);
      const plateGeom = new THREE.CylinderGeometry(2.8, 0.7, 0.4, 14);
      const leafGeom = new THREE.PlaneGeometry(1.15, 4.2, 1, 4);
      leafGeom.translate(0, 2.1, 0);
      const kelpMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x065f46,
        emissiveIntensity: 0.26,
        roughness: 0.52,
        side: THREE.DoubleSide
      });

      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      const totalClusters = this.qualityProfile.reefClusters;

      for (let i = 0; i < totalClusters; i++) {
        const frac = uStart + 0.02 + (i / totalClusters) * (uEnd - uStart - 0.04);
        this.getCurveBasis(frac, p, t, l, u);

        const sideSign = i % 2 === 0 ? 1 : -1;
        // Keep the +X amphitheater basin of Station 1 completely free of aquarium boulders/coral
        if (sideSign > 0 && Math.abs(frac - this.stationHooks.stationOneU) < 0.088) {
          continue;
        }
        // Strictly outside the 22m glass tunnel arch!
        const latDist = sideSign * (27.5 + (i % 4) * 6.5 + Math.random() * 7.0);
        const basePos = p.clone().addScaledVector(l, latDist);
        basePos.y += -4.2 + Math.pow(Math.max(0, (Math.abs(latDist) - 24) / 141), 1.65) * 44.0;

        const boulder = new THREE.Mesh(rockGeom, rockMat);
        boulder.position.copy(basePos);
        boulder.scale.set(1.3 + Math.random() * 1.5, 0.8 + Math.random() * 1.4, 1.3 + Math.random() * 1.5);
        boulder.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
        this.aquariumGroup.add(boulder);

        const cMat = coralMats[i % coralMats.length];

        if (i % 3 === 0) {
          const dome = new THREE.Mesh(brainGeom, cMat);
          dome.position.set(basePos.x, basePos.y + 1.8, basePos.z);
          dome.scale.set(0.95 + Math.random() * 0.6, 0.8 + Math.random() * 0.5, 0.95 + Math.random() * 0.6);
          this.aquariumGroup.add(dome);
        } else if (i % 3 === 1) {
          const tier = new THREE.Group();
          tier.position.set(basePos.x, basePos.y + 1.5, basePos.z);
          for (let lv = 0; lv < 3; lv++) {
            const plate = new THREE.Mesh(plateGeom, cMat);
            plate.position.set((lv - 1) * 0.8, lv * 0.95, (lv % 2) * 0.6);
            plate.scale.setScalar(1.0 - lv * 0.18);
            tier.add(plate);
          }
          this.aquariumGroup.add(tier);
        } else {
          const stag = new THREE.Group();
          stag.position.set(basePos.x, basePos.y + 1.5, basePos.z);
          for (let b = 0; b < 5; b++) {
            const branch = new THREE.Mesh(stalkGeom, cMat);
            const ang = (b / 5) * Math.PI * 2;
            branch.position.set(Math.cos(ang) * 0.9, 1.7, Math.sin(ang) * 0.9);
            branch.rotation.set(Math.sin(ang) * 0.42, ang, -Math.cos(ang) * 0.42);
            branch.scale.setScalar(0.70 + (b % 2) * 0.35);
            stag.add(branch);
          }
          this.aquariumGroup.add(stag);
        }

        if (i % 2 === 1) {
          for (let k = 0; k < 3; k++) {
            const kelp = new THREE.Mesh(leafGeom, kelpMat);
            kelp.position.set(
              basePos.x + (k - 1) * 1.4,
              basePos.y + 1.0,
              basePos.z + ((k % 2) - 0.5) * 1.2
            );
            kelp.scale.set(1.1, 2.4 + Math.random() * 2.0, 1.0);
            kelp.userData = { phase: Math.random() * Math.PI * 2 };
            this.kelpBlades.push(kelp);
            this.aquariumGroup.add(kelp);
          }
        }
      }
    }

    createVolumetricWaterRays(uStart, uEnd) {
      const rayGeom = new THREE.CylinderGeometry(6.0, 20.0, 130, 16, 1, true);
      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();

      // Share 4 ShaderMaterials across 18 sunbeams (reduces WebGL shader compiles from 18 to 4)
      const rayMats = [];
      for (let m = 0; m < 4; m++) {
        rayMats.push(new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Color(0x7dd3fc) },
            uOpacity: { value: 0.22 }
          },
          vertexShader: `
            varying vec2 vUv;
            varying vec3 vNormalView;
            varying vec3 vViewPos;
            void main() {
              vUv = uv;
              vNormalView = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vViewPos = -mv.xyz;
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            varying vec2 vUv;
            varying vec3 vNormalView;
            varying vec3 vViewPos;
            void main() {
              float topFade = 1.0 - smoothstep(0.72, 1.0, vUv.y);
              float botFade = smoothstep(0.0, 0.35, vUv.y);
              float rim = abs(dot(normalize(vNormalView), normalize(vViewPos)));
              float softRim = pow(rim, 1.8);
              float a = topFade * botFade * softRim * uOpacity;
              gl_FragColor = vec4(uColor, a);
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false
        }));
      }

      for (let i = 0; i < 18; i++) {
        const frac = uStart + 0.03 + (i / 18) * (uEnd - uStart - 0.06);
        this.getCurveBasis(frac, p, t, l, u);

        const ray = new THREE.Mesh(rayGeom, rayMats[i % 4]);
        ray.position.set(p.x + ((i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 6)), p.y + 42, p.z);
        ray.rotation.set(0.18, 0, -0.14);
        ray.userData = { seed: i * 1.15, baseRotZ: -0.14 };
        this.causticBeams.push(ray);
        this.aquariumGroup.add(ray);
      }
    }

    createFishScaleBumpTexture() {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 64;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, 128, 64);
      // Staggered overlapping scale arcs + gill crease + subtle lateral line
      for (let row = 0; row < 10; row++) {
        const y = row * 6.5;
        const off = (row % 2) * 4;
        for (let col = 0; col < 18; col++) {
          const x = col * 8 + off;
          ctx.strokeStyle = 'rgba(210, 210, 210, 0.36)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, 4.2, -Math.PI * 0.45, Math.PI * 0.45);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(52, 52, 52, 0.34)';
          ctx.beginPath();
          ctx.arc(x + 1, y, 4.2, -Math.PI * 0.38, Math.PI * 0.38);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = '#3a3a3a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(42, 32, 18, -0.75, 0.75); ctx.stroke();
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    }

    createFinRayTexture() {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
      g.addColorStop(0.6, 'rgba(240, 248, 255, 0.62)');
      g.addColorStop(1.0, 'rgba(220, 240, 255, 0.14)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 14; i++) {
        const y = 4 + (i / 13) * 56;
        ctx.beginPath(); ctx.moveTo(0, 32 + (y - 32) * 0.45); ctx.lineTo(64, y); ctx.stroke();
      }
      return new THREE.CanvasTexture(c);
    }

    createFishPatternTexture(species) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');

      // Marine countershading: rich oceanic dorsal ridge -> iridescent flank -> pearl-silver belly
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.00, species.hexDorsal);
      grad.addColorStop(0.32, species.hexBody);
      grad.addColorStop(0.68, species.hexFlank);
      grad.addColorStop(1.00, species.hexBelly);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);

      // Soft lateral sheen streak & organic biological markings
      if (species.pattern === 'bars') {
        for (const bx of [58, 108, 158]) {
          const bg = ctx.createLinearGradient(bx - 12, 0, bx + 12, 0);
          bg.addColorStop(0, 'rgba(255,255,255,0)');
          bg.addColorStop(0.5, species.hexAccent);
          bg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = bg;
          ctx.fillRect(bx - 12, 6, 24, 104);
        }
      } else if (species.pattern === 'tang') {
        ctx.fillStyle = species.hexAccent;
        ctx.beginPath();
        ctx.ellipse(122, 42, 64, 24, 0.08, 0, Math.PI * 2);
        ctx.fill();
      } else if (species.pattern === 'fusilier') {
        const stG = ctx.createLinearGradient(0, 44, 0, 66);
        stG.addColorStop(0, 'rgba(253, 224, 71, 0)');
        stG.addColorStop(0.5, species.hexAccent);
        stG.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = stG;
        ctx.fillRect(28, 44, 200, 22);
      } else if (species.pattern === 'butterfly') {
        // Vertical sable eye mask + delicate amber posterior crescent
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.beginPath(); ctx.ellipse(212, 54, 9, 44, 0.18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = species.hexAccent;
        ctx.beginPath(); ctx.ellipse(72, 56, 16, 38, -0.1, 0, Math.PI * 2); ctx.fill();
      }

      // Subtle pearlescent lateral shimmer & operculum rim
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(182, 64, 34, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(46, 58); ctx.quadraticCurveTo(132, 48, 198, 56);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      return tex;
    }

    createLoftedFishBodyGeometry(isRearSection) {
      // Closed, streamlined biological elliptical body (anterior or articulating posterior S-wave section)
      // Convention: +Z snout forward | -Z tail rear | +Y dorsal top (UV v=0.98) | -Y belly (UV v=0.02)
      const slices = isRearSection ? 9 : 12;
      const radSegs = 16;
      const zStart = isRearSection ? 0.0 : 1.32;
      const zEnd = isRearSection ? -0.92 : 0.0;
      const positions = [];
      const uvs = [];
      const indices = [];

      const profile = (z) => {
        const t = Math.max(0, Math.min(1, (z + 0.92) / 2.24)); // 0 (tail root) -> 1 (snout tip)
        let rx, ry, yOff = 0;
        if (t > 0.72) {
          const s = Math.max(0, (1.0 - t) / 0.28); // smooth snout taper to CLOSED tip!
          const curve = Math.pow(s, 0.54);
          rx = 0.002 + 0.245 * curve;
          ry = 0.002 + 0.455 * curve;
          yOff = (1.0 - curve) * -0.028;
        } else if (t > 0.40) {
          const s = (t - 0.40) / 0.32;
          rx = 0.238 + 0.032 * Math.sin(s * Math.PI);
          ry = 0.455 + 0.052 * Math.sin(s * Math.PI);
        } else {
          const s = Math.max(0, t / 0.40); // smooth peduncle taper
          const powS = Math.pow(s, 0.78);
          rx = 0.024 + 0.214 * powS;
          ry = 0.088 + 0.367 * powS;
        }
        return { rx, ry, yOff, uCoord: t };
      };

      for (let i = 0; i <= slices; i++) {
        const z = zStart + (i / slices) * (zEnd - zStart);
        const { rx, ry, yOff, uCoord } = profile(z);
        for (let j = 0; j <= radSegs; j++) {
          const ang = (j / radSegs) * Math.PI * 2;
          const sinA = Math.sin(ang);
          const cosA = Math.cos(ang);
          // Slightly pinched dorsal keel & fuller rounded chest/belly
          const pinch = cosA > 0 ? (1.0 - cosA * 0.14) : (1.0 + Math.abs(cosA) * 0.04);
          const x = sinA * rx * pinch;
          const y = cosA * ry * (cosA > 0 ? 1.03 : 0.95) + yOff;
          positions.push(x, y, z);
          // FIX UV v orientation (CanvasTexture flipY=true -> v=0.98 is TOP dorsal canvas row!)
          const v = 0.5 + cosA * 0.48;
          uvs.push(uCoord, v);
        }
      }

      const ringStride = radSegs + 1;
      for (let i = 0; i < slices; i++) {
        for (let j = 0; j < radSegs; j++) {
          const a = i * ringStride + j;
          const b = a + 1;
          const c = a + ringStride;
          const d = c + 1;
          // Outward CCW winding: cross(b-a, c-a) = cross(+X, -Z) = +Y (outward normal!)
          indices.push(a, b, c, b, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    buildSculptedFish(species, sharedFish) {
      // Anatomically correct bony reef fish (+Z = forward snout, -Z = rear tail, +Y = dorsal up, -Y = belly down)
      const fish = new THREE.Group();
      const wr = species.widthRatio || 0.9;
      const dr = species.depthRatio || 1.0;

      // 1. Anterior torso (closed snout -> mid-body)
      const foreBody = new THREE.Mesh(sharedFish.foreGeom, species.bodyMat);
      foreBody.scale.set(wr, dr, 1.0);
      fish.add(foreBody);

      // 2. Dorsal Fin (seated firmly along UPPER BACK ridge, sweeping BACKWARD along -Z!)
      const dGeom = species.dorsalGeom || sharedFish.dorsalGeom;
      const dorsal = new THREE.Mesh(dGeom, species.finMat);
      dorsal.position.set(0, 0.44 * dr, species.dorsalZ !== undefined ? species.dorsalZ : 0.42);
      dorsal.scale.set(1.0, species.dorsalScale || 1.0, 1.0);
      fish.add(dorsal);

      // 3. Paired Pectoral Fins (attached BEHIND GILL COVER on BOTH sides, sweeping BACKWARD -Z & OUTWARD!)
      const pecPivots = [];
      for (const sx of [-1, 1]) {
        const pecPivot = new THREE.Group();
        pecPivot.position.set(sx * 0.225 * wr, -0.06 * dr, 0.46);
        const pec = new THREE.Mesh(sharedFish.pecGeom, species.finMat);
        // Right-hand rule on (0,0,-1): x' = -sin(θ), so θ = -sx*0.42 flares -Z tip OUTWARD toward +sx!
        pec.rotation.y = -sx * 0.42;
        pec.rotation.x = -0.16;
        pec.scale.set(species.pecScale || 1.0, species.pecScale || 1.0, species.pecScale || 1.0);
        pecPivot.add(pec);
        fish.add(pecPivot);
        pecPivots.push({ pivot: pecPivot, side: sx });
      }

      // 4. Paired Pelvic (Ventral) Fins (attached UNDERNEATH front-lower belly, sweeping BACKWARD & slightly OUTWARD!)
      const pelvicPivots = [];
      if (sharedFish.pelvicGeom) {
        for (const sx of [-1, 1]) {
          const pelPivot = new THREE.Group();
          pelPivot.position.set(sx * 0.062 * wr, -0.41 * dr, 0.34);
          const pel = new THREE.Mesh(sharedFish.pelvicGeom, species.finMat);
          pel.rotation.z = sx * 0.26;
          pel.rotation.y = -sx * 0.14;
          pelPivot.add(pel);
          fish.add(pelPivot);
          pelvicPivots.push({ pivot: pelPivot, side: sx });
        }
      }

      // 5. Recessed Glossy Anatomical Fish Eyes (computed exact flush lateral surface x=0.214*wr at z=0.78!)
      for (const sx of [-1, 1]) {
        const eyePivot = new THREE.Group();
        eyePivot.position.set(sx * 0.214 * wr, 0.125 * dr, 0.78);
        eyePivot.rotation.y = sx * 1.36;
        const iris = new THREE.Mesh(sharedFish.irisGeom, sharedFish.irisMat);
        const pupil = new THREE.Mesh(sharedFish.pupilGeom, sharedFish.eyeMat);
        pupil.position.z = 0.009;
        const glint = sharedFish.eyeGlintGeom ? new THREE.Mesh(sharedFish.eyeGlintGeom, sharedFish.eyeGlintMat) : null;
        if (glint) glint.position.set(sx * 0.015, 0.016, 0.014);
        eyePivot.add(iris, pupil);
        if (glint) eyePivot.add(glint);
        fish.add(eyePivot);
      }

      // 6. Articulated Rear Spine -> Anal Fin (rear underside!) + Caudal Tail Fin (attached at peduncle -0.90!)
      const spinePivot = new THREE.Group();
      spinePivot.position.set(0, 0, 0.0);
      const rearBody = new THREE.Mesh(sharedFish.rearGeom, species.bodyMat);
      rearBody.scale.set(wr, dr, 1.0);
      spinePivot.add(rearBody);

      // Anal fin rides naturally with the articulating rear lower body (sweeps BACKWARD -Z!)
      const aGeom = species.analGeom || sharedFish.analGeom;
      const anal = new THREE.Mesh(aGeom, species.finMat);
      anal.position.set(0, -0.34 * dr, -0.06);
      spinePivot.add(anal);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.90);
      const tGeom = species.tailGeom || sharedFish.tailGeom;
      const tailFin = new THREE.Mesh(tGeom, species.finMat);
      tailFin.scale.set(1.0, species.tailScale || 1.0, 1.0);
      tailPivot.add(tailFin);
      spinePivot.add(tailPivot);
      fish.add(spinePivot);

      fish.userData.spinePivot = spinePivot;
      fish.userData.tailPivot = tailPivot;
      fish.userData.pecPivots = pecPivots;
      fish.userData.pelvicPivots = pelvicPivots;
      fish.scale.setScalar(species.scale);
      return fish;
    }

    buildMantaRay() {
      const ray = new THREE.Group();
      const mantaMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.30,
        roughness: 0.36,
        metalness: 0.2,
        side: THREE.DoubleSide
      });

      const body = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), mantaMat);
      body.scale.set(0.85, 0.28, 2.2);
      ray.add(body);

      const wings = [];
      for (const sx of [-1, 1]) {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(sx * 0.45, 0, 0.2);

        const shape = new THREE.Shape();
        shape.moveTo(0, 1.3);
        shape.quadraticCurveTo(sx * 2.2, 0.9, sx * 3.6, -0.6);
        shape.quadraticCurveTo(sx * 1.8, -1.3, 0, -1.4);
        shape.closePath();

        const geom = new THREE.ShapeGeometry(shape);
        geom.rotateX(-Math.PI / 2);
        const wing = new THREE.Mesh(geom, mantaMat);
        wingPivot.add(wing);
        ray.add(wingPivot);
        wings.push({ pivot: wingPivot, side: sx });
      }

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 4.2, 6), mantaMat);
      tail.rotation.x = -Math.PI / 2;
      tail.position.set(0, 0, -3.5);
      ray.add(tail);

      ray.userData.wings = wings;
      ray.scale.setScalar(1.45);
      return ray;
    }

    buildSeaTurtle() {
      const turtle = new THREE.Group();
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0x365314,
        emissive: 0x1a2e05,
        emissiveIntensity: 0.22,
        roughness: 0.48
      });
      const skinMat = new THREE.MeshStandardMaterial({
        color: 0x65a30d,
        roughness: 0.52
      });

      const shell = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), shellMat);
      shell.scale.set(0.88, 0.55, 1.28);
      turtle.add(shell);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), skinMat);
      head.scale.set(0.85, 0.8, 1.25);
      head.position.set(0, 0.08, 1.55);
      turtle.add(head);

      const flippers = [];
      for (const sx of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.set(sx * 0.85, 0.02, 0.65);
        const fMesh = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.10, 0.52), skinMat);
        fMesh.position.set(sx * 0.65, 0, -0.15);
        fMesh.rotation.y = -sx * 0.4;
        pivot.add(fMesh);
        turtle.add(pivot);
        flippers.push({ pivot, side: sx });
      }
      turtle.userData.flippers = flippers;
      turtle.scale.setScalar(1.35);
      return turtle;
    }

    buildSculptedJellyfish(colorPalette, sharedJf) {
      const jf = new THREE.Group();

      const bell = new THREE.Mesh(sharedJf.bellGeom, colorPalette.bellMat);
      jf.add(bell);
      jf.userData.bell = bell;

      const core = new THREE.Mesh(sharedJf.coreGeom, sharedJf.coreMat);
      core.scale.set(1.0, 0.65, 1.0);
      core.position.y = 0.48;
      jf.add(core);

      const tentacles = [];
      for (let t = 0; t < 8; t++) {
        const ang = (t / 8) * Math.PI * 2;
        const rOff = 0.98 + (t % 2) * 0.45;
        const tent = new THREE.Mesh(sharedJf.tentGeoms[t], colorPalette.tentMat);
        tent.position.set(Math.cos(ang) * rOff, 0.12, Math.sin(ang) * rOff);
        jf.add(tent);
        tentacles.push(tent);
      }
      jf.userData.tentacles = tentacles;
      return jf;
    }

    createDetailedMarineLife(uStart, uEnd) {
      // Shared Biological Fish Geometries, Scale Bump Map & Translucent Fin-Ray Alpha Texture
      const foreGeom = this.createLoftedFishBodyGeometry(false);
      const rearGeom = this.createLoftedFishBodyGeometry(true);
      const scaleBumpTex = this.createFishScaleBumpTexture();
      const finRayTex = this.createFinRayTexture();

      // CRITICAL: rotateY(-Math.PI / 2) maps local -X -> -Z (backward toward tail!)
      const dorsalShape = new THREE.Shape();
      dorsalShape.moveTo(0, -0.02);
      dorsalShape.quadraticCurveTo(-0.28, 0.44, -0.82, 0.28);
      dorsalShape.quadraticCurveTo(-0.98, 0.14, -1.04, -0.06);
      dorsalShape.quadraticCurveTo(-0.56, -0.14, 0, -0.02);
      dorsalShape.closePath();
      const dorsalGeom = new THREE.ShapeGeometry(dorsalShape);
      dorsalGeom.rotateY(-Math.PI / 2);

      const analShape = new THREE.Shape();
      analShape.moveTo(0, 0.02);
      analShape.quadraticCurveTo(-0.20, -0.28, -0.58, -0.18);
      analShape.quadraticCurveTo(-0.62, -0.02, -0.46, 0.09);
      analShape.closePath();
      const analGeom = new THREE.ShapeGeometry(analShape);
      analGeom.rotateY(-Math.PI / 2);

      // Pectoral & Pelvic fins oriented strictly along -Z (backward!) with natural tear-drop curve
      const pecShape = new THREE.Shape();
      pecShape.moveTo(0, 0.02);
      pecShape.quadraticCurveTo(-0.28, -0.02, -0.52, -0.20);
      pecShape.quadraticCurveTo(-0.42, -0.34, -0.14, -0.22);
      pecShape.quadraticCurveTo(-0.02, -0.12, 0, 0.02);
      pecShape.closePath();
      const pecGeom = new THREE.ShapeGeometry(pecShape);
      pecGeom.rotateY(-Math.PI / 2);

      const pelvicShape = new THREE.Shape();
      pelvicShape.moveTo(0, 0.0);
      pelvicShape.quadraticCurveTo(-0.16, -0.22, -0.36, -0.24);
      pelvicShape.quadraticCurveTo(-0.24, -0.08, 0, -0.02);
      pelvicShape.closePath();
      const pelvicGeom = new THREE.ShapeGeometry(pelvicShape);
      pelvicGeom.rotateY(-Math.PI / 2);

      const tailShape = new THREE.Shape();
      tailShape.moveTo(0.06, 0.09);
      tailShape.quadraticCurveTo(-0.42, 0.56, -0.82, 0.62);
      tailShape.quadraticCurveTo(-0.56, 0.16, -0.40, 0.0);
      tailShape.quadraticCurveTo(-0.56, -0.16, -0.82, -0.62);
      tailShape.quadraticCurveTo(-0.42, -0.56, 0.06, -0.09);
      tailShape.closePath();
      const tailGeom = new THREE.ShapeGeometry(tailShape);
      tailGeom.rotateY(-Math.PI / 2);

      const sharedFish = {
        foreGeom,
        rearGeom,
        dorsalGeom,
        analGeom,
        pecGeom,
        pelvicGeom,
        tailGeom,
        irisGeom: new THREE.CircleGeometry(0.066, 12),
        pupilGeom: new THREE.CircleGeometry(0.036, 12),
        eyeGlintGeom: new THREE.CircleGeometry(0.012, 8),
        eyeMat: new THREE.MeshBasicMaterial({ color: 0x05080f, side: THREE.FrontSide }),
        eyeGlintMat: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.FrontSide }),
        irisMat: new THREE.MeshStandardMaterial({ color: 0xc9a24b, roughness: 0.25, metalness: 0.35, side: THREE.FrontSide })
      };

      const species = [
        { hexDorsal: '#1e3a8a', hexBody: '#0284c7', hexFlank: '#7dd3fc', hexBelly: '#e2e8f0', hexAccent: 'rgba(15,23,42,0.72)', finColor: 0xbae6fd, emissive: 0x075985, pattern: 'tang', widthRatio: 0.92, depthRatio: 1.05, tailScale: 1.0, scale: 1.05, count: 14 },
        { hexDorsal: '#92400e', hexBody: '#d97706', hexFlank: '#fde68a', hexBelly: '#fef9c3', hexAccent: 'rgba(255,251,235,0.68)', finColor: 0xfef08a, emissive: 0x78350f, pattern: 'butterfly', widthRatio: 0.72, depthRatio: 1.28, tailScale: 0.92, scale: 0.98, count: 14 },
        { hexDorsal: '#0f172a', hexBody: '#334155', hexFlank: '#94a3b8', hexBelly: '#f1f5f9', hexAccent: 'rgba(253,224,71,0.52)', finColor: 0xcbd5e1, emissive: 0x1e293b, pattern: 'fusilier', widthRatio: 1.08, depthRatio: 0.88, tailScale: 1.15, scale: 1.32, count: 12 },
        { hexDorsal: '#9d174d', hexBody: '#e11d48', hexFlank: '#fda4af', hexBelly: '#ffe4e6', hexAccent: 'rgba(255,255,255,0.45)', finColor: 0xfecdd3, emissive: 0x881337, pattern: 'bars', widthRatio: 0.85, depthRatio: 1.08, tailScale: 0.95, scale: 0.78, count: 12 },
        { hexDorsal: '#065f46', hexBody: '#0d9488', hexFlank: '#5eead4', hexBelly: '#ecfeff', hexAccent: 'rgba(167,243,208,0.45)', finColor: 0x99f6e4, emissive: 0x134e4a, pattern: 'fusilier', widthRatio: 0.96, depthRatio: 0.94, tailScale: 1.08, scale: 0.92, count: 12 }
      ];

      species.forEach((sp, sIdx) => {
        const tex = this.createFishPatternTexture(sp);
        sp.bodyMat = new THREE.MeshStandardMaterial({
          map: tex,
          bumpMap: scaleBumpTex,
          bumpScale: 0.038,
          color: 0xffffff,
          roughness: 0.24,
          metalness: 0.16,
          envMapIntensity: 1.2,
          emissive: sp.emissive,
          emissiveIntensity: 0.05
        });
        sp.finMat = new THREE.MeshStandardMaterial({
          color: sp.finColor,
          map: finRayTex,
          alphaMap: finRayTex,
          roughness: 0.34,
          metalness: 0.06,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false
        });

        const speciesCount = Math.max(3, Math.round(sp.count * this.qualityProfile.fishMult));
        for (let k = 0; k < speciesCount; k++) {
          const fish = this.buildSculptedFish(sp, sharedFish);
          const frac = uStart + 0.03 + ((k / speciesCount) * 0.85 + sIdx * 0.04) * (uEnd - uStart - 0.06);
          const clampedU = Math.min(uEnd - 0.02, Math.max(uStart + 0.02, frac));
          Object.assign(fish.userData, {
            baseU: clampedU,
            orbitRadius: 26.5 + (k % 5) * 4.5 + Math.random() * 3.5,
            orbitAngle: Math.random() * Math.PI * 2,
            orbitSpeed: (0.20 + Math.random() * 0.18) * (k % 2 === 0 ? 1 : -1),
            verticalBias: 5.8 + (k % 3) * 6.2,
            tailFreq: 5.4 + (1.4 - sp.scale) * 2.2,
            phase: Math.random() * Math.PI * 2
          });
          this.fishSchools.push(fish);
          this.aquariumGroup.add(fish);
        }
      });

      // Build 18 Realistic Farewell Escort Fish + Final White-Golden Light Ahead (hidden until farewell sequence)
      const glowC = document.createElement('canvas'); glowC.width = 128; glowC.height = 128;
      const gCtx = glowC.getContext('2d');
      const rg = gCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
      rg.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      rg.addColorStop(0.28, 'rgba(255, 251, 224, 0.92)');
      rg.addColorStop(0.62, 'rgba(253, 224, 71, 0.38)');
      rg.addColorStop(1.0, 'rgba(251, 191, 36, 0.0)');
      gCtx.fillStyle = rg; gCtx.fillRect(0, 0, 128, 128);
      const glowTex = new THREE.CanvasTexture(glowC);

      for (let i = 0; i < 18; i++) {
        const sp = species[i % species.length];
        const fish = this.buildSculptedFish({ ...sp, scale: sp.scale * (0.88 + (i % 3) * 0.14) }, sharedFish);
        fish.visible = false;
        const side = (i % 2 === 0) ? -1 : 1;
        const rank = Math.floor(i / 2); // 0..8 symmetrical wing formation!
        // Keep formation cleanly outside upper-center viewport band so farewell typography stays 100% unobstructed
        const targetLeft = side * (8.4 + rank * 0.95);
        const targetUp = -0.3 + Math.sin(rank * 0.55) * 1.15 - rank * 0.10;
        const targetFwd = 15.5 - rank * 2.25;
        Object.assign(fish.userData, {
          escortIdx: i,
          appearDelay: i * 0.42,
          side,
          targetLeft,
          targetUp,
          targetFwd,
          entryLeft: targetLeft * 2.8 + side * 6.0,
          entryUp: targetUp + 6.5,
          entryFwd: targetFwd + 28.0,
          tailFreq: 5.2 + (i % 4) * 0.45,
          phase: i * 0.72
        });
        this.farewellState.escortFish.push(fish);
        this.aquariumGroup.add(fish);
      }

      const lGrp = new THREE.Group(); lGrp.visible = false;
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false });
      const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 18), coreMat);
      const innerHaloMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xfffbeb, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
      const innerHalo = new THREE.Sprite(innerHaloMat); innerHalo.scale.set(22, 22, 1);
      const outerHaloMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xfde68a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
      const outerHalo = new THREE.Sprite(outerHaloMat); outerHalo.scale.set(52, 52, 1);
      const ptLight = new THREE.PointLight(0xfff7d6, 0.0, 140, 1.2);
      lGrp.add(outerHalo, innerHalo, coreMesh);
      this.aquariumGroup.add(lGrp);
      // Keep ptLight always visible in scene (intensity 0 until finale) so light count never recompiles shaders
      this.scene.add(ptLight);

      this.farewellState.lightGroup = lGrp;
      this.farewellState.lightCoreMat = coreMat;
      this.farewellState.lightHaloMat = innerHaloMat;
      this.farewellState.lightOuterMat = outerHaloMat;
      this.farewellState.pointLight = ptLight;

      // 4 Graceful Manta Rays cruising overhead outside the 26m glass dome
      for (let m = 0; m < 4; m++) {
        const manta = this.buildMantaRay();
        Object.assign(manta.userData, {
          baseU: uStart + 0.16 + m * 0.20,
          orbitRadius: 28.0 + m * 4.0,
          orbitAngle: m * 1.9,
          orbitSpeed: 0.14 * (m % 2 === 0 ? 1 : -1),
          verticalBias: 24.0 + m * 3.0,
          phase: m * 1.4
        });
        this.mantaRays.push(manta);
        this.aquariumGroup.add(manta);
      }

      // 2 Sea Turtles swimming past glass arches
      for (let t = 0; t < 2; t++) {
        const turtle = this.buildSeaTurtle();
        Object.assign(turtle.userData, {
          baseU: uStart + 0.34 + t * 0.35,
          orbitRadius: 26.5 + t * 4.0,
          orbitAngle: t * 3.1,
          orbitSpeed: 0.12 * (t === 0 ? 1 : -1),
          verticalBias: 12.0 + t * 5.0,
          phase: t * 2.2
        });
        this.seaTurtles.push(turtle);
        this.aquariumGroup.add(turtle);
      }

      // Shared Jellyfish geometries & 5 color material sets across 16 jellyfish
      const tentGeoms = [];
      for (let t = 0; t < 8; t++) {
        const len = 6.0 + (t % 3) * 1.4;
        const curvePts = [];
        for (let s = 0; s <= 5; s++) {
          const sf = s / 5;
          curvePts.push(new THREE.Vector3(
            Math.sin(sf * Math.PI * 2 + t) * 0.28 * sf,
            -sf * len,
            Math.cos(sf * Math.PI * 1.5 + t) * 0.24 * sf
          ));
        }
        tentGeoms.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curvePts), 10, 0.052, 5, false));
      }
      const sharedJf = {
        bellGeom: new THREE.SphereGeometry(2.3, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        coreGeom: new THREE.SphereGeometry(0.68, 12, 8),
        coreMat: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 }),
        tentGeoms
      };
      const jfColors = [0xc084fc, 0x38bdf8, 0xf472b6, 0x67e8f9, 0xa78bfa].map(colorHex => ({
        bellMat: new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.56,
          roughness: 0.14,
          side: THREE.DoubleSide
        }),
        tentMat: new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.62 })
      }));

      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      const jellyTotal = this.qualityProfile.jellyCount;
      for (let j = 0; j < jellyTotal; j++) {
        const jf = this.buildSculptedJellyfish(jfColors[j % jfColors.length], sharedJf);
        const frac = uStart + 0.04 + (j / jellyTotal) * (uEnd - uStart - 0.08);
        this.getCurveBasis(frac, p, t, l, u);

        const sideSign = j % 2 === 0 ? 1 : -1;
        const lat = sideSign * (27.5 + (j % 3) * 6.5);
        jf.position.copy(p).addScaledVector(l, lat).addScaledVector(u, 14.0 + (j % 4) * 5.5);
        Object.assign(jf.userData, {
          baseY: jf.position.y,
          pulseSpeed: 1.55 + Math.random() * 0.5,
          phase: Math.random() * Math.PI * 2
        });
        this.jellyfish.push(jf);
        this.aquariumGroup.add(jf);
      }
    }

    createUnderwaterParticles(uStart, uEnd) {
      const count = this.qualityProfile.aquariumParticles;
      const pos = new Float32Array(count * 3);
      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      let minPy = Infinity;
      let maxPy = -Infinity;
      for (let i = 0; i < count; i++) {
        const frac = uStart + Math.random() * (uEnd - uStart);
        this.getCurveBasis(frac, p, t, l, u);
        const i3 = i * 3;
        const py = p.y - 8 + Math.random() * 58;
        if (py < minPy) minPy = py;
        if (py > maxPy) maxPy = py;
        pos[i3]     = p.x + (Math.random() - 0.5) * 115;
        pos[i3 + 1] = py;
        pos[i3 + 2] = p.z + (Math.random() - 0.5) * 115;
      }
      this.marineParticleMinY = minPy;
      this.marineParticleMaxY = maxPy;

      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const bubbleTex = this.createSoftParticleTexture('rgba(186, 230, 253, 0.85)');
      const mat = new THREE.PointsMaterial({
        map: bubbleTex,
        size: 1.2,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.marineParticles = new THREE.Points(geom, mat);
      this.marineParticles.frustumCulled = false;
      this.aquariumGroup.add(this.marineParticles);
    }

    // ========================================================================
    // 8. TRAIN PHYSICS & ZERO-SLIP KINEMATIC SYNCHRONIZATION
    // ========================================================================
    updateTrainTransform(delta) {
      if (!this.masterCurve || !this.locomotive) return;

      const uLoco = Math.max(0.02, Math.min(0.996, this.trainProgress));
      const p = this._vPos, t = this._vTan, l = this._vLeft, u = this._vUp;

      const placeUnit = (meshGroup, uCoord) => {
        this.getCurveBasis(uCoord, p, t, l, u);
        this._matBasis.makeBasis(l, u, t); // det === +1.0!
        meshGroup.position.copy(p);
        meshGroup.quaternion.setFromRotationMatrix(this._matBasis);
      };

      const duTender = 7.95 / this.totalTrackLength;
      const duCoach1 = 16.95 / this.totalTrackLength;
      const duCoach2 = 28.25 / this.totalTrackLength;

      placeUnit(this.locomotive, uLoco);
      placeUnit(this.tender, Math.max(0.001, uLoco - duTender));
      placeUnit(this.coaches[0], Math.max(0.001, uLoco - duCoach1));
      placeUnit(this.coaches[1], Math.max(0.001, uLoco - duCoach2));

      if (this.trainFollowLight) {
        this.trainFollowLight.position.copy(this.locomotive.position).add(new THREE.Vector3(10, 14, 12));
      }

      if (delta > 0 && this.currentLinearSpeed > 0.01) {
        const distTraveled = this.currentLinearSpeed * delta;
        this.driveWheelAngle += distTraveled / this.driveWheelRadius;
        this.bogieWheelAngle += distTraveled / this.bogieWheelRadius;

        for (let w of this.driveWheels) w.rotation.x = this.driveWheelAngle;
        for (let bw of this.bogieWheels) bw.rotation.x = this.bogieWheelAngle;

        const crankR = 0.46;
        const dy = -Math.cos(this.driveWheelAngle) * crankR;
        const dz = -Math.sin(this.driveWheelAngle) * crankR;
        for (let rod of this.sideRods) {
          rod.mesh.position.y = rod.baseY + dy;
          rod.mesh.position.z = rod.baseZ + dz;
        }

        const rodLength = 1.85;
        const pinZ = 1.8 + dz;
        const pinY = this.driveWheelRadius + dy;
        const crossZ = pinZ + Math.sqrt(Math.max(0.1, rodLength * rodLength - dy * dy));
        const crossY = this.driveWheelRadius;

        for (let ch of this.crossheads) {
          ch.group.position.z = crossZ;
        }
        for (let mr of this.mainRods) {
          mr.mesh.position.y = (pinY + crossY) * 0.5;
          mr.mesh.position.z = (pinZ + crossZ) * 0.5;
          mr.mesh.rotation.x = Math.atan2(crossY - pinY, crossZ - pinZ);
        }
      }

      const isSteamActive = (this.journeyState === 'activating' || this.journeyState === 'milkyway' || this.journeyState === 'starfield' || this.journeyState === 'earth');
      for (let s of this.steamPuffs) {
        if (!isSteamActive || (this.currentLinearSpeed < 0.2 && this.journeyState === 'parked')) {
          s.material.opacity = 0;
        } else {
          s.userData.phase = (s.userData.phase + delta * 0.55) % 1.0;
          const ph = s.userData.phase;
          s.position.set(
            Math.sin(ph * 6.0) * 0.25,
            5.25 + ph * 3.8,
            5.02 - ph * 4.6
          );
          const sc = 0.7 + ph * 2.6;
          s.scale.set(sc, sc, 1);
          s.material.opacity = Math.sin(ph * Math.PI) * 0.26;
        }
      }
    }

    prewarmShaders() {
      if (!this.renderer || !this.scene || !this.camera) return;
      try {
        // 1. Upload ALL scene & procedural textures (+ mipmaps) to GPU memory upfront
        const seenTex = new Set();
        const uploadTex = (tex) => {
          if (tex && tex.isTexture && !seenTex.has(tex)) {
            seenTex.add(tex);
            try { this.renderer.initTexture(tex); } catch {}
          }
        };
        const texSlots = ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'alphaMap', 'envMap', 'lightMap', 'aoMap', 'specularMap'];
        if (this.lostCity && this.lostCity.disposables && this.lostCity.disposables.texs) {
          for (const t of this.lostCity.disposables.texs) uploadTex(t);
        }

        // 2. Temporarily make EVERY object & nested hidden sub-group visible with frustumCulled=false
        const savedStates = [];
        this.scene.traverse((obj) => {
          savedStates.push({ obj, visible: obj.visible, frustumCulled: obj.frustumCulled });
          obj.visible = true;
          if (obj.isMesh || obj.isPoints || obj.isSprite || obj.isLine) {
            obj.frustumCulled = false;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!m) continue;
              for (const slot of texSlots) uploadTex(m[slot]);
              if (m.uniforms) {
                for (const key of Object.keys(m.uniforms)) {
                  const u = m.uniforms[key];
                  if (u && u.value && u.value.isTexture) uploadTex(u.value);
                }
              }
            }
          }
        });
        if (this.lostCity && this.lostCity.setRimLightActive) this.lostCity.setRimLightActive(true);

        // 3. Compile ALL shader programs + execute one complete warm render to pre-upload ALL VBOs/VAOs
        this.scene.updateMatrixWorld(true);
        this.renderer.compile(this.scene, this.camera);
        this.renderer.render(this.scene, this.camera);

        // 4. Restore exact visibility & frustum states without touching light visibility
        for (let i = 0; i < savedStates.length; i++) {
          const st = savedStates[i];
          st.obj.visible = st.visible;
          st.obj.frustumCulled = st.frustumCulled;
        }
        if (this.lostCity && this.lostCity.setRimLightActive) this.lostCity.setRimLightActive(this.aquariumGroup.visible);
        this.updateSceneVisibilityAndAtmosphere(0);
        this.snapCameraToCurrentView();
        this.renderer.render(this.scene, this.camera);
      } catch (e) {}
    }

    // ========================================================================
    // 9. ATMOSPHERE BLENDING & MARINE ANIMATIONS
    // ========================================================================
    updateSceneVisibilityAndAtmosphere(delta) {
      const u = this.trainProgress;
      const inDescent = u >= this.landmarks.descentStart && u < this.landmarks.aquariumPortal - 0.015;
      const inAquarium = u >= this.landmarks.aquariumPortal - 0.015;

      const crossU = this.landmarks.surfaceCrossU || (this.landmarks.descentStart + 0.04);

      // Compute Earth & Space fades FIRST so hidden worlds stop drawing immediately (never stack all 5!)
      let earthAlpha = 1.0;
      if (u > crossU) {
        const fadeEnd = this.landmarks.aquariumPortal - 0.012;
        const fadeStart = crossU;
        earthAlpha = Math.max(0.0, 1.0 - (u - fadeStart) / Math.max(0.001, fadeEnd - fadeStart));
      }

      let spaceAlpha = 1.0;
      if (u > this.landmarks.descentStart + 0.015) {
        const fadeSpan = (this.landmarks.aquariumPortal - 0.008) - (this.landmarks.descentStart + 0.015);
        spaceAlpha = Math.max(0, 1.0 - (u - (this.landmarks.descentStart + 0.015)) / Math.max(0.001, fadeSpan));
      }

      this.milkyWayGroup.visible = spaceAlpha > 0.008 && u < this.landmarks.aquariumPortal;
      // Keep Earth steadily rendered from frame 0 right through portal entry, hide once faded to zero!
      this.earthGroup.visible = earthAlpha > 0.008 && u < this.landmarks.aquariumPortal + 0.005;
      this.cloudDescentGroup.visible = u >= this.landmarks.descentStart - 0.02 && u < this.landmarks.aquariumPortal + 0.015;
      // Strict requirement: Aquarium appears ONLY AFTER track enters inside Earth (r < 520m)!
      this.aquariumGroup.visible = u >= crossU + 0.045;
      // Stagger Station 1 (1,832 meshes) until AFTER Earth & Milky Way are OFF — still ~280m ahead of Station 1 in fog!
      const showLostCity = this.aquariumGroup.visible && (
        this.stationOneMode === 'exploring' ||
        this.stationOneMode === 'docked' ||
        this.stationOneMode === 'arriving' ||
        u >= this.landmarks.aquariumPortal + 0.005
      );
      if (this.lostCity && this.lostCity.cityGroup) {
        this.lostCity.cityGroup.visible = showLostCity;
        if (this.lostCity.setRimLightActive && this._lastRimActive !== showLostCity) {
          this._lastRimActive = showLostCity;
          this.lostCity.setRimLightActive(showLostCity);
        }
      }

      if (this.earthMat) {
        this.earthMat.uniforms.uGlobalOpacity.value = earthAlpha;
        this.earthMat.depthWrite = earthAlpha >= 0.99;
      }
      if (this.cloudMat && this.cloudMat.uniforms) this.cloudMat.uniforms.uGlobalOpacity.value = earthAlpha;
      if (this.atmoMat) this.atmoMat.uniforms.uGlobalOpacity.value = earthAlpha;
      if (this.moonMesh && this.moonMesh.material) this.moonMesh.material.opacity = earthAlpha;

      // Animate cloud-descent Mist / Cloud Deck density smoothly through atmospheric entry
      if (this.cloudDescentGroup.visible && this.cloudDeckMeshes.length > 0) {
        const entryMid = (this.landmarks.descentStart + this.landmarks.aquariumPortal) * 0.5;
        for (let i = 0; i < this.cloudDeckMeshes.length; i++) {
          const sp = this.cloudDeckMeshes[i];
          const d = sp.userData.baseFrac - u;
          const prox = Math.exp(-d * d * 750.0);
          const envWeight = u >= this.landmarks.descentStart - 0.025 && u <= this.landmarks.aquariumPortal + 0.025 ? 1.0 : 0.0;
          sp.material.opacity = sp.userData.baseOpacity * (0.28 + 0.72 * prox) * envWeight * (1.0 - Math.max(0, (u - (this.landmarks.aquariumPortal - 0.01)) / 0.025));
        }
        // Subtle gentle drift near cloud deck
        if (this.earthMat && u >= entryMid - 0.1) {
          this.earthMat.uniforms.uCloudShift.value = (this.earthMat.uniforms.uCloudShift.value || 0);
        }
      }

      if (this.galaxyMaterial && this.deepStarMaterial && this.clusterMaterial) {
        if (this._lastSpaceAlpha === undefined || Math.abs(spaceAlpha - this._lastSpaceAlpha) > 0.002) {
          this._lastSpaceAlpha = spaceAlpha;
          this.galaxyMaterial.uniforms.uFade.value = spaceAlpha;
          this.deepStarMaterial.uniforms.uOpacity.value = spaceAlpha;
          this.clusterMaterial.uniforms.uFade.value = spaceAlpha;
          if (this.galaxyPlaneMat) this.galaxyPlaneMat.opacity = 0.72 * spaceAlpha;
          for (let i = 0; i < this.nebulaSprites.length; i++) this.nebulaSprites[i].material.opacity = 0.62 * spaceAlpha;
          for (let i = 0; i < this.dustSprites.length; i++) this.dustSprites[i].material.opacity = 0.65 * spaceAlpha;
        }
      }

      const blendRate = delta > 0 ? Math.min(1, delta * 2.4) : 1;
      if (inAquarium) {
        const isExploring = this.stationOneMode === 'exploring';
        const targetFog = isExploring ? 0.0084 : 0.0026;
        this.scene.background.lerp(this._fogOceanColor, blendRate);
        this.scene.fog.color.lerp(this._fogOceanColor, blendRate);
        this.scene.fog.density += (targetFog - this.scene.fog.density) * blendRate;
        this.ambientLight.color.lerp(this._ambOceanColor, blendRate);
        this.ambientLight.intensity += ((isExploring ? 0.48 : 0.72) - this.ambientLight.intensity) * blendRate;
        if (this.hemiLight) this.hemiLight.intensity += ((isExploring ? 0.52 : 0.62) - this.hemiLight.intensity) * blendRate;
        if (this.sunLight) this.sunLight.intensity += ((isExploring ? 0.92 : 1.28) - this.sunLight.intensity) * blendRate;
      } else if (inDescent) {
        // Continuous sky brightening: Space -> Stratosphere Cobalt -> Sunlit Ocean Horizon Sky -> Subsea Blue
        if (!this._tmpSkyColor) this._tmpSkyColor = new THREE.Color();
        const tDesc = Math.max(0, Math.min(1, (u - this.landmarks.descentStart) / Math.max(0.001, (this.landmarks.aquariumPortal - 0.015) - this.landmarks.descentStart)));
        const targetSky = tDesc < 0.55
          ? this._tmpSkyColor.copy(this._fogStratColor).lerp(this._fogSkyColor, tDesc / 0.55)
          : this._tmpSkyColor.copy(this._fogSkyColor).lerp(this._fogOceanColor, (tDesc - 0.55) / 0.45);
        this.scene.background.lerp(targetSky, blendRate * 1.1);
        this.scene.fog.color.lerp(targetSky, blendRate * 1.1);
        const targetFogDensity = tDesc < 0.55 ? 0.00095 : 0.0020;
        this.scene.fog.density += (targetFogDensity - this.scene.fog.density) * blendRate;
        this.ambientLight.color.lerp(this._ambSkyColor, blendRate * 0.7);
        this.ambientLight.intensity += (1.28 - this.ambientLight.intensity) * blendRate;
        if (this.hemiLight) this.hemiLight.intensity += (0.95 - this.hemiLight.intensity) * blendRate;
        if (this.sunLight) this.sunLight.intensity += (2.30 - this.sunLight.intensity) * blendRate;
      } else {
        this.scene.background.lerp(this._fogSpaceColor, blendRate);
        this.scene.fog.color.lerp(this._fogSpaceColor, blendRate);
        this.scene.fog.density += (0.00014 - this.scene.fog.density) * blendRate;
        this.ambientLight.color.lerp(this._ambSpaceColor, blendRate);
        this.ambientLight.intensity += (1.15 - this.ambientLight.intensity) * blendRate;
        if (this.hemiLight) this.hemiLight.intensity += (0.95 - this.hemiLight.intensity) * blendRate;
        if (this.sunLight) this.sunLight.intensity += (2.45 - this.sunLight.intensity) * blendRate;
      }
    }

    updateMarineAnimations(delta, elapsed) {
      if (!this.aquariumGroup.visible) return;

      const exploringStation = this.stationOneMode === 'exploring';
      if (this.oceanSurfaceMesh) this.oceanSurfaceMesh.visible = !exploringStation;

      if (this.oceanSurfaceMat && !exploringStation) {
        this.oceanSurfaceMat.uniforms.uTime.value = elapsed;
      }
      if (this.seabedCausticTex && !exploringStation) {
        this.seabedCausticTex.offset.x = Math.sin(elapsed * 0.12) * 0.15;
        this.seabedCausticTex.offset.y = elapsed * 0.03;
      }

      // When Estelle is exploring inside Station 1, pause distant tunnel fish/kelp/particle updates to save mobile CPU/GPU & heat!
      if (exploringStation) return;

      if (!this._mP) {
        this._mP = new THREE.Vector3(); this._mT = new THREE.Vector3();
        this._mL = new THREE.Vector3(); this._mU = new THREE.Vector3();
        this._mNext = new THREE.Vector3();
      }
      const p = this._mP, t = this._mT, l = this._mL, u = this._mU, nextPos = this._mNext;

      const updateSwimmer = (swimmer, mode) => {
        const fd = swimmer.userData;
        fd.orbitAngle += fd.orbitSpeed * delta;
        this.getCurveBasis(fd.baseU, p, t, l, u);

        const computePos = (ang, outVec) => {
          const cosA = Math.cos(ang);
          const sinA = Math.abs(Math.sin(ang));
          outVec.copy(p)
            .addScaledVector(l, cosA * fd.orbitRadius)
            .addScaledVector(u, fd.verticalBias + sinA * (fd.orbitRadius * 0.45) + Math.sin(elapsed * 1.3 + fd.phase) * 1.4);
        };

        computePos(fd.orbitAngle, swimmer.position);
        computePos(fd.orbitAngle + fd.orbitSpeed * 0.08, nextPos);

        swimmer.up.set(0, 1, 0);
        swimmer.lookAt(nextPos);

        if (mode === 'manta' && fd.wings) {
          const flap = Math.sin(elapsed * 2.4 + fd.phase) * 0.38;
          for (let w of fd.wings) w.pivot.rotation.z = w.side * flap;
        } else if (mode === 'turtle' && fd.flippers) {
          const stroke = Math.sin(elapsed * 2.1 + fd.phase) * 0.42;
          for (let fl of fd.flippers) fl.pivot.rotation.z = fl.side * stroke;
        } else {
          // Multi-segment biological S-wave swimming & pectoral fin flutter
          const waveBase = elapsed * (fd.tailFreq || 6.0) + (fd.phase || 0);
          if (fd.spinePivot) fd.spinePivot.rotation.y = Math.sin(waveBase - 0.45) * 0.16;
          if (fd.tailPivot) fd.tailPivot.rotation.y = Math.sin(waveBase) * 0.34;
          if (fd.pecPivots) {
            const pFlutter = 0.06 + (Math.sin(waveBase * 0.55) * 0.5 + 0.5) * 0.26;
            for (const pc of fd.pecPivots) pc.pivot.rotation.y = -pc.side * pFlutter;
          }
          if (fd.pelvicPivots) {
            const vFlutter = 0.04 + Math.sin(waveBase * 0.45) * 0.08;
            for (const pv of fd.pelvicPivots) pv.pivot.rotation.x = vFlutter;
          }
          swimmer.rotation.z = Math.sin(elapsed * 1.4 + (fd.phase || 0)) * 0.08;
        }
      };

      for (let fish of this.fishSchools) updateSwimmer(fish, 'fish');
      this.updateFishFarewellSequence(delta, elapsed);
      for (let manta of this.mantaRays) updateSwimmer(manta, 'manta');
      for (let turtle of this.seaTurtles) updateSwimmer(turtle, 'turtle');

      for (let jf of this.jellyfish) {
        const jd = jf.userData;
        const pulse = Math.sin(elapsed * jd.pulseSpeed + jd.phase);
        const contract = Math.max(0, pulse);
        if (jd.bell) {
          jd.bell.scale.set(1.0 - contract * 0.18, 1.0 + contract * 0.25, 1.0 - contract * 0.18);
        }
        jf.position.y = jd.baseY + Math.sin(elapsed * 0.45 + jd.phase) * 3.0;
        for (let k = 0; k < jd.tentacles.length; k++) {
          const tent = jd.tentacles[k];
          tent.rotation.x = Math.sin(elapsed * 1.9 + jd.phase + k * 0.8) * 0.16;
          tent.rotation.z = Math.cos(elapsed * 1.5 + jd.phase + k * 0.6) * 0.14;
        }
      }

      for (let kb of this.kelpBlades) {
        kb.rotation.z = Math.sin(elapsed * 1.3 + kb.userData.phase) * 0.18;
        kb.rotation.x = Math.cos(elapsed * 0.9 + kb.userData.phase) * 0.08;
      }
      for (let beam of this.causticBeams) {
        beam.material.uniforms.uOpacity.value = 0.20 + Math.sin(elapsed * 1.1 + beam.userData.seed) * 0.06;
        beam.rotation.z = beam.userData.baseRotZ + Math.sin(elapsed * 0.45 + beam.userData.seed) * 0.04;
      }

      if (this.marineParticles) {
        // Throttle GPU vertex buffer re-upload to every 3rd frame using direct typed-array access (smooth & zero GC!)
        this._marineParticleDt = (this._marineParticleDt || 0) + delta;
        this._marineParticleTick = ((this._marineParticleTick || 0) + 1) % 3;
        if (this._marineParticleTick === 0) {
          const attr = this.marineParticles.geometry.attributes.position;
          const arr = attr.array;
          const minY = this.marineParticleMinY !== undefined ? this.marineParticleMinY : -560;
          const maxY = this.marineParticleMaxY !== undefined ? this.marineParticleMaxY : -495;
          const dy = this._marineParticleDt * 1.4;
          this._marineParticleDt = 0;
          for (let i = 1, n = arr.length; i < n; i += 3) {
            let py = arr[i] + dy;
            if (py > maxY) py = minY;
            arr[i] = py;
          }
          attr.needsUpdate = true;
        }
      }
    }

    updateFishFarewellSequence(delta, elapsed) {
      const fs = this.farewellState;
      if (!fs || !fs.active) return;

      fs.timer += delta;
      const tSeq = fs.timer;

      const p = this._vPos, tan = this._vTan, l = this._vLeft, u = this._vUp;
      this.getCurveBasis(this.trainProgress, p, tan, l, u);

      // 1. Staggered Coordinated 18-Fish Farewell Wing Formation Alongside & Ahead of Train
      const nextVec = new THREE.Vector3();
      for (let i = 0; i < fs.escortFish.length; i++) {
        const fish = fs.escortFish[i];
        const fd = fish.userData;
        if (tSeq < fd.appearDelay) {
          fish.visible = false;
          continue;
        }
        fish.visible = true;
        const age = tSeq - fd.appearDelay;
        const formT = Math.min(1.0, age / 3.8);
        const s = formT * formT * (3 - 2 * formT);

        // Swim in smoothly from deep water outside tunnel into symmetric V-crescent flanking the locomotive
        const curLeft = THREE.MathUtils.lerp(fd.entryLeft, fd.targetLeft, s) + Math.sin(elapsed * 1.1 + fd.phase) * 0.42;
        const curUp = THREE.MathUtils.lerp(fd.entryUp, fd.targetUp, s) + Math.cos(elapsed * 1.4 + fd.phase) * 0.34;
        const curFwd = THREE.MathUtils.lerp(fd.entryFwd, fd.targetFwd, s) + Math.sin(elapsed * 0.8 + fd.phase) * 0.48;

        fish.position.copy(p)
          .addScaledVector(l, curLeft)
          .addScaledVector(u, curUp)
          .addScaledVector(tan, curFwd);

        // Aim forward smoothly along approach tangent while easing into train escort heading
        nextVec.copy(p)
          .addScaledVector(l, curLeft * (1.0 - 0.14 * (1.0 - s)))
          .addScaledVector(u, curUp)
          .addScaledVector(tan, curFwd + 12.0);
        fish.up.set(0, 1, 0);
        fish.lookAt(nextVec);

        const waveBase = elapsed * fd.tailFreq + fd.phase;
        if (fd.spinePivot) fd.spinePivot.rotation.y = Math.sin(waveBase - 0.45) * 0.16;
        if (fd.tailPivot) fd.tailPivot.rotation.y = Math.sin(waveBase) * 0.35;
        if (fd.pecPivots) {
          const pf = Math.sin(waveBase * 0.55) * 0.25;
          for (const pc of fd.pecPivots) pc.pivot.rotation.y = pc.side * pf;
        }
      }

      // 2. Progressive Verbatim Farewell Message Reveal
      const msgOverlay = document.getElementById('fishFarewellOverlay');
      if (msgOverlay && msgOverlay.hidden) msgOverlay.hidden = false;

      if (tSeq >= 2.0 && !fs.linesShown[0]) {
        fs.linesShown[0] = true;
        const l1 = document.getElementById('farewellLine1');
        if (l1) l1.classList.add('visible');
      }
      if (tSeq >= 5.2 && !fs.linesShown[1]) {
        fs.linesShown[1] = true;
        const l2 = document.getElementById('farewellLine2');
        if (l2) l2.classList.add('visible');
      }
      if (tSeq >= 9.8 && !fs.linesShown[2]) {
        fs.linesShown[2] = true;
        const l3 = document.getElementById('farewellLine3');
        if (l3) l3.classList.add('visible');
      }

      // 3. Final White-Golden Light Reveal -> Grows Until Filling Whole Screen -> Returns to index.html
      if (tSeq >= 14.0 && fs.lightGroup) {
        const lProgress = Math.max(0, (tSeq - 14.0) / 5.8);
        const smL = Math.min(1.0, lProgress);
        const easeL = smL * smL * (3 - 2 * smL);

        fs.lightGroup.visible = true;
        const distAhead = THREE.MathUtils.lerp(56.0, 6.0, easeL);
        fs.lightGroup.position.copy(p)
          .addScaledVector(tan, distAhead)
          .addScaledVector(u, THREE.MathUtils.lerp(4.2, 2.5, easeL));

        const growScale = 1.0 + Math.pow(easeL, 1.5) * 14.0;
        fs.lightGroup.scale.setScalar(growScale);
        if (fs.lightCoreMat) fs.lightCoreMat.opacity = Math.min(1.0, easeL * 1.45);
        if (fs.lightHaloMat) fs.lightHaloMat.opacity = Math.min(1.0, easeL * 1.35);
        if (fs.lightOuterMat) fs.lightOuterMat.opacity = Math.min(0.95, easeL * 1.15);
        if (fs.pointLight) {
          fs.pointLight.position.copy(fs.lightGroup.position);
          fs.pointLight.intensity = easeL * 9.5;
        }
      }

      if (tSeq >= 16.4) {
        const wT = Math.min(1.0, (tSeq - 16.4) / 3.4);
        const wSmooth = wT * wT * (3 - 2 * wT);
        fs.whiteout = wSmooth;

        const whiteoutEl = document.getElementById('farewellWhiteout');
        if (whiteoutEl) {
          whiteoutEl.hidden = false;
          whiteoutEl.style.opacity = String(wSmooth);
          if (wSmooth >= 0.75) whiteoutEl.classList.add('blocking');
        }

        const hudEl = document.getElementById('galaxyHud');
        const camEl = document.getElementById('cameraSelector');
        const fadeOutHud = Math.max(0, 1.0 - wSmooth * 1.6);
        if (msgOverlay) msgOverlay.style.opacity = String(fadeOutHud);
        if (hudEl) hudEl.style.opacity = String(fadeOutHud);
        if (camEl) camEl.style.opacity = String(fadeOutHud);

        if (wT >= 1.0 && !fs.completed) {
          fs.completed = true;
          if (this.audioCtx && this.audioCtx.state === 'running') {
        this.playStarlightChime();
      } else {
        setTimeout(() => this.playStarlightChime(), 16);
      }
          window.dispatchEvent(new CustomEvent('train:farewell_completed', { detail: { target: 'index.html' } }));
          if (!fs.redirected && !this.options.disableAutoRedirect) {
            fs.redirected = true;
            setTimeout(() => { window.location.href = 'index.html'; }, 550);
          }
        }
      }
    }

    // ========================================================================
    // 10. 5 LIVE CAMERA FOCUS VIEWS (CINEMATIC, CHASE, FRONT, SIDE, OVERHEAD)
    // ========================================================================
    setCameraMode(mode) {
      const validModes = ['cinematic', 'chase', 'front', 'side', 'overhead'];
      if (!validModes.includes(mode)) return;
      this.cameraMode = mode;

      // Sync top-right camera selector active button UI & close popover cleanly
      const btns = document.querySelectorAll('#cameraSelector .cam-btn');
      btns.forEach((btn) => {
        const isSel = btn.getAttribute('data-cam') === mode;
        btn.classList.toggle('active', isSel);
        btn.setAttribute('aria-checked', isSel ? 'true' : 'false');
      });
      const camPanel = document.getElementById('cameraMenuPanel');
      const camToggle = document.getElementById('btnCameraToggle');
      if (camPanel) camPanel.hidden = true;
      if (camToggle) camToggle.setAttribute('aria-expanded', 'false');
    }

    setDisplayOrientation(mode) {
      const target = mode === 'landscape' ? 'landscape' : 'portrait';
      this.displayOrientation = target;

      const btns = document.querySelectorAll('#displaySettingsCtrl .orient-btn');
      btns.forEach((btn) => {
        const isSel = btn.getAttribute('data-orient') === target;
        btn.classList.toggle('active', isSel);
        btn.setAttribute('aria-checked', isSel ? 'true' : 'false');
      });

      const docEl = document.documentElement;
      if (target === 'landscape') {
        if (docEl.requestFullscreen && !document.fullscreenElement) {
          docEl.requestFullscreen().catch(() => {});
        }
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
        docEl.classList.toggle('force-landscape-rot', window.innerHeight > window.innerWidth);
      } else {
        docEl.classList.remove('force-landscape-rot');
        if (screen.orientation && screen.orientation.unlock) {
          try { screen.orientation.unlock(); } catch {}
        }
        if (document.exitFullscreen && document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }

      const setPanel = document.getElementById('settingsMenuPanel');
      const setBtn = document.getElementById('btnSettingsToggle');
      if (setPanel) setPanel.hidden = true;
      if (setBtn) setBtn.setAttribute('aria-expanded', 'false');

      setTimeout(() => this.onResize(), 60);
      this.onResize();
    }

    computeCameraOffsetsForMode(mode, elapsed) {
      const prog = this.trainProgress;
      const smoothstep = (e0, e1, x) => {
        const s = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
        return s * s * (3 - 2 * s);
      };

      const inAquarium = prog >= this.landmarks.aquariumPortal - 0.015;
      const wDive = smoothstep(this.landmarks.descentStart, this.landmarks.aquariumPortal + 0.01, prog);

      let leftOff = -20.0;
      let upOff = 8.0;
      let fwdOff = -20.0;
      let lookFwd = 10.0;
      let lookUp = 1.6;
      let earthWeight = 0.0;

      if (mode === 'chase') {
        // Follows cleanly directly behind the observation coach framing the full 4-car train ahead
        leftOff = 0.0;
        upOff = THREE.MathUtils.lerp(7.6, 6.4, wDive);
        fwdOff = -40.0;
        lookFwd = -8.5;
        lookUp = 2.0;
      } else if (mode === 'front') {
        // Ahead of locomotive facing the oncoming front headlamp & coaches cleanly
        leftOff = THREE.MathUtils.lerp(-6.2, -5.0, wDive);
        upOff = 4.6;
        fwdOff = 23.5;
        lookFwd = -7.5;
        lookUp = 2.1;
      } else if (mode === 'side') {
        // Broadside tracking view centering all cars, 12-spoke wheels & lit windows
        leftOff = THREE.MathUtils.lerp(-20.5, -15.5, wDive);
        upOff = 4.3;
        fwdOff = -11.5;
        lookFwd = -10.5;
        lookUp = 2.0;
      } else if (mode === 'overhead') {
        // Elevated bird's-eye angle centered squarely on whole 4-car train
        leftOff = -2.5;
        upOff = THREE.MathUtils.lerp(31.0, 20.0, wDive); // Safely under 26m glass arch crown!
        fwdOff = -13.5;
        lookFwd = -11.5;
        lookUp = 1.2;
      } else {
        // 'cinematic' (Default Hero View — keeps train squarely framed in center through every sector)
        if (this.journeyState === 'parked') {
          leftOff = -21.5;
          upOff = 8.4;
          fwdOff = -24.5;
          lookFwd = -4.0;
          lookUp = 1.5;
        } else if (this.journeyState === 'activating') {
          const ease = Math.min(1.0, this.activationTimer / 2.8);
          const s = ease * ease * (3 - 2 * ease);
          leftOff = THREE.MathUtils.lerp(-21.5, -16.8, s);
          upOff = THREE.MathUtils.lerp(8.4, 5.8, s);
          fwdOff = THREE.MathUtils.lerp(-24.5, -15.5, s);
          lookFwd = THREE.MathUtils.lerp(-4.0, -7.5, s);
          lookUp = 1.9;
        } else {
          const wStar = smoothstep(this.landmarks.starfieldStart - 0.04, this.landmarks.starfieldStart + 0.05, prog);
          const wEarth = smoothstep(this.landmarks.earthStart - 0.04, this.landmarks.earthStart + 0.06, prog);
          const wDesc = smoothstep(this.landmarks.descentStart - 0.02, this.landmarks.descentStart + 0.04, prog);
          const sweep = Math.sin(elapsed * 0.22) * 3.4 * (1.0 - wDive);

          const archClimb = Math.sin(wEarth * Math.PI) * (1.0 - wDive) * 6.5;

          leftOff = THREE.MathUtils.lerp(-16.8 + sweep, -17.5, wStar);
          leftOff = THREE.MathUtils.lerp(leftOff, 18.8, wEarth);
          leftOff = THREE.MathUtils.lerp(leftOff, 10.4, wDive);

          upOff = THREE.MathUtils.lerp(5.8, 5.4, wStar);
          upOff = THREE.MathUtils.lerp(upOff, 9.6, wEarth) + archClimb;
          upOff = THREE.MathUtils.lerp(upOff, 7.2, wDive);

          fwdOff = THREE.MathUtils.lerp(-15.5, -14.5, wStar);
          fwdOff = THREE.MathUtils.lerp(fwdOff, -17.0, wEarth);
          fwdOff = THREE.MathUtils.lerp(fwdOff, THREE.MathUtils.lerp(-17.0, -19.0, wDesc), wDesc);
          fwdOff = THREE.MathUtils.lerp(fwdOff, -18.5, wDive);

          lookFwd = THREE.MathUtils.lerp(-6.5, -8.5, wEarth * (1.0 - wDive));
          lookUp = THREE.MathUtils.lerp(2.0, 1.4, wEarth * (1.0 - wDive));
          earthWeight = 0.0;
        }
      }

      // Strict aquarium tunnel containment check across ALL 5 modes
      if (inAquarium) {
        leftOff = Math.max(-17.0, Math.min(17.0, leftOff));
        upOff = Math.max(2.0, Math.min(20.5, upOff));
      }

      return { leftOff, upOff, fwdOff, lookFwd, lookUp, earthWeight, inAquarium };
    }

    snapCameraToCurrentView() {
      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      this.getCurveBasis(this.trainProgress, p, t, l, u);
      const cfg = this.computeCameraOffsetsForMode(this.cameraMode, 0);

      this.camPosTarget.copy(p)
        .addScaledVector(l, cfg.leftOff)
        .addScaledVector(u, cfg.upOff)
        .addScaledVector(t, cfg.fwdOff);
      this.camLookTarget.copy(p)
        .addScaledVector(t, cfg.lookFwd)
        .addScaledVector(u, cfg.lookUp);

      this.camPosCurrent.copy(this.camPosTarget);
      this.camLookCurrent.copy(this.camLookTarget);
      this.camera.position.copy(this.camPosCurrent);
      this.camera.lookAt(this.camLookCurrent);
    }

    updateCameraDirector(delta, elapsed) {
      const p = new THREE.Vector3(), t = new THREE.Vector3(), l = new THREE.Vector3(), u = new THREE.Vector3();
      this.getCurveBasis(this.trainProgress, p, t, l, u);

      const cfg = this.computeCameraOffsetsForMode(this.cameraMode, elapsed);

      this.camPosTarget.copy(p)
        .addScaledVector(l, cfg.leftOff)
        .addScaledVector(u, cfg.upOff)
        .addScaledVector(t, cfg.fwdOff);

      const baseLook = this._vTan.copy(p).addScaledVector(t, cfg.lookFwd).addScaledVector(u, cfg.lookUp);
      this.camLookTarget.copy(baseLook).lerp(this.earthPos, cfg.earthWeight);

      // Gentle cursor parallax (kept safe inside tunnel)
      this.mouse.x += (this.mouse.targetX - this.mouse.x) * Math.min(1, delta * 3.5);
      this.mouse.y += (this.mouse.targetY - this.mouse.y) * Math.min(1, delta * 3.5);
      const parallaxScale = cfg.inAquarium ? 0.14 : 0.36;

      const finalTarget = this.camPosTarget.clone()
        .addScaledVector(l, -this.mouse.x * parallaxScale)
        .addScaledVector(u, this.mouse.y * parallaxScale * 0.6);

      const damp = 1.0 - Math.exp(-3.8 * delta);
      this.camPosCurrent.lerp(finalTarget, damp);
      this.camLookCurrent.lerp(this.camLookTarget, damp);

      this.camera.position.copy(this.camPosCurrent);
      this.camera.lookAt(this.camLookCurrent);
    }

    // ========================================================================
    // 11. JOURNEY CONTROLS, STATION HOOKS & HUD UPDATES
    // ========================================================================
    startJourney() {
      if (this.useFallback2D) {
        this.fallbackEngaged = true;
        this.updateHUD('✦ Exploring the Cosmic Vault', 'Sector 01 · Cosmic Starfield Mode', 'milkyway', true, true);
        if (typeof this.options.onEngage === 'function') this.options.onEngage({ fallback: true });
        return;
      }

      if (this.journeyState === 'completed') {
        this.resetView();
      } else if (this.isEngaged) {
        return;
      }

      this.isEngaged = true;
      this.isPausedAtStation = false;
      this.journeyState = 'activating';
      this.activationTimer = 0;
      this.oceanChimePlayed = false;

      if (this.audioCtx && this.audioCtx.state === 'running') {
        this.playStarlightChime();
      } else {
        setTimeout(() => this.playStarlightChime(), 16);
      }
      this.updateHUD(
        '✦ Igniting Starlight Engine...',
        'Sector 01 · Milky Way Outer Rim · Activating',
        'milkyway',
        true,
        false
      );

      const detail = { action: 'journey_started', timestamp: Date.now() };
      window.dispatchEvent(new CustomEvent('train:departure_initiated', { detail }));
      if (typeof this.options.onEngage === 'function') {
        this.options.onEngage(detail);
      }
    }

    engageGalaxy() {
      this.startJourney();
    }

    // Flexible hooks prepared for future station stops (Section 7)
    pauseAtStation(reason) {
      if (!this.isEngaged || this.journeyState === 'completed') return;
      this.isPausedAtStation = true;
      this.journeyState = 'paused_station';
      window.dispatchEvent(new CustomEvent('train:station_paused', { detail: { reason: reason || 'station' } }));
    }

    resumeJourney() {
      if (!this.isPausedAtStation) return;
      this.isPausedAtStation = false;
      this.journeyState = this.trainProgress >= this.landmarks.aquariumPortal ? 'aquarium' : 'earth';
      window.dispatchEvent(new CustomEvent('train:station_resumed', { detail: { progress: this.trainProgress } }));
    }

    enterStationOne() {
      if (this.stationOneMode !== 'docked') return;
      if (!this.lostCity && typeof window.LostCityStation !== 'undefined') {
        this.lostCity = new window.LostCityStation(this);
      }
      if (!this.lostCity) return;
      this.stationOneMode = 'exploring';
      const promptEl = document.getElementById('stationArrivalPrompt');
      const hudEl = document.getElementById('galaxyHud');
      const camEl = document.getElementById('cameraSelector');
      if (this.farewellState) {
        const fs = this.farewellState;
        fs.active = false; fs.completed = false; fs.timer = 0; fs.whiteout = 0; fs.redirected = false;
        fs.linesShown = [false, false, false];
        for (const ef of fs.escortFish) ef.visible = false;
        if (fs.lightGroup) fs.lightGroup.visible = false;
        if (fs.pointLight) fs.pointLight.intensity = 0;
        const msgOverlay = document.getElementById('fishFarewellOverlay');
        if (msgOverlay) { msgOverlay.hidden = true; msgOverlay.style.opacity = '1'; }
        for (const lid of ['farewellLine1', 'farewellLine2', 'farewellLine3']) {
          const el = document.getElementById(lid); if (el) el.classList.remove('visible');
        }
        const whiteoutEl = document.getElementById('farewellWhiteout');
        if (whiteoutEl) { whiteoutEl.hidden = true; whiteoutEl.style.opacity = '0'; whiteoutEl.classList.remove('blocking'); }
        const hudElR = document.getElementById('galaxyHud'); if (hudElR) hudElR.style.opacity = '1';
        const camElR = document.getElementById('cameraSelector'); if (camElR) camElR.style.opacity = '1';
      }
      if (promptEl) promptEl.hidden = true;
      if (hudEl) hudEl.hidden = true;
      if (camEl) camEl.hidden = true;
      this.lostCity.enter();
    }

    exitStationOne() {
      if (this.stationOneMode !== 'exploring' && this.stationOneMode !== 'docked') return;
      if (this.lostCity) this.lostCity.exit();
      this.stationOneMode = 'idle';
      this.stationOneVisited = true;
      const promptEl = document.getElementById('stationArrivalPrompt');
      const hudEl = document.getElementById('galaxyHud');
      const camEl = document.getElementById('cameraSelector');
      if (this.farewellState) {
        const fs = this.farewellState;
        fs.active = false; fs.completed = false; fs.timer = 0; fs.whiteout = 0; fs.redirected = false;
        fs.linesShown = [false, false, false];
        for (const ef of fs.escortFish) ef.visible = false;
        if (fs.lightGroup) fs.lightGroup.visible = false;
        if (fs.pointLight) fs.pointLight.intensity = 0;
        const msgOverlay = document.getElementById('fishFarewellOverlay');
        if (msgOverlay) { msgOverlay.hidden = true; msgOverlay.style.opacity = '1'; }
        for (const lid of ['farewellLine1', 'farewellLine2', 'farewellLine3']) {
          const el = document.getElementById(lid); if (el) el.classList.remove('visible');
        }
        const whiteoutEl = document.getElementById('farewellWhiteout');
        if (whiteoutEl) { whiteoutEl.hidden = true; whiteoutEl.style.opacity = '0'; whiteoutEl.classList.remove('blocking'); }
        const hudElR = document.getElementById('galaxyHud'); if (hudElR) hudElR.style.opacity = '1';
        const camElR = document.getElementById('cameraSelector'); if (camElR) camElR.style.opacity = '1';
      }
      if (promptEl) promptEl.hidden = true;
      if (hudEl) hudEl.hidden = false;
      if (camEl) camEl.hidden = false;
      this.isPausedAtStation = false;
      this.journeyState = 'aquarium';
      this.updateHUD(
        '✦ Underwater Aquarium Tunnel',
        'Departing Station 01 · Lost Underwater City',
        'aquarium',
        true,
        false
      );
      window.dispatchEvent(new CustomEvent('train:station_resumed', { detail: { station: 1, progress: this.trainProgress } }));
    }

    resetView() {
      this.isEngaged = false;
      this.isPausedAtStation = false;
      this.stationOneVisited = false;
      this.stationOneMode = 'idle';
      this.station1DoorOpen = 0;
      if (this.station1Door) this.station1Door.rotation.y = 0;
      if (this.lostCity) this.lostCity.reset();
      const promptEl = document.getElementById('stationArrivalPrompt');
      const hudEl = document.getElementById('galaxyHud');
      const camEl = document.getElementById('cameraSelector');
      if (this.farewellState) {
        const fs = this.farewellState;
        fs.active = false; fs.completed = false; fs.timer = 0; fs.whiteout = 0; fs.redirected = false;
        fs.linesShown = [false, false, false];
        for (const ef of fs.escortFish) ef.visible = false;
        if (fs.lightGroup) fs.lightGroup.visible = false;
        if (fs.pointLight) fs.pointLight.intensity = 0;
        const msgOverlay = document.getElementById('fishFarewellOverlay');
        if (msgOverlay) { msgOverlay.hidden = true; msgOverlay.style.opacity = '1'; }
        for (const lid of ['farewellLine1', 'farewellLine2', 'farewellLine3']) {
          const el = document.getElementById(lid); if (el) el.classList.remove('visible');
        }
        const whiteoutEl = document.getElementById('farewellWhiteout');
        if (whiteoutEl) { whiteoutEl.hidden = true; whiteoutEl.style.opacity = '0'; whiteoutEl.classList.remove('blocking'); }
        const hudElR = document.getElementById('galaxyHud'); if (hudElR) hudElR.style.opacity = '1';
        const camElR = document.getElementById('cameraSelector'); if (camElR) camElR.style.opacity = '1';
      }
      if (promptEl) promptEl.hidden = true;
      if (hudEl) hudEl.hidden = false;
      if (camEl) camEl.hidden = false;
      this.journeyState = 'parked';
      this.activationTimer = 0;
      this.trainProgress = this.parkedProgress;
      this.currentLinearSpeed = 0;
      this.oceanChimePlayed = false;

      if (this.headlightSpot) this.headlightSpot.intensity = 0;
      if (this.headlightLensMat) this.headlightLensMat.emissiveIntensity = 0;
      if (this.headlightBeamMat) this.headlightBeamMat.uniforms.uIntensity.value = 0;
      if (this.fireboxLight) this.fireboxLight.intensity = 0.8;

      this.updateTrainTransform(0);
      this.updateSceneVisibilityAndAtmosphere(0);
      this.snapCameraToCurrentView();

      this.updateHUD(
        '✦ Start the Journey',
        'Sector 01 · Milky Way Outer Rim · Train Ready',
        'milkyway',
        false,
        false
      );
    }

    updateHUD(buttonLabel, coordsLabel, activeStage, isEngaged, canReplay) {
      const beacon = document.getElementById('galaxyBeacon');
      const beaconText = document.getElementById('galaxyBeaconText');
      const coords = document.getElementById('galaxyCoords');
      const pills = document.querySelectorAll('#journeyStagePills .stage-pill');

      if (beacon) {
        beacon.classList.toggle('engaged', !!isEngaged);
        beacon.classList.toggle('can-replay', !!canReplay);
      }
      if (beaconText) beaconText.textContent = buttonLabel;
      if (coords) coords.textContent = coordsLabel;

      const stageOrder = ['milkyway', 'starfield', 'earth', 'aquarium'];
      const activeIdx = stageOrder.indexOf(activeStage);
      pills.forEach((pill) => {
        const st = pill.getAttribute('data-stage');
        const idx = stageOrder.indexOf(st);
        pill.classList.toggle('active', idx === activeIdx);
        pill.classList.toggle('done', idx < activeIdx);
      });
    }

    // ========================================================================
    // 12. AUDIO SYNTHESIS
    // ========================================================================
    getAudioContext() {
      const AC = window.AudioContext || window['webkitAudioContext'];
      if (!AC) return null;
      if (!this.audioCtx) {
        this.audioCtx = new AC();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    }

    playStarlightChime() {
      try {
        const ctx = this.getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(220, now);
        osc1.frequency.exponentialRampToValueAtTime(329.63, now + 0.65);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(440, now);
        osc2.frequency.exponentialRampToValueAtTime(659.25, now + 0.65);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 2.3);
        osc2.stop(now + 2.3);
      } catch (e) {}
    }

    playOceanChime() {
      if (this.oceanChimePlayed) return;
      this.oceanChimePlayed = true;
      setTimeout(() => {
        try {
          const ctx = this.getAudioContext();
          if (!ctx) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(146.83, now);
          osc.frequency.exponentialRampToValueAtTime(98.0, now + 2.8);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(360, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.08, now + 0.6);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 3.5);
        } catch (e) {}
      }, 0);
    }

    // ========================================================================
    // 13. EVENTS, MAIN LOOP & GRACEFUL 2D FALLBACK
    // ========================================================================
    bindEvents() {
      this._onPointerMove = (clientX, clientY) => {
        const rot = document.documentElement.classList.contains('force-landscape-rot');
        const nx = rot ? ((clientY / window.innerHeight) * 2 - 1) : ((clientX / window.innerWidth) * 2 - 1);
        const ny = rot ? (-((window.innerWidth - clientX) / window.innerWidth) * 2 + 1) : (-(clientY / window.innerHeight) * 2 + 1);
        this.mouse.targetX = nx * 9;
        this.mouse.targetY = ny * 6;
      };

      this._mouseListener = (e) => this._onPointerMove(e.clientX, e.clientY);
      this._touchListener = (e) => {
        if (e.touches && e.touches.length > 0) {
          this._onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
        }
      };
      this._audioPrewarmListener = () => {
        const ctx = this.getAudioContext();
        if (ctx && this.lostCity && !this.lostCity._oceanAmbBuffer && this.lostCity.prepareOceanBuffer) {
          setTimeout(() => this.lostCity.prepareOceanBuffer(), 180);
        }
      };
      if (this.renderer && this.renderer.domElement) {
        this.renderer.domElement.style.touchAction = 'none';
      }
      window.addEventListener('pointerdown', this._audioPrewarmListener, { once: true, passive: true });
      window.addEventListener('keydown', this._audioPrewarmListener, { once: true, passive: true });
      this._resizeListener = () => this.onResize();
      this._visListener = () => {
        if (document.hidden) {
          if (this.animId) {
            cancelAnimationFrame(this.animId);
            this.animId = null;
          }
        } else if (!this.isDisposed) {
          if (this.clock) this.clock.getDelta();
          if (!this.animId) this.animate();
        }
      };

      window.addEventListener('mousemove', this._mouseListener, { passive: true });
      window.addEventListener('touchmove', this._touchListener, { passive: true });
      window.addEventListener('resize', this._resizeListener);
      document.addEventListener('visibilitychange', this._visListener);

      const stepCityBtn = document.getElementById('btnStepLostCity');
      if (stepCityBtn) {
        stepCityBtn.addEventListener('click', () => this.enterStationOne());
      }

      // Compact Camera & Screen Settings Popover Toggles
      const camBtn = document.getElementById('btnCameraToggle');
      const camPanel = document.getElementById('cameraMenuPanel');
      const setBtn = document.getElementById('btnSettingsToggle');
      const setPanel = document.getElementById('settingsMenuPanel');

      if (camBtn && camPanel) {
        camBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const willOpen = camPanel.hidden;
          camPanel.hidden = !willOpen;
          camBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          if (willOpen && setPanel && setBtn) {
            setPanel.hidden = true;
            setBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      if (setBtn && setPanel) {
        setBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const willOpen = setPanel.hidden;
          setPanel.hidden = !willOpen;
          setBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          if (willOpen && camPanel && camBtn) {
            camPanel.hidden = true;
            camBtn.setAttribute('aria-expanded', 'false');
          }
        });
      }

      document.querySelectorAll('#displaySettingsCtrl .orient-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.setDisplayOrientation(btn.getAttribute('data-orient'));
        });
      });

      this._outsideMenuListener = (e) => {
        const ctrl = document.getElementById('topRightControls');
        if (ctrl && !ctrl.contains(e.target)) {
          if (camPanel) camPanel.hidden = true;
          if (camBtn) camBtn.setAttribute('aria-expanded', 'false');
          if (setPanel) setPanel.hidden = true;
          if (setBtn) setBtn.setAttribute('aria-expanded', 'false');
        }
      };
      document.addEventListener('pointerdown', this._outsideMenuListener);
    }

    onResize() {
      if (!this.renderer || !this.camera) return;
      const docEl = document.documentElement;
      if (this.displayOrientation === 'landscape') {
        docEl.classList.toggle('force-landscape-rot', window.innerHeight > window.innerWidth);
      } else {
        docEl.classList.remove('force-landscape-rot');
      }
      const rot = docEl.classList.contains('force-landscape-rot');
      const width = rot ? window.innerHeight : (this.container.clientWidth || window.innerWidth);
      const height = rot ? window.innerWidth : (this.container.clientHeight || window.innerHeight);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.qualityProfile ? this.qualityProfile.maxDpr : (this.isMobile ? 1.25 : 1.5)));
      const pr = this.renderer.getPixelRatio();
      if (this.galaxyMaterial) this.galaxyMaterial.uniforms.uPixelRatio.value = pr;
      if (this.deepStarMaterial) this.deepStarMaterial.uniforms.uPixelRatio.value = pr;
      if (this.clusterMaterial) this.clusterMaterial.uniforms.uPixelRatio.value = pr;
    }

    animate(now = 0) {
      if (this.isDisposed || this.useFallback2D) return;
      this.animId = requestAnimationFrame((ts) => this.animate(ts));

      if (this.frameIntervalMs > 0 && now > 0 && this._lastAnimTs > 0 && (now - this._lastAnimTs) < this.frameIntervalMs) {
        return;
      }
      this._lastAnimTs = now || performance.now();
      const frameStartMs = performance.now();

      const delta = Math.min(0.05, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      if (this.galaxyMaterial) this.galaxyMaterial.uniforms.uTime.value = elapsed;
      if (this.deepStarMaterial) this.deepStarMaterial.uniforms.uTime.value = elapsed;
      if (this.clusterMaterial) this.clusterMaterial.uniforms.uTime.value = elapsed;

      if (this.earthGroup.visible) {
        if (this.earthMesh) this.earthMesh.rotation.y += delta * 0.008;
        if (this.cloudMesh) this.cloudMesh.rotation.y += delta * 0.014;
        if (this.earthMat && this.cloudMesh && this.earthMesh) {
          this.earthMat.uniforms.uCloudShift.value = (this.cloudMesh.rotation.y - this.earthMesh.rotation.y) / (Math.PI * 2);
        }
      }

      if (this.isEngaged) {
        if (this.isPausedAtStation) {
          this.currentLinearSpeed += (0.0 - this.currentLinearSpeed) * Math.min(1, delta * 2.0);
        } else if (this.journeyState === 'activating') {
          this.activationTimer += delta;
          const ignite = Math.min(1.0, Math.max(0, (this.activationTimer - 0.5) / 2.0));
          if (this.headlightSpot) this.headlightSpot.intensity = ignite * 4.5;
          if (this.headlightLensMat) {
            this.headlightLensMat.emissive.setHex(0xfff7ed);
            this.headlightLensMat.emissiveIntensity = ignite * 3.0;
          }
          if (this.headlightBeamMat) this.headlightBeamMat.uniforms.uIntensity.value = ignite;
          if (this.fireboxLight) this.fireboxLight.intensity = 0.8 + ignite * 1.4;

          if (this.activationTimer >= 2.1) {
            this.currentLinearSpeed += (18.5 - this.currentLinearSpeed) * Math.min(1, delta * 1.3);
          }
          if (this.activationTimer >= 3.1) {
            this.journeyState = 'milkyway';
            this.updateHUD(
              '✦ Traversing the Milky Way',
              'Sector 01 · Spiral Arms & Galactic Core',
              'milkyway',
              true,
              false
            );
          }
        } else {
          let targetSpeed = 24.0;
          const u = this.trainProgress;

          if (u < this.landmarks.starfieldStart) {
            targetSpeed = 25.0;
          } else if (u < this.landmarks.earthStart) {
            targetSpeed = 27.0;
            if (this.journeyState !== 'starfield') {
              this.journeyState = 'starfield';
              this.updateHUD(
                '✦ Drifting Through the Starfield',
                'Sector 02 · Open Star Clusters & Cosmic Nebulae',
                'starfield',
                true,
                false
              );
              window.dispatchEvent(new CustomEvent('train:scene_transition', { detail: { scene: 'starfield' } }));
            }
          } else if (u < this.landmarks.aquariumPortal) {
            const inAtmoDescent = u >= this.landmarks.descentStart;
            targetSpeed = inAtmoDescent ? 21.0 : 25.5;
            if (!inAtmoDescent && this.journeyState !== 'earth') {
              this.journeyState = 'earth';
              this.updateHUD(
                '✦ Orbiting Planet Earth',
                'Sector 03 · High Orbital Viaduct · Approaching Entry Corridor',
                'earth',
                true,
                false
              );
              window.dispatchEvent(new CustomEvent('train:scene_transition', { detail: { scene: 'earth_orbit' } }));
            } else if (inAtmoDescent && this.journeyState !== 'earth_entry') {
              this.journeyState = 'earth_entry';
              this.updateHUD(
                '✦ Entering Earth’s Atmosphere',
                'Sector 03 · Cloud Deck Descent · Ocean Horizon Ahead',
                'earth',
                true,
                false
              );
              window.dispatchEvent(new CustomEvent('train:scene_transition', { detail: { scene: 'earth_entry' } }));
            }
          } else if (u < this.landmarks.aquariumEnd) {
            const st1U = this.stationHooks.stationOneU;
            if (!this.stationOneVisited && u >= st1U - 0.045 && u <= st1U + 0.01) {
              // Smooth deceleration into Station 1 (The Lost Underwater City)
              this.stationOneMode = 'arriving';
              const rem = Math.max(0, st1U - u);
              targetSpeed = Math.max(2.0, (rem / 0.045) * 16.5);
              if (u >= st1U - 0.0008) {
                this.trainProgress = st1U;
                targetSpeed = 0.0;
                this.currentLinearSpeed = 0.0;
                this.isPausedAtStation = true;
                this.stationOneMode = 'docked';
                this.journeyState = 'paused_station';
                const promptEl = document.getElementById('stationArrivalPrompt');
                if (promptEl) promptEl.hidden = false;
                this.updateHUD(
                  '✦ Station 01 · The Lost City',
                  'Train Stopped · Step Onto the Sunken Platform',
                  'aquarium',
                  true,
                  false
                );
                window.dispatchEvent(new CustomEvent('train:station_arrived', { detail: { station: 1 } }));
              }
            } else {
              // Continuous underwater travel (Station 2 removed) -> launches Underwater Fish Farewell & Light Reveal
              targetSpeed = (this.farewellState && this.farewellState.active) ? 11.2 : 17.0;
              if (u >= this.stationHooks.farewellStartU && this.farewellState && !this.farewellState.active) {
                this.farewellState.active = true;
                this.farewellState.timer = 0;
                const hudEl = document.getElementById('galaxyHud');
                if (hudEl) hudEl.style.opacity = '0';
                window.dispatchEvent(new CustomEvent('train:farewell_started', { detail: { progress: u } }));
              }
              if (this.journeyState !== 'aquarium') {
                this.journeyState = 'aquarium';
                this.playOceanChime();
                this.updateHUD(
                  '✦ Underwater Aquarium Tunnel',
                  'Sector 04 · Deep Marine Sanctuary · Depth 340m',
                  'aquarium',
                  true,
                  false
                );
                window.dispatchEvent(new CustomEvent('train:scene_transition', { detail: { scene: 'aquarium_tunnel' } }));
              }
            }
          } else {
            // Keep train gently moving forward inside deep light corridor (no abrupt Station 2 halt)
            targetSpeed = 8.5;
            if (this.farewellState && !this.farewellState.active) {
              this.farewellState.active = true;
              this.farewellState.timer = 0;
            }
          }

          this.currentLinearSpeed += (targetSpeed - this.currentLinearSpeed) * Math.min(1, delta * 1.4);
          if (this.trainProgress >= 0.994 && this.currentLinearSpeed > 0) {
            this.currentLinearSpeed = 0;
          }
        }

        this.trainProgress = Math.min(0.994, this.trainProgress + (this.currentLinearSpeed * delta) / this.totalTrackLength);
      }

      // Smoothly animate Coach 0 passenger vestibule door open when docked/exploring Station 1
      const targetDoor = (this.stationOneMode === 'docked' || this.stationOneMode === 'exploring') ? 1.0 : 0.0;
      this.station1DoorOpen += (targetDoor - this.station1DoorOpen) * Math.min(1, delta * 3.5);
      if (this.station1Door) {
        this.station1Door.rotation.y = this.station1DoorOpen * (Math.PI * 0.56);
      }

      this.updateTrainTransform(delta);
      this.updateSceneVisibilityAndAtmosphere(delta);
      this.updateMarineAnimations(delta, elapsed);

      if (this.lostCity && this.lostCity.cityGroup && this.lostCity.cityGroup.visible) {
        this.lostCity.updateAmbient(delta, elapsed);
      }
      if (this.stationOneMode === 'exploring' && this.lostCity) {
        this.lostCity.updatePlayerAndCamera(delta, elapsed);
      } else {
        this.updateCameraDirector(delta, elapsed);
      }

      this.renderer.render(this.scene, this.camera);

      // Automatic Thermal / Sustained Slow-Frame Safeguard (steps quality down smoothly if hardware struggles, never distorting 3D geometry!)
      const frameCost = performance.now() - frameStartMs;
      if (this._perfMonitor && this.qualityTier !== 'performance') {
        const pm = this._perfMonitor;
        pm.avgMs = pm.avgMs * 0.90 + frameCost * 0.10;
        if (pm.cooldownFrames > 0) {
          pm.cooldownFrames--;
        } else if (pm.avgMs > 42.0) {
          pm.slowFrames++;
          if (pm.slowFrames >= 55) {
            pm.slowFrames = 0;
            pm.cooldownFrames = 140;
            const nextTier = this.qualityTier === 'high' ? 'balanced' : 'performance';
            this.setQualityTier(nextTier);
          }
        } else {
          pm.slowFrames = Math.max(0, pm.slowFrames - 1);
        }
      }
    }

    initCanvasFallback() {
      this.useFallback2D = true;
      const canvas = document.createElement('canvas');
      canvas.id = 'milkyWayCanvas';
      canvas.style.position = 'absolute';
      canvas.style.inset = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      this.container.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      this._fallbackResizeListener = () => {
        canvas.width = this.container.clientWidth || window.innerWidth;
        canvas.height = this.container.clientHeight || window.innerHeight;
      };
      this._fallbackResizeListener();
      window.addEventListener('resize', this._fallbackResizeListener);

      const stars = [];
      for (let i = 0; i < 360; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: Math.random() * 1.8 + 0.4,
          alpha: Math.random() * 0.8 + 0.2
        });
      }

      const loop = () => {
        if (this.isDisposed) return;
        ctx.fillStyle = '#02040c';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        for (let s of stars) {
          if (this.fallbackEngaged) {
            s.x = (s.x - 0.8 + canvas.width) % canvas.width;
          }
          ctx.fillStyle = `rgba(216, 180, 254, ${s.alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        this.animId = requestAnimationFrame(loop);
      };
      loop();
    }

    dispose() {
      this.isDisposed = true;
      if (this.animId) cancelAnimationFrame(this.animId);
      window.removeEventListener('mousemove', this._mouseListener);
      window.removeEventListener('touchmove', this._touchListener);
      window.removeEventListener('resize', this._resizeListener);
      if (this._fallbackResizeListener) {
        window.removeEventListener('resize', this._fallbackResizeListener);
      }
      document.removeEventListener('visibilitychange', this._visListener);
      if (this._outsideMenuListener) document.removeEventListener('pointerdown', this._outsideMenuListener);
      if (this._audioPrewarmListener) {
        window.removeEventListener('pointerdown', this._audioPrewarmListener);
        window.removeEventListener('keydown', this._audioPrewarmListener);
      }
      if (this.audioCtx) {
        this.audioCtx.close().catch(() => {});
      }
      if (this.envRenderTarget) {
        this.envRenderTarget.dispose();
      }
      if (this.lostCity && typeof this.lostCity.dispose === 'function') {
        this.lostCity.dispose();
      }
      if (this.scene) {
        const texSlots = ['map', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'normalMap', 'bumpMap', 'alphaMap', 'envMap', 'lightMap', 'aoMap', 'specularMap'];
        this.scene.traverse((obj) => {
          if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!m) continue;
              for (const s of texSlots) {
                if (m[s] && m[s].isTexture && typeof m[s].dispose === 'function') m[s].dispose();
              }
              if (typeof m.dispose === 'function') m.dispose();
            }
          }
        });
      }
      if (this.renderer) {
        this.renderer.dispose();
      }
    }
  }

  window.MilkyWayGalaxy = MilkyWayGalaxy;
})();
