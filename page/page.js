// The page works without this file. It adds the burning light of the ring, the switch of the language, and the ways to send the link.
const root = document.documentElement, $ = (q) => document.querySelector(q), LINK = 'https://hozeam.github.io/hoze-client/';
const T = (en, ar) => (root.lang === 'ar' ? ar : en), calm = matchMedia('(prefers-reduced-motion: reduce)');
let tellTimer = 0;
const tell = (text) => { clearTimeout(tellTimer); $('#told').textContent = text; tellTimer = setTimeout(() => { $('#told').textContent = ''; }, 9000); };

$('#lang').addEventListener('click', () => {
  root.lang = root.lang === 'ar' ? 'en' : 'ar'; root.dir = root.lang === 'ar' ? 'rtl' : 'ltr';
  $('#told').textContent = '';
  try { localStorage.setItem('lang', root.lang); } catch { /* not allowed to keep anything */ }
});

// after the click the next thing he meets is the question of Windows: show it to him
$('#get').addEventListener('click', () => {
  tell(T('It is loading. This is what comes next.', 'عم ينزل. وهاد اللي رح يصير بعدها.'));
  setTimeout(() => $('#steps').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }), 1100);
});

async function copy() {
  try { await navigator.clipboard.writeText(LINK); }
  catch {                                     // some chats open links in a small browser of their own that knows only the old way
    const t = document.createElement('textarea'); t.value = LINK; t.readOnly = true; t.className = 'mark'; document.body.append(t); t.select();
    const done = document.execCommand('copy'); t.remove();
    if (!done) { tell(LINK); return; }
  }
  tell(T('Copied. Open it on your Windows computer.', 'انتسخ. افتحه على كمبيوتر الويندوز.'));
}
$('#copy').addEventListener('click', copy);
$('#send').addEventListener('click', async () => {
  if (!navigator.share) { await copy(); return; }
  try { await navigator.share({ title: 'Hoze', url: LINK }); } catch (e) { if (e.name !== 'AbortError') await copy(); }
});

// ---- the light: the same threads of light as in the client
const NOISE = 256;
function noise() {
  const data = new Uint8Array(NOISE * NOISE * 4); let s = 77;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let ch = 0; ch < 3; ch++) {
    const sum = new Float32Array(NOISE * NOISE); let amp = 1, lo = 9, hi = -9;
    for (let n = 8 << ch; n <= 128; n *= 2, amp *= 0.55) {
      const grid = Float32Array.from({ length: n * n }, rnd);
      for (let y = 0; y < NOISE; y++) for (let x = 0; x < NOISE; x++) {
        const fx = x / NOISE * n, fy = y / NOISE * n, i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
        const g = (p, q) => grid[(j + q) % n * n + (i + p) % n];
        sum[y * NOISE + x] += amp * ((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b);
      }
    }
    for (const w of sum) { lo = Math.min(lo, w); hi = Math.max(hi, w); }
    for (let i = 0; i < sum.length; i++) data[i * 4 + ch] = (sum[i] - lo) / (hi - lo) * 255;
  }
  return data;
}
const FRAGMENT = `precision highp float;
uniform sampler2D n; uniform vec2 res; uniform float t, r, awake; uniform vec3 c;
vec3 hot(vec3 c, float e) { vec3 deep = c * c * vec3(1.0, .85, 1.0); float w = max(e - .45, 0.0);
  return mix(deep, c, clamp(e * 1.4, 0.0, 1.0)) * (e / (1.0 + .18 * e)) + (w * w / (.8 + w)) * 1.5 * mix(c, vec3(1.0), .78); }
void main() {
  vec2 q = gl_FragCoord.xy - res * .5; float sd = length(q) - r, thick = max(2.0, r * .036), far = max(sd, 0.0) / r;
  vec2 dir = normalize(q + 1e-4); float cor = 0.0, m = t * .012;
  if (sd > -thick) {
    float lr = log(1.0 + far * 2.2);
    float petal = texture2D(n, dir * .105 + vec2(m, .37) - dir * lr * .030).r, band = texture2D(n, dir * .36 + vec2(.3, -m * 1.6) - dir * (lr * .060 + m)).g;
    float fine = texture2D(n, dir * .95 + vec2(m, .6) - dir * (lr * .075 + m * 1.7)).b, hair = texture2D(n, dir * 2.3 + vec2(.1, m) - dir * lr * .10).g;
    float big = smoothstep(.25, .85, petal), rays = .30 + .95 * band * band + .55 * (fine - .5) + .22 * (hair - .5) * smoothstep(.05, .5, far);
    float reach = mix(4.6, 2.3, awake) / (.55 + .95 * big);
    cor = max(rays, 0.0) * exp(-far * reach) * (.50 + awake * .42) + max(rays - .35, 0.0) * big * exp(-far * reach * .40) * (.16 + awake * .42);
    cor *= smoothstep(-thick, thick * .5, sd);
  }
  float side = sd > 0.0 ? exp(-sd / (thick * (1.5 + awake))) : exp(sd / (thick * .34));
  float rim = side * (.8 + .42 * texture2D(n, dir * .22 + vec2(t * .02, .1)).r);
  vec3 col = hot(c, cor * 1.4) + hot(c, rim * 1.25);
  col *= smoothstep(res.x * .5, res.x * .36, length(q));
  gl_FragColor = vec4(col, smoothstep(.8, -.8, sd));
}`;
function burn(canvas) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, NOISE, NOISE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise());
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const U = Object.fromEntries(['res', 't', 'r', 'awake', 'c'].map((k) => [k, gl.getUniformLocation(p, k)]));
  gl.uniform3f(U.c, 1, 0.62, 0.12);
  let awake = 0, want = 0, seen = true, last = 0, running = false;
  const draw = (now) => {
    running = seen && !document.hidden && !calm.matches;
    if (running) requestAnimationFrame(draw);
    if (now - last < 30 && running) return;   // 30 pictures a second are enough for a fire
    const sec = Math.min(0.1, (now - last) / 1000); last = now;
    awake += (want - awake) * Math.min(1, sec * 5);
    const box = canvas.clientWidth, px = Math.round(box * Math.min(devicePixelRatio || 1, 1.5));
    if (canvas.width !== px) { canvas.width = canvas.height = px; gl.viewport(0, 0, px, px); }
    gl.uniform2f(U.res, px, px); gl.uniform1f(U.t, now / 1000 + 40); gl.uniform1f(U.r, px / 3.4 / 2); gl.uniform1f(U.awake, awake);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const go = () => { if (!running) requestAnimationFrame(draw); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); }).observe(canvas);
  document.addEventListener('visibilitychange', go); addEventListener('resize', go); calm.addEventListener('change', go);
  for (const b of document.querySelectorAll('.o .ring')) for (const [name, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) b.addEventListener(name, () => { want = v; go(); });
  canvas.addEventListener('webglcontextlost', () => root.classList.remove('lit'));
  go();
  root.classList.add('lit');
}
try { burn($('#light')); } catch { /* the ring of the style sheet stays */ }
