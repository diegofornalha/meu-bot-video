// Compositor do papel de cianótipo (WebGL2), adaptado de lemo-opuscar/styles/blueprint/demo/paper.js (MIT LemoLab — ver CREDITS).
// O papel é gerado no shader em coordenadas da FOLHA (nítido em qualquer zoom). Por cima entram: tinta (linhas brancas),
// fx (R sombra, B carimbo) e ov (camada colorida, alfa pré-multiplicado). `tone` é um mapa de exposição da folha (painéis
// mais desbotados ou mais carregados, como emulsão passada a pincel); `night` apaga a luz e deixa as linhas brilhando.
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D ink, fx, ov, tone;
uniform vec2 res, sheet;
uniform vec4 cam;        // cx, cy, zoom, rot
uniform float seed, night, fade;
uniform vec3 stampC;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031 + seed*.0173); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= .5; } return s; }
vec2 toSheet(vec2 s){ vec2 d = (s - res*.5)/cam.z; float c = cos(-cam.w), si = sin(-cam.w); return vec2(c*d.x - si*d.y, si*d.x + c*d.y) + cam.xy; }
vec3 paper(vec2 p){
  // exposição por painel: borda irregular (pincelada) + veios horizontais da emulsão
  vec2 wp = p + 170.*(vec2(fbm(p/330.), fbm(p/330. + 7.3)) - .5) + vec2(60.*(fbm(vec2(p.x/900., p.y/46.)) - .5), 0.);
  float tau = texture(tone, wp/sheet).r;
  float n1 = fbm(p/760.), n2 = fbm(vec2(p.x/1500., p.y/70.) + 3.), n3 = fbm(p/190. + 9.);
  tau = clamp(tau + .16*(n1-.5) + .07*(n2-.5), 0., 1.);
  vec3 dark = mix(vec3(.055,.130,.300), vec3(.215,.400,.640), tau);     // #0F2350 … desbotado
  vec3 light = mix(vec3(.110,.240,.490), vec3(.340,.530,.750), tau);    // #1D3F80 … #5B8CC4
  float m = clamp(.30 + .95*(n1-.42) + .30*(n2-.5) + .20*(n3-.5), 0., 1.);
  vec3 c = mix(dark, light, m);
  // fibras do papel
  float fib = vn(p*.55)*.5 + vn(p*1.7)*.5;
  c *= .955 + .075*fib;
  float fl = smoothstep(.93, 1., vn(vec2(p.x*.02 + p.y*.07, p.y*.9 - p.x*.3)*.35));
  c = mix(c, c*1.12 + .02, fl*.35);
  // vincos: a folha foi dobrada em cruz (borda clara, borda escura, azul gasto na dobra)
  float fx = p.x - sheet.x*.5 - 6.*(vn(vec2(p.y*.01, 2.))-.5), fy = p.y - sheet.y*.5 - 6.*(vn(vec2(p.x*.01, 5.))-.5);
  float cx = exp(-fx*fx/18.), cy = exp(-fy*fy/18.);
  c *= 1. + .06*sign(fx)*exp(-fx*fx/260.) + .05*sign(fy)*exp(-fy*fy/260.);
  float wear = (cx + cy)*smoothstep(.45, .8, fbm(p/9.));
  c = mix(c, vec3(.55,.66,.82), clamp(wear*.55, 0., .6));
  // bordas desbotadas, irregulares
  float e = min(min(p.x, sheet.x - p.x), min(p.y, sheet.y - p.y));
  float bl = smoothstep(90., 0., e + 70.*(fbm(p/60.)-.5));
  c = mix(c, vec3(.50,.62,.80), bl*.8);
  float cor = smoothstep(260., 0., length(min(p, sheet - p)) + 90.*(fbm(p/40.)-.5));
  c = mix(c, vec3(.58,.68,.84), cor*.5);
  float sp = smoothstep(.985, 1., vn(p/14. + 40.));
  c *= 1. - .18*sp;
  return c;
}
void main(){
  vec2 s = vec2(uv.x, 1.-uv.y)*res;
  vec2 p = toSheet(s);
  vec4 F = texture(fx, uv);
  vec4 Fb = textureLod(fx, uv, 3.);
  float inside = step(0., p.x)*step(p.x, sheet.x)*step(0., p.y)*step(p.y, sheet.y);
  vec3 deskC = vec3(.052,.066,.086) * (.9 + .2*fbm(p/30.));
  vec3 col = deskC;
  vec2 sp2 = p - vec2(14., 22.);
  float shadowIn = step(0., sp2.x)*step(sp2.x, sheet.x)*step(0., sp2.y)*step(sp2.y, sheet.y);
  col *= 1. - .55*shadowIn*(1.-inside);
  float L = 0.;
  if (inside > .5) {
    vec3 pc = paper(p);
    pc *= 1. - .66*night;                                   // luz apagada: o azul afunda…
    float L0 = texture(ink, uv).r;
    float L1 = textureLod(ink, uv, 1.6).r, L2 = textureLod(ink, uv, 2.8).r, L3 = textureLod(ink, uv, 4.5).r;
    float grainK = .80 + .20*smoothstep(.2, .8, vn(p*.9 + 3.));
    L = clamp(L0*grainK + L1*.18 + L2*.10 + night*L3*.5, 0., 1.);   // …e as linhas brancas ganham halo
    vec3 lineC = vec3(.905,.940,.975) * (1. - .10*night);
    pc = mix(pc, lineC, L*.96);
    col = pc;
  } else col *= 1. - .5*night;
  // sombras projetadas (mão, agentes): escurecem papel E linhas
  col *= 1. - .62*clamp(Fb.r*.5 + F.r*.5, 0., 1.);
  // carimbo de borracha: grão e falhas de tinta
  float st = F.b;
  if (st > .001) {
    float holes = smoothstep(.12, .45, vn(p*.45 + 11.)*.6 + fbm(p/6.)*.6);
    col = mix(col, stampC*(.85 + .2*fbm(p/20.)), clamp(st*holes*1.05, 0., .92));
  }
  vec2 q = uv - .5; col *= 1. - .22*dot(q, q)*2.0;
  vec4 O = texture(ov, uv);
  col = col*(1.-O.a) + O.rgb;
  col *= 1. - fade;
  o = vec4(col, 1.);
}`;

export function makePaper(canvas, W, H, toneCanvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const tex = (unit, mip = true) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const tInk = tex(0), tFx = tex(1), tOv = tex(2), tTone = tex(3, false);
  const U = n => gl.getUniformLocation(pr, n);
  gl.uniform1i(U('ink'), 0); gl.uniform1i(U('fx'), 1); gl.uniform1i(U('ov'), 2); gl.uniform1i(U('tone'), 3);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tTone); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, toneCanvas);   // sem inverter: v = y da folha
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  return (inkC, fxC, ovC, o) => {
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tInk); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, inkC); gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tFx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fxC); gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tOv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ovC); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform2f(U('res'), W, H); gl.uniform2f(U('sheet'), o.sheet[0], o.sheet[1]);
    gl.uniform4f(U('cam'), o.cam.x, o.cam.y, o.cam.z, o.cam.r || 0);
    gl.uniform1f(U('seed'), o.seed ?? 0); gl.uniform1f(U('night'), o.night ?? 0); gl.uniform1f(U('fade'), o.fade ?? 0);
    const sc = o.stampC || [.13, .60, .36]; gl.uniform3f(U('stampC'), sc[0], sc[1], sc[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}
