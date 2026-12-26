/* =========================================================
   TYPO/01 — Three.js 3D TKL 80% Mechanical Keyboard
   Inspired by Evoworks Evo80 CNC 6063 anodized aluminum design:
   - Exact 18.76u x 7.16u (~357 x 136 mm) footprint, 18mm front height, 7° tilt
   - F13 symmetrical top row with CNC internal dividers
   - 220-mesh bead-blasted anodized aluminum PBR maps + procedural studio softbox HDRI
   - Sculpted Cherry-profile PBT keycaps (R1-R4 + convex spacebar + F/J homing bars)
   - Frosted acrylic LED diffuser bar above arrow keys (no branding text)
   - Real-time physical press animation, error flash & 3 anodized colorways
   ========================================================= */
(function () {
  "use strict";

  const TILT_RAD = (7 * Math.PI) / 180; // Evo80 7° typing angle
  const UNIT = 1; // 1u = 19.05mm conceptually

  // Exact layout dimensions in keycap units (1u)
  const SIDE_BEZEL = 0.28;
  const FRONT_BEZEL = 0.36;
  const BACK_BEZEL = 0.34;
  const MAIN_W = 15.0;
  const CLUSTER_GAP = 0.34; // Gap between main 15u block & nav/arrow 3u block
  const NAV_W = 3.0;
  const F_GAP = 0.28; // Gap between F-row and number row
  const TOTAL_KEYS_W = MAIN_W + CLUSTER_GAP + NAV_W; // 18.34u
  const TOTAL_KEYS_D = 1.0 + F_GAP + 5.0; // 6.28u
  const CASE_W = TOTAL_KEYS_W + SIDE_BEZEL * 2; // 18.90u (~360mm)
  const CASE_D = TOTAL_KEYS_D + FRONT_BEZEL + BACK_BEZEL; // 6.98u (~133mm)

  const X_LEFT = -TOTAL_KEYS_W / 2;
  const Z_TOP = -TOTAL_KEYS_D / 2;

  // Colorway definitions inspired by real anodized Evo80 finishes
  // Physically calibrated darker metallic albedos so reflections read true under ACES
  const COLORWAYS = {
    silver: {
      id: "silver",
      labelZh: "阳极银",
      labelEn: "SILVER",
      swatch: "#b8bbc2",
      caseBase: 0xa6aab1,
      caseBottom: 0x8a8f96,
      caseBevel: 0xd9dce1, // bright chamfered silver waist line
      metalness: 0.94,
      roughness: 0.34,
      plateColor: 0x9ea2a8,
      plateMetalness: 0.92,
      plateRoughness: 0.30,
      weightColor: 0x26282c,
      badgeFrame: 0x222428,
      alphaBg: "#e9e7e0",
      alphaFg: "#111111",
      modBg: "#c0beb6",
      modFg: "#141413",
      accentBg: "#cf2e1d",
      accentFg: "#f7f5f0",
      darkBg: "#1a1b1e",
      darkFg: "#f2f0ea",
      pressedBg: "#111111",
      pressedFg: "#f4f3ef",
      keyTint: 0xffffff
    },
    obsidian: {
      id: "obsidian",
      labelZh: "阳极黑",
      labelEn: "BLACK",
      swatch: "#1b1c20",
      caseBase: 0x17191d,
      caseBottom: 0x0e0f12,
      caseBevel: 0xb79056, // brushed champagne brass mid-seam accent
      metalness: 0.94,
      roughness: 0.30,
      plateColor: 0xb79056,
      plateMetalness: 0.95,
      plateRoughness: 0.28,
      weightColor: 0xb79056,
      badgeFrame: 0xa8824c,
      alphaBg: "#e3e0d8",
      alphaFg: "#111111",
      modBg: "#25272d",
      modFg: "#e9e6de",
      accentBg: "#cf2e1d",
      accentFg: "#faf9f5",
      darkBg: "#cf2e1d",
      darkFg: "#faf9f5",
      pressedBg: "#f2f0ea",
      pressedFg: "#111111",
      keyTint: 0xffffff
    },
    titanium: {
      id: "titanium",
      labelZh: "钛灰",
      labelEn: "GREY",
      swatch: "#5a5e66",
      caseBase: 0x555961,
      caseBottom: 0x3d4148,
      caseBevel: 0xc2c7cf, // crisp cool-silver mid-seam accent
      metalness: 0.95,
      roughness: 0.31,
      plateColor: 0x9fa4ad,
      plateMetalness: 0.93,
      plateRoughness: 0.28,
      weightColor: 0x202226,
      badgeFrame: 0x1e2024,
      alphaBg: "#e6e3db",
      alphaFg: "#111111",
      modBg: "#3b3f47",
      modFg: "#eae7df",
      accentBg: "#cf2e1d",
      accentFg: "#faf9f5",
      darkBg: "#17181b",
      darkFg: "#f2f0e9",
      pressedBg: "#111111",
      pressedFg: "#f4f3ef",
      keyTint: 0xffffff
    }
  };

  // Symmetrical F13 TKL Key Layout Definition (exact 15u + gap + 3u)
  function buildKeySpecs() {
    const keys = [];
    const pushRow = (list, rowIdx, zCenter, startX) => {
      let cx = startX;
      list.forEach((k) => {
        if (k.gap) {
          cx += k.gap;
          return;
        }
        const w = k.w || 1;
        keys.push({
          code: k.code,
          label: k.label,
          sub: k.sub || null,
          role: k.role || "alpha", // alpha | mod | accent | dark
          w,
          d: 1,
          x: cx + w / 2,
          z: zCenter,
          row: rowIdx, // 0=F, 1=num, 2=Q, 3=A, 4=Z, 5=mod
          home: Boolean(k.home),
          convex: Boolean(k.convex)
        });
        cx += w;
      });
    };

    const zF = Z_TOP + 0.5;
    const z1 = Z_TOP + 1.0 + F_GAP + 0.5;
    const z2 = z1 + 1.0;
    const z3 = z2 + 1.0;
    const z4 = z3 + 1.0;
    const z5 = z4 + 1.0;
    const xNav = X_LEFT + MAIN_W + CLUSTER_GAP;

    // Row 0: Symmetrical F13 top row -> 1 + 0.25 + 4 + 0.25 + 4 + 0.25 + 4 + 0.25 + 1 = 15.00u
    pushRow([
      { code: "Escape", label: "ESC", role: "accent" },
      { gap: 0.25 },
      { code: "F1", label: "F1" },
      { code: "F2", label: "F2" },
      { code: "F3", label: "F3" },
      { code: "F4", label: "F4" },
      { gap: 0.25 },
      { code: "F5", label: "F5", role: "mod" },
      { code: "F6", label: "F6", role: "mod" },
      { code: "F7", label: "F7", role: "mod" },
      { code: "F8", label: "F8", role: "mod" },
      { gap: 0.25 },
      { code: "F9", label: "F9" },
      { code: "F10", label: "F10" },
      { code: "F11", label: "F11" },
      { code: "F12", label: "F12" },
      { gap: 0.25 },
      { code: "F13", label: "F13", role: "mod" }
    ], 0, zF, X_LEFT);

    pushRow([
      { code: "PrintScreen", label: "PRT", role: "mod" },
      { code: "ScrollLock", label: "SCR", role: "mod" },
      { code: "Pause", label: "PAU", role: "mod" }
    ], 0, zF, xNav);

    // Row 1: Number row (15u)
    pushRow([
      { code: "Backquote", label: "`", sub: "~" },
      { code: "Digit1", label: "1", sub: "!" },
      { code: "Digit2", label: "2", sub: "@" },
      { code: "Digit3", label: "3", sub: "#" },
      { code: "Digit4", label: "4", sub: "$" },
      { code: "Digit5", label: "5", sub: "%" },
      { code: "Digit6", label: "6", sub: "^" },
      { code: "Digit7", label: "7", sub: "&" },
      { code: "Digit8", label: "8", sub: "*" },
      { code: "Digit9", label: "9", sub: "(" },
      { code: "Digit0", label: "0", sub: ")" },
      { code: "Minus", label: "-", sub: "_" },
      { code: "Equal", label: "=", sub: "+" },
      { code: "Backspace", label: "BKSP", w: 2.0, role: "mod" }
    ], 1, z1, X_LEFT);

    pushRow([
      { code: "Insert", label: "INS", role: "mod" },
      { code: "Home", label: "HOME", role: "mod" },
      { code: "PageUp", label: "PGUP", role: "mod" }
    ], 1, z1, xNav);

    // Row 2: QWERTY (15u)
    pushRow([
      { code: "Tab", label: "TAB", w: 1.5, role: "mod" },
      { code: "KeyQ", label: "Q" },
      { code: "KeyW", label: "W" },
      { code: "KeyE", label: "E" },
      { code: "KeyR", label: "R" },
      { code: "KeyT", label: "T" },
      { code: "KeyY", label: "Y" },
      { code: "KeyU", label: "U" },
      { code: "KeyI", label: "I" },
      { code: "KeyO", label: "O" },
      { code: "KeyP", label: "P" },
      { code: "BracketLeft", label: "[", sub: "{" },
      { code: "BracketRight", label: "]", sub: "}" },
      { code: "Backslash", label: "\\", sub: "|", w: 1.5, role: "mod" }
    ], 2, z2, X_LEFT);

    pushRow([
      { code: "Delete", label: "DEL", role: "mod" },
      { code: "End", label: "END", role: "mod" },
      { code: "PageDown", label: "PGDN", role: "mod" }
    ], 2, z2, xNav);

    // Row 3: ASDF (15u) -> right side holds signature diffuser lightbar
    pushRow([
      { code: "CapsLock", label: "CAPS", w: 1.75, role: "mod" },
      { code: "KeyA", label: "A" },
      { code: "KeyS", label: "S" },
      { code: "KeyD", label: "D" },
      { code: "KeyF", label: "F", home: true },
      { code: "KeyG", label: "G" },
      { code: "KeyH", label: "H" },
      { code: "KeyJ", label: "J", home: true },
      { code: "KeyK", label: "K" },
      { code: "KeyL", label: "L" },
      { code: "Semicolon", label: ";", sub: ":" },
      { code: "Quote", label: "'", sub: '"' },
      { code: "Enter", label: "ENTER", w: 2.25, role: "dark" }
    ], 3, z3, X_LEFT);

    // Row 4: ZXCV (15u)
    pushRow([
      { code: "ShiftLeft", label: "SHIFT", w: 2.25, role: "mod" },
      { code: "KeyZ", label: "Z" },
      { code: "KeyX", label: "X" },
      { code: "KeyC", label: "C" },
      { code: "KeyV", label: "V" },
      { code: "KeyB", label: "B" },
      { code: "KeyN", label: "N" },
      { code: "KeyM", label: "M" },
      { code: "Comma", label: ",", sub: "<" },
      { code: "Period", label: ".", sub: ">" },
      { code: "Slash", label: "/", sub: "?" },
      { code: "ShiftRight", label: "SHIFT", w: 2.75, role: "mod" }
    ], 4, z4, X_LEFT);

    pushRow([
      { gap: 1.0 },
      { code: "ArrowUp", label: "↑", role: "mod" },
      { gap: 1.0 }
    ], 4, z4, xNav);

    // Row 5: Bottom row (15u)
    pushRow([
      { code: "ControlLeft", label: "CTRL", w: 1.25, role: "mod" },
      { code: "MetaLeft", label: "WIN", w: 1.25, role: "mod" },
      { code: "AltLeft", label: "ALT", w: 1.25, role: "mod" },
      { code: "Space", label: "", w: 6.25, convex: true },
      { code: "AltRight", label: "ALT", w: 1.25, role: "mod" },
      { code: "Fn", label: "FN", w: 1.25, role: "mod" },
      { code: "ContextMenu", label: "MENU", w: 1.25, role: "mod" },
      { code: "ControlRight", label: "CTRL", w: 1.25, role: "mod" }
    ], 5, z5, X_LEFT);

    pushRow([
      { code: "ArrowLeft", label: "←", role: "mod" },
      { code: "ArrowDown", label: "↓", role: "mod" },
      { code: "ArrowRight", label: "→", role: "mod" }
    ], 5, z5, xNav);

    return { keys, z3, xNav };
  }

  // Deterministic PRNG for procedural grain textures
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

  // Create 220-mesh bead-blasted anodized aluminum micro-grain maps
  function createSandblastMaps(THREE, repeatX, repeatY, strength) {
    const size = 256;
    const bumpCanvas = document.createElement("canvas");
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext("2d");
    const bImg = bCtx.createImageData(size, size);

    const roughCanvas = document.createElement("canvas");
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext("2d");
    const rImg = rCtx.createImageData(size, size);

    const rng = mulberry32(1957);
    for (let i = 0; i < size * size; i++) {
      const n = rng();
      const n2 = rng();
      const micro = 118 + Math.round((n * 0.7 + n2 * 0.3 - 0.5) * 34 * strength);
      const rough = 186 + Math.round((n - 0.5) * 26); // subtle matte sheen variance
      const p = i * 4;
      bImg.data[p] = micro;
      bImg.data[p + 1] = micro;
      bImg.data[p + 2] = micro;
      bImg.data[p + 3] = 255;

      rImg.data[p] = rough;
      rImg.data[p + 1] = rough;
      rImg.data[p + 2] = rough;
      rImg.data[p + 3] = 255;
    }
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeatX, repeatY);

    const roughMap = new THREE.CanvasTexture(roughCanvas);
    roughMap.wrapS = roughMap.wrapT = THREE.RepeatWrapping;
    roughMap.repeat.set(repeatX, repeatY);

    return { bumpMap, roughMap };
  }

  // Brushed metal map for internal switch plate & lightbar trim
  function createBrushedMetalMap(THREE) {
    const w = 512;
    const h = 128;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const rng = mulberry32(2026);
    ctx.fillStyle = "#828282";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) {
      const shade = 116 + Math.round((rng() - 0.5) * 42);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, w, 1);
      if (rng() > 0.65) {
        const s2 = 132 + Math.round(rng() * 30);
        ctx.fillStyle = `rgba(${s2},${s2},${s2},0.35)`;
        ctx.fillRect(Math.floor(rng() * w * 0.4), y, Math.floor(w * (0.3 + rng() * 0.5)), 1);
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 3);
    return tex;
  }

  // Soft studio contact shadow underneath the keyboard chassis
  function createContactShadowTex(THREE) {
    const w = 512;
    const h = 256;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    // Wide ambient shadow
    const drawRoundRect = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    ctx.filter = "blur(20px)";
    ctx.fillStyle = "rgba(17, 17, 17, 0.24)";
    drawRoundRect(52, 48, w - 104, h - 92, 18);
    ctx.fill();

    ctx.filter = "blur(7px)";
    ctx.fillStyle = "rgba(17, 17, 17, 0.28)";
    drawRoundRect(68, 56, w - 136, h - 110, 12);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  // Procedural photography studio softbox environment map via PMREMGenerator
  // Heavy negative-fill black cards create razor-sharp metallic gradient contrast!
  function createStudioEnvironment(THREE, renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2c2f36);

    const addPanel = (w, h, color, intensity, pos, rot) => {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(intensity),
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(mesh);
    };

    // Main overhead linear softbox (creates silky anodized sheen gradient)
    addPanel(26, 6.2, 0xffffff, 1.85, [-1.5, 10.5, -1.5], [Math.PI / 2, 0, 0]);
    // Front angled strip (illuminates chamfered front lip & mid-seam band)
    addPanel(28, 3.0, 0xfff5e8, 1.15, [0, 5.2, 10.0], [Math.PI / 3.0, 0, 0]);
    // Cool sharp rim strip on left-back (carves crisp CNC corner specular)
    addPanel(3.4, 15, 0xd8e8ff, 2.35, [-13.5, 4.5, -2.5], [0, Math.PI / 2.3, 0]);
    // Subtle warm bounce card on right
    addPanel(4.2, 13, 0xffeed6, 1.25, [14, 3.5, 1.0], [0, -Math.PI / 2.0, 0]);
    // Rear horizon specular bar (makes rear bevel edge gleam)
    addPanel(30, 2.2, 0xf2f6ff, 1.85, [0, 4.2, -13], [0.22, 0, 0]);
    // Soft low-intensity ambient mid-grey ceiling bounce
    addPanel(34, 18, 0x8a8f96, 0.72, [0, 14, 4], [Math.PI / 2, 0, 0]);
    // Strong negative-fill black cards (the secret to photoreal anodized aluminum)
    addPanel(24, 5.0, 0x0b0c0e, 1.0, [0, 0.8, 12], [0, Math.PI, 0]);
    addPanel(30, 14, 0x101114, 1.0, [0, -6.5, 0], [-Math.PI / 2, 0, 0]);
    addPanel(5.0, 10, 0x0d0e11, 1.0, [-11, 0, -8], [0, Math.PI / 3, 0]);
    addPanel(5.0, 10, 0x0d0e11, 1.0, [11, 0, 7], [0, -Math.PI / 3, 0]);

    const rt = pmrem.fromScene(envScene, 0.025);
    pmrem.dispose();
    return rt.texture;
  }

  // Rounded rectangle helper for THREE.Shape / Path
  function addRoundedRectPath(path, x, y, w, h, r) {
    const cr = Math.min(r, w / 2, h / 2);
    path.moveTo(x + cr, y);
    path.lineTo(x + w - cr, y);
    path.quadraticCurveTo(x + w, y, x + w, y + cr);
    path.lineTo(x + w, y + h - cr);
    path.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
    path.lineTo(x + cr, y + h);
    path.quadraticCurveTo(x, y + h, x, y + h - cr);
    path.lineTo(x, y + cr);
    path.quadraticCurveTo(x, y, x + cr, y);
  }

  function makeRoundedHole(THREE, cx, cy, w, h, r) {
    const hole = new THREE.Path();
    addRoundedRectPath(hole, cx - w / 2, cy - h / 2, w, h, r);
    return hole;
  }

  // Crisp dye-sub / double-shot PBT keycap legend texture
  function createKeycapTexture(THREE, spec, colors, stateMode) {
    // stateMode: "normal" | "pressed" | "error"
    const scale = spec.w >= 4 ? 128 : 140;
    const cw = Math.max(128, Math.round(spec.w * scale));
    const ch = 144;
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");

    let bg = colors.alphaBg;
    let fg = colors.alphaFg;
    if (spec.role === "mod") {
      bg = colors.modBg;
      fg = colors.modFg;
    } else if (spec.role === "accent") {
      bg = colors.accentBg;
      fg = colors.accentFg;
    } else if (spec.role === "dark") {
      bg = colors.darkBg;
      fg = colors.darkFg;
    }

    if (stateMode === "pressed") {
      bg = spec.role === "accent" ? "#111111" : colors.pressedBg;
      fg = spec.role === "accent" ? "#e63926" : colors.pressedFg;
    } else if (stateMode === "error") {
      bg = "#e63926";
      fg = "#faf9f5";
    }

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);

    // Extremely subtle PBT matte micro-grain on cap surface
    const rng = mulberry32(cw * 17 + ch * 31 + spec.label.length);
    for (let i = 0; i < Math.floor((cw * ch) / 48); i++) {
      const gx = rng() * cw;
      const gy = rng() * ch;
      const alpha = 0.018 + rng() * 0.018;
      ctx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(gx, gy, 1.5, 1.5);
    }

    // Subtle recessed rim vignette mimicking dish shading
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, "rgba(0,0,0,0.035)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.03)");
    grad.addColorStop(0.85, "rgba(255,255,255,0.01)");
    grad.addColorStop(1, "rgba(0,0,0,0.055)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Crisp, bolder legends calibrated for high readability on compact canvas
    ctx.fillStyle = fg;
    ctx.textBaseline = "middle";

    if (spec.sub) {
      ctx.textAlign = "left";
      ctx.font = `700 34px "IBM Plex Mono", "Inter", monospace`;
      ctx.globalAlpha = 0.85;
      ctx.fillText(spec.sub, 22, 42);
      ctx.globalAlpha = 1;
      ctx.font = `700 42px "IBM Plex Mono", "Inter", monospace`;
      ctx.fillText(spec.label, 22, 98);
    } else if (spec.label.length === 1) {
      if (["↑", "↓", "←", "→"].includes(spec.label)) {
        ctx.textAlign = "center";
        ctx.font = `700 50px "IBM Plex Mono", "Inter", monospace`;
        ctx.fillText(spec.label, cw / 2, ch / 2 + 2);
      } else {
        ctx.textAlign = "left";
        ctx.font = `800 56px "Inter", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(spec.label, 22, 54);
      }
    } else if (spec.label) {
      const isLong = spec.label.length >= 4;
      ctx.textAlign = spec.w > 1.3 ? "left" : "center";
      ctx.font = `700 ${isLong ? 28 : 34}px "IBM Plex Mono", "Inter", monospace`;
      const tx = spec.w > 1.3 ? 20 : cw / 2;
      const ty = ch / 2 + 1;
      ctx.fillText(spec.label, tx, ty);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  // Sculpted Cherry-profile PBT keycap geometry with cylindrical top dish
  // Top face uses UVs in [0,1]x[0,1]; side faces sample corner background UV [0.02,0.02]
  function createCherryKeycapGeometry(THREE, spec) {
    const gap = 0.068;
    const bw = spec.w - gap;
    const bd = spec.d - gap;
    const topShrinkX = Math.min(0.24, bw * 0.22);
    const tw = bw - topShrinkX;
    const td = bd - 0.24;
    const topZShift = -0.04; // Cherry caps sit slightly biased toward rear

    // Sculpted row profile heights & top slope angles
    const profiles = [
      { hF: 0.44, hB: 0.56 }, // R0: F-row (tallest)
      { hF: 0.40, hB: 0.52 }, // R1: Numbers
      { hF: 0.34, hB: 0.43 }, // R2: QWERTY
      { hF: 0.31, hB: 0.35 }, // R3: ASDF
      { hF: 0.34, hB: 0.39 }, // R4: ZXCV
      { hF: 0.37, hB: 0.36 }  // R5: Bottom / Spacebar
    ];
    const p = profiles[spec.row] || profiles[3];
    const hFront = spec.convex ? 0.34 : p.hF;
    const hBack = spec.convex ? 0.35 : p.hB;

    const dishDepth = spec.convex ? -0.028 : 0.036; // Negative = convex spacebar!
    const segX = spec.w >= 4 ? 14 : 6;
    const segZ = 5;

    const pos = [];
    const uv = [];
    const idx = [];

    const pushQuad = (v0, v1, v2, v3, u0, u1, u2, u3) => {
      const base = pos.length / 3;
      pos.push(...v0, ...v1, ...v2, ...v3);
      uv.push(...u0, ...u1, ...u2, ...u3);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };

    const topPoint = (ix, iz) => {
      const tx = ix / segX; // 0..1 left to right
      const tz = iz / segZ; // 0..1 back (-z) to front (+z)
      const x = (tx - 0.5) * tw;
      const z = (tz - 0.5) * td + topZShift;
      // Linear slope from back (hBack) to front (hFront)
      const baseH = hBack + (hFront - hBack) * tz;
      // Cylindrical dish across X with soft rounded roll-off at Z edges
      const nx = tx * 2 - 1;
      const nz = tz * 2 - 1;
      const edgeBevel = Math.pow(nx, 4) * 0.012 + Math.pow(nz, 4) * 0.014;
      const dish = spec.convex
        ? Math.cos(nz * Math.PI * 0.5) * 0.038 * (1 - 0.1 * nx * nx)
        : -Math.cos(nx * Math.PI * 0.5) * dishDepth * (1 - 0.18 * nz * nz);
      return [x, baseH + dish - edgeBevel, z];
    };

    // 1. Sculpted top face grid (mapped directly to full legend texture)
    for (let iz = 0; iz < segZ; iz++) {
      for (let ix = 0; ix < segX; ix++) {
        const p00 = topPoint(ix, iz);
        const p10 = topPoint(ix + 1, iz);
        const p11 = topPoint(ix + 1, iz + 1);
        const p01 = topPoint(ix, iz + 1);

        const u0 = ix / segX;
        const u1 = (ix + 1) / segX;
        const v0 = 1 - iz / segZ;
        const v1 = 1 - (iz + 1) / segZ;

        // CCW facing +Y
        pushQuad(p00, p01, p11, p10, [u0, v0], [u0, v1], [u1, v1], [u1, v0]);
      }
    }

    // 2. Skirt side walls (sampling corner solid-color pixel [0.02, 0.02] so legends don't smear)
    const su = [0.01, 0.01];
    const bPoint = (t, side) => {
      if (side === "back") return [(t - 0.5) * bw, 0, -bd / 2];
      if (side === "front") return [(t - 0.5) * bw, 0, bd / 2];
      if (side === "left") return [-bw / 2, 0, (t - 0.5) * bd];
      return [bw / 2, 0, (t - 0.5) * bd];
    };

    // Back wall (-Z)
    for (let ix = 0; ix < segX; ix++) {
      const t0 = ix / segX;
      const t1 = (ix + 1) / segX;
      pushQuad(topPoint(ix, 0), topPoint(ix + 1, 0), bPoint(t1, "back"), bPoint(t0, "back"), su, su, su, su);
    }
    // Front wall (+Z)
    for (let ix = 0; ix < segX; ix++) {
      const t0 = ix / segX;
      const t1 = (ix + 1) / segX;
      pushQuad(topPoint(ix + 1, segZ), topPoint(ix, segZ), bPoint(t0, "front"), bPoint(t1, "front"), su, su, su, su);
    }
    // Left wall (-X)
    for (let iz = 0; iz < segZ; iz++) {
      const t0 = iz / segZ;
      const t1 = (iz + 1) / segZ;
      pushQuad(topPoint(0, iz + 1), topPoint(0, iz), bPoint(t0, "left"), bPoint(t1, "left"), su, su, su, su);
    }
    // Right wall (+X)
    for (let iz = 0; iz < segZ; iz++) {
      const t0 = iz / segZ;
      const t1 = (iz + 1) / segZ;
      pushQuad(topPoint(segX, iz), topPoint(segX, iz + 1), bPoint(t1, "right"), bPoint(t0, "right"), su, su, su, su);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  // =========================================================
  // Main Keyboard3D Factory
  // =========================================================
  function createEvo80Keyboard3D(mountEl, options = {}) {
    const THREE = window.THREE;
    if (!THREE || !mountEl) return null;

    // Test WebGL availability safely
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch {
      return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.className = "kb3d-canvas";
    canvas.setAttribute("aria-label", "3D TKL 80% 机械键盘实时键位视图");
    mountEl.innerHTML = "";
    mountEl.appendChild(canvas);

    const scene = new THREE.Scene();
    const envTex = createStudioEnvironment(THREE, renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(27, 16 / 6.2, 0.5, 120);

    // Calibrated 3-Point Studio Lighting (no highlight blowout)
    const hemi = new THREE.HemisphereLight(0xf6f4ee, 0x3b3d42, 0.30);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 0.96);
    keyLight.position.set(-7.5, 16, 9.5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 38;
    const sc = 11.5;
    keyLight.shadow.camera.left = -sc;
    keyLight.shadow.camera.right = sc;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 2.6;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8e6ff, 0.90);
    rimLight.position.set(12, 8.5, -11);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xffedd4, 0.24);
    fillLight.position.set(11, 5.0, 8.5);
    scene.add(fillLight);

    // Procedural PBR textures
    const aluMaps = createSandblastMaps(THREE, 8, 3.2, 1.0);
    const pbtMaps = createSandblastMaps(THREE, 2.2, 2.2, 0.55);
    const brushedMap = createBrushedMetalMap(THREE);

    let currentColorwayKey = options.colorway && COLORWAYS[options.colorway] ? options.colorway : "silver";
    let cw = COLORWAYS[currentColorwayKey];

    // Materials (swappable across Silver / Obsidian / Titanium)
    const matCaseTop = new THREE.MeshStandardMaterial({
      color: cw.caseBase,
      metalness: cw.metalness,
      roughness: cw.roughness + 0.06,
      bumpMap: aluMaps.bumpMap,
      bumpScale: 0.0085,
      roughnessMap: aluMaps.roughMap,
      envMapIntensity: 1.42
    });

    const matCaseBottom = new THREE.MeshStandardMaterial({
      color: cw.caseBottom,
      metalness: cw.metalness,
      roughness: cw.roughness + 0.04,
      bumpMap: aluMaps.bumpMap,
      bumpScale: 0.009,
      envMapIntensity: 1.18
    });

    const matBevelAccent = new THREE.MeshStandardMaterial({
      color: cw.caseBevel,
      metalness: 0.96,
      roughness: 0.16,
      envMapIntensity: 1.65
    });

    const matPlate = new THREE.MeshStandardMaterial({
      color: cw.plateColor,
      metalness: cw.plateMetalness,
      roughness: cw.plateRoughness,
      bumpMap: brushedMap,
      bumpScale: 0.006,
      envMapIntensity: 1.35
    });

    const matWeight = new THREE.MeshStandardMaterial({
      color: cw.weightColor,
      metalness: 0.95,
      roughness: 0.22,
      bumpMap: brushedMap,
      bumpScale: 0.005,
      envMapIntensity: 1.5
    });

    const matBadgeFrame = new THREE.MeshStandardMaterial({
      color: cw.badgeFrame,
      metalness: 0.95,
      roughness: 0.20,
      bumpMap: brushedMap,
      bumpScale: 0.004,
      envMapIntensity: 1.45
    });

    const matSwitchWell = new THREE.MeshStandardMaterial({
      color: 0x16171a,
      metalness: 0.2,
      roughness: 0.85
    });

    const matLightbar = new THREE.MeshPhysicalMaterial({
      color: 0xf4f2ed,
      emissive: 0xd93624,
      emissiveIntensity: 0.08,
      metalness: 0.02,
      roughness: 0.24,
      clearcoat: 0.7,
      clearcoatRoughness: 0.18
    });

    const matFeet = new THREE.MeshStandardMaterial({
      color: 0x19191b,
      metalness: 0.05,
      roughness: 0.92
    });

    // Root keyboard assembly resting flush on y = 0 ground plane
    const root = new THREE.Group();
    scene.add(root);

    // Contact shadow plane on table
    const shadowTex = createContactShadowTex(THREE);
    const shadowGeo = new THREE.PlaneGeometry(CASE_W + 2.6, CASE_D + 2.6);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMesh = new THREE.Mesh(
      shadowGeo,
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.82, depthWrite: false })
    );
    shadowMesh.position.set(0, 0.005, 0.18);
    root.add(shadowMesh);

    // Tilt pivot sits near front lip bottom edge so front height stays realistic (~18mm = 0.94u)
    const tiltPivot = new THREE.Group();
    tiltPivot.position.set(0, 0.14, CASE_D / 2);
    tiltPivot.rotation.x = TILT_RAD;
    root.add(tiltPivot);

    // Local board group centered at (0, 0, -CASE_D/2) relative to front lip pivot
    const board = new THREE.Group();
    board.position.set(0, 0, -CASE_D / 2);
    tiltPivot.add(board);

    const { keys, z3, xNav } = buildKeySpecs();

    // ---------------------------------------------------------
    // 1. CNC Lower Chassis (chamfered two-tone wedge profile)
    // ---------------------------------------------------------
    const baseThick = 0.56;
    const baseShape = new THREE.Shape();
    addRoundedRectPath(baseShape, -CASE_W / 2, -CASE_D / 2, CASE_W, CASE_D, 0.22);
    const lowerGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: baseThick,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.055,
      bevelSegments: 4,
      curveSegments: 12
    });
    lowerGeo.rotateX(-Math.PI / 2);
    const lowerMesh = new THREE.Mesh(lowerGeo, matCaseBottom);
    lowerMesh.position.y = 0.02;
    lowerMesh.castShadow = true;
    lowerMesh.receiveShadow = true;
    board.add(lowerMesh);

    // Subtle side waist chamfer / metallic band (Evo80 two-tone profile line)
    const bandShape = new THREE.Shape();
    addRoundedRectPath(bandShape, -(CASE_W - 0.06) / 2, -(CASE_D - 0.06) / 2, CASE_W - 0.06, CASE_D - 0.06, 0.20);
    const bandGeo = new THREE.ExtrudeGeometry(bandShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 12
    });
    bandGeo.rotateX(-Math.PI / 2);
    const seamBand = new THREE.Mesh(bandGeo, matBevelAccent);
    seamBand.position.y = baseThick + 0.04;
    board.add(seamBand);

    // Side/rear metallic weight trim peeking out from under rear side profile
    const weightGeo = new THREE.BoxGeometry(CASE_W * 0.42, 0.14, 0.14);
    const rearWeight = new THREE.Mesh(weightGeo, matWeight);
    rearWeight.position.set(0, 0.12, -CASE_D / 2 - 0.02);
    board.add(rearWeight);

    // Corner rubber feet
    const footGeo = new THREE.BoxGeometry(1.15, 0.05, 0.22);
    [
      [-CASE_W / 2 + 1.35, -0.005, CASE_D / 2 - 0.42],
      [CASE_W / 2 - 1.35, -0.005, CASE_D / 2 - 0.42],
      [-CASE_W / 2 + 1.35, -0.005, -CASE_D / 2 + 0.42],
      [CASE_W / 2 - 1.35, -0.005, -CASE_D / 2 + 0.42]
    ].forEach(([fx, fy, fz]) => {
      const f = new THREE.Mesh(footGeo, matFeet);
      f.position.set(fx, fy, fz);
      board.add(f);
    });

    // ---------------------------------------------------------
    // 2. CNC Upper Case Frame with Exact Cutout Wells (F13 TKL)
    // ---------------------------------------------------------
    const topThick = 0.34;
    const topY = baseThick + 0.095;
    const topShape = new THREE.Shape();
    addRoundedRectPath(topShape, -CASE_W / 2, -CASE_D / 2, CASE_W, CASE_D, 0.22);

    // Note: rotateX(-Math.PI/2) maps shape +y to world -z, so we pass -worldZ as cy!
    const holePad = 0.04;
    const addCut = (cx, worldZ, w, d, r = 0.05) => {
      topShape.holes.push(makeRoundedHole(THREE, cx, -worldZ, w + holePad, d + holePad, r));
    };

    const zF = Z_TOP + 0.5;
    const zMainCenter = Z_TOP + 1.0 + F_GAP + 2.5;
    const zNavTopCenter = Z_TOP + 1.0 + F_GAP + 1.0;
    const zArrowUp = Z_TOP + 1.0 + F_GAP + 3.5;
    const zArrowRow = Z_TOP + 1.0 + F_GAP + 4.5;

    // F-row symmetrical segmented cutouts (CNC aluminum blockers between ESC / F1-4 / F5-8 / F9-12 / F13)
    addCut(X_LEFT + 0.5, zF, 1.0, 1.0);
    addCut(X_LEFT + 1.25 + 2.0, zF, 4.0, 1.0);
    addCut(X_LEFT + 5.50 + 2.0, zF, 4.0, 1.0);
    addCut(X_LEFT + 9.75 + 2.0, zF, 4.0, 1.0);
    addCut(X_LEFT + 14.5, zF, 1.0, 1.0);
    // Nav top 3 (PRT SCR PAU)
    addCut(xNav + 1.5, zF, 3.0, 1.0);
    // Main 15x5 alpha cluster
    addCut(X_LEFT + MAIN_W / 2, zMainCenter, MAIN_W, 5.0, 0.06);
    // Nav 3x2 cluster (INS..PGDN)
    addCut(xNav + 1.5, zNavTopCenter, 3.0, 2.0, 0.05);
    // Signature recessed slot above arrow keys (housing brushed trim + LED diffuser strip)
    addCut(xNav + 1.5, z3, 2.86, 0.34, 0.04);
    // Inverted-T Arrow cutouts
    addCut(xNav + 1.5, zArrowUp, 1.0, 1.0, 0.04);
    addCut(xNav + 1.5, zArrowRow, 3.0, 1.0, 0.04);

    const topGeo = new THREE.ExtrudeGeometry(topShape, {
      depth: topThick,
      bevelEnabled: true,
      bevelThickness: 0.042,
      bevelSize: 0.036,
      bevelSegments: 4,
      curveSegments: 12
    });
    topGeo.rotateX(-Math.PI / 2);
    const topMesh = new THREE.Mesh(topGeo, matCaseTop);
    topMesh.position.y = topY;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    board.add(topMesh);

    // ---------------------------------------------------------
    // 3. Internal Brushed Metal Plate + Dark Acoustic Cavity
    // ---------------------------------------------------------
    const plateY = topY + 0.04;
    const plateGeo = new THREE.BoxGeometry(TOTAL_KEYS_W + 0.16, 0.05, TOTAL_KEYS_D + 0.14);
    const plateMesh = new THREE.Mesh(plateGeo, matPlate);
    plateMesh.position.set(0, plateY, 0);
    plateMesh.receiveShadow = true;
    board.add(plateMesh);

    // Dark recessed switch sockets under each key for realistic depth between keycaps
    const wellGeo = new THREE.BoxGeometry(0.68, 0.025, 0.68);
    const wellInst = new THREE.InstancedMesh(wellGeo, matSwitchWell, keys.length);
    const dummy = new THREE.Object3D();
    keys.forEach((k, i) => {
      dummy.position.set(k.x, plateY + 0.03, k.z);
      dummy.scale.set(k.w > 1.8 ? 1.15 : 1, 1, 1);
      dummy.updateMatrix();
      wellInst.setMatrixAt(i, dummy.matrix);
    });
    board.add(wellInst);

    // ---------------------------------------------------------
    // 4. Signature Metal Accent Strip & Frosted LED Diffuser Bar
    //    (No branding text per user request!)
    // ---------------------------------------------------------
    const badgeFrameGeo = new THREE.BoxGeometry(2.86, 0.18, 0.36);
    const badgeFrame = new THREE.Mesh(badgeFrameGeo, matBadgeFrame);
    badgeFrame.position.set(xNav + 1.5, topY + topThick - 0.04, z3);
    badgeFrame.receiveShadow = true;
    board.add(badgeFrame);

    // Frosted LED diffuser strip seated cleanly inside trim
    const diffuserGeo = new THREE.BoxGeometry(2.44, 0.065, 0.13);
    const diffuserMesh = new THREE.Mesh(diffuserGeo, matLightbar);
    diffuserMesh.position.set(xNav + 1.5, topY + topThick + 0.045, z3);
    board.add(diffuserMesh);

    // Subtle local glow light right above diffuser
    const barLight = new THREE.PointLight(0xe63926, 0.16, 3.8, 2);
    barLight.position.set(xNav + 1.5, topY + topThick + 0.38, z3);
    board.add(barLight);

    // Moving scanner highlight strip inside diffuser (for active typing timer)
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0xff5a45,
      transparent: true,
      opacity: 0.0
    });
    const scanMesh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.072, 0.14), scanMat);
    scanMesh.position.set(xNav + 1.5, topY + topThick + 0.048, z3);
    board.add(scanMesh);

    // ---------------------------------------------------------
    // 5. Build All 88 Sculpted Cherry-profile PBT Keycaps
    // ---------------------------------------------------------
    const keyEntries = new Map();
    const keyBaseY = plateY + 0.06;
    const homingBarMatCache = {};

    const createKeyMaterials = (spec, colors) => {
      const normalTex = createKeycapTexture(THREE, spec, colors, "normal");
      const pressedTex = createKeycapTexture(THREE, spec, colors, "pressed");
      const errTex = createKeycapTexture(THREE, spec, colors, "error");
      return { normalTex, pressedTex, errTex };
    };

    keys.forEach((spec) => {
      const geo = createCherryKeycapGeometry(THREE, spec);
      const textures = createKeyMaterials(spec, cw);

      // Matte dye-sub PBT keycaps: high roughness + low envMapIntensity so legends stay razor sharp
      const mat = new THREE.MeshStandardMaterial({
        map: textures.normalTex,
        metalness: 0.02,
        roughness: 0.84,
        bumpMap: pbtMaps.bumpMap,
        bumpScale: 0.0032,
        roughnessMap: pbtMaps.roughMap,
        envMapIntensity: 0.24
      });

      const group = new THREE.Group();
      group.position.set(spec.x, keyBaseY, spec.z);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      // Subtle, finely proportioned 3D homing bar on F and J keys
      if (spec.home) {
        const barMat = new THREE.MeshStandardMaterial({
          color: cw.alphaFg,
          metalness: 0.05,
          roughness: 0.72
        });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.015, 0.022), barMat);
        bar.position.set(0, 0.288, 0.22);
        group.add(bar);
        homingBarMatCache[spec.code] = barMat;
      }

      board.add(group);

      keyEntries.set(spec.code, {
        spec,
        group,
        mesh,
        mat,
        textures,
        baseY: keyBaseY,
        targetPress: 0, // 0..1
        currentPress: 0,
        errorTimer: 0,
        isPressed: false,
        visualState: "normal"
      });
    });

    // ---------------------------------------------------------
    // Camera Presets & Damped Orbit Interaction
    // ---------------------------------------------------------
    const VIEW_PRESETS = {
      studio: { yaw: 0.22, pitch: 0.58, dist: 19.6, targetY: 0.26 }, // dramatic low 3/4 hero product shot
      top: { yaw: 0.0, pitch: 1.18, dist: 19.2, targetY: 0.26 }     // crisp overhead typing keymap
    };
    let activePreset = "studio";

    const camState = {
      yaw: VIEW_PRESETS.studio.yaw,
      pitch: VIEW_PRESETS.studio.pitch,
      dist: VIEW_PRESETS.studio.dist,
      targetYaw: VIEW_PRESETS.studio.yaw,
      targetPitch: VIEW_PRESETS.studio.pitch,
      targetDist: VIEW_PRESETS.studio.dist,
      targetY: VIEW_PRESETS.studio.targetY
    };

    const applyCamera = () => {
      const r = camState.dist;
      const cosP = Math.cos(camState.pitch);
      const sinP = Math.sin(camState.pitch);
      const x = Math.sin(camState.yaw) * cosP * r;
      const y = sinP * r + camState.targetY;
      const z = Math.cos(camState.yaw) * cosP * r;
      camera.position.set(x, y, z);
      camera.lookAt(0, camState.targetY, 0.05);
    };
    applyCamera();

    // Drag to gently orbit around the metal chassis
    let dragging = false;
    let lastPX = 0;
    let lastPY = 0;

    canvas.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastPX = e.clientX;
      lastPY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastPX;
      const dy = e.clientY - lastPY;
      lastPX = e.clientX;
      lastPY = e.clientY;
      camState.targetYaw = Math.max(-0.85, Math.min(0.85, camState.targetYaw - dx * 0.0055));
      camState.targetPitch = Math.max(0.28, Math.min(1.32, camState.targetPitch + dy * 0.0048));
      wake();
    });

    const endDrag = () => { dragging = false; };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("dblclick", () => {
      const p = VIEW_PRESETS[activePreset];
      camState.targetYaw = p.yaw;
      camState.targetPitch = p.pitch;
      camState.targetDist = p.dist;
      wake();
    });

    // Resize observer
    const resize = () => {
      const w = mountEl.clientWidth || 720;
      const h = mountEl.clientHeight || 255;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Gently adjust distance for narrower screens so full 80% board stays framed
      const baseDist = activePreset === "studio" ? VIEW_PRESETS.studio.dist : VIEW_PRESETS.top.dist;
      const aspectBoost = camera.aspect < 2.35 ? (2.35 / Math.max(1.25, camera.aspect)) * 0.88 : 1.0;
      camState.targetDist = Math.max(baseDist, baseDist * aspectBoost);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };

    resize();
    let resizeObserver = null;
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(mountEl);
    } else {
      window.addEventListener("resize", resize);
    }

    // ---------------------------------------------------------
    // Animation Loop (Smart wake/sleep for battery efficiency)
    // ---------------------------------------------------------
    let runningMode = false;
    let lightPulse = 0; // 0..1
    let lightError = 0; // 0..1
    let rafId = 0;
    let lastTime = performance.now();
    let scanPhase = 0;

    const updateKeyTexture = (entry, nextMode) => {
      if (entry.visualState === nextMode) return;
      entry.visualState = nextMode;
      const tex =
        nextMode === "error"
          ? entry.textures.errTex
          : nextMode === "pressed"
          ? entry.textures.pressedTex
          : entry.textures.normalTex;
      entry.mat.map = tex;
      entry.mat.needsUpdate = true;
    };

    const tick = (now) => {
      rafId = 0;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let active = false;

      // Damped camera movement
      const dy = camState.targetYaw - camState.yaw;
      const dp = camState.targetPitch - camState.pitch;
      const dd = camState.targetDist - camState.dist;
      if (Math.abs(dy) > 0.0005 || Math.abs(dp) > 0.0005 || Math.abs(dd) > 0.005) {
        const k = 1 - Math.exp(-10 * dt);
        camState.yaw += dy * k;
        camState.pitch += dp * k;
        camState.dist += dd * k;
        applyCamera();
        active = true;
      }

      // Keycaps travel animation (3.4mm crisp mechanical spring feel)
      const pressSpeed = 1 - Math.exp(-38 * dt);
      const releaseSpeed = 1 - Math.exp(-22 * dt);
      const travelDist = 0.145;

      keyEntries.forEach((entry) => {
        if (entry.errorTimer > 0) {
          entry.errorTimer = Math.max(0, entry.errorTimer - dt);
          active = true;
        }
        const diff = entry.targetPress - entry.currentPress;
        if (Math.abs(diff) > 0.003) {
          entry.currentPress += diff * (diff > 0 ? pressSpeed : releaseSpeed);
          entry.group.position.y = entry.baseY - entry.currentPress * travelDist;
          active = true;
        } else if (entry.currentPress !== entry.targetPress) {
          entry.currentPress = entry.targetPress;
          entry.group.position.y = entry.baseY - entry.currentPress * travelDist;
        }

        const mode = entry.errorTimer > 0 ? "error" : entry.isPressed ? "pressed" : "normal";
        updateKeyTexture(entry, mode);
      });

      // Signature LED diffuser strip behavior
      if (lightPulse > 0) {
        lightPulse = Math.max(0, lightPulse - dt * 5.2);
        active = true;
      }
      if (lightError > 0) {
        lightError = Math.max(0, lightError - dt * 3.8);
        active = true;
      }

      if (runningMode) {
        scanPhase = (scanPhase + dt * 0.9) % 1;
        const offset = (scanPhase * 2 - 1) * 0.92;
        scanMesh.position.x = xNav + 1.5 + offset;
        scanMat.opacity = 0.85;
        matLightbar.color.setHex(0x28292c);
        matLightbar.emissive.setHex(lightError > 0 ? 0xe63926 : 0xd93624);
        matLightbar.emissiveIntensity = 0.25 + lightPulse * 0.85 + lightError * 1.1;
        barLight.color.setHex(0xe63926);
        barLight.intensity = 0.35 + lightPulse * 0.55 + lightError * 0.8;
        active = true;
      } else {
        scanMat.opacity = 0;
        matLightbar.color.setHex(0xf4f2ed);
        matLightbar.emissive.setHex(lightError > 0 || lightPulse > 0 ? 0xe63926 : 0xffffff);
        matLightbar.emissiveIntensity = 0.08 + lightPulse * 0.95 + lightError * 1.15;
        barLight.color.setHex(lightError > 0 || lightPulse > 0 ? 0xe63926 : 0xfff5eb);
        barLight.intensity = 0.14 + lightPulse * 0.5 + lightError * 0.7;
      }

      renderer.render(scene, camera);

      if (active) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    // Initial render
    applyCamera();
    renderer.render(scene, camera);

    // ---------------------------------------------------------
    // Public API
    // ---------------------------------------------------------
    return {
      setKeyPressed(code, pressed) {
        const entry = keyEntries.get(code);
        if (entry) {
          entry.isPressed = pressed;
          entry.targetPress = pressed ? 1 : 0;
        }
        if (pressed) {
          lightPulse = 1.0;
        }
        wake();
      },

      flashError(code) {
        lightError = 1.0;
        if (code) {
          const entry = keyEntries.get(code);
          if (entry) entry.errorTimer = 0.22;
        }
        wake();
      },

      releaseAll() {
        keyEntries.forEach((entry) => {
          entry.isPressed = false;
          entry.targetPress = 0;
        });
        wake();
      },

      setRunning(isRunning) {
        runningMode = Boolean(isRunning);
        wake();
      },

      setColorway(nextId) {
        if (!COLORWAYS[nextId] || nextId === currentColorwayKey) return;
        currentColorwayKey = nextId;
        cw = COLORWAYS[nextId];

        matCaseTop.color.setHex(cw.caseBase);
        matCaseTop.metalness = cw.metalness;
        matCaseTop.roughness = cw.roughness + 0.06;
        matCaseBottom.color.setHex(cw.caseBottom);
        matCaseBottom.metalness = cw.metalness;
        matCaseBottom.roughness = cw.roughness + 0.04;
        matBevelAccent.color.setHex(cw.caseBevel);
        matPlate.color.setHex(cw.plateColor);
        matPlate.metalness = cw.plateMetalness;
        matPlate.roughness = cw.plateRoughness;
        matWeight.color.setHex(cw.weightColor);
        matBadgeFrame.color.setHex(cw.badgeFrame);

        keyEntries.forEach((entry) => {
          entry.textures.normalTex.dispose();
          entry.textures.pressedTex.dispose();
          entry.textures.errTex.dispose();
          entry.textures = createKeyMaterials(entry.spec, cw);
          entry.visualState = ""; // force refresh
          if (homingBarMatCache[entry.spec.code]) {
            homingBarMatCache[entry.spec.code].color.set(cw.alphaFg);
          }
        });
        wake();
      },

      setView(presetName) {
        const p = VIEW_PRESETS[presetName];
        if (!p) return;
        activePreset = presetName;
        camState.targetYaw = p.yaw;
        camState.targetPitch = p.pitch;
        const aspectBoost = camera.aspect < 2.35 ? (2.35 / Math.max(1.25, camera.aspect)) * 0.88 : 1.0;
        camState.targetDist = Math.max(p.dist, p.dist * aspectBoost);
        wake();
      },

      resetView() {
        const p = VIEW_PRESETS[activePreset];
        camState.targetYaw = p.yaw;
        camState.targetPitch = p.pitch;
        const aspectBoost = camera.aspect < 2.35 ? (2.35 / Math.max(1.25, camera.aspect)) * 0.88 : 1.0;
        camState.targetDist = Math.max(p.dist, p.dist * aspectBoost);
        wake();
      },

      resize,
      getColorways: () => Object.values(COLORWAYS),
      dispose() {
        if (rafId) cancelAnimationFrame(rafId);
        if (resizeObserver) resizeObserver.disconnect();
        renderer.dispose();
      }
    };
  }

  window.Evo80Keyboard3D = { create: createEvo80Keyboard3D, COLORWAYS };
})();
