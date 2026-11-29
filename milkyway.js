/**
 * ==========================================================================
 * THE FINAL JOURNEY — SCENE 1 & 2: THE MILKY WAY GALAXY & TRAIN DEPARTURE
 * Photorealistic, High-Performance WebGL Spiral Galaxy & Cinematic Train Simulation
 * Optimized for AMD Ryzen 7320U (Radeon 610M) & Mobile devices.
 * ==========================================================================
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
        starCount: 52000,
        coreCount: 14000,
        dustCount: 9000,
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
        this.options.starCount = 28000;
        this.options.coreCount = 8000;
        this.options.dustCount = 5000;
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

      // Base camera positioning (Cinematic oblique perspective from Task 1)
      this.baseCamPos = { x: 28, y: 155, z: 275 };
      this.targetCamPos = Object.assign({}, this.baseCamPos);
      this.targetLookAt = { x: 0, y: 0, z: 0 };
      this.currentLookAt = { x: 0, y: 0, z: 0 };

      // ======================================================================
      // TASK 2: TRAIN & SPACE RAILWAY STATE
      // ======================================================================
      this.railwayCurve = null;
      this.railwayGroup = null;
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

      // Departure Timeline & Physics
      this.trainState = 'parked'; // 'parked' | 'approaching' | 'igniting' | 'accelerating' | 'cruising'
      this.trainProgress = 0.075;  // Initial resting station coordinate along track curve
      this.trainSpeed = 0.0;
      this.targetSpeed = 0.0;
      this.wheelAngle = 0.0;
      this.departureTimeline = 0.0;
      this.wheelRadius = 2.4;
      this.chimePlayed = false;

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
        // Task 2: Build the integrated space railway and locomotive
        this.createSpaceRailway();
        this.createCinematicTrain();
        this.bindEvents();
        this.animate();
        console.log('[MilkyWay] Photorealistic galaxy & cinematic train initialized.');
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

      this.camera = new THREE.PerspectiveCamera(52, width / height, 1, 3500);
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

      // Soft ambient celestial lighting for physical materials
      const ambientLight = new THREE.AmbientLight(0x1e1b4b, 1.2);
      this.scene.add(ambientLight);

      // Distant directional galactic light from the core
      const coreLight = new THREE.DirectionalLight(0xfef08a, 1.6);
      coreLight.position.set(0, 15, 0);
      this.scene.add(coreLight);

      // Fill light from upper disc
      const discFillLight = new THREE.DirectionalLight(0xa5f3fc, 0.9);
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

      let idx = 0;

      // 1. Bulge / Core Stars (14,000 older population stars)
      for (let i = 0; i < this.options.coreCount; i++) {
        const u = Math.random();
        const r = Math.pow(u, 2.2) * (radius * 0.32);
        const theta = Math.random() * Math.PI * 2;
        const z = (Math.random() - 0.5) * (this.options.galaxyHeight * 1.6) * (1 - r / (radius * 0.35));

        positions[idx * 3]     = Math.cos(theta) * r;
        positions[idx * 3 + 1] = z;
        positions[idx * 3 + 2] = Math.sin(theta) * r;

        const tempColor = new THREE.Color();
        const t = Math.random();
        if (t < 0.45) {
          tempColor.copy(colorGoldCore).lerp(colorAmberCore, Math.random());
        } else if (t < 0.8) {
          tempColor.copy(colorAmberCore).lerp(colorDeepWarm, Math.random() * 0.7);
        } else {
          tempColor.copy(colorPureWhite);
        }

        colors[idx * 3]     = tempColor.r;
        colors[idx * 3 + 1] = tempColor.g;
        colors[idx * 3 + 2] = tempColor.b;

        sizes[idx] = Math.random() * 2.8 + 0.8;
        twinkleSeeds[idx] = Math.random() * 100.0;
        orbitalSpeeds[idx] = (0.28 / Math.max(12, r)) * 14.0;

        idx++;
      }

      // 2. Disk & Spiral Arm Stars (Logarithmic spiral density)
      for (let i = 0; i < this.options.starCount; i++) {
        const u = Math.random();
        const r = Math.pow(u, 0.95) * radius + 12;
        const armIndex = i % arms;
        const armAngle = (armIndex * (Math.PI * 2 / arms));
        const theta = armAngle + Math.log(r / 10) * swirl;

        const spreadOffset = (Math.pow(Math.random(), 2.2) * (Math.random() < 0.5 ? 1 : -1)) * (r * armSpread);
        const diskAngle = theta + (spreadOffset / r);

        const verticalSpread = (this.options.galaxyHeight * 0.7) * (0.35 + (r / radius) * 0.65);
        const z = (Math.random() - 0.5) * verticalSpread * Math.pow(Math.random(), 1.6);

        positions[idx * 3]     = Math.cos(diskAngle) * r;
        positions[idx * 3 + 1] = z;
        positions[idx * 3 + 2] = Math.sin(diskAngle) * r;

        const tempColor = new THREE.Color();
        const randChoice = Math.random();

        if (randChoice < 0.55) {
          tempColor.copy(colorBlueWhite).lerp(colorCyanWhite, Math.random() * 0.6);
        } else if (randChoice < 0.85) {
          tempColor.copy(colorPureWhite);
        } else {
          tempColor.copy(colorGoldCore);
        }

        colors[idx * 3]     = tempColor.r;
        colors[idx * 3 + 1] = tempColor.g;
        colors[idx * 3 + 2] = tempColor.b;

        sizes[idx] = Math.random() * 2.4 + 0.6;
        twinkleSeeds[idx] = Math.random() * 100.0;
        orbitalSpeeds[idx] = (0.35 / Math.sqrt(r)) * 18.0;

        idx++;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('twinkleSeed', new THREE.BufferAttribute(twinkleSeeds, 1));
      geometry.setAttribute('speed', new THREE.BufferAttribute(orbitalSpeeds, 1));

      const vertexShader = `
        uniform float uTime;
        uniform float uScale;
        attribute vec3 color;
        attribute float size;
        attribute float twinkleSeed;
        attribute float speed;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;

          float currentAngle = uTime * speed * 0.015;
          float cosA = cos(currentAngle);
          float sinA = sin(currentAngle);

          vec3 rotatedPos = position;
          rotatedPos.x = position.x * cosA - position.z * sinA;
          rotatedPos.z = position.x * sinA + position.z * cosA;

          vec4 mvPosition = modelViewMatrix * vec4(rotatedPos, 1.0);
          gl_Position = projectionMatrix * mvPosition;

          float dist = -mvPosition.z;
          gl_PointSize = clamp(size * (280.0 / dist) * uScale, 1.0, 26.0);

          float twinkle = sin(uTime * 2.5 + twinkleSeed) * 0.25 + 0.75;
          vAlpha = clamp(twinkle, 0.4, 1.0);
        }
      `;

      const fragmentShader = `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vec2 coord = gl_PointCoord - vec2(0.5);
          float distSq = dot(coord, coord);
          if (distSq > 0.25) discard;

          float coreIntensity = exp(-distSq * 18.0);
          float haloIntensity = exp(-distSq * 5.0) * 0.35;
          float finalIntensity = coreIntensity + haloIntensity;

          gl_FragColor = vec4(vColor, vAlpha * finalIntensity);
        }
      `;

      const material = new THREE.ShaderMaterial({
        vertexShader: vertexShader,
        fragmentShader: fragmentShader,
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: window.devicePixelRatio > 1 ? 1.0 : 1.15 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });

      this.galaxyPoints = new THREE.Points(geometry, material);
      this.scene.add(this.galaxyPoints);
    }

    createDustAndNebulae() {
      const dustCount = this.options.dustCount;
      const positions = new Float32Array(dustCount * 3);
      const colors = new Float32Array(dustCount * 3);
      const sizes = new Float32Array(dustCount);

      const colorDustDark = new THREE.Color(0x060713);
      const colorNebulaViolet = new THREE.Color(0x4c1d95);
      const colorNebulaCyan = new THREE.Color(0x0e7490);

      const radius = this.options.galaxyRadius * 0.85;
      const arms = this.options.arms;
      const swirl = this.options.armSwirl;

      for (let i = 0; i < dustCount; i++) {
        const u = Math.random();
        const r = Math.pow(u, 1.1) * radius + 15;
        const armIndex = i % arms;
        const armAngle = (armIndex * (Math.PI * 2 / arms));
        const theta = armAngle + Math.log(r / 10) * swirl - 0.22;

        const spread = (Math.random() - 0.5) * (r * 0.16);
        const diskAngle = theta + (spread / r);
        const z = (Math.random() - 0.5) * 16.0;

        positions[i * 3]     = Math.cos(diskAngle) * r;
        positions[i * 3 + 1] = z;
        positions[i * 3 + 2] = Math.sin(diskAngle) * r;

        const tempColor = new THREE.Color();
        if (Math.random() < 0.65) {
          tempColor.copy(colorDustDark);
        } else if (Math.random() < 0.85) {
          tempColor.copy(colorNebulaViolet).multiplyScalar(0.4);
        } else {
          tempColor.copy(colorNebulaCyan).multiplyScalar(0.35);
        }

        colors[i * 3]     = tempColor.r;
        colors[i * 3 + 1] = tempColor.g;
        colors[i * 3 + 2] = tempColor.b;

        sizes[i] = Math.random() * 22.0 + 12.0;
      }

      const dustGeom = new THREE.BufferGeometry();
      dustGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      dustGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      dustGeom.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

      const dustMat = new THREE.ShaderMaterial({
        vertexShader: `
          attribute vec3 color;
          attribute float size;
          varying vec3 vColor;
          void main() {
            vColor = color;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPos;
            gl_PointSize = size * (220.0 / -mvPos.z);
          }
        `,
        fragmentShader: `
          varying vec3 vColor;
          void main() {
            vec2 coord = gl_PointCoord - vec2(0.5);
            float dist = length(coord);
            if (dist > 0.5) discard;
            float alpha = smoothstep(0.5, 0.0, dist) * 0.28;
            gl_FragColor = vec4(vColor, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending
      });

      const dustPoints = new THREE.Points(dustGeom, dustMat);
      this.scene.add(dustPoints);
    }

    createCoreLuminance() {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      grad.addColorStop(0.2, 'rgba(251, 191, 36, 0.55)');
      grad.addColorStop(0.5, 'rgba(167, 139, 250, 0.22)');
      grad.addColorStop(0.8, 'rgba(124, 58, 237, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      this.coreGlowMesh = new THREE.Sprite(spriteMat);
      this.coreGlowMesh.scale.set(110, 85, 1);
      this.coreGlowMesh.position.set(0, 0, 0);
      this.scene.add(this.coreGlowMesh);

      const fieldCount = 1800;
      const fieldGeom = new THREE.BufferGeometry();
      const fieldPos = new Float32Array(fieldCount * 3);
      for (let i = 0; i < fieldCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos((Math.random() * 2) - 1);
        const dist = 1400 + Math.random() * 400;

        fieldPos[i * 3]     = dist * Math.sin(phi) * Math.cos(theta);
        fieldPos[i * 3 + 1] = dist * Math.sin(phi) * Math.sin(theta);
        fieldPos[i * 3 + 2] = dist * Math.cos(phi);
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

    // ======================================================================
    // TASK 2: SPACE RAILWAY ENVIRONMENT
    // Continuous 3D Catmull-Rom spline with parallel steel rails & starlight ties
    // ======================================================================
    createSpaceRailway() {
      this.railwayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-145, 24, 185),
        new THREE.Vector3(-75, 18, 125),
        new THREE.Vector3(-8, 14, 68),
        new THREE.Vector3(68, 17, 8),
        new THREE.Vector3(155, 27, -68),
        new THREE.Vector3(250, 44, -165),
        new THREE.Vector3(360, 68, -280)
      ]);

      this.railwayGroup = new THREE.Group();
      this.railwayGroup.name = 'spaceRailway';

      const samples = 220;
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

      const starlightEnergyMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending
      });

      const tieGeom = new THREE.BoxGeometry(gauge * 1.5, 0.28, 0.45);
      const tieMat = new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        metalness: 0.8,
        roughness: 0.4,
        emissive: 0x312e81,
        emissiveIntensity: 0.35
      });

      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const pt = this.railwayCurve.getPointAt(u);
        const tangent = this.railwayCurve.getTangentAt(u).normalize();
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
          this.railwayGroup.add(tieMesh);
        }
      }

      const leftCurve = new THREE.CatmullRomCurve3(leftRailPoints);
      const rightCurve = new THREE.CatmullRomCurve3(rightRailPoints);

      const railTubeGeomLeft = new THREE.TubeGeometry(leftCurve, 180, 0.14, 6, false);
      const railTubeGeomRight = new THREE.TubeGeometry(rightCurve, 180, 0.14, 6, false);

      const leftRailMesh = new THREE.Mesh(railTubeGeomLeft, steelRailMat);
      const rightRailMesh = new THREE.Mesh(railTubeGeomRight, steelRailMat);

      this.railwayGroup.add(leftRailMesh);
      this.railwayGroup.add(rightRailMesh);

      const centerLineGeom = new THREE.BufferGeometry().setFromPoints(this.railwayCurve.getPoints(140));
      const centerLine = new THREE.Line(centerLineGeom, starlightEnergyMat);
      this.railwayGroup.add(centerLine);

      this.scene.add(this.railwayGroup);
    }

    // ======================================================================
    // TASK 2: PROCEDURAL BELIEVABLE 3D LOCOMOTIVE & CARRIAGES
    // Photorealistic PBR materials, kinetic wheel linkage, headlights
    // ======================================================================
    createCinematicTrain() {
      this.trainGroup = new THREE.Group();
      this.trainGroup.name = 'celestialTrain';

      const steelDarkMat = new THREE.MeshStandardMaterial({
        color: 0x11131a,
        metalness: 0.9,
        roughness: 0.32
      });

      const brassTrimMat = new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        metalness: 0.92,
        roughness: 0.22,
        emissive: 0x854d0e,
        emissiveIntensity: 0.25
      });

      const blackIronMat = new THREE.MeshStandardMaterial({
        color: 0x090b10,
        metalness: 0.8,
        roughness: 0.55
      });

      const warmInteriorGlass = new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        emissive: 0xfef08a,
        emissiveIntensity: 0.75,
        roughness: 0.1,
        transparent: true,
        opacity: 0.92
      });

      const wheelMat = new THREE.MeshStandardMaterial({
        color: 0x222530,
        metalness: 0.88,
        roughness: 0.26
      });

      // 1. LOCOMOTIVE ENGINE
      this.locomotiveGroup = new THREE.Group();

      const boilerGeom = new THREE.CylinderGeometry(2.1, 2.1, 9.5, 24);
      boilerGeom.rotateX(Math.PI / 2);
      const boiler = new THREE.Mesh(boilerGeom, steelDarkMat);
      boiler.position.set(0, 2.6, 1.8);
      this.locomotiveGroup.add(boiler);

      for (let b = -3.2; b <= 3.6; b += 1.8) {
        const bandGeom = new THREE.TorusGeometry(2.14, 0.05, 8, 24);
        const band = new THREE.Mesh(bandGeom, brassTrimMat);
        band.position.set(0, 2.6, 1.8 + b);
        this.locomotiveGroup.add(band);
      }

      const smokeboxGeom = new THREE.CylinderGeometry(2.12, 2.12, 2.2, 24);
      smokeboxGeom.rotateX(Math.PI / 2);
      const smokebox = new THREE.Mesh(smokeboxGeom, blackIronMat);
      smokebox.position.set(0, 2.6, 6.8);
      this.locomotiveGroup.add(smokebox);

      const doorGeom = new THREE.SphereGeometry(2.05, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
      doorGeom.rotateX(Math.PI / 2);
      const door = new THREE.Mesh(doorGeom, blackIronMat);
      door.position.set(0, 2.6, 7.8);
      this.locomotiveGroup.add(door);

      const stackGeom = new THREE.CylinderGeometry(0.55, 0.42, 1.6, 16);
      const stack = new THREE.Mesh(stackGeom, brassTrimMat);
      stack.position.set(0, 5.0, 6.2);
      this.locomotiveGroup.add(stack);

      const domeGeom = new THREE.SphereGeometry(0.75, 16, 12);
      domeGeom.scale(1, 1.2, 1);
      const dome = new THREE.Mesh(domeGeom, brassTrimMat);
      dome.position.set(0, 4.8, 3.2);
      this.locomotiveGroup.add(dome);

      const cabGeom = new THREE.BoxGeometry(4.4, 4.2, 4.8);
      const cab = new THREE.Mesh(cabGeom, steelDarkMat);
      cab.position.set(0, 3.5, -3.8);
      this.locomotiveGroup.add(cab);

      const cabRoofGeom = new THREE.CylinderGeometry(2.35, 2.35, 4.9, 16, 1, false, 0, Math.PI);
      cabRoofGeom.rotateZ(Math.PI / 2);
      const cabRoof = new THREE.Mesh(cabRoofGeom, blackIronMat);
      cabRoof.position.set(0, 5.4, -3.8);
      this.locomotiveGroup.add(cabRoof);

      const cabSideWinGeom = new THREE.PlaneGeometry(1.6, 1.2);
      const cabWinLeft = new THREE.Mesh(cabSideWinGeom, warmInteriorGlass);
      cabWinLeft.position.set(-2.22, 3.9, -3.6);
      cabWinLeft.rotateY(-Math.PI / 2);
      this.locomotiveGroup.add(cabWinLeft);

      const cabWinRight = new THREE.Mesh(cabSideWinGeom, warmInteriorGlass);
      cabWinRight.position.set(2.22, 3.9, -3.6);
      cabWinRight.rotateY(Math.PI / 2);
      this.locomotiveGroup.add(cabWinRight);

      const cowcatcherGeom = new THREE.ConeGeometry(2.4, 2.6, 4);
      cowcatcherGeom.rotateY(Math.PI / 4);
      cowcatcherGeom.rotateX(-Math.PI / 2);
      const cowcatcher = new THREE.Mesh(cowcatcherGeom, blackIronMat);
      cowcatcher.position.set(0, 0.7, 8.4);
      cowcatcher.scale.set(1.2, 0.75, 0.6);
      this.locomotiveGroup.add(cowcatcher);

      const chassisGeom = new THREE.BoxGeometry(4.2, 0.65, 17.0);
      const chassis = new THREE.Mesh(chassisGeom, blackIronMat);
      chassis.position.set(0, 1.2, 1.2);
      this.locomotiveGroup.add(chassis);

      // DRIVE WHEELS & KINETIC LINKAGE
      const wheelSpokeGeom = new THREE.CylinderGeometry(this.wheelRadius, this.wheelRadius, 0.35, 18);
      wheelSpokeGeom.rotateZ(Math.PI / 2);

      const wheelZOffsets = [-1.8, 1.4, 4.6];
      this.driveWheels = [];

      for (let z of wheelZOffsets) {
        const wheelL = new THREE.Mesh(wheelSpokeGeom, wheelMat);
        wheelL.position.set(-2.0, 1.4, z);
        this.locomotiveGroup.add(wheelL);
        this.driveWheels.push(wheelL);

        const wheelR = new THREE.Mesh(wheelSpokeGeom, wheelMat);
        wheelR.position.set(2.0, 1.4, z);
        this.locomotiveGroup.add(wheelR);
        this.driveWheels.push(wheelR);

        const hubGeom = new THREE.CylinderGeometry(0.42, 0.42, 0.45, 12);
        hubGeom.rotateZ(Math.PI / 2);
        const hubL = new THREE.Mesh(hubGeom, brassTrimMat);
        hubL.position.set(-2.15, 1.4, z);
        this.locomotiveGroup.add(hubL);

        const hubR = new THREE.Mesh(hubGeom, brassTrimMat);
        hubR.position.set(2.15, 1.4, z);
        this.locomotiveGroup.add(hubR);
      }

      const rodGeom = new THREE.BoxGeometry(0.18, 0.32, 6.8);
      const rodLeft = new THREE.Mesh(rodGeom, brassTrimMat);
      rodLeft.position.set(-2.28, 0.8, 1.4);
      this.locomotiveGroup.add(rodLeft);
      this.sideRods.push(rodLeft);

      const rodRight = new THREE.Mesh(rodGeom, brassTrimMat);
      rodRight.position.set(2.28, 0.8, 1.4);
      this.locomotiveGroup.add(rodRight);
      this.sideRods.push(rodRight);

      const pilotWheelGeom = new THREE.CylinderGeometry(1.2, 1.2, 0.3, 14);
      pilotWheelGeom.rotateZ(Math.PI / 2);
      for (let pz of [6.6, 8.0]) {
        const pwL = new THREE.Mesh(pilotWheelGeom, wheelMat);
        pwL.position.set(-1.8, 0.8, pz);
        this.locomotiveGroup.add(pwL);
        this.driveWheels.push(pwL);

        const pwR = new THREE.Mesh(pilotWheelGeom, wheelMat);
        pwR.position.set(1.8, 0.8, pz);
        this.locomotiveGroup.add(pwR);
        this.driveWheels.push(pwR);
      }

      // TWIN CELESTIAL HEADLIGHTS & VOLUMETRIC CONE
      const headlightCaseGeom = new THREE.CylinderGeometry(0.65, 0.75, 1.1, 16);
      headlightCaseGeom.rotateX(Math.PI / 2);

      const lampHousing = new THREE.Mesh(headlightCaseGeom, brassTrimMat);
      lampHousing.position.set(0, 3.8, 8.4);
      this.locomotiveGroup.add(lampHousing);

      const lensGeom = new THREE.CircleGeometry(0.62, 16);
      this.headlightLensMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x000000,
        roughness: 0.1
      });
      const lensMesh = new THREE.Mesh(lensGeom, this.headlightLensMat);
      lensMesh.position.set(0, 3.8, 8.96);
      this.locomotiveGroup.add(lensMesh);
      this.headlightLensMeshes.push(lensMesh);

      this.headlightSpot = new THREE.SpotLight(0xfff0b5, 0, 160, Math.PI / 7, 0.45, 1.1);
      this.headlightSpot.position.set(0, 3.8, 9.0);
      const targetObj = new THREE.Object3D();
      targetObj.position.set(0, 2.5, 45.0);
      this.locomotiveGroup.add(targetObj);
      this.headlightSpot.target = targetObj;
      this.locomotiveGroup.add(this.headlightSpot);

      const coneGeom = new THREE.CylinderGeometry(0.6, 7.5, 42.0, 16, 1, true);
      coneGeom.rotateX(Math.PI / 2);
      this.coneMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      this.headlightVolumetric = new THREE.Mesh(coneGeom, this.coneMat);
      this.headlightVolumetric.position.set(0, 3.2, 29.5);
      this.locomotiveGroup.add(this.headlightVolumetric);

      this.trainGroup.add(this.locomotiveGroup);

      // 2. TENDER CARRIAGE
      this.tenderGroup = new THREE.Group();
      const tenderBodyGeom = new THREE.BoxGeometry(4.1, 3.2, 6.2);
      const tenderBody = new THREE.Mesh(tenderBodyGeom, steelDarkMat);
      tenderBody.position.set(0, 2.5, 0);
      this.tenderGroup.add(tenderBody);

      for (let tz of [-1.8, 1.8]) {
        const twL = new THREE.Mesh(wheelSpokeGeom, wheelMat);
        twL.position.set(-1.9, 1.1, tz);
        this.tenderGroup.add(twL);
        this.driveWheels.push(twL);

        const twR = new THREE.Mesh(wheelSpokeGeom, wheelMat);
        twR.position.set(1.9, 1.1, tz);
        this.tenderGroup.add(twR);
        this.driveWheels.push(twR);
      }
      this.trainGroup.add(this.tenderGroup);

      // 3. PASSENGER CARRIAGES
      this.carriages = [];
      const coachGeom = new THREE.BoxGeometry(4.2, 3.6, 12.5);
      const coachRoofGeom = new THREE.CylinderGeometry(2.3, 2.3, 12.6, 16, 1, false, 0, Math.PI);
      coachRoofGeom.rotateZ(Math.PI / 2);

      for (let c = 0; c < 2; c++) {
        const coachGroup = new THREE.Group();
        coachGroup.name = `coach_${c + 1}`;

        const coachBody = new THREE.Mesh(coachGeom, steelDarkMat);
        coachBody.position.set(0, 2.8, 0);
        coachGroup.add(coachBody);

        const coachRoof = new THREE.Mesh(coachRoofGeom, blackIronMat);
        coachRoof.position.set(0, 4.6, 0);
        coachGroup.add(coachRoof);

        for (let w = -4.2; w <= 4.2; w += 2.1) {
          const winGeom = new THREE.PlaneGeometry(1.4, 1.1);

          const winL = new THREE.Mesh(winGeom, warmInteriorGlass);
          winL.position.set(-2.12, 3.1, w);
          winL.rotateY(-Math.PI / 2);
          coachGroup.add(winL);

          const winR = new THREE.Mesh(winGeom, warmInteriorGlass);
          winR.position.set(2.12, 3.1, w);
          winR.rotateY(Math.PI / 2);
          coachGroup.add(winR);
        }

        for (let bz of [-4.2, 4.2]) {
          const cwL = new THREE.Mesh(wheelSpokeGeom, wheelMat);
          cwL.position.set(-1.9, 1.0, bz);
          coachGroup.add(cwL);
          this.driveWheels.push(cwL);

          const cwR = new THREE.Mesh(wheelSpokeGeom, wheelMat);
          cwR.position.set(1.9, 1.0, bz);
          coachGroup.add(cwR);
          this.driveWheels.push(cwR);
        }

        this.trainGroup.add(coachGroup);
        this.carriages.push(coachGroup);
      }

      this.scene.add(this.trainGroup);
      this.updateTrainPositions(0.001);
    }

    updateTrainPositions(delta) {
      if (!this.railwayCurve || !this.locomotiveGroup) return;

      const ptLoco = this.railwayCurve.getPointAt(Math.min(0.999, Math.max(0.001, this.trainProgress)));
      const tanLoco = this.railwayCurve.getTangentAt(Math.min(0.999, Math.max(0.001, this.trainProgress))).normalize();

      this.locomotiveGroup.position.copy(ptLoco);
      this.locomotiveGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tanLoco);

      const uTender = Math.max(0.001, this.trainProgress - 0.024);
      const ptTender = this.railwayCurve.getPointAt(uTender);
      const tanTender = this.railwayCurve.getTangentAt(uTender).normalize();

      this.tenderGroup.position.copy(ptTender);
      this.tenderGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tanTender);

      const coachOffsets = [0.054, 0.088];
      for (let i = 0; i < this.carriages.length; i++) {
        const uCoach = Math.max(0.001, this.trainProgress - coachOffsets[i]);
        const ptCoach = this.railwayCurve.getPointAt(uCoach);
        const tanCoach = this.railwayCurve.getTangentAt(uCoach).normalize();

        this.carriages[i].position.copy(ptCoach);
        this.carriages[i].quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tanCoach);
      }

      // Kinetic Wheel & Side Rod Movement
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

    bindEvents() {
      const handlePointer = (clientX, clientY) => {
        const nx = (clientX / window.innerWidth) * 2 - 1;
        const ny = -(clientY / window.innerHeight) * 2 + 1;
        this.mouse.targetX = nx * 22;
        this.mouse.targetY = ny * 18;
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

    onResize() {
      if (!this.renderer || !this.camera) return;
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;

      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    }

    engageGalaxy() {
      if (this.isEngaged && this.trainState === 'cruising') {
        this.resetView();
        return;
      }

      this.isEngaged = true;
      this.departureTimeline = 0.0;
      this.trainState = 'approaching';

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
      this.targetSpeed = 0.0;
      this.trainSpeed = 0.0;
      this.chimePlayed = false;

      this.targetCamPos = Object.assign({}, this.baseCamPos);
      this.targetLookAt = { x: 0, y: 0, z: 0 };

      if (this.headlightSpot) this.headlightSpot.intensity = 0;
      if (this.headlightLensMat) this.headlightLensMat.emissive.setHex(0x000000);
      if (this.coneMat) this.coneMat.opacity = 0;

      const beacon = document.getElementById('galaxyBeacon');
      const beaconText = document.getElementById('galaxyBeaconText');
      if (beacon) beacon.classList.remove('engaged');
      if (beaconText) {
        beaconText.innerHTML = '✦ Touch the Milky Way to explore';
      }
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

    animate() {
      this.animId = requestAnimationFrame(() => this.animate());

      const delta = Math.min(0.05, this.clock.getDelta());
      const time = this.clock.getElapsedTime();

      // Galaxy shader animation
      if (this.galaxyPoints && this.galaxyPoints.material.uniforms) {
        this.galaxyPoints.material.uniforms.uTime.value = time;
      }
      if (this.coreGlowMesh) {
        const pulse = Math.sin(time * 0.8) * 0.08 + 1.0;
        this.coreGlowMesh.scale.set(110 * pulse, 85 * pulse, 1);
      }

      // Train Departure Timeline
      if (this.isEngaged) {
        this.departureTimeline += delta;

        // Phase 1: Camera Approach (0s - 2.2s)
        if (this.departureTimeline < 2.2) {
          const ptLoco = this.locomotiveGroup.position;
          this.targetCamPos = {
            x: ptLoco.x + 14.0,
            y: ptLoco.y + 6.0,
            z: ptLoco.z + 18.0
          };
          this.targetLookAt = {
            x: ptLoco.x,
            y: ptLoco.y + 2.5,
            z: ptLoco.z + 4.0
          };
        }
        // Phase 2: Headlights Ignite & Steam/Starlight Priming (2.2s - 4.2s)
        else if (this.departureTimeline >= 2.2 && this.departureTimeline < 4.2) {
          this.trainState = 'igniting';
          const igniteProgress = (this.departureTimeline - 2.2) / 2.0;

          if (this.headlightSpot) {
            this.headlightSpot.intensity = igniteProgress * 3.8;
          }
          if (this.headlightLensMat) {
            this.headlightLensMat.emissive.setRGB(igniteProgress * 0.95, igniteProgress * 0.92, igniteProgress * 0.7);
          }
          if (this.coneMat) {
            this.coneMat.opacity = igniteProgress * 0.22;
          }

          this.locomotiveGroup.position.y += Math.sin(time * 18.0) * 0.015;

          const beaconText = document.getElementById('galaxyBeaconText');
          if (beaconText && !beaconText.dataset.ignited) {
            beaconText.dataset.ignited = 'true';
            beaconText.innerHTML = '<span class="status-dot-active">✦</span> Headlights Primed · Boiler Pressure Rising';
          }
        }
        // Phase 3 & 4: Acceleration & Continuous Journey along Space Railway (4.2s+)
        else if (this.departureTimeline >= 4.2) {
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

          if (this.trainProgress >= 0.94) {
            // Signal transition hook for Task 3!
            window.dispatchEvent(new CustomEvent('train:journey_completed', {
              detail: { nextScene: 'earth_approach', progress: this.trainProgress }
            }));
            this.trainProgress = 0.075;
          }

          // Companion Tracking Camera Shot
          const ptLoco = this.locomotiveGroup.position;
          const tanLoco = this.railwayCurve.getTangentAt(Math.min(0.999, this.trainProgress)).normalize();
          const up = new THREE.Vector3(0, 1, 0);
          const side = new THREE.Vector3().crossVectors(tanLoco, up).normalize();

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

        this.updateTrainPositions(delta);
      }

      // Smooth Camera Damping
      this.mouse.x += (this.mouse.targetX - this.mouse.x) * 0.04;
      this.mouse.y += (this.mouse.targetY - this.mouse.y) * 0.04;

      const camTargetX = this.targetCamPos.x + (this.trainState === 'parked' ? this.mouse.x : 0);
      const camTargetY = this.targetCamPos.y + (this.trainState === 'parked' ? this.mouse.y : 0);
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

      let angle = 0;
      const draw = () => {
        ctx.fillStyle = '#030614';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const cx = canvas.width / 2;
        const cy = canvas.height / 2;
        angle += 0.002;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);

        for (let i = 0; i < 4; i++) {
          const armOffset = i * (Math.PI / 2);
          for (let j = 0; j < 350; j++) {
            const r = (j / 350) * Math.min(cx, cy) * 0.85;
            const theta = armOffset + Math.log(r + 1) * 2.8;
            const x = Math.cos(theta) * r + (Math.random() - 0.5) * 15;
            const y = (Math.sin(theta) * r + (Math.random() - 0.5) * 15) * 0.45;

            ctx.fillStyle = j < 80 ? 'rgba(254, 240, 138, 0.8)' : 'rgba(196, 181, 253, 0.7)';
            ctx.fillRect(x, y, 1.5, 1.5);
          }
        }
        ctx.restore();
        requestAnimationFrame(draw);
      };
      draw();
    }

    dispose() {
      if (this.animId) cancelAnimationFrame(this.animId);
      if (this.renderer) {
        this.renderer.dispose();
        if (this.renderer.domElement && this.renderer.domElement.parentNode) {
          this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
        }
      }
      this.scene = null;
      this.camera = null;
      this.renderer = null;
    }
  }

  // Global exposure
  window.MilkyWayGalaxy = MilkyWayGalaxy;
})();
