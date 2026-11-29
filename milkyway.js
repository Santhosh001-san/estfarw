/**
 * THE CINEMATIC FAREWELL JOURNEY — MILKY WAY TO THE MYSTERIOUS BOOK
 * Comprehensive WebGL2 simulation powering Scene 1, 2, 3, 4, and 5.
 * 
 * Journey Sequence:
 * - Scene 1: Photorealistic 3D spiral Milky Way Galaxy (Task 1).
 * - Scene 2: Space Railway & Celestial Locomotive Departure (Task 2).
 * - Scene 3A: Earth Orbital Approach with rotating Earth, clouds & Rayleigh glow (Task 3).
 * - Scene 3B & 3C: Atmospheric Ingress & Deep Underwater Aquarium Glass Tunnel (Task 3).
 * - Scene 4: Aquarium Exit, Terminus Stellae Grand Railway Station Arrival,
 *            Physical Exponential Deceleration, and Closed Celestial Gate (Task 4).
 * - Scene 5: Cinematic Gate-Opening Sequence, Mysterious Hardcover Book on Lectern,
 *            Interactive Hover/Click Discovery and Audio Synthesis (Task 5).
 * 
 * Hardware Compatibility:
 * AMD Ryzen 7320U (Radeon 610M) & mobile devices.
 * 100% self-contained procedural generation, zero external network assets.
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

      this.options = Object.assign({
        starCount: 48000,
        coreCount: 12000,
        dustCount: 8000,
        arms: 4,
        armSpread: 0.22,
        armSwirl: 3.4,
        galaxyRadius: 280,
        galaxyHeight: 32,
        onEngage: null
      }, options);

      this.isEngaged = false;
      this.isHovered = false;
      this.isMobile = /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent);
      if (this.isMobile) {
        this.options.starCount = 24000;
        this.options.coreCount = 6000;
        this.options.dustCount = 4000;
      }

      this.mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
      this.clock = null;
      this.animId = null;
      this.renderer = null;
      this.scene = null;
      this.camera = null;
      this.galaxyPoints = null;
      this.coreGlowMesh = null;
      this.nebulaPlanes = [];
      this.raycaster = null;
      this.pointer = new THREE.Vector2();

      // Base camera positioning
      this.baseCamPos = { x: 28, y: 155, z: 275 };
      this.targetCamPos = Object.assign({}, this.baseCamPos);
      this.targetLookAt = { x: 0, y: 0, z: 0 };
      this.currentLookAt = { x: 0, y: 0, z: 0 };

      // ======================================================================
      // LOCOMOTIVE & KINETIC LINKAGE (Task 2)
      // ======================================================================
      this.trainGroup = null;
      this.locomotiveGroup = null;
      this.tenderGroup = null;
      this.carriages = [];
      this.driveWheels = [];
      this.sideRods = [];
      this.headlightSpot = null;
      this.headlightLensMeshes = [];
      this.headlightVolumetric = null;
      this.starlightBeams = [];

      this.trainState = 'parked'; 
      // 'parked' | 'approaching' | 'igniting' | 'cruising' | 'earth_approach' | 'aquarium_tunnel' 
      // | 'station_approach' | 'station_arrival' | 'station_parked' | 'gate_approaching' | 'gate_opening' | 'book_revealed'
      this.trainProgress = 0.075;
      this.trainSpeed = 0.0;
      this.targetSpeed = 0.0;
      this.wheelAngle = 0.0;
      this.departureTimeline = 0.0;
      this.wheelRadius = 2.4;
      this.chimePlayed = false;

      // ======================================================================
      // MULTI-STAGE TRACKS & WORLDS (Tasks 2, 3, 4 & 5)
      // ======================================================================
      this.currentScene = 'milkyway'; // 'milkyway' | 'earth' | 'aquarium' | 'station'
      this.activeTrackCurve = null;
      this.milkyWayCurve = null;
      this.earthCurve = null;
      this.aquariumCurve = null;
      this.stationCurve = null;

      this.milkyWayRailwayGroup = null;
      this.earthRailwayGroup = null;
      this.aquariumRailwayGroup = null;
      this.stationRailwayGroup = null;

      // Earth Objects (Task 3)
      this.earthGroup = null;
      this.earthMesh = null;
      this.cloudMesh = null;
      this.earthAtmoMesh = null;

      // Aquarium Objects (Task 3)
      this.aquariumGroup = null;
      this.aquariumTunnel = null;
      this.fishList = [];
      this.jellyfishList = [];
      this.causticRays = [];
      this.kelpFronds = [];
      this.marineSnow = null;
      this.oceanSoundPlayed = false;

      // Station Objects (Task 4)
      this.stationGroup = null;
      this.stationPlatform = null;
      this.stationCanopy = null;
      this.stationLanterns = [];
      this.stationMist = null;
      this.closedGateGroup = null;
      this.stationArrivalSoundPlayed = false;

      // ======================================================================
      // GATE & MYSTERIOUS BOOK STATE (Task 5)
      // ======================================================================
      this.leftGateHinge = null;
      this.rightGateHinge = null;
      this.gateOpenProgress = 0.0;
      this.gateApproachTimer = 0.0;
      this.stationStopTimer = 0.0;
      this.bookGroup = null;
      this.bookMesh = null;
      this.bookCoverMat = null;
      this.bookHovered = false;
      this.bookDiscovered = false;
      this.gateUnlockSoundPlayed = false;
      this.bookSelectSoundPlayed = false;
      this.sanctuarySpotlight = null;

      // Lighting transition references
      this.ambientLight = null;
      this.coreLight = null;

      this.init();
    }

    init() {
      if (typeof THREE === 'undefined') {
        console.error('[MilkyWay] Three.js is required but not loaded.');
        this.initCanvasFallback();
        return;
      }

      try {
        this.initThree();
        this.createMilkyWay();
        this.createDustAndNebulae();
        this.createCoreLuminance();

        // Build continuous multi-stage tracks
        this.createContinuousRailways();

        // Build Earth, Aquarium & Final Station Worlds
        this.createEarthSystem();
        this.createAquariumEnvironment();
        this.createFinalStationEnvironment();

        // Build Locomotive & Carriages
        this.createCinematicTrain();

        this.bindEvents();
        this.animate();
        console.log('[MilkyWay] Complete photorealistic universe & mystery book sequence initialized.');
      } catch (err) {
        console.error('[MilkyWay] WebGL initialization failed:', err);
        this.initCanvasFallback();
      }
    }

    initThree() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030614, 0.0016);

      this.camera = new THREE.PerspectiveCamera(52, width / height, 1, 5000);
      this.camera.position.set(this.baseCamPos.x, this.baseCamPos.y, this.baseCamPos.z);
      this.camera.lookAt(0, 0, 0);

      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isMobile,
        alpha: true,
        powerPreference: 'high-performance',
        precision: this.isMobile ? 'mediump' : 'highp'
      });
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;

      // Celestial lighting
      this.ambientLight = new THREE.AmbientLight(0x1e1b4b, 1.25);
      this.scene.add(this.ambientLight);

      this.coreLight = new THREE.DirectionalLight(0xfef08a, 1.6);
      this.coreLight.position.set(0, 15, 0);
      this.scene.add(this.coreLight);

      const discFillLight = new THREE.DirectionalLight(0xa5f3fc, 0.85);
      discFillLight.position.set(50, 120, 80);
      this.scene.add(discFillLight);

      // Append canvas
      this.renderer.domElement.id = 'milkyWayCanvas';
      this.renderer.domElement.style.position = 'absolute';
      this.renderer.domElement.style.top = '0';
      this.renderer.domElement.style.left = '0';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.renderer.domElement.style.zIndex = '1';
      this.container.appendChild(this.renderer.domElement);

      this.clock = new THREE.Clock();
      this.raycaster = new THREE.Raycaster();
    }

    // ======================================================================
    // SCENE 1: THE MILKY WAY GALAXY (Task 1)
    // ======================================================================
    createMilkyWay() {
      const totalStars = this.options.starCount + this.options.coreCount;
      const positions = new Float32Array(totalStars * 3);
      const colors = new Float32Array(totalStars * 3);
      const sizes = new Float32Array(totalStars);
      const twinkleSeeds = new Float32Array(totalStars);
      const orbitalSpeeds = new Float32Array(totalStars);

      const colorBlueWhite = new THREE.Color(0xdbeafe);
      const colorCyanWhite = new THREE.Color(0xa5f3fc);
      const colorPureWhite = new THREE.Color(0xffffff);
      const colorGoldCore  = new THREE.Color(0xfef08a);
      const colorAmberCore = new THREE.Color(0xfbbf24);
      const colorDeepWarm  = new THREE.Color(0xf59e0b);

      const radius = this.options.galaxyRadius;
      const armSpread = this.options.armSpread;
      const arms = this.options.arms;
      const swirl = this.options.armSwirl;

      for (let i = 0; i < this.options.starCount; i++) {
        const i3 = i * 3;
        const distRatio = Math.pow(Math.random(), 1.7);
        const r = distRatio * radius + 12;
        const armIndex = i % arms;
        const baseAngle = (armIndex * (2 * Math.PI)) / arms;
        const theta = baseAngle + Math.log(r / 10 + 1) * swirl;

        const spreadX = (Math.random() - 0.5) * armSpread * r * 1.25;
        const spreadZ = (Math.random() - 0.5) * armSpread * r * 1.25;
        const spreadY = (Math.random() - 0.5) * this.options.galaxyHeight * (1.1 - distRatio * 0.45);

        positions[i3]     = Math.cos(theta) * r + spreadX;
        positions[i3 + 1] = spreadY;
        positions[i3 + 2] = Math.sin(theta) * r + spreadZ;

        const mixedColor = colorCyanWhite.clone();
        if (distRatio < 0.25) {
          mixedColor.lerp(colorGoldCore, 1 - distRatio / 0.25);
        } else if (distRatio < 0.7) {
          mixedColor.lerp(colorBlueWhite, (distRatio - 0.25) / 0.45);
        } else {
          mixedColor.lerp(colorPureWhite, (distRatio - 0.7) / 0.3);
        }

        colors[i3]     = mixedColor.r;
        colors[i3 + 1] = mixedColor.g;
        colors[i3 + 2] = mixedColor.b;

        sizes[i] = Math.random() * 2.2 + 0.8;
        twinkleSeeds[i] = Math.random() * 100.0;
        orbitalSpeeds[i] = (1.0 / (Math.sqrt(r) * 0.85 + 2.0)) * 0.38;
      }

      const offset = this.options.starCount;
      for (let j = 0; j < this.options.coreCount; j++) {
        const idx = (offset + j) * 3;
        const r = Math.pow(Math.random(), 2.4) * 38;
        const phi = Math.acos(2 * Math.random() - 1);
        const lambda = 2 * Math.PI * Math.random();

        positions[idx]     = r * Math.sin(phi) * Math.cos(lambda);
        positions[idx + 1] = (r * Math.sin(phi) * Math.sin(lambda)) * 0.55;
        positions[idx + 2] = r * Math.cos(phi);

        const coreMix = Math.random();
        const c = coreMix < 0.45 ? colorAmberCore.clone() : (coreMix < 0.85 ? colorGoldCore.clone() : colorDeepWarm.clone());

        colors[idx]     = c.r;
        colors[idx + 1] = c.g;
        colors[idx + 2] = c.b;

        sizes[offset + j] = Math.random() * 2.8 + 1.2;
        twinkleSeeds[offset + j] = Math.random() * 100.0;
        orbitalSpeeds[offset + j] = (0.28 + Math.random() * 0.15);
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('twinkleSeed', new THREE.BufferAttribute(twinkleSeeds, 1));
      geometry.setAttribute('orbitalSpeed', new THREE.BufferAttribute(orbitalSpeeds, 1));

      const starSpriteTexture = this.createStarSprite();

      const starShaderMaterial = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0.0 },
          uPixelRatio: { value: this.renderer.getPixelRatio() },
          uTexture: { value: starSpriteTexture },
          uFade: { value: 1.0 }
        },
        vertexShader: `
          uniform float uTime;
          uniform float uPixelRatio;
          uniform float uFade;
          attribute float size;
          attribute float twinkleSeed;
          attribute float orbitalSpeed;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vColor = color;
            float angle = uTime * orbitalSpeed * 0.08;
            float cosA = cos(angle);
            float sinA = sin(angle);
            vec3 rotatedPos = vec3(
              position.x * cosA - position.z * sinA,
              position.y,
              position.x * sinA + position.z * cosA
            );

            vec4 mvPosition = modelViewMatrix * vec4(rotatedPos, 1.0);
            gl_Position = projectionMatrix * mvPosition;

            float twinkle = sin(uTime * 2.4 + twinkleSeed) * 0.35 + 0.65;
            gl_PointSize = size * uPixelRatio * (280.0 / -mvPosition.z) * twinkle;
            gl_PointSize = clamp(gl_PointSize, 1.0, 48.0);
            vAlpha = twinkle * uFade;
          }
        `,
        fragmentShader: `
          uniform sampler2D uTexture;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vec4 tex = texture2D(uTexture, gl_PointCoord);
            gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true
      });

      this.galaxyPoints = new THREE.Points(geometry, starShaderMaterial);
      this.galaxyPoints.name = 'milkyWayPoints';
      this.scene.add(this.galaxyPoints);
    }

    createDustAndNebulae() {
      const dustGeom = new THREE.BufferGeometry();
      const count = this.options.dustCount;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const dustColorViolet = new THREE.Color(0x312e81);
      const dustColorCyan   = new THREE.Color(0x0e7490);
      const dustColorRose   = new THREE.Color(0x831843);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        const dist = Math.pow(Math.random(), 1.5) * (this.options.galaxyRadius * 0.95);
        const angle = Math.random() * Math.PI * 2;
        const h = (Math.random() - 0.5) * 18;

        pos[i3]     = Math.cos(angle) * dist;
        pos[i3 + 1] = h;
        pos[i3 + 2] = Math.sin(angle) * dist;

        const choice = Math.random();
        const c = choice < 0.4 ? dustColorViolet : (choice < 0.75 ? dustColorCyan : dustColorRose);
        col[i3]     = c.r;
        col[i3 + 1] = c.g;
        col[i3 + 2] = c.b;
      }

      dustGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      dustGeom.setAttribute('color', new THREE.BufferAttribute(col, 3));

      const dustMaterial = new THREE.PointsMaterial({
        size: 7.5,
        map: this.createNebulaSprite(),
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true
      });

      const dustPoints = new THREE.Points(dustGeom, dustMaterial);
      dustPoints.name = 'nebulaDust';
      this.scene.add(dustPoints);
    }

    createCoreLuminance() {
      const coreGeom = new THREE.SphereGeometry(18, 32, 24);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending
      });
      this.coreGlowMesh = new THREE.Mesh(coreGeom, coreMat);
      this.coreGlowMesh.name = 'coreLuminanceGlow';
      this.scene.add(this.coreGlowMesh);

      const fieldGeom = new THREE.BufferGeometry();
      const fieldCount = 1800;
      const fieldPos = new Float32Array(fieldCount * 3);
      for (let i = 0; i < fieldCount; i++) {
        const i3 = i * 3;
        const r = 400 + Math.random() * 800;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        fieldPos[i3]     = r * Math.sin(phi) * Math.cos(theta);
        fieldPos[i3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        fieldPos[i3 + 2] = r * Math.cos(phi);
      }
      fieldGeom.setAttribute('position', new THREE.BufferAttribute(fieldPos, 3));
      const fieldMat = new THREE.PointsMaterial({
        size: 1.5,
        color: 0xc4b5fd,
        transparent: true,
        opacity: 0.7,
        depthWrite: false
      });
      const fieldPoints = new THREE.Points(fieldGeom, fieldMat);
      this.scene.add(fieldPoints);
    }

    createStarSprite() {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      grad.addColorStop(0.18, 'rgba(220, 240, 255, 0.95)');
      grad.addColorStop(0.45, 'rgba(125, 200, 255, 0.45)');
      grad.addColorStop(0.85, 'rgba(90, 140, 255, 0.12)');
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      const texture = new THREE.CanvasTexture(canvas);
      texture.generateMipmaps = false;
      return texture;
    }

    createNebulaSprite() {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      grad.addColorStop(0.0, 'rgba(216, 180, 254, 0.8)');
      grad.addColorStop(0.35, 'rgba(147, 51, 234, 0.4)');
      grad.addColorStop(0.7, 'rgba(59, 130, 246, 0.15)');
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      const texture = new THREE.CanvasTexture(canvas);
      texture.generateMipmaps = false;
      return texture;
    }

    // ======================================================================
    // CONTINUOUS MULTI-STAGE RAILWAY TRACKS (Tasks 2, 3 & 4)
    // ======================================================================
    createContinuousRailways() {
      this.milkyWayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-145, 24, 185),
        new THREE.Vector3(-75, 18, 125),
        new THREE.Vector3(-8, 14, 68),
        new THREE.Vector3(68, 17, 8),
        new THREE.Vector3(155, 27, -68),
        new THREE.Vector3(250, 44, -165),
        new THREE.Vector3(360, 68, -280)
      ]);

      this.earthCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(360, 68, -280),
        new THREE.Vector3(480, 84, -398),
        new THREE.Vector3(610, 96, -515),
        new THREE.Vector3(730, 88, -630),
        new THREE.Vector3(840, 62, -745),
        new THREE.Vector3(925, 25, -855),
        new THREE.Vector3(980, -18, -960)
      ]);

      this.aquariumCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(980, -18, -960),
        new THREE.Vector3(1030, -55, -1050),
        new THREE.Vector3(1090, -85, -1150),
        new THREE.Vector3(1160, -98, -1260),
        new THREE.Vector3(1245, -95, -1375),
        new THREE.Vector3(1340, -96, -1495),
        new THREE.Vector3(1440, -98, -1620)
      ]);

      this.stationCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1440, -98, -1620),
        new THREE.Vector3(1525, -92, -1725),
        new THREE.Vector3(1615, -86, -1835),
        new THREE.Vector3(1705, -84, -1945),
        new THREE.Vector3(1790, -84, -2055),
        new THREE.Vector3(1860, -84, -2150),
        new THREE.Vector3(1910, -84, -2220)
      ]);

      this.activeTrackCurve = this.milkyWayCurve;
      this.railwayCurve = this.milkyWayCurve;

      this.milkyWayRailwayGroup = this.buildTrackMesh(this.milkyWayCurve, { isSpace: true });
      this.earthRailwayGroup = this.buildTrackMesh(this.earthCurve, { isSpace: true });
      this.aquariumRailwayGroup = this.buildTrackMesh(this.aquariumCurve, { isSpace: false, color: 0x0284c7 });
      this.stationRailwayGroup = this.buildTrackMesh(this.stationCurve, { isSpace: false, color: 0xd97706 });

      this.scene.add(this.milkyWayRailwayGroup);
      this.scene.add(this.earthRailwayGroup);
      this.scene.add(this.aquariumRailwayGroup);
      this.scene.add(this.stationRailwayGroup);
    }

    buildTrackMesh(curve, options = {}) {
      const group = new THREE.Group();
      const samples = 180;
      const gauge = 1.9;
      const leftRailPoints = [];
      const rightRailPoints = [];

      const steelRailMat = new THREE.MeshStandardMaterial({
        color: 0x64748b,
        metalness: 0.88,
        roughness: 0.28,
        emissive: 0x1e293b,
        emissiveIntensity: 0.2
      });

      const tieGeom = new THREE.BoxGeometry(gauge * 1.5, 0.28, 0.45);
      const tieMat = new THREE.MeshStandardMaterial({
        color: options.isSpace ? 0x1e1b4b : 0x0f172a,
        metalness: 0.75,
        roughness: 0.45,
        emissive: options.color || 0x312e81,
        emissiveIntensity: 0.3
      });

      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const pt = curve.getPointAt(u);
        const tangent = curve.getTangentAt(u).normalize();
        const up = new THREE.Vector3(0, 1, 0);
        const normal = new THREE.Vector3().crossVectors(tangent, up).normalize();

        const leftPos = new THREE.Vector3().copy(pt).addScaledVector(normal, gauge * 0.5);
        const rightPos = new THREE.Vector3().copy(pt).addScaledVector(normal, -gauge * 0.5);

        leftRailPoints.push(leftPos);
        rightRailPoints.push(rightPos);

        if (i % 2 === 0) {
          const tieMesh = new THREE.Mesh(tieGeom, tieMat);
          tieMesh.position.copy(pt);
          tieMesh.position.y -= 0.18;
          tieMesh.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), normal);
          group.add(tieMesh);
        }
      }

      const leftCurve = new THREE.CatmullRomCurve3(leftRailPoints);
      const rightCurve = new THREE.CatmullRomCurve3(rightRailPoints);

      const railTubeGeomLeft = new THREE.TubeGeometry(leftCurve, 140, 0.14, 6, false);
      const railTubeGeomRight = new THREE.TubeGeometry(rightCurve, 140, 0.14, 6, false);

      const leftRailMesh = new THREE.Mesh(railTubeGeomLeft, steelRailMat);
      const rightRailMesh = new THREE.Mesh(railTubeGeomRight, steelRailMat);

      group.add(leftRailMesh);
      group.add(rightRailMesh);

      const centerLineGeom = new THREE.BufferGeometry().setFromPoints(curve.getPoints(100));
      const centerLineMat = new THREE.LineBasicMaterial({
        color: options.color || (options.isSpace ? 0x38bdf8 : 0x06b6d4),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
      });
      const centerLine = new THREE.Line(centerLineGeom, centerLineMat);
      group.add(centerLine);

      return group;
    }

    // ======================================================================
    // TASK 3 - SCENE A: THE EARTH SYSTEM
    // ======================================================================
    createEarthSystem() {
      this.earthGroup = new THREE.Group();
      this.earthGroup.name = 'earthSystem';
      this.earthGroup.position.set(730, 115, -570);
      this.earthGroup.rotation.z = (23.4 * Math.PI) / 180;

      const earthRadius = 75;
      const { earthTexture, cloudTexture } = this.createEarthTextures();

      const earthGeom = new THREE.SphereGeometry(earthRadius, 48, 36);
      const earthMat = new THREE.MeshStandardMaterial({
        map: earthTexture,
        roughness: 0.68,
        metalness: 0.12,
        emissive: 0x02162e,
        emissiveIntensity: 0.15
      });
      this.earthMesh = new THREE.Mesh(earthGeom, earthMat);
      this.earthGroup.add(this.earthMesh);

      const cloudGeom = new THREE.SphereGeometry(earthRadius + 1.2, 48, 36);
      const cloudMat = new THREE.MeshStandardMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.68,
        blending: THREE.NormalBlending,
        depthWrite: false
      });
      this.cloudMesh = new THREE.Mesh(cloudGeom, cloudMat);
      this.earthGroup.add(this.cloudMesh);

      const atmoGeom = new THREE.SphereGeometry(earthRadius + 2.8, 48, 36);
      const atmoMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(0x38bdf8) }
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPosition = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            vec3 normal = normalize(vNormal);
            vec3 viewDir = normalize(vViewPosition);
            float fresnel = pow(1.0 - max(0.0, dot(normal, viewDir)), 2.8);
            gl_FragColor = vec4(uColor, fresnel * 0.94);
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
      });
      this.earthAtmoMesh = new THREE.Mesh(atmoGeom, atmoMat);
      this.earthGroup.add(this.earthAtmoMesh);

      this.scene.add(this.earthGroup);
    }

    createEarthTextures() {
      const width = 1024;
      const height = 512;
      const earthCanvas = document.createElement('canvas');
      earthCanvas.width = width;
      earthCanvas.height = height;
      const eCtx = earthCanvas.getContext('2d');

      const imgData = eCtx.createImageData(width, height);
      const data = imgData.data;

      for (let y = 0; y < height; y++) {
        const lat = (y / height - 0.5) * Math.PI;
        const cosLat = Math.cos(lat);
        const sinLat = Math.sin(lat);

        for (let x = 0; x < width; x++) {
          const lon = (x / width) * Math.PI * 2;
          const nx = cosLat * Math.cos(lon);
          const ny = sinLat;
          const nz = cosLat * Math.sin(lon);

          const n1 = Math.sin(nx * 2.2 + 0.5) * Math.cos(ny * 2.2) + Math.sin(nz * 2.8);
          const n2 = Math.sin(nx * 5.4) * Math.cos(ny * 4.8 + nz * 2.2) * 0.5;
          const n3 = Math.sin(nx * 11.0 + nz * 8.0) * 0.25;
          const n = (n1 + n2 + n3) / 1.75;

          const idx = (y * width + x) * 4;

          if (Math.abs(lat) > 1.18) {
            data[idx]     = 235;
            data[idx + 1] = 245;
            data[idx + 2] = 255;
            data[idx + 3] = 255;
          } else if (n < 0.08) {
            if (n > -0.04) {
              data[idx]     = 20;
              data[idx + 1] = 95;
              data[idx + 2] = 135;
              data[idx + 3] = 255;
            } else {
              data[idx]     = 10;
              data[idx + 1] = 28;
              data[idx + 2] = 68;
              data[idx + 3] = 255;
            }
          } else {
            if (n < 0.35) {
              data[idx]     = 38;
              data[idx + 1] = 98;
              data[idx + 2] = 45;
              data[idx + 3] = 255;
            } else if (n < 0.65) {
              data[idx]     = 135;
              data[idx + 1] = 122;
              data[idx + 2] = 78;
              data[idx + 3] = 255;
            } else {
              data[idx]     = 102;
              data[idx + 1] = 92;
              data[idx + 2] = 85;
              data[idx + 3] = 255;
            }

            if ((x * 13 + y * 29) % 89 === 0) {
              data[idx]     = 255;
              data[idx + 1] = 230;
              data[idx + 2] = 140;
            }
          }
        }
      }
      eCtx.putImageData(imgData, 0, 0);

      const cloudCanvas = document.createElement('canvas');
      cloudCanvas.width = width;
      cloudCanvas.height = height;
      const cCtx = cloudCanvas.getContext('2d');
      const cImgData = cCtx.createImageData(width, height);
      const cData = cImgData.data;

      for (let y = 0; y < height; y++) {
        const lat = (y / height - 0.5) * Math.PI;
        const cosLat = Math.cos(lat);
        const sinLat = Math.sin(lat);

        for (let x = 0; x < width; x++) {
          const lon = (x / width) * Math.PI * 2;
          const nx = cosLat * Math.cos(lon);
          const ny = sinLat;
          const nz = cosLat * Math.sin(lon);

          const cNoise = Math.sin(nx * 4.2 + ny * 3.4) * Math.cos(nz * 4.2 + 0.8) +
                         Math.sin(nx * 9.2 + nz * 7.5) * 0.5;
          const idx = (y * width + x) * 4;

          if (cNoise > 0.22 && Math.abs(lat) < 1.35) {
            const alpha = Math.min(255, Math.floor((cNoise - 0.22) * 420));
            cData[idx]     = 255;
            cData[idx + 1] = 255;
            cData[idx + 2] = 255;
            cData[idx + 3] = alpha;
          } else {
            cData[idx + 3] = 0;
          }
        }
      }
      cCtx.putImageData(cImgData, 0, 0);

      const earthTexture = new THREE.CanvasTexture(earthCanvas);
      const cloudTexture = new THREE.CanvasTexture(cloudCanvas);

      return { earthTexture, cloudTexture };
    }

    // ======================================================================
    // TASK 3 - SCENE B & C: THE UNDERWATER AQUARIUM TUNNEL (Task 3)
    // ======================================================================
    createAquariumEnvironment() {
      this.aquariumGroup = new THREE.Group();
      this.aquariumGroup.name = 'aquariumEnvironment';

      const tunnelGeom = new THREE.TubeGeometry(this.aquariumCurve, 140, 7.6, 18, false);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0x93e5f8,
        transparent: true,
        opacity: 0.32,
        roughness: 0.06,
        metalness: 0.15,
        transmission: 0.65,
        ior: 1.45,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.aquariumTunnel = new THREE.Mesh(tunnelGeom, glassMat);
      this.aquariumGroup.add(this.aquariumTunnel);

      const ribCount = 36;
      const ribGeom = new THREE.TorusGeometry(7.75, 0.32, 8, 24, Math.PI * 1.55);
      const ribMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.88,
        roughness: 0.35,
        emissive: 0x0f172a,
        emissiveIntensity: 0.2
      });

      for (let i = 2; i < ribCount; i++) {
        const u = i / ribCount;
        const pt = this.aquariumCurve.getPointAt(u);
        const tangent = this.aquariumCurve.getTangentAt(u).normalize();
        const ribMesh = new THREE.Mesh(ribGeom, ribMat);
        ribMesh.position.copy(pt);
        ribMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
        this.aquariumGroup.add(ribMesh);
      }

      const portalGeom = new THREE.TorusGeometry(10.5, 1.4, 12, 32);
      const portalMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        metalness: 0.9,
        roughness: 0.2,
        emissive: 0x0284c7,
        emissiveIntensity: 0.6
      });

      const inPt = this.aquariumCurve.getPointAt(0.08);
      const inTan = this.aquariumCurve.getTangentAt(0.08).normalize();
      const inMesh = new THREE.Mesh(portalGeom, portalMat);
      inMesh.position.copy(inPt);
      inMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), inTan);
      this.aquariumGroup.add(inMesh);

      const outPt = this.aquariumCurve.getPointAt(0.96);
      const outTan = this.aquariumCurve.getTangentAt(0.96).normalize();
      const outMesh = new THREE.Mesh(portalGeom, portalMat);
      outMesh.position.copy(outPt);
      outMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), outTan);
      this.aquariumGroup.add(outMesh);

      const seabedGeom = new THREE.PlaneGeometry(320, 800, 32, 64);
      const seabedMat = new THREE.MeshStandardMaterial({
        color: 0x0c2538,
        roughness: 0.9,
        metalness: 0.05
      });
      const seabed = new THREE.Mesh(seabedGeom, seabedMat);
      seabed.rotation.x = -Math.PI / 2;
      seabed.position.set(1210, -107, -1290);
      this.aquariumGroup.add(seabed);

      this.createCoralReefs();
      this.createCausticRays();
      this.createMarineLife();
      this.createMarineSnow();

      this.scene.add(this.aquariumGroup);
    }

    createCoralReefs() {
      const coralColors = [0xf43f5e, 0xf97316, 0x06b6d4, 0x10b981, 0xa855f7, 0xfbbf24];
      const moundGeom = new THREE.DodecahedronGeometry(3.5, 1);
      const branchGeom = new THREE.CylinderGeometry(0.3, 0.8, 4.5, 6);

      for (let i = 0; i < 35; i++) {
        const u = 0.15 + (i / 35) * 0.78;
        const pt = this.aquariumCurve.getPointAt(u);
        const tan = this.aquariumCurve.getTangentAt(u).normalize();
        const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();

        const offsetDist = (Math.random() > 0.5 ? 1 : -1) * (11.0 + Math.random() * 16.0);
        const coralPos = new THREE.Vector3().copy(pt).addScaledVector(side, offsetDist);
        coralPos.y = -105 + Math.random() * 2.0;

        const cMat = new THREE.MeshStandardMaterial({
          color: coralColors[i % coralColors.length],
          roughness: 0.65,
          emissive: coralColors[i % coralColors.length],
          emissiveIntensity: 0.18
        });

        if (i % 2 === 0) {
          const mound = new THREE.Mesh(moundGeom, cMat);
          mound.position.copy(coralPos);
          mound.scale.set(1 + Math.random() * 0.8, 1 + Math.random() * 1.2, 1 + Math.random() * 0.8);
          this.aquariumGroup.add(mound);
        } else {
          const branchCluster = new THREE.Group();
          branchCluster.position.copy(coralPos);
          for (let b = 0; b < 5; b++) {
            const branch = new THREE.Mesh(branchGeom, cMat);
            branch.position.set((Math.random() - 0.5) * 2, 2.0, (Math.random() - 0.5) * 2);
            branch.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, (Math.random() - 0.5) * 0.4);
            branchCluster.add(branch);
          }
          this.aquariumGroup.add(branchCluster);
        }

        if (i % 3 === 0) {
          const kelpGeom = new THREE.BoxGeometry(0.35, 12.0, 0.08);
          const kelpMat = new THREE.MeshStandardMaterial({
            color: 0x059669,
            roughness: 0.5,
            emissive: 0x047857,
            emissiveIntensity: 0.15
          });
          const kelp = new THREE.Mesh(kelpGeom, kelpMat);
          kelp.position.copy(coralPos);
          kelp.position.y += 5.5;
          kelp.userData = { phase: Math.random() * Math.PI * 2 };
          this.kelpFronds.push(kelp);
          this.aquariumGroup.add(kelp);
        }
      }
    }

    createCausticRays() {
      const rayGeom = new THREE.PlaneGeometry(28, 160);
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });

      for (let i = 0; i < 6; i++) {
        const u = 0.2 + (i / 6) * 0.7;
        const pt = this.aquariumCurve.getPointAt(u);
        const ray = new THREE.Mesh(rayGeom, rayMat);
        ray.position.set(pt.x + (Math.random() - 0.5) * 15, pt.y + 40, pt.z + (Math.random() - 0.5) * 15);
        ray.rotation.x = Math.PI * 0.35;
        ray.rotation.y = (Math.random() - 0.5) * 0.5;
        ray.userData = { baseOpacity: 0.12, seed: Math.random() * 10 };
        this.causticRays.push(ray);
        this.aquariumGroup.add(ray);
      }
    }

    createMarineLife() {
      const speciesList = [
        { name: 'Golden Angelfish', color: 0xfbbf24, stripe: 0x0284c7, scale: 1.2, speed: 1.1, count: 12 },
        { name: 'Silver-Blue Pelagic Runner', color: 0x38bdf8, stripe: 0xdbeafe, scale: 1.5, speed: 1.6, count: 10 },
        { name: 'Neon Coral Dartfish', color: 0x2dd4bf, stripe: 0xf43f5e, scale: 0.8, speed: 2.2, count: 8 }
      ];

      speciesList.forEach((sp) => {
        for (let k = 0; k < sp.count; k++) {
          const fish = this.buildFishModel(sp);
          const uCenter = 0.25 + (k / sp.count) * 0.65;
          Object.assign(fish.userData, {
            uCenter: uCenter,
            orbitRadius: 10.0 + Math.random() * 14.0,
            orbitSpeed: (0.4 + Math.random() * 0.4) * (k % 2 === 0 ? 1 : -1),
            orbitAngle: Math.random() * Math.PI * 2,
            tailWagSpeed: sp.speed * 6.5,
            tailWagPhase: Math.random() * Math.PI * 2,
            heightOffset: (Math.random() - 0.5) * 12.0
          });
          this.fishList.push(fish);
          this.aquariumGroup.add(fish);
        }
      });

      const jfColors = [0xc084fc, 0x38bdf8, 0xf472b6, 0x67e8f9, 0xa78bfa, 0x38bdf8, 0xf43f5e];
      for (let j = 0; j < 7; j++) {
        const jf = this.buildJellyfishModel(jfColors[j]);
        const uPos = 0.2 + (j / 7) * 0.7;
        const pt = this.aquariumCurve.getPointAt(uPos);
        jf.position.set(
          pt.x + (Math.random() - 0.5) * 32.0,
          pt.y + 12.0 + Math.random() * 18.0,
          pt.z + (Math.random() - 0.5) * 32.0
        );
        Object.assign(jf.userData, {
          baseY: jf.position.y,
          pulseSpeed: 1.8 + Math.random() * 0.6,
          pulsePhase: Math.random() * Math.PI * 2,
          driftSpeed: 0.35 + Math.random() * 0.2
        });
        this.jellyfishList.push(jf);
        this.aquariumGroup.add(jf);
      }
    }

    buildFishModel(species) {
      const fishGroup = new THREE.Group();

      const bodyGeom = new THREE.ConeGeometry(0.75, 3.2, 8);
      bodyGeom.rotateX(Math.PI / 2);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: species.color,
        roughness: 0.3,
        metalness: 0.4,
        emissive: species.stripe,
        emissiveIntensity: 0.25
      });
      const bodyMesh = new THREE.Mesh(bodyGeom, bodyMat);
      bodyMesh.scale.set(0.45, 0.9, 1.0);
      fishGroup.add(bodyMesh);

      const tailGroup = new THREE.Group();
      tailGroup.position.set(0, 0, -1.5);

      const tailGeom = new THREE.BufferGeometry();
      const tailVertices = new Float32Array([
        0, 0, 0,
        0, 0.9, -1.2,
        0, -0.9, -1.2
      ]);
      tailGeom.setAttribute('position', new THREE.BufferAttribute(tailVertices, 3));
      const tailMat = new THREE.MeshStandardMaterial({
        color: species.stripe,
        roughness: 0.4,
        metalness: 0.2,
        side: THREE.DoubleSide
      });
      const tailMesh = new THREE.Mesh(tailGeom, tailMat);
      tailGroup.add(tailMesh);

      fishGroup.add(tailGroup);
      fishGroup.userData.tailJoint = tailGroup;
      fishGroup.scale.setScalar(species.scale);

      return fishGroup;
    }

    buildJellyfishModel(hexColor) {
      const jfGroup = new THREE.Group();

      const bellGeom = new THREE.SphereGeometry(2.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const bellMat = new THREE.MeshStandardMaterial({
        color: hexColor,
        transparent: true,
        opacity: 0.52,
        roughness: 0.15,
        metalness: 0.1,
        emissive: hexColor,
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide
      });
      const bellMesh = new THREE.Mesh(bellGeom, bellMat);
      bellMesh.rotation.x = Math.PI;
      jfGroup.add(bellMesh);
      jfGroup.userData.bellMesh = bellMesh;

      const coreGeom = new THREE.SphereGeometry(0.7, 12, 8);
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75
      });
      const core = new THREE.Mesh(coreGeom, coreMat);
      core.position.y = -0.4;
      jfGroup.add(core);

      const tentacles = [];
      const tentMat = new THREE.LineBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: 0.45
      });

      for (let t = 0; t < 6; t++) {
        const angle = (t / 6) * Math.PI * 2;
        const pts = [];
        for (let p = 0; p < 8; p++) {
          pts.push(new THREE.Vector3(
            Math.cos(angle) * 1.4,
            -p * 1.1,
            Math.sin(angle) * 1.4
          ));
        }
        const tentGeom = new THREE.BufferGeometry().setFromPoints(pts);
        const tentLine = new THREE.Line(tentGeom, tentMat);
        jfGroup.add(tentLine);
        tentacles.push(tentLine);
      }
      jfGroup.userData.tentacles = tentacles;

      return jfGroup;
    }

    createMarineSnow() {
      const count = 2500;
      const geom = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        pos[i3]     = 1000 + Math.random() * 450;
        pos[i3 + 1] = -115 + Math.random() * 55;
        pos[i3 + 2] = -1650 + Math.random() * 750;
      }

      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xa5f3fc,
        size: 1.2,
        transparent: true,
        opacity: 0.48,
        depthWrite: false
      });
      this.marineSnow = new THREE.Points(geom, mat);
      this.aquariumGroup.add(this.marineSnow);
    }

    // ======================================================================
    // TASK 4 & 5: TERMINUS STELLAE, HINGED CELESTIAL GATE & MYSTERIOUS BOOK
    // ======================================================================
    createFinalStationEnvironment() {
      this.stationGroup = new THREE.Group();
      this.stationGroup.name = 'terminusStellaeStation';

      // 1. Polished Flagstone Passenger Platform Deck
      const platGeom = new THREE.BoxGeometry(22, 2.6, 380);
      const platTexture = this.createPlatformFlagstoneTexture();
      const platMat = new THREE.MeshStandardMaterial({
        map: platTexture,
        color: 0x334155,
        roughness: 0.58,
        metalness: 0.18
      });
      this.stationPlatform = new THREE.Mesh(platGeom, platMat);
      this.stationPlatform.position.set(1788, -83.7, -2020);
      this.stationPlatform.rotation.y = -Math.PI * 0.165;
      this.stationGroup.add(this.stationPlatform);

      const edgeGeom = new THREE.BoxGeometry(0.8, 0.12, 380);
      const edgeMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.4,
        roughness: 0.4
      });
      const edgeStrip = new THREE.Mesh(edgeGeom, edgeMat);
      edgeStrip.position.set(-9.8, 1.35, 0);
      this.stationPlatform.add(edgeStrip);

      // 2. Grand Arched Canopy Roof
      this.createStationCanopy();

      // 3. Fluted Victorian Columns & Warm Platform Lanterns
      this.createStationColumnsAndLanterns();

      // 4. Vintage Clock & Station Nameplate
      this.createStationClockAndSign();

      // 5. Atmospheric Platform Mist
      this.createStationAtmosphericMist();

      // 6. Hinged Monumental Celestial Gate & Sanctuary Book (Task 5)
      this.createHingedGateAndMysteriousBook();

      this.scene.add(this.stationGroup);
    }

    createPlatformFlagstoneTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      const rows = 16;
      const cols = 8;
      const rh = 512 / rows;
      const cw = 512 / cols;

      for (let r = 0; r < rows; r++) {
        const offset = (r % 2 === 0) ? 0 : cw / 2;
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset;
          const y = r * rh;
          const shade = 35 + Math.floor(Math.random() * 25);
          ctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
          ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
          ctx.strokeRect(x, y, cw, rh);
        }
      }

      const texture = new THREE.CanvasTexture(canvas);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(2, 12);
      return texture;
    }

    createStationCanopy() {
      const canopyGroup = new THREE.Group();
      canopyGroup.position.set(1788, -83.7, -2020);
      canopyGroup.rotation.y = -Math.PI * 0.165;

      const archCount = 14;
      const archSpacing = 28;
      const spanWidth = 38;
      const archHeight = 24;

      const ironFrameMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.9,
        roughness: 0.35,
        emissive: 0x0f172a,
        emissiveIntensity: 0.25
      });

      const frostedGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0xcfd8dc,
        transparent: true,
        opacity: 0.42,
        roughness: 0.18,
        metalness: 0.2,
        transmission: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false
      });

      for (let a = 0; a < archCount; a++) {
        const zPos = -180 + a * archSpacing;

        const trussCurve = new THREE.EllipseCurve(
          0, 0, spanWidth / 2, archHeight, 0, Math.PI, false, 0
        );
        const pts = trussCurve.getPoints(32).map(p => new THREE.Vector3(p.x, p.y + 12, zPos));
        const spline = new THREE.CatmullRomCurve3(pts);
        const trussGeom = new THREE.TubeGeometry(spline, 32, 0.45, 8, false);
        const trussMesh = new THREE.Mesh(trussGeom, ironFrameMat);
        canopyGroup.add(trussMesh);

        if (a < archCount - 1) {
          const glassPanelGeom = new THREE.PlaneGeometry(spanWidth * 0.9, archSpacing - 1.5);
          glassPanelGeom.rotateX(Math.PI / 2);
          const glassPanel = new THREE.Mesh(glassPanelGeom, frostedGlassMat);
          glassPanel.position.set(0, archHeight + 11.5, zPos + archSpacing / 2);
          canopyGroup.add(glassPanel);
        }
      }

      this.stationCanopy = canopyGroup;
      this.stationGroup.add(canopyGroup);
    }

    createStationColumnsAndLanterns() {
      const colGroup = new THREE.Group();
      colGroup.position.set(1788, -83.7, -2020);
      colGroup.rotation.y = -Math.PI * 0.165;

      const colCount = 10;
      const spacing = 36;

      const columnGeom = new THREE.CylinderGeometry(0.55, 0.75, 18, 16);
      const ironMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.88,
        roughness: 0.35
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.92,
        roughness: 0.25,
        emissive: 0xb45309,
        emissiveIntensity: 0.2
      });

      const lanternGlassMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const lanternCageGeom = new THREE.BoxGeometry(1.1, 1.8, 1.1);

      for (let i = 0; i < colCount; i++) {
        const zPos = -170 + i * spacing;

        const colMesh = new THREE.Mesh(columnGeom, ironMat);
        colMesh.position.set(-6.5, 9.5, zPos);
        colGroup.add(colMesh);

        const ringGeom = new THREE.TorusGeometry(0.85, 0.12, 8, 18);
        ringGeom.rotateX(Math.PI / 2);
        const baseRing = new THREE.Mesh(ringGeom, brassMat);
        baseRing.position.set(-6.5, 1.0, zPos);
        colGroup.add(baseRing);

        const capRing = new THREE.Mesh(ringGeom, brassMat);
        capRing.position.set(-6.5, 17.5, zPos);
        colGroup.add(capRing);

        const bracketArmGeom = new THREE.BoxGeometry(2.4, 0.25, 0.25);
        const bracketArm = new THREE.Mesh(bracketArmGeom, ironMat);
        bracketArm.position.set(-5.3, 16.5, zPos);
        colGroup.add(bracketArm);

        const lanternMesh = new THREE.Mesh(lanternCageGeom, lanternGlassMat);
        lanternMesh.position.set(-4.1, 15.2, zPos);
        colGroup.add(lanternMesh);

        const lanternLight = new THREE.PointLight(0xfef08a, 1.25, 38, 1.8);
        lanternLight.position.set(-4.1, 15.0, zPos);
        colGroup.add(lanternLight);

        this.stationLanterns.push({
          mesh: lanternMesh,
          light: lanternLight,
          baseIntensity: 1.25,
          seed: Math.random() * 10
        });
      }

      this.stationGroup.add(colGroup);
    }

    createStationClockAndSign() {
      const clockGroup = new THREE.Group();
      clockGroup.position.set(1788, -83.7, -2020);
      clockGroup.rotation.y = -Math.PI * 0.165;

      const clockGeom = new THREE.CylinderGeometry(2.2, 2.2, 0.8, 24);
      clockGeom.rotateZ(Math.PI / 2);
      const clockMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.9,
        roughness: 0.25,
        emissive: 0x78350f,
        emissiveIntensity: 0.3
      });
      const clockFace = new THREE.Mesh(clockGeom, clockMat);
      clockFace.position.set(0, 18.5, -45);
      clockGroup.add(clockFace);

      const plaqueGeom = new THREE.BoxGeometry(16, 2.2, 0.6);
      const plaqueMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.8,
        roughness: 0.35,
        emissive: 0xd97706,
        emissiveIntensity: 0.3
      });
      const plaque = new THREE.Mesh(plaqueGeom, plaqueMat);
      plaque.position.set(0, 15.5, -45);
      clockGroup.add(plaque);

      this.stationGroup.add(clockGroup);
    }

    createStationAtmosphericMist() {
      const count = 1200;
      const geom = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        pos[i3]     = 1740 + Math.random() * 90;
        pos[i3 + 1] = -83 + Math.random() * 14;
        pos[i3 + 2] = -2220 + Math.random() * 380;
      }

      geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xfef08a,
        size: 1.6,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.stationMist = new THREE.Points(geom, mat);
      this.stationGroup.add(this.stationMist);
    }

    // ======================================================================
    // TASK 5: HINGED GATE OPENING SEQUENCE & MYSTERIOUS BOOK REVEAL
    // ======================================================================
    createHingedGateAndMysteriousBook() {
      this.closedGateGroup = new THREE.Group();
      this.closedGateGroup.name = 'celestialSanctuaryGate';
      this.closedGateGroup.position.set(1912, -84.0, -2220);
      this.closedGateGroup.rotation.y = -Math.PI * 0.165;

      // 1. Grand Stone Archway
      const archPillarGeom = new THREE.BoxGeometry(4.5, 26, 4.5);
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.75,
        metalness: 0.15,
        emissive: 0x0f172a,
        emissiveIntensity: 0.2
      });

      const leftPillar = new THREE.Mesh(archPillarGeom, stoneMat);
      leftPillar.position.set(-11, 13, 0);
      this.closedGateGroup.add(leftPillar);

      const rightPillar = new THREE.Mesh(archPillarGeom, stoneMat);
      rightPillar.position.set(11, 13, 0);
      this.closedGateGroup.add(rightPillar);

      const archLintelGeom = new THREE.BoxGeometry(28, 4.5, 5.0);
      const lintel = new THREE.Mesh(archLintelGeom, stoneMat);
      lintel.position.set(0, 26.5, 0);
      this.closedGateGroup.add(lintel);

      // 2. Kinematic Hinged Gate Doors
      const gateDoorGeom = new THREE.BoxGeometry(10.2, 23.5, 0.45);
      const gateDoorMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.92,
        roughness: 0.25,
        emissive: 0xd97706,
        emissiveIntensity: 0.2
      });

      // Left Door Hinge Pivot (anchored at left pillar edge x = -10.5)
      this.leftGateHinge = new THREE.Group();
      this.leftGateHinge.position.set(-10.5, 12.0, 0);
      const leftDoorMesh = new THREE.Mesh(gateDoorGeom, gateDoorMat);
      leftDoorMesh.position.set(5.2, 0, 0);
      this.leftGateHinge.add(leftDoorMesh);
      this.closedGateGroup.add(this.leftGateHinge);

      // Right Door Hinge Pivot (anchored at right pillar edge x = +10.5)
      this.rightGateHinge = new THREE.Group();
      this.rightGateHinge.position.set(10.5, 12.0, 0);
      const rightDoorMesh = new THREE.Mesh(gateDoorGeom, gateDoorMat);
      rightDoorMesh.position.set(-5.2, 0, 0);
      this.rightGateHinge.add(rightDoorMesh);
      this.closedGateGroup.add(this.rightGateHinge);

      // Brass Starburst Filigree Crest on Gate Center
      const starCrestGeom = new THREE.TorusGeometry(3.2, 0.35, 8, 24);
      const crestMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.95,
        roughness: 0.18,
        emissive: 0xd97706,
        emissiveIntensity: 0.5
      });
      const crest = new THREE.Mesh(starCrestGeom, crestMat);
      crest.position.set(5.2, 0.5, 0.35);
      this.leftGateHinge.add(crest);

      // Flanking Mystic Sconce Torches
      const sconceGeom = new THREE.ConeGeometry(0.65, 1.8, 8);
      const sconceMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      const sconceL = new THREE.Mesh(sconceGeom, sconceMat);
      sconceL.position.set(-9.0, 15.0, 2.5);
      this.closedGateGroup.add(sconceL);

      const sconceR = new THREE.Mesh(sconceGeom, sconceMat);
      sconceR.position.set(9.0, 15.0, 2.5);
      this.closedGateGroup.add(sconceR);

      // 3. The Celestial Sanctuary Chamber Beyond Gate
      this.createSanctuaryAndBook();

      this.stationGroup.add(this.closedGateGroup);
    }

    createSanctuaryAndBook() {
      const sanctFloorGeom = new THREE.BoxGeometry(42, 2.0, 68);
      const sanctFloorMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.45,
        metalness: 0.3
      });
      const sanctFloor = new THREE.Mesh(sanctFloorGeom, sanctFloorMat);
      sanctFloor.position.set(0, -1.0, -34);
      this.closedGateGroup.add(sanctFloor);

      const lecternGroup = new THREE.Group();
      lecternGroup.position.set(0, 0, -32);

      const plinthBaseGeom = new THREE.CylinderGeometry(3.6, 4.2, 1.2, 16);
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.65,
        metalness: 0.2
      });
      const plinthBase = new THREE.Mesh(plinthBaseGeom, stoneMat);
      plinthBase.position.y = 0.6;
      lecternGroup.add(plinthBase);

      const shaftGeom = new THREE.CylinderGeometry(1.6, 2.0, 6.5, 16);
      const shaft = new THREE.Mesh(shaftGeom, stoneMat);
      shaft.position.y = 4.45;
      lecternGroup.add(shaft);

      const capitalGeom = new THREE.BoxGeometry(6.2, 0.8, 6.2);
      const capital = new THREE.Mesh(capitalGeom, stoneMat);
      capital.position.y = 8.1;
      lecternGroup.add(capital);

      const plateGeom = new THREE.BoxGeometry(6.4, 0.3, 7.8);
      const velvetMat = new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        roughness: 0.85,
        metalness: 0.1
      });
      const readingPlate = new THREE.Mesh(plateGeom, velvetMat);
      readingPlate.position.set(0, 8.8, 0);
      readingPlate.rotation.x = Math.PI * 0.13;
      lecternGroup.add(readingPlate);

      // 4. The Mysterious Hardcover Book (Main Visual Focal Point)
      this.bookGroup = new THREE.Group();
      this.bookGroup.name = 'mysteriousBook';
      this.bookGroup.position.set(0, 0.72, 0);

      const coverTexture = this.createBookCoverTexture();
      this.bookCoverMat = new THREE.MeshStandardMaterial({
        map: coverTexture,
        color: 0xffffff,
        roughness: 0.38,
        metalness: 0.28,
        emissive: 0x78350f,
        emissiveIntensity: 0.22
      });

      const coverBoardGeom = new THREE.BoxGeometry(5.4, 0.16, 7.2);
      const frontCover = new THREE.Mesh(coverBoardGeom, this.bookCoverMat);
      frontCover.position.set(0, 0.58, 0);
      this.bookGroup.add(frontCover);

      const backCover = new THREE.Mesh(coverBoardGeom, this.bookCoverMat);
      backCover.position.set(0, -0.58, 0);
      this.bookGroup.add(backCover);

      const spineGeom = new THREE.CylinderGeometry(0.65, 0.65, 7.2, 16, 1, false, -Math.PI / 2, Math.PI);
      spineGeom.rotateX(Math.PI / 2);
      const spineMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.45,
        metalness: 0.3,
        emissive: 0xd97706,
        emissiveIntensity: 0.25
      });
      const spine = new THREE.Mesh(spineGeom, spineMat);
      spine.position.set(-2.7, 0, 0);
      this.bookGroup.add(spine);

      for (let r = 0; r < 4; r++) {
        const ribGeom = new THREE.TorusGeometry(0.68, 0.06, 6, 16, Math.PI);
        ribGeom.rotateY(Math.PI / 2);
        const ribMesh = new THREE.Mesh(ribGeom, this.bookCoverMat);
        ribMesh.position.set(-2.7, 0, -2.4 + r * 1.6);
        this.bookGroup.add(ribMesh);
      }

      const pagesGeom = new THREE.BoxGeometry(5.1, 1.02, 6.9);
      const pagesMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        roughness: 0.75,
        metalness: 0.35,
        emissive: 0xd97706,
        emissiveIntensity: 0.18
      });
      const pages = new THREE.Mesh(pagesGeom, pagesMat);
      pages.position.set(0.12, 0, 0);
      this.bookGroup.add(pages);

      this.bookMesh = frontCover;
      this.bookGroup.userData = { isBook: true };
      frontCover.userData = { isBook: true };
      readingPlate.add(this.bookGroup);

      lecternGroup.add(readingPlate);
      this.closedGateGroup.add(lecternGroup);

      this.sanctuarySpotlight = new THREE.SpotLight(0xfef08a, 2.4, 55, Math.PI / 7.0, 0.35, 1.2);
      this.sanctuarySpotlight.position.set(0, 24.0, -32);
      this.sanctuarySpotlight.target = lecternGroup;
      this.closedGateGroup.add(this.sanctuarySpotlight);
    }

    createBookCoverTexture() {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#080d1a';
      ctx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 6;
      ctx.strokeRect(28, 28, 456, 456);

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.strokeRect(38, 38, 436, 436);

      const drawCorner = (x, y, dx, dy) => {
        ctx.beginPath();
        ctx.moveTo(x, y + dy * 45);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * 45, y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x + dx * 20, y + dy * 20, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
      };
      drawCorner(48, 48, 1, 1);
      drawCorner(464, 48, -1, 1);
      drawCorner(48, 464, 1, -1);
      drawCorner(464, 464, -1, -1);

      const cx = 256;
      const cy = 256;

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 75, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const outerR = (i % 2 === 0) ? 65 : 40;
        const x = cx + Math.cos(angle) * outerR;
        const y = cy + Math.sin(angle) * outerR;
        if (i === 0) ctx.beginPath();
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();

      const texture = new THREE.CanvasTexture(canvas);
      return texture;
    }

    // ======================================================================
    // PROCEDURAL 3D LOCOMOTIVE & CARRIAGES (Task 2)
    // ======================================================================
    createCinematicTrain() {
      this.trainGroup = new THREE.Group();
      this.trainGroup.name = 'celestialTrain';

      const steelDarkMat = new THREE.MeshStandardMaterial({
        color: 0x11131a,
        metalness: 0.92,
        roughness: 0.22,
        emissive: 0x050608,
        emissiveIntensity: 0.1
      });

      const brassMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.95,
        roughness: 0.18,
        emissive: 0xb45309,
        emissiveIntensity: 0.25
      });

      const ironCastMat = new THREE.MeshStandardMaterial({
        color: 0x222630,
        metalness: 0.82,
        roughness: 0.45
      });

      const materials = { steelDark: steelDarkMat, brass: brassMat, iron: ironCastMat };

      this.locomotiveGroup = this.createLocomotive(materials);
      this.tenderGroup = this.createTender(materials);

      this.trainGroup.add(this.locomotiveGroup);
      this.trainGroup.add(this.tenderGroup);

      const coach1 = this.createPassengerCoach(materials);
      const coach2 = this.createPassengerCoach(materials);
      this.carriages = [coach1, coach2];
      this.trainGroup.add(coach1);
      this.trainGroup.add(coach2);

      this.scene.add(this.trainGroup);
      this.updateTrainPositions(0.001);
    }

    createLocomotive(mats) {
      const loco = new THREE.Group();
      loco.name = 'locomotive';

      const cowGeom = new THREE.ConeGeometry(1.6, 2.2, 4);
      cowGeom.rotateY(Math.PI / 4);
      cowGeom.rotateX(Math.PI / 2);
      const cowMesh = new THREE.Mesh(cowGeom, mats.iron);
      cowMesh.position.set(0, 0.45, 5.8);
      cowMesh.scale.set(1.2, 0.7, 1.0);
      loco.add(cowMesh);

      const boilerGeom = new THREE.CylinderGeometry(1.4, 1.4, 6.2, 28);
      boilerGeom.rotateX(Math.PI / 2);
      const boilerMesh = new THREE.Mesh(boilerGeom, mats.steelDark);
      boilerMesh.position.set(0, 2.1, 2.1);
      loco.add(boilerMesh);

      const bandGeom = new THREE.TorusGeometry(1.42, 0.05, 8, 28);
      const bandPositions = [0.2, 1.5, 2.8, 4.1];
      for (let pos of bandPositions) {
        const bandMesh = new THREE.Mesh(bandGeom, mats.brass);
        bandMesh.position.set(0, 2.1, pos);
        loco.add(bandMesh);
      }

      const frontPlateGeom = new THREE.SphereGeometry(1.4, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const frontPlate = new THREE.Mesh(frontPlateGeom, mats.steelDark);
      frontPlate.position.set(0, 2.1, 5.2);
      frontPlate.rotateX(Math.PI / 2);
      loco.add(frontPlate);

      const stackGeom = new THREE.CylinderGeometry(0.48, 0.35, 1.5, 18);
      const stack = new THREE.Mesh(stackGeom, mats.steelDark);
      stack.position.set(0, 3.8, 4.2);
      loco.add(stack);

      const domeGeom = new THREE.SphereGeometry(0.65, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const dome = new THREE.Mesh(domeGeom, mats.brass);
      dome.position.set(0, 3.5, 1.8);
      loco.add(dome);

      const cabGeom = new THREE.BoxGeometry(3.2, 3.2, 3.6);
      const cab = new THREE.Mesh(cabGeom, mats.steelDark);
      cab.position.set(0, 2.6, -2.4);
      loco.add(cab);

      const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const winGeom = new THREE.PlaneGeometry(0.9, 0.75);
      const winL = new THREE.Mesh(winGeom, winMat);
      winL.position.set(-1.62, 2.9, -2.4);
      winL.rotateY(-Math.PI / 2);
      loco.add(winL);

      const winR = new THREE.Mesh(winGeom, winMat);
      winR.position.set(1.62, 2.9, -2.4);
      winR.rotateY(Math.PI / 2);
      loco.add(winR);

      const wheelGeom = new THREE.CylinderGeometry(1.15, 1.15, 0.32, 24);
      wheelGeom.rotateZ(Math.PI / 2);
      const wheelZ = [0.2, 2.4, 4.4];

      for (let z of wheelZ) {
        const wL = new THREE.Mesh(wheelGeom, mats.iron);
        wL.position.set(-1.25, 1.15, z);
        loco.add(wL);
        this.driveWheels.push(wL);

        const wR = new THREE.Mesh(wheelGeom, mats.iron);
        wR.position.set(1.25, 1.15, z);
        loco.add(wR);
        this.driveWheels.push(wR);
      }

      const rodGeom = new THREE.BoxGeometry(0.12, 0.22, 4.4);
      const rodL = new THREE.Mesh(rodGeom, mats.brass);
      rodL.position.set(-1.45, 1.0, 2.3);
      loco.add(rodL);
      this.sideRods.push(rodL);

      const rodR = new THREE.Mesh(rodGeom, mats.brass);
      rodR.position.set(1.45, 1.0, 2.3);
      loco.add(rodR);
      this.sideRods.push(rodR);

      const casingGeom = new THREE.CylinderGeometry(0.55, 0.42, 0.8, 18);
      casingGeom.rotateX(Math.PI / 2);
      const casing = new THREE.Mesh(casingGeom, mats.brass);
      casing.position.set(0, 3.4, 5.4);
      loco.add(casing);

      const lensGeom = new THREE.CircleGeometry(0.52, 18);
      this.headlightLensMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x000000,
        emissiveIntensity: 0
      });
      const lens = new THREE.Mesh(lensGeom, this.headlightLensMat);
      lens.position.set(0, 3.4, 5.82);
      loco.add(lens);
      this.headlightLensMeshes.push(lens);

      this.headlightSpot = new THREE.SpotLight(0xfffbeb, 0, 180, Math.PI / 6.5, 0.45, 1.2);
      this.headlightSpot.position.set(0, 3.4, 5.9);
      const targetObj = new THREE.Object3D();
      targetObj.position.set(0, 2.0, 75.0);
      loco.add(targetObj);
      this.headlightSpot.target = targetObj;
      loco.add(this.headlightSpot);

      const coneGeom = new THREE.ConeGeometry(7.5, 36, 18, 1, true);
      coneGeom.rotateX(-Math.PI / 2);
      this.coneMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.headlightVolumetric = new THREE.Mesh(coneGeom, this.coneMat);
      this.headlightVolumetric.position.set(0, 3.4, 23.9);
      loco.add(this.headlightVolumetric);

      return loco;
    }

    createTender(mats) {
      const tender = new THREE.Group();
      tender.name = 'tender';

      const bodyGeom = new THREE.BoxGeometry(2.8, 2.2, 4.6);
      const body = new THREE.Mesh(bodyGeom, mats.steelDark);
      body.position.set(0, 2.0, 0);
      tender.add(body);

      const coalGeom = new THREE.BoxGeometry(2.4, 0.8, 4.0);
      const coalMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.95 });
      const coal = new THREE.Mesh(coalGeom, coalMat);
      coal.position.set(0, 3.0, 0);
      tender.add(coal);

      const wheelGeom = new THREE.CylinderGeometry(0.75, 0.75, 0.28, 18);
      wheelGeom.rotateZ(Math.PI / 2);
      const wheelZ = [-1.4, 1.4];
      for (let z of wheelZ) {
        const wL = new THREE.Mesh(wheelGeom, mats.iron);
        wL.position.set(-1.25, 0.75, z);
        tender.add(wL);
        const wR = new THREE.Mesh(wheelGeom, mats.iron);
        wR.position.set(1.25, 0.75, z);
        tender.add(wR);
      }

      return tender;
    }

    createPassengerCoach(mats) {
      const coach = new THREE.Group();
      coach.name = 'passengerCoach';

      const bodyGeom = new THREE.BoxGeometry(3.0, 2.9, 7.8);
      const body = new THREE.Mesh(bodyGeom, mats.steelDark);
      body.position.set(0, 2.4, 0);
      coach.add(body);

      const roofGeom = new THREE.CylinderGeometry(1.6, 1.6, 7.8, 18, 1, false, 0, Math.PI);
      roofGeom.rotateZ(Math.PI / 2);
      const roof = new THREE.Mesh(roofGeom, mats.brass);
      roof.position.set(0, 3.8, 0);
      coach.add(roof);

      const winMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const winGeom = new THREE.PlaneGeometry(0.95, 0.85);

      const winOffsetsZ = [-2.6, -1.3, 0.0, 1.3, 2.6];
      for (let z of winOffsetsZ) {
        const wL = new THREE.Mesh(winGeom, winMat);
        wL.position.set(-1.52, 2.6, z);
        wL.rotateY(-Math.PI / 2);
        coach.add(wL);

        const wR = new THREE.Mesh(winGeom, winMat);
        wR.position.set(1.52, 2.6, z);
        wR.rotateY(Math.PI / 2);
        coach.add(wR);
      }

      const wheelGeom = new THREE.CylinderGeometry(0.75, 0.75, 0.28, 18);
      wheelGeom.rotateZ(Math.PI / 2);
      const bogeysZ = [-2.4, 2.4];
      for (let bz of bogeysZ) {
        const wL = new THREE.Mesh(wheelGeom, mats.iron);
        wL.position.set(-1.25, 0.75, bz);
        coach.add(wL);
        const wR = new THREE.Mesh(wheelGeom, mats.iron);
        wR.position.set(1.25, 0.75, bz);
        coach.add(wR);
      }

      return coach;
    }

    // ======================================================================
    // UNIFIED TRACK POSITION & PHYSICS UPDATE
    // ======================================================================
    updateTrainPositions(delta) {
      if (!this.activeTrackCurve || !this.locomotiveGroup) return;

      const curve = this.activeTrackCurve;
      const ptLoco = curve.getPointAt(Math.min(0.999, Math.max(0.001, this.trainProgress)));
      const tanLoco = curve.getTangentAt(Math.min(0.999, Math.max(0.001, this.trainProgress))).normalize();

      this.locomotiveGroup.position.copy(ptLoco);
      this.locomotiveGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tanLoco);

      const uTender = Math.max(0.001, this.trainProgress - 0.024);
      const ptTender = curve.getPointAt(uTender);
      const tanTender = curve.getTangentAt(uTender).normalize();

      this.tenderGroup.position.copy(ptTender);
      this.tenderGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tanTender);

      const coachOffsets = [0.054, 0.088];
      for (let i = 0; i < this.carriages.length; i++) {
        const uCoach = Math.max(0.001, this.trainProgress - coachOffsets[i]);
        const ptCoach = curve.getPointAt(uCoach);
        const tanCoach = curve.getTangentAt(uCoach).normalize();

        this.carriages[i].position.copy(ptCoach);
        this.carriages[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tanCoach);
      }

      if (this.trainSpeed > 0.00001) {
        this.wheelAngle += (this.trainSpeed * delta * 24.0) / this.wheelRadius;

        for (let wheel of this.driveWheels) {
          wheel.rotation.x = this.wheelAngle;
        }

        const crankR = 0.55;
        const crankX = Math.sin(this.wheelAngle) * crankR;
        const crankY = Math.cos(this.wheelAngle) * crankR;

        for (let rod of this.sideRods) {
          rod.position.y = 1.0 + crankY;
          rod.position.z = 1.4 + crankX;
        }
      }
    }

    // ======================================================================
    // MARINE LIFE & STATION LIGHT ANIMATION
    // ======================================================================
    updateMarineLife(delta, time) {
      if (this.currentScene !== 'aquarium' && this.currentScene !== 'earth') return;
      if (!this.aquariumCurve) return;

      for (let fish of this.fishList) {
        const u = fish.userData;
        u.orbitAngle += u.orbitSpeed * delta * 0.7;

        const ptCenter = this.aquariumCurve.getPointAt(u.uCenter);
        const x = ptCenter.x + Math.cos(u.orbitAngle) * u.orbitRadius;
        const y = ptCenter.y + u.heightOffset + Math.sin(time * 1.5 + u.tailWagPhase) * 1.8;
        const z = ptCenter.z + Math.sin(u.orbitAngle) * u.orbitRadius;

        const prevPos = fish.position.clone();
        fish.position.set(x, y, z);

        const velocity = new THREE.Vector3().subVectors(fish.position, prevPos);
        if (velocity.lengthSq() > 0.0001) {
          velocity.normalize();
          fish.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), velocity);
        }

        if (fish.userData.tailJoint) {
          fish.userData.tailJoint.rotation.y = Math.sin(time * u.tailWagSpeed + u.tailWagPhase) * 0.45;
        }
      }

      for (let jf of this.jellyfishList) {
        const u = jf.userData;
        const pulse = Math.sin(time * u.pulseSpeed + u.pulsePhase);
        const expansion = Math.max(0, pulse);

        if (jf.userData.bellMesh) {
          jf.userData.bellMesh.scale.set(
            1.0 - expansion * 0.18,
            1.0 + expansion * 0.32,
            1.0 - expansion * 0.18
          );
        }

        jf.position.y = u.baseY + Math.sin(time * u.driftSpeed + u.pulsePhase) * 3.5;

        for (let t = 0; t < jf.userData.tentacles.length; t++) {
          const line = jf.userData.tentacles[t];
          const posAttr = line.geometry.attributes.position;
          for (let p = 1; p < posAttr.count; p++) {
            const wave = Math.sin(time * 2.2 - p * 0.7 + t) * 0.22;
            posAttr.setX(p, posAttr.getX(0) + wave);
          }
          posAttr.needsUpdate = true;
        }
      }

      for (let ray of this.causticRays) {
        ray.material.opacity = ray.userData.baseOpacity + Math.sin(time * 1.8 + ray.userData.seed) * 0.05;
        ray.rotation.z = Math.sin(time * 0.6 + ray.userData.seed) * 0.04;
      }

      for (let kelp of this.kelpFronds) {
        kelp.rotation.z = Math.sin(time * 1.2 + kelp.userData.phase) * 0.16;
      }

      if (this.marineSnow) {
        const posAttr = this.marineSnow.geometry.attributes.position;
        for (let i = 1; i < posAttr.count; i += 3) {
          let y = posAttr.getY(i) - delta * 2.2;
          if (y < -115) y = -60;
          posAttr.setY(i, y);
        }
        posAttr.needsUpdate = true;
      }
    }

    updateStationAtmosphere(delta, time) {
      if (this.currentScene !== 'station') return;

      for (let item of this.stationLanterns) {
        const flicker = Math.sin(time * 2.4 + item.seed) * 0.12;
        item.light.intensity = item.baseIntensity + flicker;
      }

      if (this.stationMist) {
        const posAttr = this.stationMist.geometry.attributes.position;
        for (let i = 0; i < posAttr.count; i++) {
          let z = posAttr.getZ(i) + delta * 1.8;
          if (z > -1840) z = -2220;
          posAttr.setZ(i, z);
        }
        posAttr.needsUpdate = true;
      }

      if (this.trainState === 'book_revealed' && this.bookCoverMat) {
        const sheen = Math.sin(time * 2.0) * 0.08 + (this.bookHovered ? 0.45 : 0.22);
        this.bookCoverMat.emissiveIntensity = sheen;
      }
    }

    // ======================================================================
    // EVENT BINDINGS & USER INTERACTION (Task 5 Book Click & Hover)
    // ======================================================================
    bindEvents() {
      const handlePointer = (clientX, clientY) => {
        const nx = (clientX / window.innerWidth) * 2 - 1;
        const ny = -(clientY / window.innerHeight) * 2 + 1;
        this.mouse.targetX = nx * 24;
        this.mouse.targetY = ny * 18;
        this.pointer.x = nx;
        this.pointer.y = ny;

        if (this.trainState === 'book_revealed' && this.bookGroup) {
          this.raycaster.setFromCamera(this.pointer, this.camera);
          const intersects = this.raycaster.intersectObjects(this.bookGroup.children, true);
          if (intersects.length > 0) {
            this.bookHovered = true;
            this.container.style.cursor = 'pointer';
          } else {
            this.bookHovered = false;
            this.container.style.cursor = 'default';
          }
        }
      };

      window.addEventListener('mousemove', (e) => {
        handlePointer(e.clientX, e.clientY);
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (e.touches.length > 0) {
          handlePointer(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      const triggerEngagement = (e) => {
        if (e.target.closest('button, a, .modal-backdrop, .lightbox-backdrop, .goodbye-container, input, select')) {
          return;
        }

        if (this.trainState === 'book_revealed' && this.bookGroup) {
          const rect = this.renderer.domElement.getBoundingClientRect();
          const clientX = e.clientX || (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : 0);
          const clientY = e.clientY || (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientY : 0);
          const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
          const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
          this.pointer.x = nx;
          this.pointer.y = ny;

          this.raycaster.setFromCamera(this.pointer, this.camera);
          const intersects = this.raycaster.intersectObjects(this.bookGroup.children, true);
          if (intersects.length > 0) {
            this.triggerBookDiscovery();
            return;
          }
        }

        this.engageGalaxy();
      };

      this.renderer.domElement.addEventListener('click', triggerEngagement);
      window.addEventListener('click', triggerEngagement);

      window.addEventListener('resize', () => {
        this.onResize();
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          if (this.animId) cancelAnimationFrame(this.animId);
        } else {
          this.clock.start();
          this.animate();
        }
      });
    }

    triggerBookDiscovery() {
      this.playBookSelectChime();

      if (this.bookCoverMat) {
        this.bookCoverMat.emissive.setHex(0xfef08a);
        this.bookCoverMat.emissiveIntensity = 0.9;
        setTimeout(() => {
          if (this.bookCoverMat) {
            this.bookCoverMat.emissive.setHex(0xd97706);
            this.bookCoverMat.emissiveIntensity = 0.35;
          }
        }, 550);
      }

      const beaconText = document.getElementById('galaxyBeaconText');
      if (beaconText) {
        beaconText.innerHTML = '<span class="status-dot-active">✦</span> Mysterious Book Inspected · Awaiting Final Chapter (Task 6)';
      }

      const eventDetail = {
        title: "Commander's Memory",
        state: "closed_ready_for_puzzle",
        timestamp: Date.now()
      };
      window.dispatchEvent(new CustomEvent('book:discovered', { detail: eventDetail }));
      console.log('[MilkyWay] Mysterious Book inspected by user:', eventDetail);
    }

    onResize() {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    }

    engageGalaxy() {
      if (this.isEngaged && (this.trainState === 'book_revealed' || this.trainState === 'station_parked')) {
        this.resetView();
        return;
      }

      this.isEngaged = true;
      this.departureTimeline = 0.0;
      this.trainState = 'approaching';
      this.currentScene = 'milkyway';
      this.activeTrackCurve = this.milkyWayCurve;
      this.trainProgress = 0.075;

      if (!this.chimePlayed) {
        this.playStarlightChime();
        this.chimePlayed = true;
      }

      const beacon = document.getElementById('galaxyBeacon');
      const beaconText = document.getElementById('galaxyBeaconText');
      if (beacon) beacon.classList.add('engaged');
      if (beaconText) {
        beaconText.innerHTML = '<span class="status-dot-active">✦</span> Celestial Locomotive Awakened';
      }

      const eventDetail = {
        action: 'train_departure_initiated',
        startCoord: this.trainProgress,
        timestamp: Date.now()
      };
      window.dispatchEvent(new CustomEvent('train:departure_initiated', { detail: eventDetail }));
      if (typeof this.options.onEngage === 'function') {
        this.options.onEngage(eventDetail);
      }
    }

    resetView() {
      this.isEngaged = false;
      this.trainState = 'parked';
      this.currentScene = 'milkyway';
      this.activeTrackCurve = this.milkyWayCurve;
      this.trainProgress = 0.075;
      this.targetSpeed = 0.0;
      this.trainSpeed = 0.0;
      this.chimePlayed = false;
      this.oceanSoundPlayed = false;
      this.stationArrivalSoundPlayed = false;
      this.gateUnlockSoundPlayed = false;
      this.stationStopTimer = 0.0;
      this.gateOpenProgress = 0.0;
      this.gateApproachTimer = 0.0;

      if (this.leftGateHinge) this.leftGateHinge.rotation.y = 0;
      if (this.rightGateHinge) this.rightGateHinge.rotation.y = 0;

      this.targetCamPos = Object.assign({}, this.baseCamPos);
      this.targetLookAt = { x: 0, y: 0, z: 0 };

      if (this.headlightSpot) this.headlightSpot.intensity = 0;
      if (this.headlightLensMat) this.headlightLensMat.emissive.setHex(0x000000);
      if (this.coneMat) this.coneMat.opacity = 0;

      this.scene.fog.color.setHex(0x030614);
      this.scene.fog.density = 0.0016;
      if (this.ambientLight) {
        this.ambientLight.color.setHex(0x1e1b4b);
        this.ambientLight.intensity = 1.25;
      }

      const beacon = document.getElementById('galaxyBeacon');
      const beaconText = document.getElementById('galaxyBeaconText');
      const coords = document.getElementById('galaxyCoords');
      if (beacon) beacon.classList.remove('engaged');
      if (beaconText) {
        beaconText.innerHTML = '✦ Touch the Milky Way to explore';
      }
      if (coords) {
        coords.textContent = 'Sector 04 · Perseus Arm Outer Rim';
      }
      this.container.style.cursor = 'default';
    }

    playStarlightChime() {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880.00, ctx.currentTime + 0.4);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 1.9);
      } catch (e) {}
    }

    playOceanDepthChime() {
      if (this.oceanSoundPlayed) return;
      this.oceanSoundPlayed = true;

      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(110.0, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(73.42, ctx.currentTime + 3.2);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(320, ctx.currentTime);
        filter.frequency.linearRampToValueAtTime(160, ctx.currentTime + 3.2);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 4.5);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 4.6);
      } catch (e) {}
    }

    playStationArrivalSigh() {
      if (this.stationArrivalSoundPlayed) return;
      this.stationArrivalSoundPlayed = true;

      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440.0, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(329.63, ctx.currentTime + 1.2);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.3);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 3.3);
      } catch (e) {}
    }

    playGateUnlockSound() {
      if (this.gateUnlockSoundPlayed) return;
      this.gateUnlockSoundPlayed = true;

      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220.0, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(146.83, ctx.currentTime + 0.8);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, ctx.currentTime);
        filter.frequency.linearRampToValueAtTime(220, ctx.currentTime + 1.0);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.10, ctx.currentTime + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.4);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 2.5);
      } catch (e) {}
    }

    playBookSelectChime() {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(659.25, ctx.currentTime);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.2);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);

        osc1.start();
        osc2.start(ctx.currentTime + 0.08);
        osc1.stop(ctx.currentTime + 2.3);
        osc2.stop(ctx.currentTime + 2.3);
      } catch (e) {}
    }

    // ======================================================================
    // UNIFIED CINEMATIC ANIMATION LOOP (Tasks 1, 2, 3, 4 & 5)
    // ======================================================================
    animate() {
      this.animId = requestAnimationFrame(() => this.animate());

      const delta = Math.min(0.05, this.clock.getDelta());
      const time = this.clock.getElapsedTime();

      // Galaxy shader animation
      if (this.galaxyPoints && this.galaxyPoints.material.uniforms) {
        this.galaxyPoints.material.uniforms.uTime.value = time;
      }
      if (this.coreGlowMesh) {
        const pulse = Math.sin(time * 0.9) * 0.04 + 0.18;
        this.coreGlowMesh.material.opacity = pulse;
      }

      // Earth rotation and cloud drift (Task 3 Scene A)
      if (this.earthMesh) {
        this.earthMesh.rotation.y += 0.0008;
      }
      if (this.cloudMesh) {
        this.cloudMesh.rotation.y += 0.0012;
      }

      // Marine life animation (Task 3 Scene C)
      this.updateMarineLife(delta, time);

      // Station atmosphere & lantern breathing (Task 4 & 5)
      this.updateStationAtmosphere(delta, time);

      // ====================================================================
      // CINEMATIC JOURNEY STATE MACHINE
      // ====================================================================
      if (this.isEngaged) {
        this.departureTimeline += delta;

        // Stage 1: Camera Approach (0s - 2.2s)
        if (this.departureTimeline < 2.2) {
          const ptLoco = this.locomotiveGroup.position;
          this.targetCamPos = {
            x: ptLoco.x + 14.0,
            y: ptLoco.y + 4.5,
            z: ptLoco.z + 18.0
          };
          this.targetLookAt = {
            x: ptLoco.x,
            y: ptLoco.y + 1.8,
            z: ptLoco.z
          };
        }
        // Stage 2: Headlights Ignite & Steam/Starlight Priming (2.2s - 4.2s)
        else if (this.departureTimeline >= 2.2 && this.departureTimeline < 4.2) {
          this.trainState = 'igniting';
          const igniteProgress = (this.departureTimeline - 2.2) / 2.0;

          if (this.headlightSpot) {
            this.headlightSpot.intensity = igniteProgress * 3.8;
          }
          if (this.headlightLensMat) {
            this.headlightLensMat.emissive.setHex(0xfff7ed);
            this.headlightLensMat.emissiveIntensity = igniteProgress * 2.5;
          }
          if (this.coneMat) {
            this.coneMat.opacity = igniteProgress * 0.28;
          }

          this.locomotiveGroup.position.y += Math.sin(time * 18.0) * 0.015;

          const beaconText = document.getElementById('galaxyBeaconText');
          if (beaconText && !beaconText.dataset.ignited) {
            beaconText.dataset.ignited = 'true';
            beaconText.innerHTML = '<span class="status-dot-active">✦</span> Headlights Primed · Boiler Pressure Rising';
          }
        }
        // Stage 3: Milky Way Cruising (Task 1 & 2)
        else if (this.currentScene === 'milkyway') {
          if (this.trainState !== 'cruising') {
            this.trainState = 'cruising';
            const beaconText = document.getElementById('galaxyBeaconText');
            if (beaconText) {
              beaconText.innerHTML = '<span class="status-dot-active">✦</span> Traversing the Outer Milky Way...';
            }
          }

          this.targetSpeed = 0.042;
          this.trainSpeed += (this.targetSpeed - this.trainSpeed) * (delta * 0.85);
          this.trainProgress += this.trainSpeed * delta;

          if (this.trainProgress >= 0.96) {
            this.currentScene = 'earth';
            this.trainState = 'earth_approach';
            this.activeTrackCurve = this.earthCurve;
            this.trainProgress = 0.02;

            const coords = document.getElementById('galaxyCoords');
            if (coords) coords.textContent = 'Sector 03 · Terran Orbit · Sol System · Distance: 12,400 km';
            const beaconText = document.getElementById('galaxyBeaconText');
            if (beaconText) beaconText.innerHTML = '<span class="status-dot-active">✦</span> Approaching Planet Earth';

            window.dispatchEvent(new CustomEvent('train:scene_transition', {
              detail: { scene: 'earth_approach' }
            }));
          }

          const ptLoco = this.locomotiveGroup.position;
          const tanLoco = this.activeTrackCurve.getTangentAt(Math.min(0.999, this.trainProgress)).normalize();
          const side = new THREE.Vector3().crossVectors(tanLoco, new THREE.Vector3(0, 1, 0)).normalize();

          this.targetCamPos = {
            x: ptLoco.x + side.x * 18.0 + tanLoco.x * -12.0,
            y: ptLoco.y + 8.5,
            z: ptLoco.z + side.z * 18.0 + tanLoco.z * -12.0
          };
          this.targetLookAt = {
            x: ptLoco.x + tanLoco.x * 25.0,
            y: ptLoco.y + 2.0,
            z: ptLoco.z + tanLoco.z * 25.0
          };
        }
        // Stage 4: Earth Approach & Orbital Swoop (Task 3 Scene A)
        else if (this.currentScene === 'earth') {
          this.targetSpeed = 0.038;
          this.trainSpeed += (this.targetSpeed - this.trainSpeed) * (delta * 0.85);
          this.trainProgress += this.trainSpeed * delta;

          if (this.trainProgress >= 0.95) {
            this.currentScene = 'aquarium';
            this.trainState = 'aquarium_tunnel';
            this.activeTrackCurve = this.aquariumCurve;
            this.trainProgress = 0.05;

            this.playOceanDepthChime();

            const coords = document.getElementById('galaxyCoords');
            if (coords) coords.textContent = 'Deep Oceanic Trench · Pacific Subsurface Marine Facility · Depth: 340m';
            const beaconText = document.getElementById('galaxyBeaconText');
            if (beaconText) beaconText.innerHTML = '<span class="status-dot-active">✦</span> Gliding Through The Aquarium Tunnel';

            window.dispatchEvent(new CustomEvent('train:scene_transition', {
              detail: { scene: 'aquarium_tunnel' }
            }));
          }

          const ptLoco = this.locomotiveGroup.position;
          const tanLoco = this.activeTrackCurve.getTangentAt(Math.min(0.999, this.trainProgress)).normalize();
          const side = new THREE.Vector3().crossVectors(tanLoco, new THREE.Vector3(0, 1, 0)).normalize();

          this.targetCamPos = {
            x: ptLoco.x + side.x * 22.0 + tanLoco.x * -16.0,
            y: ptLoco.y + 12.0,
            z: ptLoco.z + side.z * 22.0 + tanLoco.z * -16.0
          };
          this.targetLookAt = {
            x: this.earthGroup.position.x * 0.4 + ptLoco.x * 0.6,
            y: this.earthGroup.position.y * 0.3 + ptLoco.y * 0.7,
            z: this.earthGroup.position.z * 0.4 + ptLoco.z * 0.6
          };
        }
        // Stage 5: Underwater Aquarium Voyage & Exit (Task 3 & 4)
        else if (this.currentScene === 'aquarium') {
          this.targetSpeed = 0.034;
          this.trainSpeed += (this.targetSpeed - this.trainSpeed) * (delta * 0.85);
          this.trainProgress += this.trainSpeed * delta;

          this.scene.fog.color.lerp(new THREE.Color(0x011b33), 0.04);
          this.scene.fog.density = 0.0035;
          if (this.ambientLight) {
            this.ambientLight.color.lerp(new THREE.Color(0x0284c7), 0.04);
            this.ambientLight.intensity = 1.45;
          }

          if (this.trainProgress >= 0.94) {
            this.currentScene = 'station';
            this.trainState = 'station_approach';
            this.activeTrackCurve = this.stationCurve;
            this.trainProgress = 0.02;

            const coords = document.getElementById('galaxyCoords');
            if (coords) coords.textContent = 'Terminus Stellae · The Final Station · Platform Track 01';
            const beaconText = document.getElementById('galaxyBeaconText');
            if (beaconText) beaconText.innerHTML = '<span class="status-dot-active">✦</span> Approaching Terminus Stellae';

            window.dispatchEvent(new CustomEvent('train:scene_transition', {
              detail: { scene: 'station_approach' }
            }));
          }

          const ptLoco = this.locomotiveGroup.position;
          const tanLoco = this.activeTrackCurve.getTangentAt(Math.min(0.999, this.trainProgress)).normalize();
          const side = new THREE.Vector3().crossVectors(tanLoco, new THREE.Vector3(0, 1, 0)).normalize();

          this.targetCamPos = {
            x: ptLoco.x + side.x * 16.0 + tanLoco.x * -10.0,
            y: ptLoco.y + 6.0,
            z: ptLoco.z + side.z * 16.0 + tanLoco.z * -10.0
          };
          this.targetLookAt = {
            x: ptLoco.x + tanLoco.x * 20.0,
            y: ptLoco.y + 1.5,
            z: ptLoco.z + tanLoco.z * 20.0
          };
        }
        // Stage 6: Final Station Arrival, Gate Opening & Book Discovery (Task 4 & 5)
        else if (this.currentScene === 'station') {
          this.scene.fog.color.lerp(new THREE.Color(0x0f172a), 0.05);
          this.scene.fog.density = 0.0022;
          if (this.ambientLight) {
            this.ambientLight.color.lerp(new THREE.Color(0xfef08a), 0.03);
            this.ambientLight.intensity = 1.35;
          }

          // Train deceleration along platform
          if (this.trainProgress < 0.72) {
            this.targetSpeed = 0.022 * (1.0 - (this.trainProgress / 0.72) * 0.65);
            this.trainSpeed += (this.targetSpeed - this.trainSpeed) * (delta * 1.2);
            this.trainProgress += this.trainSpeed * delta;

            const ptLoco = this.locomotiveGroup.position;
            const tanLoco = this.activeTrackCurve.getTangentAt(Math.min(0.999, this.trainProgress)).normalize();
            const side = new THREE.Vector3().crossVectors(tanLoco, new THREE.Vector3(0, 1, 0)).normalize();

            this.targetCamPos = {
              x: ptLoco.x + side.x * 24.0 + tanLoco.x * -14.0,
              y: ptLoco.y + 7.5,
              z: ptLoco.z + side.z * 24.0 + tanLoco.z * -14.0
            };
            this.targetLookAt = {
              x: ptLoco.x + tanLoco.x * 28.0,
              y: ptLoco.y + 4.5,
              z: ptLoco.z + tanLoco.z * 28.0
            };
          } else if (this.trainProgress < 0.88) {
            this.trainState = 'station_arrival';
            this.targetSpeed = 0.003;
            this.trainSpeed += (this.targetSpeed - this.trainSpeed) * (delta * 1.6);
            this.trainProgress += this.trainSpeed * delta;

            const ptLoco = this.locomotiveGroup.position;
            const tanLoco = this.activeTrackCurve.getTangentAt(Math.min(0.999, this.trainProgress)).normalize();
            const side = new THREE.Vector3().crossVectors(tanLoco, new THREE.Vector3(0, 1, 0)).normalize();

            this.targetCamPos = {
              x: ptLoco.x + side.x * 24.0 + tanLoco.x * -14.0,
              y: ptLoco.y + 7.5,
              z: ptLoco.z + side.z * 24.0 + tanLoco.z * -14.0
            };
            this.targetLookAt = {
              x: ptLoco.x + tanLoco.x * 28.0,
              y: ptLoco.y + 4.5,
              z: ptLoco.z + tanLoco.z * 28.0
            };
          } else {
            // Train fully stopped
            if (this.trainState === 'station_arrival') {
              this.trainState = 'station_parked';
              this.trainSpeed = 0.0;
              this.playStationArrivalSigh();

              if (this.headlightSpot) this.headlightSpot.intensity = 1.4;
              if (this.coneMat) this.coneMat.opacity = 0.08;

              const beaconText = document.getElementById('galaxyBeaconText');
              if (beaconText) {
                beaconText.innerHTML = '<span class="status-dot-active">✦</span> Terminus Stellae · Arrival Completed';
              }
            }

            // Post-arrival quiet moment -> Gate approach (Task 5)
            if (this.trainState === 'station_parked') {
              this.stationStopTimer += delta;
              if (this.stationStopTimer >= 2.8) {
                this.trainState = 'gate_approaching';
                const beaconText = document.getElementById('galaxyBeaconText');
                if (beaconText) {
                  beaconText.innerHTML = '<span class="status-dot-active">✦</span> Destination Beyond The Platform Beckons...';
                }
              }
            }
            // Gate approach camera glide
            else if (this.trainState === 'gate_approaching') {
              this.gateApproachTimer += delta;

              const gatePos = this.closedGateGroup.position;
              this.targetCamPos = {
                x: gatePos.x - 4.5,
                y: gatePos.y + 11.5,
                z: gatePos.z + 32.0
              };
              this.targetLookAt = {
                x: gatePos.x,
                y: gatePos.y + 12.0,
                z: gatePos.z
              };

              if (this.gateApproachTimer >= 3.2) {
                this.trainState = 'gate_opening';
                this.playGateUnlockSound();
                const beaconText = document.getElementById('galaxyBeaconText');
                if (beaconText) {
                  beaconText.innerHTML = '<span class="status-dot-active">✦</span> The Celestial Sanctuary Unlocks...';
                }
              }
            }
            // Gate opening kinematic animation
            else if (this.trainState === 'gate_opening') {
              this.gateOpenProgress += delta * 0.32;
              const openEase = Math.min(1.0, this.gateOpenProgress);
              const angle = Math.sin(openEase * Math.PI * 0.5) * (Math.PI * 0.44);

              if (this.leftGateHinge) this.leftGateHinge.rotation.y = -angle;
              if (this.rightGateHinge) this.rightGateHinge.rotation.y = angle;

              // Camera glides through portal into the sanctuary
              const gatePos = this.closedGateGroup.position;
              this.targetCamPos = {
                x: gatePos.x - 2.0,
                y: gatePos.y + 10.5,
                z: gatePos.z + 18.0 - openEase * 22.0
              };
              this.targetLookAt = {
                x: gatePos.x,
                y: gatePos.y + 8.8,
                z: gatePos.z - 32.0
              };

              if (openEase >= 1.0) {
                this.trainState = 'book_revealed';
                const coords = document.getElementById('galaxyCoords');
                if (coords) coords.textContent = 'Sanctuary of Memories · Reading Chamber';
                const beaconText = document.getElementById('galaxyBeaconText');
                if (beaconText) {
                  beaconText.innerHTML = '<span class="status-dot-active">✦</span> The Mysterious Book Discovered · Click or Touch the Book';
                }
              }
            }
            // Mysterious Book Revealed — Intimate Framing & Interactive Inspection
            else if (this.trainState === 'book_revealed') {
              const gatePos = this.closedGateGroup.position;
              this.targetCamPos = {
                x: gatePos.x - 0.2,
                y: gatePos.y + 10.8,
                z: gatePos.z - 18.5
              };
              this.targetLookAt = {
                x: gatePos.x,
                y: gatePos.y + 8.8,
                z: gatePos.z - 32.0
              };
            }
          }
        }

        this.updateTrainPositions(delta);
      }

      // Smooth Camera Damping & Interactive Look-Around
      this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.045;
      this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.045;

      const camTargetX = this.targetCamPos.x + this.mouse.x * (this.trainState === 'book_revealed' ? 0.35 : 1.4);
      const camTargetY = this.targetCamPos.y + this.mouse.y * (this.trainState === 'book_revealed' ? 0.35 : 1.4);
      const camTargetZ = this.targetCamPos.z;

      const camLerp = this.trainState === 'parked' ? 0.045 : 0.055;
      this.camera.position.x += (camTargetX - this.camera.position.x) * camLerp;
      this.camera.position.y += (camTargetY - this.camera.position.y) * camLerp;
      this.camera.position.z += (camTargetZ - this.camera.position.z) * camLerp;

      this.currentLookAt.x += (this.targetLookAt.x - this.currentLookAt.x) * camLerp;
      this.currentLookAt.y += (this.targetLookAt.y - this.currentLookAt.y) * camLerp;
      this.currentLookAt.z += (this.targetLookAt.z - this.currentLookAt.z) * camLerp;

      this.camera.lookAt(this.currentLookAt.x, this.currentLookAt.y, this.currentLookAt.z);

      this.renderer.render(this.scene, this.camera);
    }

    // ======================================================================
    // 2D CANVAS FALLBACK
    // ======================================================================
    initCanvasFallback() {
      const canvas = document.createElement('canvas');
      canvas.id = 'milkyWayCanvas';
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.zIndex = '1';
      this.container.appendChild(canvas);

      const ctx = canvas.getContext('2d');
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener('resize', resize);

      const stars = [];
      for (let i = 0; i < 400; i++) {
        stars.push({
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: Math.random() * 1.8 + 0.5,
          alpha: Math.random()
        });
      }

      const loop = () => {
        ctx.fillStyle = '#030511';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        for (let s of stars) {
          s.alpha += (Math.random() - 0.5) * 0.02;
          s.alpha = Math.max(0.2, Math.min(1.0, s.alpha));
          ctx.fillStyle = `rgba(216, 180, 254, ${s.alpha})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        requestAnimationFrame(loop);
      };
      loop();
    }
  }

  // Export globally
  window.MilkyWayGalaxy = MilkyWayGalaxy;
})();