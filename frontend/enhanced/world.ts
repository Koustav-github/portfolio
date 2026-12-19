import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { LANE, lettering, onSurface, portrait, type Moving, type Shape } from "./shapes";
import { PAGES, SCENES, SHAPES, type Scene } from "./scenes";
import * as glsl from "./shaders";
import { createSound, type Sound } from "./sound";
import { createSparks, penTrack } from "./sparks";
import { BUSY } from "@/lib/enhance";

/**
 * The enhanced site: one studio with black water, the page's title in solid
 * metal, and a cloud of metal dust that takes a new shape at every section.
 * The page itself stays ordinary HTML on top; this only draws behind it.
 */

const FOV = 34;
const SPAN = 30; // how much of the water ripples, in world units
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
const raw = (o: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...o });
const breathe = () => new Promise<void>((r) => setTimeout(r)); // lets the page respond between heavy steps

/**
 * From best to lightest; the world steps down until it runs smoothly. `ratio`
 * is drawn pixels per CSS pixel. Drawing large and letting the browser scale it
 * down smooths the edges for far less than multisampling all this dust costs.
 */
const LEVELS = [
  { ratio: 2, dust: 1, mirror: 0.45 },
  { ratio: 1.6, dust: 1, mirror: 0.5 },
  { ratio: 1.3, dust: 1, mirror: 0.5 },
  { ratio: 1, dust: 0.8, mirror: 0.45 },
  { ratio: 1, dust: 0.45, mirror: 0.3 },
  { ratio: 0.75, dust: 0.35, mirror: 0.3 },
];

/** `words` is where the section's text begins; null where it sits beside the shape. */
type Stop = { scene: Scene; top: number; words: number | null };
type Page = { geometry: THREE.BufferGeometry; seconds: number; width: number; metal: THREE.Color[]; rest: number; pen: ReturnType<typeof penTrack> };

const sections = (): Stop[] =>
  Array.from(document.querySelectorAll<HTMLElement>("main [data-scene]"), (el) => {
    const top = el.getBoundingClientRect().top + scrollY;
    const beside = "hero" in el.dataset || (el.dataset.scene === "portrait" && innerWidth >= 1024);
    return { scene: SCENES[el.dataset.scene!], top, words: beside ? null : top + parseFloat(getComputedStyle(el).paddingTop) };
  }).filter((s) => s.scene);

/** The studio's lamps, as light arriving from each direction. Only reflections see it. */
const STUDIO = /* glsl */ `in vec3 d;out vec4 o;
float bar(float x,float c,float w,float s){return smoothstep(w+s,w,abs(x-c));}
void main(){vec3 n=normalize(d);float a=atan(n.x,n.z);float up=n.y;
 float k=a+up*.55;                                                              // everything leans a little
 float l=.05+.10*smoothstep(-.2,-1.,up);
 l+=(1.5*bar(k,-.42,.20,.12)+.85*bar(k,.10,.05,.04)+1.1*bar(k,.50,.11,.16)+.5*bar(k,.92,.06,.08))*smoothstep(-.30,-.08,up)*smoothstep(.62,.34,up); // windows behind the camera
 l+=2.3*smoothstep(.40,.58,up)*smoothstep(.95,.72,up)*smoothstep(2.3,1.1,abs(a));  // the big soft light overhead
 l+=.22*bar(up,-.34,.10,.12)*smoothstep(1.6,.6,abs(a));                           // its glow on the floor
 l+=bar(a,-1.75,.10,.06)*bar(up,.12,.5,.2)*4.2+bar(a,1.95,.06,.05)*bar(up,.2,.55,.2)*5.; // strips at the sides
 l+=bar(abs(a),2.85,.12,.1)*bar(up,.3,.3,.2)*1.8;                                  // from behind
 o=vec4(vec3(l)*mix(vec3(1.),vec3(.93,.97,1.06),step(0.,a)),1.);}`;

export async function createWorld(canvas: HTMLCanvasElement, path: string, progress: (done: number) => void) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const float = renderer.extensions.has("EXT_color_buffer_float");
  if (!float && !renderer.extensions.has("EXT_color_buffer_half_float")) {
    renderer.dispose();
    throw new Error("This device can't run the dust simulation");
  }
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);

  // start where this machine ended up last time
  let level = touch ? 2 : 1;
  let known = false;
  try {
    const last = sessionStorage.getItem("km_level");
    if (last !== null) { level = clamp(Number(last) || 0, 0, LEVELS.length - 1); known = true; }
  } catch {
    /* storage may be blocked */
  }
  const settle = (l: number) => {
    level = l;
    try { sessionStorage.setItem("km_level", String(l)); } catch { /* storage may be blocked */ }
    fit();
  };

  /* ── light ─────────────────────────────────────────────── */
  const tint = { value: new THREE.Color("#d5dae1") };
  const studio = new THREE.Scene();
  studio.add(
    new THREE.Mesh(
      keep(new THREE.SphereGeometry(10, 48, 32)),
      keep(raw({
        side: THREE.BackSide,
        vertexShader: "out vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: STUDIO,
      })),
    ),
  );
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = keep(pmrem.fromScene(studio, 0, 0.1, 50)).texture;
  pmrem.dispose();
  progress(0.2);
  await breathe();

  const wallLook = keep(raw({
    side: THREE.BackSide, depthWrite: false, vertexShader: glsl.WALL_VERTEX, fragmentShader: glsl.WALL_FRAGMENT,
    uniforms: { uTint: tint, uGlow: { value: 1 }, uTime: { value: 0 }, uAt: { value: new THREE.Vector2(0.12, 0.14) } },
  }));
  const wall = new THREE.Mesh(keep(new THREE.SphereGeometry(80, 32, 20)), wallLook);
  wall.frustumCulled = false;
  wall.renderOrder = -1;
  scene.add(wall);

  /* ── the title, in metal ───────────────────────────────── */
  const write = { value: 0 }, gone = { value: 0 };
  const metal = keep(new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.07, envMapIntensity: 1.15, side: THREE.DoubleSide }));
  metal.onBeforeCompile = (s) => {
    s.uniforms.uWrite = write;
    s.uniforms.uGone = gone;
    s.vertexShader = glsl.METAL_VERTEX_HEAD + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvBirth=birth;vObj=position;");
    s.fragmentShader = glsl.METAL_FRAGMENT_HEAD + s.fragmentShader
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n" + glsl.METAL_CUT)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + glsl.METAL_GLOW);
  };
  const title = new THREE.Mesh(new THREE.BufferGeometry(), metal);
  title.frustumCulled = false;
  scene.add(title);
  const sparks = keep(createSparks(touch ? 260 : 620));
  scene.add(sparks.lines);
  // the pen's glow while it writes; afterwards a lamp that follows the pointer
  const lamp = new THREE.PointLight(0xffffff, 0, 0, 2);
  scene.add(lamp);

  const pages = new Map<string, Page>();
  const pageKey = (p: string) => (PAGES[p] ? p : PAGES["/" + p.split("/")[1]] ? "/" + p.split("/")[1] : "/");
  const makePage = (k: string): Page => {
    let made = pages.get(k);
    if (!made) {
      const def = PAGES[k];
      const { geometry, seconds } = lettering(def.lines, def.width);
      made = { geometry: keep(geometry), seconds, width: def.width, metal: def.metal.map((c) => new THREE.Color(c)), rest: 0.4 - geometry.boundingBox!.min.y, pen: penTrack(geometry) };
      pages.set(k, made);
    }
    return made;
  };
  let key = pageKey(path);
  let page = makePage(key);

  /* ── dust ──────────────────────────────────────────────── */
  const side = touch ? 208 : 300;
  const count = side * side;
  const makeState = () =>
    keep(new THREE.WebGLRenderTarget(side, side, {
      count: 2, type: float ? THREE.FloatType : THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false,
    }));
  let now = makeState(), next = makeState();
  const textures = new Map<string, { grains: THREE.DataTexture; lanes: THREE.DataTexture }>();
  // half floats, because those can always be read between two points
  const toLanes = (s: Shape, rows: number) => {
    const t = keep(new THREE.DataTexture(Uint16Array.from(s, THREE.DataUtils.toHalfFloat), LANE, rows, THREE.RGBAFormat, THREE.HalfFloatType));
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.wrapS = THREE.RepeatWrapping;
    t.needsUpdate = true;
    renderer.initTexture(t);
    return t;
  };
  const still = toLanes(new Float32Array(LANE * 4), 1);
  const toTexture = (s: Shape) => {
    const t = keep(new THREE.DataTexture(s as Float32Array<ArrayBuffer>, side, side, THREE.RGBAFormat, THREE.FloatType));
    t.needsUpdate = true;
    renderer.initTexture(t); // now, and not in the middle of a scroll
    return t;
  };
  const shapeKey = (s: Scene, k: string) => (s.shape === "title" ? "title:" + k : s.shape);
  const loadShape = async (s: Scene, k: string) => {
    const name = shapeKey(s, k);
    if (textures.has(name)) return;
    const made: Shape | Moving = s.shape === "title" ? onSurface(count, makePage(k).geometry) : s.shape === "portrait" ? await portrait(count) : SHAPES[s.shape](count);
    textures.set(name, "lanes" in made ? { grains: toTexture(made.grains), lanes: toLanes(made.lanes, made.rows) } : { grains: toTexture(made), lanes: still });
  };
  textures.set("drift", { grains: toTexture(SHAPES.drift(count) as Shape), lanes: still });

  const step = keep(raw({
    vertexShader: glsl.QUAD, fragmentShader: glsl.DUST_STEP, depthTest: false, depthWrite: false,
    uniforms: {
      tPos: { value: null }, tVel: { value: null }, tA: { value: null }, tB: { value: null }, tLaneA: { value: null }, tLaneB: { value: null }, uFlow: { value: 0 },
      offA: { value: new THREE.Vector3() }, offB: { value: new THREE.Vector3() },
      uScale: { value: new THREE.Vector2(1, 1) }, uSpin: { value: new THREE.Vector2() },
      uT: { value: 0 }, uTime: { value: 0 }, uDt: { value: 0 }, uStart: { value: 1 },
      uRay: { value: new THREE.Vector3(0, 0, -1) }, uEye: { value: new THREE.Vector3() }, uPush: { value: 0 }, uHold: { value: 0 },
      uShock: { value: 9 }, uShockAt: { value: new THREE.Vector3() },
    },
  }));
  const quad = keep(new FullScreenQuad(step));

  const grains = keep(new THREE.BufferGeometry());
  const where = new Float32Array(count * 3);
  // shuffled, so drawing fewer grains thins every shape evenly
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.forEach((o, i) => {
    where[i * 3] = ((o % side) + 0.5) / side;
    where[i * 3 + 1] = (((o / side) | 0) + 0.5) / side;
  });
  grains.setAttribute("position", new THREE.BufferAttribute(where, 3));
  const dustLook = keep(raw({
    vertexShader: glsl.DUST_VERTEX, fragmentShader: glsl.DUST_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      tPos: { value: null }, tVel: { value: null }, uSize: { value: 1 }, uTime: { value: 0 }, uMirror: { value: 1 }, uFocus: { value: 13 }, uAlpha: { value: 0 },
      c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() },
    },
  }));
  const dust = new THREE.Points(grains, dustLook);
  dust.frustumCulled = false;
  let glow = 2.2;
  let mirrored = 1; // loose dust is left out of the water's reflection
  dust.onBeforeRender = (_r, _s, through) => {
    const direct = through === camera;
    dustLook.uniforms.uMirror.value = direct ? 1 : mirrored * glow; // the water shows a blur, so fewer grains, each brighter
    grains.setDrawRange(0, Math.floor(count * LEVELS[level].dust * (direct ? 1 : mirrored > 0.01 ? 0.4 : 0)));
  };
  scene.add(dust);

  /* ── water ─────────────────────────────────────────────── */
  const makeWave = () =>
    keep(new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
  let wave = makeWave(), wave2 = makeWave();
  const waves = keep(raw({
    vertexShader: glsl.QUAD, fragmentShader: glsl.WAVES, depthTest: false, depthWrite: false,
    uniforms: { tH: { value: null }, uPx: { value: new THREE.Vector2(1 / 256, 1 / 256) }, uDrop: { value: new THREE.Vector3() }, uDrip: { value: new THREE.Vector3() } },
  }));
  const water = new Reflector(keep(new THREE.PlaneGeometry(140, 140)), {
    textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 0.003,
    shader: {
      name: "Water", vertexShader: glsl.WATER_VERTEX, fragmentShader: glsl.WATER_FRAGMENT,
      uniforms: {
        color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
        tH: { value: null }, uTint: { value: null }, uTime: { value: 0 }, uSpan: { value: SPAN },
      },
    },
  });
  const waterLook = water.material as THREE.ShaderMaterial;
  waterLook.glslVersion = THREE.GLSL3;
  waterLook.uniforms.uTint = tint;
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  /* ── the WebDev projects, on curved screens ────────────── */
  const screens = new THREE.Group();
  const fronts: THREE.MeshBasicMaterial[] = [];
  screens.visible = false;
  scene.add(screens);
  const loadScreens = async (images: string[]) => {
    if (screens.children.length || !images.length) return;
    const loader = new THREE.TextureLoader();
    const maps = await Promise.all(images.map((src) => loader.loadAsync(`/_next/image?url=${encodeURIComponent(src)}&w=828&q=75`)));
    const n = maps.length * 2, r = 5.4, gap = 0.1;
    const arc = (Math.PI * 2) / n - gap;
    const back = keep(new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 1, roughness: 0.35, side: THREE.BackSide }));
    maps.forEach((map, m) => {
      keep(map);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      renderer.initTexture(map);
      const { width, height } = map.image as HTMLImageElement;
      const front = keep(new THREE.MeshBasicMaterial({ map }));
      fronts.push(front);
      for (const i of [m, m + maps.length]) {
        const g = keep(new THREE.CylinderGeometry(r, r, (arc * r * height) / width, 28, 1, true, i * (arc + gap), arc));
        screens.add(new THREE.Mesh(g, front), new THREE.Mesh(g, back));
      }
    });
  };

  /* ── lens ──────────────────────────────────────────────── */
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.45, 1);
  // a highlight far brighter than the rest would bloom into a square
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace("vec4 texel = texture2D( tDiffuse, vUv );", "vec4 texel = min( texture2D( tDiffuse, vUv ), vec4( 5.0 ) );");
  const film = new ShaderPass(
    raw({ vertexShader: glsl.QUAD, fragmentShader: glsl.FILM, uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uFade: { value: 0 }, uDim: { value: 0 }, uText: { value: new THREE.Vector3(9, -9, -9) } } }),
  );
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(film);

  /* ── the page: which section is on screen ──────────────── */
  let stops: Stop[] = [];
  const measure = () => {
    stops = sections();
    if (!stops.length) stops = [{ scene: SCENES.calm, top: 0, words: null }];
  };

  let w = 1, h = 1;
  const fit = () => {
    w = innerWidth;
    h = innerHeight;
    const l = LEVELS[level];
    renderer.setPixelRatio(l.ratio);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(l.ratio);
    composer.setSize(w, h);
    bloom.setSize((w * l.ratio) / 3, (h * l.ratio) / 3);
    water.getRenderTarget().setSize(Math.round(w * l.ratio * l.mirror), Math.round(h * l.ratio * l.mirror));
    camera.aspect = w / h;
    canvas.dataset.level = String(level);
    measure();
  };

  let sound: Sound | null = null;
  let written = false;
  let started = 0; // seconds since this page's title began to be written
  const enter = () => {
    title.geometry = page.geometry;
    title.position.y = page.rest;
    started = 0;
    written = false;
    measure();
  };
  const loadPage = async (k: string, report?: (x: number) => void) => {
    const needed = sections().map((s) => s.scene);
    for (let i = 0; i < needed.length; i++) {
      await loadShape(needed[i], k).catch((err) => console.warn("enhance:", err)); // loose dust stands in
      report?.((i + 1) / needed.length);
      await breathe();
    }
    const shots = Array.from(document.querySelectorAll<HTMLElement>("main [data-shot]"), (el) => el.dataset.shot!);
    await loadScreens(shots).catch((err) => console.warn("enhance:", err));
  };

  await loadPage(key, (x) => progress(0.3 + x * 0.5));
  enter();
  fit();
  // every program is compiled now, side by side and off the main thread, for
  // the kind of target it will draw to; otherwise the first frame stalls
  const stage = new THREE.Scene();
  const plain = keep(new THREE.PlaneGeometry(1, 1));
  for (const m of [step, waves, bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) stage.add(new THREE.Mesh(plain, m));
  renderer.setRenderTarget(composer.renderTarget1);
  const compiled = [renderer.compileAsync(scene, camera), renderer.compileAsync(stage, camera)];
  renderer.setRenderTarget(null);
  stage.clear().add(new THREE.Mesh(plain, film.material));
  compiled.push(renderer.compileAsync(stage, camera));
  await Promise.all(compiled).catch(() => {});
  progress(0.95);

  /* ── input ─────────────────────────────────────────────── */
  const ray = new THREE.Ray();
  const mouse = new THREE.Vector2(), eased = new THREE.Vector2(), last = new THREE.Vector2();
  let speed = 0, holding = false, held = 0;
  let grabbed = false, angle = 0, spun = 0, tip = 0, pulled = 0; // the title, turned by hand
  const onMove = (e: PointerEvent) => {
    mouse.set((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2);
    if (!grabbed) return;
    pulled += e.movementX * 0.007;
    canvas.dispatchEvent(new Event("spun"));
    tip = clamp(tip + e.movementY * 0.003, -0.5, 0.5);
  };
  const onDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.button) return;
    const on = e.target as Element, name = on.closest("[data-hero] [data-signature]");
    if (!name && on.closest(BUSY)) return;
    e.preventDefault(); // holding is not the start of a text selection
    if (name || metalShown) grabbed = title.visible;
    else holding = true;
  };
  const onUp = () => {
    if (holding && held > 0.3) {
      canvas.dispatchEvent(new Event("held"));
      step.uniforms.uShock.value = 0;
      sound?.burst();
      (step.uniforms.uShockAt.value as THREE.Vector3).copy(ray.direction).multiplyScalar(dustLook.uniforms.uFocus.value).add(camera.position);
    }
    if (grabbed && Math.abs(spun) > 1.5) sound?.ring(Math.min(1, Math.abs(spun) / 8));
    holding = grabbed = false;
  };
  const resized = new ResizeObserver(measure);
  resized.observe(document.body);
  addEventListener("resize", fit);
  addEventListener("pointermove", onMove, { passive: true });
  addEventListener("pointerdown", onDown);
  addEventListener("pointerup", onUp);
  addEventListener("blur", onUp);

  /* ── every frame ───────────────────────────────────────── */
  const look = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3(), eyeA = new THREE.Vector3(), lookA = new THREE.Vector3();
  const spot = new THREE.Vector3();
  const metals = page.metal.map((c) => c.clone());
  let shift = 0, time = 0, then = 0, frame = 0, first = true, scrolled = scrollY;
  let spent = 0, frames = 0, slow = 0, dusty = false;
  let metalShown = true;

  const isTitle = (s: Scene) => s.solid === "title";
  const via = new THREE.Vector3(), far = new THREE.Vector3();
  /** How far the flight through a section's shape has come, 0 to 1. */
  const flown = (s: Stop) => (calm || s.words === null || !s.scene.fly ? 0 : 1 - smooth(h * 0.6, h * 1.35, s.words - scrollY));
  const aim = (s: Scene, out: THREE.Vector3, target: THREE.Vector3, along: number, fly: number) => {
    target.fromArray(s.look);
    out.fromArray(s.cam);
    if (isTitle(s)) {
      target.y = page.rest + 0.1;
      out.y = page.rest - 0.25;
    }
    if (!calm) out.x += (along - 0.3) * 2.2; // an unhurried orbit as the section goes by
    const wide = isTitle(s) ? page.width * 1.22 : s.wide;
    const need = wide / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camera.aspect);
    out.sub(target).multiplyScalar(Math.max(1, need / out.length())).add(target);
    if (fly && s.fly) { // a curve from here, bent towards `via`
      const a = (1 - fly) ** 2, b = 2 * fly * (1 - fly), c = fly * fly;
      out.multiplyScalar(a).addScaledVector(via.fromArray(s.fly.via), b).addScaledVector(far.fromArray(s.fly.cam), c);
      target.lerp(far.fromArray(s.fly.look), fly * fly * (3 - 2 * fly));
    }
    out.y = Math.max(0.7, out.y);
  };
  const offset = (s: Scene, out: THREE.Vector3) => {
    out.fromArray(s.off);
    if (isTitle(s)) out.y = page.rest;
    else if (camera.aspect < 1.1) out.x = 0;
  };
  const turn = (s: Scene) => {
    const v = s.spin ?? 0;
    if (calm) return 0;
    return v < 0 ? Math.sin(time * 0.25) * 0.16 * -v + eased.x * 0.22 : ((time * v) / 60) * Math.PI * 2;
  };

  const draw = (ms: number) => {
    const real = Math.min(0.25, (ms - then) / 1000 || 0.016);
    then = ms;
    const dt = Math.min(real, 1 / 30);
    time += dt;
    started += dt;
    const ease = (k: number) => (first ? 1 : 1 - Math.exp(-dt * k));

    // step down if the machine can't keep up
    if (time > 1.5 && real < 0.2) {
      spent += real;
      if (++frames === 30) {
        const average = spent / frames;
        canvas.dataset.ms = (average * 1000).toFixed(1);
        slow = average > 0.0215 ? slow + 1 : 0;
        if (slow > (average > 0.03 ? 0 : 1) && level < LEVELS.length - 1) {
          slow = 0;
          settle(level + 1);
        }
        spent = frames = 0;
      }
    }

    // where the scroll is: on its way from stop A to stop B, t of the way
    const y = scrollY;
    let i = 0;
    while (i + 1 < stops.length && y >= stops[i + 1].top - h * 0.95) i++;
    const A = stops[Math.max(0, i - 1)].scene, B = stops[i].scene;
    const t = i ? clamp((y - (stops[i].top - h * 0.95)) / (h * 0.65), 0, 1) : 1;
    const e = t * t * (3 - 2 * t);
    const end = stops[i + 1]?.top ?? document.documentElement.scrollHeight;
    const along = clamp((y + h * 0.3 - stops[i].top) / Math.max(1, end - stops[i].top), 0, 1);

    // camera
    eased.lerp(mouse, ease(calm ? 0 : 3));
    const flight = flown(stops[i]);
    aim(B, wantEye, wantLook, along, flight);
    if (t < 1) {
      aim(A, eyeA, lookA, 1, i ? flown(stops[i - 1]) : 0);
      wantEye.lerpVectors(eyeA, wantEye, e);
      wantLook.lerpVectors(lookA, wantLook, e);
    }
    wantEye.x += eased.x * 0.9 * (1 - flight * 0.7); // the head turns with the pointer
    wantEye.y = Math.max(0.6, wantEye.y + eased.y * 0.35);
    camera.position.lerp(wantEye, ease(3.2));
    look.lerp(wantLook, ease(3.2));
    const lift = (s: Scene) => (isTitle(s) ? 0.1 : 0);
    shift += (lerp(lift(A), lift(B), e) - shift) * ease(3);
    camera.setViewOffset(w, h, 0, h * shift, w, h);
    camera.lookAt(look);
    camera.updateMatrixWorld();

    // colour and light
    page.metal.forEach((c, n) => metals[n].lerp(c, ease(2.5)));
    tint.value.copy(metals[1]);
    (["c1", "c2", "c3"] as const).forEach((c, n) => dustLook.uniforms[c].value.copy(metals[n]));
    wallLook.uniforms.uGlow.value = lerp(A.light ?? 0.4, B.light ?? 0.4, e);
    wallLook.uniforms.uTime.value = time;
    scene.environmentRotation.set(-eased.y * 0.1, eased.x * 0.45 + (calm ? 0 : Math.sin(time * 0.17) * 0.22), 0);

    // the title: written, worn away to dust, then whole again
    write.value = calm ? 2 : started / (page.seconds * 1.25);
    gone.value = isTitle(B) ? (t < 1 ? 1 - smooth(0.5, 0.98, t) : 0) : isTitle(A) ? smooth(0.02, 0.5, t) : 1;
    title.visible = gone.value < 1;
    metalShown = isTitle(B) && t >= 1;
    if (grabbed) {
      spun = clamp(lerp(spun, pulled / dt, 0.4), -16, 16);
      angle += pulled;
      pulled = 0;
    } else { // let go, it spins down and swings back to face you
      spun = (spun - Math.sin(angle) * 9 * dt) * Math.exp(-dt * (gone.value > 0 ? 6 : 1.15));
      angle += spun * dt;
      tip *= Math.exp(-dt * 2.5);
      if (gone.value > 0) angle = lerp(angle, Math.round(angle / (Math.PI * 2)) * Math.PI * 2, ease(7));
    }
    title.rotation.set(tip, angle + eased.x * 0.07, 0);

    // the pen: a glow and sparks at the point that is being written
    const nib = !calm && write.value < 1 && metalShown ? page.pen(write.value) : null;
    if (nib) {
      spot.set(nib[0], nib[1], 0.25).applyEuler(title.rotation).add(title.position);
      sparks.throw(spot.x, spot.y, spot.z, Math.ceil(dt * (touch ? 130 : 320) * Math.random() * 1.4));
      lamp.position.copy(spot).setZ(1.1);
      lamp.color.setRGB(1, 0.5, 0.16);
      lamp.intensity = 26;
    } else {
      lamp.color.lerp(metals[0], ease(3));
      lamp.intensity += ((metalShown ? 15 : 0) - lamp.intensity) * ease(3);
    }
    if (!written && write.value > 1.02 && metalShown) {
      written = true;
      sound?.ring(0.8);
      canvas.dispatchEvent(new Event("written"));
    }

    // dust
    let alpha = lerp(A.dust ?? 1, B.dust ?? 1, e);
    if (t < 1 && isTitle(B)) alpha = (1 - smooth(0.8, 1, t)) * (A.dust ?? 1);
    else if (t < 1 && isTitle(A)) alpha = smooth(0, 0.22, t) * (B.dust ?? 1);
    const paint = dustLook.uniforms;
    // once a section's words arrive, its shape steps back and lets them be read
    const read = (s: Stop) => (s.words === null ? 0 : 1 - smooth(h * 0.36, h * 0.78, s.words - y));
    const behind = lerp(i ? read(stops[i - 1]) : 0, read(stops[i]), e);
    alpha *= 1 - behind * 0.86;
    mirrored = lerp(A.shape === "drift" ? 0 : 1, B.shape === "drift" ? 0 : 1, e);
    glow = isTitle(B) ? 2.2 : 1.3 - flight;
    metal.color.copy(metals[1]).lerp(metals[0], 0.35).multiplyScalar(1 - behind * 0.9);
    paint.uAlpha.value += (alpha * (camera.aspect < 1.1 ? 0.75 : 1) - paint.uAlpha.value) * ease(8);
    if (!dusty && t >= 1 && !isTitle(B) && B.shape !== "drift") {
      dusty = true;
      canvas.dispatchEvent(new Event("dust"));
    }
    const u = step.uniforms;
    const pick = (s: Scene) => textures.get(shapeKey(s, key)) ?? textures.get("drift")!;
    const from = pick(A), into = pick(B);
    u.tA.value = from.grains;
    u.tLaneA.value = from.lanes;
    u.tB.value = into.grains;
    u.tLaneB.value = into.lanes;
    u.uFlow.value = calm ? 0 : time;
    offset(A, u.offA.value);
    offset(B, u.offB.value);
    u.uScale.value.set(A.scale ?? 1, B.scale ?? 1);
    u.uSpin.value.set(turn(A), turn(B));
    u.uT.value = t;
    u.uTime.value = time;
    u.uDt.value = dt;
    u.uStart.value = first ? 1 : 0;

    ray.origin.copy(camera.position);
    ray.direction.set(mouse.x, mouse.y, 0.5).unproject(camera).sub(camera.position).normalize();
    if (!nib && metalShown) { // the lamp, held just in front of the metal
      const d = (1.5 - ray.origin.z) / Math.min(-0.05, ray.direction.z);
      lamp.position.lerp(spot.copy(ray.direction).multiplyScalar(d).add(ray.origin), ease(7));
    }
    const moved = first ? 0 : mouse.distanceTo(last);
    last.copy(mouse);
    speed += (Math.min(1, moved * 14) - speed) * ease(moved > 0.002 ? 14 : 4);
    held += ((holding ? 1 : 0) - held) * ease(holding ? 4 : 9);
    u.uRay.value.copy(ray.direction);
    u.uEye.value.copy(camera.position);
    u.uPush.value = speed * (1 - held);
    u.uHold.value = held;
    u.uShock.value += dt;
    dust.visible = paint.uAlpha.value > 0.002;
    if (dust.visible || first) {
      u.tPos.value = now.textures[0];
      u.tVel.value = now.textures[1];
      quad.material = step;
      renderer.setRenderTarget(next);
      quad.render(renderer);
      [now, next] = [next, now];
    }
    paint.tPos.value = now.textures[0];
    paint.tVel.value = now.textures[1];
    paint.uTime.value = calm ? 0 : time;
    paint.uFocus.value = lerp(camera.position.distanceTo(spot.set(u.offB.value.x, u.offB.value.y, 0)), 5.5, flight);
    paint.uSize.value = h * LEVELS[level].ratio * 0.034 * Math.sqrt(1 / LEVELS[level].dust);

    // water: the pointer draws on it, and now and then a drop falls
    const drop = waves.uniforms.uDrop.value as THREE.Vector3, drip = waves.uniforms.uDrip.value as THREE.Vector3;
    const reach = ray.direction.y < -0.01 ? -ray.origin.y / ray.direction.y : 0;
    drop.set(0, 0, 0);
    if (reach > 0 && reach < 40 && moved > 0.0015) {
      ray.at(reach, spot);
      drop.set(spot.x / SPAN + 0.5, spot.z / SPAN + 0.5, 0.035 * Math.min(1, moved * 22));
    }
    drip.set(0, 0, 0);
    if (!calm && Math.random() < dt * 0.55) drip.set(0.5 + (Math.random() - 0.5) * 0.55, 0.5 + (Math.random() - 0.5) * 0.35, 0.09);
    sparks.step(dt, (x, z) => void drip.set(x / SPAN + 0.5, z / SPAN + 0.5, 0.05));
    waves.uniforms.tH.value = wave.texture;
    quad.material = waves;
    renderer.setRenderTarget(wave2);
    quad.render(renderer);
    renderer.setRenderTarget(null);
    [wave, wave2] = [wave2, wave];
    waterLook.uniforms.tH.value = wave.texture;
    waterLook.uniforms.uTime.value = time;

    // the screens turn with the scroll
    const show = B.solid === "screens" ? e : A.solid === "screens" ? 1 - e : 0;
    screens.visible = show > 0.01 && screens.children.length > 0;
    if (screens.visible) {
      screens.rotation.y += (calm ? 0 : dt * 0.09) + (y - scrolled) * 0.0011;
      screens.position.set(0, 2.9 - (1 - show) * 5.5, -3.2);
      fronts.forEach((m) => m.color.setScalar(0.5 * (1 - behind * 0.9)));
    }
    sound?.update(Math.min(1, Math.abs(y - scrolled) / dt / 2600 + speed * 0.3 + Math.abs(spun) * 0.04), nib ? 1 : 0, held);
    scrolled = y;

    const f = film.uniforms;
    f.uTime.value = time;
    f.uFade.value = Math.min(1, f.uFade.value + dt / 0.9);
    const line = (at: number) => 1 - (at - y) / h; // a place on the page, up the screen
    f.uText.value.set(
      i && stops[i - 1].words !== null ? line(stops[i].top) : 9,
      stops[i].words === null ? -9 : line(stops[i].words!),
      stops[i + 1] ? line(stops[i + 1].top) : -9,
    );
    f.uDim.value += (behind * 0.42 - f.uDim.value) * ease(2.2);
    composer.render(dt);
    first = false;
  };

  const site = document.querySelector<HTMLElement>("[data-site]");
  const tick = (ms: number) => {
    frame = requestAnimationFrame(tick);
    const rest = document.hidden || !!site?.inert;
    sound?.rest(rest);
    if (rest) then = ms; // out of sight
    else draw(ms);
  };
  // frames drawn before anything is shown: the first one seen isn't a stall,
  // and their cost picks the quality, not the visitor's first scroll
  const cost = () => {
    const gl = renderer.getContext(), pixel = new Uint8Array(4);
    let best = Infinity;
    for (let i = 0; i < 5; i++) {
      const t = performance.now();
      draw(t);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); // waits for the GPU to finish
      if (i) best = Math.min(best, performance.now() - t);
    }
    return best;
  };
  while (cost() > 16 && !known && level < LEVELS.length - 2) {
    settle(level + 1);
    await breathe();
  }
  frame = requestAnimationFrame(tick);
  progress(1);

  return {
    /** The site moved to another page: its title is written in its own metal. */
    async route(path: string) {
      const k = pageKey(path);
      film.uniforms.uDim.value = 1;
      page = makePage(k);
      key = k;
      enter();
      await loadPage(k);
    },
    /** Plays the opening from the first stroke. */
    begin() {
      started = 0;
      written = false;
      film.uniforms.uFade.value = 0;
      first = true;
      measure();
    },
    /** Called from a click, as browsers ask before they play anything. */
    hear(on: boolean) {
      sound?.stop();
      sound = on ? createSound() : null;
    },
    dispose() {
      cancelAnimationFrame(frame);
      sound?.stop();
      resized.disconnect();
      removeEventListener("resize", fit);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerdown", onDown);
      removeEventListener("pointerup", onUp);
      removeEventListener("blur", onUp);
      trash.forEach((t) => t.dispose());
      water.dispose();
      composer.dispose();
      bloom.dispose();
      film.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type World = Awaited<ReturnType<typeof createWorld>>;
