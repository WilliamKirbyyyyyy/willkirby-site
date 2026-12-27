/* Particle cloud engine. Plain WebGL2, no libraries.
   Each frame: fluid sim (cursor) -> particle sim (pulled onto a shape) -> draw points.
   Shapes: 0 W, 1 rivet, 2 spark, 3 task manager window, 4 VR headset (from the real
   Fusion dimensions), 5 magnifying glass, 6 RIVET logo, 7 Kirby Systems logo.
   const cloud = createCloud(canvas, { paper: [r, g, b], phone, reduced });  returns null without WebGL2
   cloud.setFrame({ x, y, w, h }, jump)  rect in viewport px that the shape should fill; call as the page scrolls
   cloud.setDark({ x, y, w, h, color })  rect in viewport px of a dark section, and its colour as [r, g, b] from 0 to 1:
                                      light particles are drawn on that colour, inside that rect only.
                                      Call every time you call setFrame while that section is current, null otherwise
   cloud.setShape(n), cloud.play(), cloud.pause(), cloud.move(x, y), cloud.resize(), cloud.destroy()
   cloud.sample()                     a few particle positions, to check the shape is really there */
export function createCloud(canvas, { paper = [.957, .953, .937], phone = false, reduced = false } = {}) {
const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
const full = gl && gl.getExtension('EXT_color_buffer_float');
if (!gl || !(full || gl.getExtension('EXT_color_buffer_half_float'))) return null;
let shape = 0;
const SIDE = phone ? 256 : 512, COUNT = SIDE * SIDE;
const VS = `#version 300 es
out vec2 uv; void main(){ uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(uv*2.-1.,0,1); }`;
/* Fragment shaders default to 16-bit whole numbers on many phones, which breaks hash4: always ask for highp int */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; in vec2 uv; out vec4 o;
`;
const program = (v, f) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
  return { p, u };
};
/* use(program, {uniform: number | array | texture}) */
const use = (g, vals) => {
  gl.useProgram(g.p); let unit = 0;
  for (const k in vals) {
    const e = g.u[k]; if (!e) continue; const [l, t] = e, v = vals[k];
    if (t === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); }
    else if (t === gl.INT) gl.uniform1i(l, v);
    else if (t === gl.FLOAT) gl.uniform1f(l, v);
    else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, v);
    else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, v);
    else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, v);
    else if (t === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v);
  }
};
const target = (w, h, f32, filter) => {
  const tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, f32 ? gl.RGBA32F : gl.RGBA16F, w, h, 0, gl.RGBA, f32 ? gl.FLOAT : gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  return { tex, fb, w, h };
};
const pair = (...a) => { let r = target(...a), w = target(...a); return { get read() { return r; }, get write() { return w; }, swap() { [r, w] = [w, r]; } }; };
const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
const pass = (g, vals, dst) => {
  use(g, vals); const t = dst.swap ? dst.write : dst;
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.viewport(0, 0, t.w, t.h);
  gl.drawArrays(gl.TRIANGLES, 0, 3); if (dst.swap) dst.swap();
};

/* ---------- fluid ---------- */
const N = phone ? 128 : 256, L = gl.LINEAR;
const vel = pair(N, N, false, L), dye = pair(N, N, false, L), prs = pair(N, N, false, L), tmp = target(N, N, false, L);
const NB = `uniform sampler2D a,b; uniform vec2 px; uniform float dt,k;
#define T(s,x,y) texture(s,uv+vec2(x,y)*px)
`;
const curl = program(VS, HEAD + NB + `void main(){ o=vec4(.5*(T(a,1,0).y-T(a,-1,0).y-T(a,0,1).x+T(a,0,-1).x)); }`);
const vort = program(VS, HEAD + NB + `void main(){ float c=T(b,0,0).x;
 vec2 f=.5*vec2(abs(T(b,0,1).x)-abs(T(b,0,-1).x),abs(T(b,1,0).x)-abs(T(b,-1,0).x)); f/=length(f)+1e-4; f*=k*c; f.y*=-1.;
 o=vec4(clamp(T(a,0,0).xy+f*dt,-900.,900.),0,1); }`);
const dive = program(VS, HEAD + NB + `void main(){ o=vec4(.5*(T(a,1,0).x-T(a,-1,0).x+T(a,0,1).y-T(a,0,-1).y)); }`);
const pres = program(VS, HEAD + NB + `void main(){ o=vec4((T(a,1,0).x+T(a,-1,0).x+T(a,0,1).x+T(a,0,-1).x-T(b,0,0).x)*.25); }`);
const grad = program(VS, HEAD + NB + `void main(){ o=vec4(T(a,0,0).xy-.5*vec2(T(b,1,0).x-T(b,-1,0).x,T(b,0,1).x-T(b,0,-1).x),0,1); }`);
const advc = program(VS, HEAD + NB + `void main(){ o=k*texture(a,uv-dt*texture(b,uv).xy*px); }`);
const mult = program(VS, HEAD + NB + `void main(){ o=k*T(a,0,0); }`);
const splat = program(VS, HEAD + `uniform sampler2D a; uniform vec2 p0,p1; uniform vec3 col; uniform float r,asp,cap;
void main(){ vec2 s=vec2(asp,1),q=(uv-p0)*s,d=(p1-p0)*s; q-=d*clamp(dot(q,d)/max(dot(d,d),1e-9),0.,1.);
 o=min(texture(a,uv)+vec4(col*exp(-dot(q,q)/(r*r)),0),vec4(cap)); }`);

const mouse = { x: 0, y: 0, px: 0, py: 0, last: 0, moved: false, gx: 0, gy: 0 };
const move = (x, y) => {
  if (performance.now() - mouse.last > 50) { mouse.px = x; mouse.py = y; }
  mouse.x = x; mouse.y = y; mouse.last = performance.now(); mouse.moved = true;
};
const ac = new AbortController(), on = { passive: true, signal: ac.signal };
addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); }, on);
for (const t of ['touchstart', 'touchmove']) addEventListener(t, e => move(e.touches[0].clientX, e.touches[0].clientY), on);

const fluid = dt => {
  const px = [1 / N, 1 / N], hz = dt * 60;
  if (mouse.moved) {
    const dx = mouse.x - mouse.px, dy = mouse.y - mouse.py, len = Math.hypot(dx, dy);
    if (len > .01) {
      const p0 = [mouse.px / W, 1 - mouse.py / H], p1 = [mouse.x / W, 1 - mouse.y / H];
      const r = Math.min(len / 5, 1) * .075, m = Math.min(len / 15, 1) * 10, s = { p0, p1, r, asp: W / H };
      pass(splat, { a: vel.read.tex, ...s, col: [dx * m, -dy * m, 0], cap: 900 }, vel);
      pass(splat, { a: dye.read.tex, ...s, col: [1, 1, 1], cap: 1 }, dye);
    }
    mouse.px = mouse.x; mouse.py = mouse.y; mouse.moved = false;
  }
  pass(curl, { a: vel.read.tex, px }, tmp);
  pass(vort, { a: vel.read.tex, b: tmp.tex, px, dt, k: 22 }, vel);
  pass(dive, { a: vel.read.tex, px }, tmp);
  pass(mult, { a: prs.read.tex, px, k: .8 }, prs);
  for (let i = 0; i < 8; i++) pass(pres, { a: prs.read.tex, b: tmp.tex, px }, prs);
  pass(grad, { a: vel.read.tex, b: prs.read.tex, px }, vel);
  pass(advc, { a: vel.read.tex, b: vel.read.tex, px, dt, k: Math.pow(.97, hz) }, vel);
  pass(advc, { a: dye.read.tex, b: vel.read.tex, px, dt, k: Math.pow(.965, hz) }, dye);
};

/* ---------- particles ---------- */
const HASH = `vec4 hash4(uint n){ uvec4 v=uvec4(n,n*1664525u+1013904223u,n*22695477u+1u,n*1103515245u+12345u);
 v^=v>>16u; v*=0x45d9f3bu; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; v^=v>>16u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z;
 return vec4(v>>8u)/16777216.; }
 const float LIFE=7.;
`;
/* Logos: outlines traced from the artwork, turned into a distance texture once at start.
   red = RIVET R, green = its star, blue = Kirby Systems K */
const LOGO = [
  { at: [687, 564, 503], round: 0, polys: [
    [[330,352],[428,352],[428,653],[330,653]], [[330,670],[428,670],[428,945],[330,945]],
    [[454,352],[684,352],[857,448],[831,602],[720,668],[678,670],[935,945],[772,945],[553,682],[530,670],[454,670]],
  ], hole: [[472,484],[728,484],[770,515],[746,560],[472,560]] },
  { at: [687, 564, 503], round: 0, polys: [[[1033,183],[884,354],[728,355],[878,445],[850,600],[936,477],[1044,470],[938,412]]] },
  { at: [628, 610, 440], round: 12, polys: [
    [[395,416],[490,354],[490,868],[395,802]], [[536,540],[718,354],[848,354],[618,594],[592,594]],
    [[534,690],[596,631],[678,631],[861,828],[861,868],[704,868]]] },
];
const polyDist = (poly, x, y) => {
  let d = 1e9, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j], ex = bx - ax, ey = by - ay, px = x - ax, py = y - ay;
    const t = Math.max(0, Math.min(1, (px * ex + py * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, (px - ex * t) ** 2 + (py - ey * t) ** 2);
    if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return Math.sqrt(d) * (inside ? -1 : 1);
};
const LS = 256, logoData = new Float32Array(LS * LS * 4);
for (let v = 0; v < LS; v++) for (let u = 0; u < LS; u++) LOGO.forEach((l, c) => {
  const [ox, oy, k] = l.at, x = ((u + .5) / LS * 2 - 1) * k + ox, y = oy - ((v + .5) / LS * 2 - 1) * k;
  let d = Math.min(...l.polys.map(p => polyDist(p, x, y))) - l.round;
  if (l.hole) d = Math.max(d, -polyDist(l.hole, x, y));
  logoData[(v * LS + u) * 4 + c] = d / k;
});
const logo = target(LS, LS, false, L).tex;
gl.bindTexture(gl.TEXTURE_2D, logo);
gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, LS, LS, gl.RGBA, gl.FLOAT, logoData);

const sim = program(VS, HEAD + HASH + `
uniform sampler2D pos,vel,dye,logo; uniform int shape,side; uniform float time,dt,burst,first; uniform mat4 mvp; uniform mat3 rot;
float seg(vec2 p,vec2 a,vec2 b){ p-=a; b-=a; return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.)); }
float extrude(float d,float z,float h){ vec2 w=vec2(d,abs(z)-h); return min(max(w.x,w.y),0.)+length(max(w,0.)); }
float box(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float star(vec2 p,float a){ p=abs(p); return p.x<a&&p.y<a ? a-length(p-a) : min(length(p-vec2(a,0)),length(p-vec2(0,a))); }
float sdf(vec3 p){
  if(shape==0){ vec2 q=vec2(abs(p.x),p.y);
    float d=min(seg(q,vec2(0,.24),vec2(.35,-.42)),seg(q,vec2(.35,-.42),vec2(.70,.44)));
    float fold=.13*cos(q.x*8.976);
    return extrude(d-.085,p.z-fold,.17)*.8; }
  if(shape==1){ float c=.92,s=.39; p.xy=mat2(c,s,-s,c)*p.xy; p.y-=.02; float r=length(p.xz);
    p.y-=.30; float head=max((length(vec2(r,p.y*1.75))-.46)*.7,-p.y);
    float lip=max(r-.48,abs(p.y+.03)-.03), shank=max(r-.23,max(p.y,-p.y-.82));
    return min(min(head,lip),shank); }
  if(shape==2){ float l=length(p.xy);
    float d=extrude(star(p.xy,.72),p.z,.20*exp(-l*3.2)+.015);
    vec3 q=p-vec3(.47,.45,0); return min(d,extrude(star(q.xy,.2),q.z,.03))*.8; }
  if(shape==3){ float frame=extrude(abs(box(vec3(p.xy,0),vec3(.68,.5,1),.04))-.022,p.z,.09);
    float bar=box(p-vec3(0,.40,0),vec3(.66,.075,.08),.01),d=min(frame,bar);
    for(int i=0;i<5;i++){ float h=.5*fract(float(i)*.618+.35)+.12; d=min(d,box(p-vec3(-.46+.23*float(i),-.40+h*.5,0),vec3(.07,h*.5,.07),.01)); }
    return d; }
  if(shape==4){ // my printed shell, in mm, seen from the lens side: +z faces the wearer
    vec3 q=p*112.; q.z+=8.; float c=length(q.xz-vec2(0,86.2))-140.1; if(q.z>86.) c=-50.;
    float e=length(q.yz-vec2(0,-10.8))-49.1; if(q.z>-10.8) e=-30.;
    vec3 m=vec3(abs(q.x)-70.4,abs(q.y)-37.9,max(c,e)+8.);           // sides, top, curved front
    float visor=length(max(m,0.))+min(max(m.x,max(m.y,m.z)),0.)-8.;
    visor=max(abs(visor+1.25)-1.25,q.z-36.);
    vec2 a=abs(q.xy); float rim=max(max(a.x-75.6,a.y-43.1),-max(a.x-70.4,a.y-40.4));
    rim=max(rim,max(32.-q.z,160.-length(q.xz-vec2(0,212))));          // wraps round the face
    float eye=length(vec2(a.x-31.5,q.y)), plate=max(max(max(a.x-72.,a.y-40.4),abs(q.z-37.)-2.5),18.-eye);
    float ring=length(vec2(eye-20.,q.z-40.))-1.8;
    float d=min(min(visor,rim),min(plate,ring));
    d=max(d,-max(max(abs(q.x)-11.+(q.y+22.)*.32,q.y+22.),20.-q.z)); // nose
    d=min(d,box(q-vec3(sign(q.x)*84.,0,26),vec3(3,24,6),1.));       // strap loops
    return d/125.; }
  if(shape>=6){ vec4 l=texture(logo,p.xy*.5+.5); vec2 far=max(abs(p.xy)-1.,0.);
    float g=length(far);
    if(shape==7) return (extrude(l.z+.02,p.z,.055)-.02)*.8+g;
    return min(extrude(l.x+.012,p.z,.055)-.012,extrude(l.y,p.z-.02,.03))*.8+g; }
  vec2 q=p.xy-vec2(-.14,.16); float ring=length(vec2(length(q)-.40,p.z))-.055;
  vec2 a=vec2(.17,-.17),b=vec2(.60,-.60); float hd=length(vec2(seg(p.xy,a,b),p.z))-.085;
  return min(ring,hd);
}
vec3 normal(vec3 p){ vec2 e=vec2(.004,-.004);
  return normalize(e.xyy*sdf(p+e.xyy)+e.yyx*sdf(p+e.yyx)+e.yxy*sdf(p+e.yxy)+e.xxx*sdf(p+e.xxx)+1e-7); }
vec3 flow(vec3 p){ float t=time*.12; // curl of a sine potential
  vec3 a=p*5.+vec3(t,t*1.3,-t), b=p.zxy*9.-vec3(t*1.1,-t,t*.7);
  return vec3(cos(a.y)-sin(a.z),cos(a.z)-sin(a.x),cos(a.x)-sin(a.y))*.6+vec3(cos(b.y)-sin(b.z),cos(b.z)-sin(b.x),cos(b.x)-sin(b.y))*.4; }
vec3 seed(uint n){ vec3 best=vec3(0); float d=1e3; // best of four random points, so flat faces fill evenly
  uint n4=shape>=6?2u:4u; for(uint i=0u;i<n4;i++){ vec3 q=(hash4(n+i*7919u).xyz*2.-1.)*vec3(.82,shape==6?.82:.72,shape==4?.72:shape>=6?.2:.46); float e=sdf(q); if(e<d){ d=e; best=q; } } return best; }
void main(){
  ivec2 c=ivec2(gl_FragCoord.xy); uint id=uint(c.y*side+c.x); vec4 r=hash4(id);
  vec4 s=texelFetch(pos,c,0); vec3 p=s.xyz;
  // every particle lives LIFE seconds, then restarts near the shape: keeps the cloud even
  float age=time/LIFE+r.w, cyc=floor(age); uint sd=id+uint(cyc+1.)*uint(side*side);
  if(first>.5) p=(hash4(id+7u).xyz*2.-1.)*vec3(1.3,1.,1.);
  else if(floor((time-dt)/LIFE+r.w)<cyc){ p=seed(sd); for(int i=0;i<4;i++) p-=normal(p)*sdf(p); }
  vec4 q=mvp*vec4(p,1); vec2 at=q.xy/q.w*.5+.5; float wet=clamp(texture(dye,at).x,0.,1.);
  vec3 push=transpose(rot)*vec3(texture(vel,at).xy,0);
  p+=push*wet*dt*.0032*(.5+r.x);
  float loose=smoothstep(.12,.45,burst); // shape change: fly to a fresh start point, then condense
  if(loose>0.) p+=(seed(sd)-p)*(1.-exp(-dt*loose*(2.5+6.*r.y)));
  p+=flow(p)*dt*(.009+burst*.35*(.4+r.y));
  vec3 n=normal(p);
  float layer=r.z<.93 ? -.035*r.x*r.x : .10*pow(r.x,3.);     // most on the skin, a few drifting off it
  p-=n*(sdf(p)-layer)*(1.-exp(-dt*mix(4.6,.9,max(wet,loose))*(.55+r.y)));
  vec3 wn=rot*n; float lit=.16+.84*max(dot(wn,normalize(vec3(-.45,.65,.6))),0.)+.45*pow(1.-abs(wn.z),3.);
  float w=mix(abs(s.w),lit,first>.5?1.:.12);
  if(shape==6){ vec4 l=texture(logo,p.xy*.5+.5); if(l.y<l.x) w=-w; } // negative marks the orange star
  o=vec4(p,w);
}`);
const draw = program(`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
` + HASH + `uniform sampler2D pos,dye; uniform int side; uniform mat4 mvp; uniform float time,size,gain,dark; out vec3 col;
void main(){
  vec4 r=hash4(uint(gl_VertexID)),s=texelFetch(pos,ivec2(gl_VertexID%side,gl_VertexID/side),0);
  gl_Position=mvp*vec4(s.xyz,1); vec2 at=gl_Position.xy/gl_Position.w*.5+.5; float wet=clamp(texture(dye,at).x,0.,1.);
  float a=fract(time/LIFE+r.w), fade=smoothstep(0.,.07,a)*smoothstep(1.,.92,a)*smoothstep(0.,1.5,time);
  float spark=pow(r.z,60.), tw=.6+.4*sin(time*4.+r.y*20.);
  gl_PointSize=max(size*mix(.7,1.25,r.y)*(1.+spark*1.1)*4./gl_Position.w,1.);
  // values are how much light each point takes away from the paper
  vec3 ink=vec3(.93,.93,.90)*mix(.5,1.3,r.x)*clamp(1.45-abs(s.w),.3,1.4), orange=vec3(.0,.62,1.);
  if(dark>.5){ ink=1.5*vec3(.92,.95,1.)*mix(.5,1.3,r.x)*abs(s.w); orange=vec3(1.,.30,.02); }
  if(s.w<0.) ink=orange*1.5*mix(.6,1.2,r.x);
  col=mix(ink,orange*1.3,clamp(wet*.9,0.,1.));
  col=mix(col,orange*4.*tw,spark);
  col*=gain*fade;
}`, `#version 300 es
precision highp float; precision highp int; in vec3 col; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard; o=vec4(col*(1.-d*.65),1); }`);

const P = pair(SIDE, SIDE, !!full, gl.NEAREST);
let W, H, DPR, scale = 1, cx = 0, cy = 0, goal = null;
const resize = () => {
  W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; DPR = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
};
/* The shape rides with the page exactly, and only the change between two places is eased */
const off = { x: 0, y: 0, s: 1 };
const place = () => { cx = goal.x + off.x; cy = goal.y + off.y; scale = goal.s * off.s; };
const setFrame = (f, jump) => {
  const next = { x: f.x + f.w / 2, y: f.y + f.h / 2, s: Math.min(f.w / 1.8, f.h / 1.45, 520) };
  if (!goal) jump = true;
  goal = next;
  if (jump === true) { off.x = off.y = 0; off.s = 1; }
  else if (jump === 'ease') { off.x = cx - next.x; off.y = cy - next.y; off.s = scale / next.s; }
  place();
};
const matrices = t => {
  mouse.gx += ((mouse.x / W * 2 - 1) * (mouse.last ? 1 : 0) - mouse.gx) * .05;
  mouse.gy += ((mouse.y / H * 2 - 1) * (mouse.last ? 1 : 0) - mouse.gy) * .05;
  const base = [-.32, -.45, -.38, -.42, .5, -.3, -.34, -.36][shape];
  yaw += (base - yaw) * .05;
  tilt += ([.16, .12, .1, .14, .34, .1, .1, .1][shape] - tilt) * .05;
  const ya = yaw + Math.sin(t * .35) * .16 + mouse.gx * .3, pa = tilt + Math.sin(t * .27) * .06 + mouse.gy * .22;
  const a = Math.cos(ya), b = Math.sin(ya), c = Math.cos(pa), d = Math.sin(pa);
  const R = [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]; // column major, pitch * yaw
  const D = 4, sx = scale * 2 / W * D, sy = scale * 2 / H * D, ox = cx / W * 2 - 1, oy = 1 - cy / H * 2;
  const m = []; // clip = (sx*x + ox*w, sy*y + oy*w, 0, w), w = D - z
  for (let i = 0; i < 3; i++) { const x = R[i * 3], y = R[i * 3 + 1], w = -R[i * 3 + 2]; m.push(sx * x + ox * w, sy * y + oy * w, 0, w); }
  m.push(ox * D, oy * D, 0, D);
  return { rot: new Float32Array(R), mvp: new Float32Array(m) };
};
let time = 0, yaw = -.32, tilt = .16, burst = 1, first = 1, M;
const step = dt => {
  time += dt; const k = Math.exp(-dt * 3.2); off.x *= k; off.y *= k; off.s = 1 + (off.s - 1) * k; place(); burst *= Math.exp(-dt * 2.2); M = matrices(time);
  gl.disable(gl.BLEND); fluid(dt);
  pass(sim, { pos: P.read.tex, vel: vel.read.tex, dye: dye.read.tex, logo, shape, side: SIDE, time, dt, burst, first, ...M }, P);
  first = 0;
};
let dark = null; const setDark = f => { dark = f; };
const render = () => {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(...paper, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  if (dark) { // only this rect is black, the rest of the canvas stays paper
    const x = Math.round(dark.x * DPR), y = Math.round((H - dark.y - dark.h) * DPR);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, Math.round(dark.w * DPR), Math.round(dark.h * DPR));
    gl.clearColor(...(dark.color || [0, 0, 0]), 1); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  gl.enable(gl.BLEND); gl.blendFunc(dark ? gl.ONE : gl.ZERO, dark ? gl.ONE : gl.ONE_MINUS_SRC_COLOR);
  const size = Math.min(2.3, Math.max(1.35, .75 + scale / SIDE)); // bigger dots when there are fewer of them // css px; gain keeps brightness steady at any size
  const gain = Math.min(.8, (phone ? .66 : .78) * scale * scale / (COUNT * size * size));
  use(draw, { pos: P.read.tex, dye: dye.read.tex, side: SIDE, mvp: M.mvp, time, size: size * DPR, gain, dark: dark ? 1 : 0 });
  gl.drawArrays(gl.POINTS, 0, COUNT);
  gl.disable(gl.SCISSOR_TEST);
};
let running = false, prev = 0, raf = 0;
const loop = now => {
  if (!running) return;
  const dt = Math.min((now - prev) / 1000, 1 / 30); prev = now;
  if (dt > 0) { step(dt); render(); }
  raf = requestAnimationFrame(loop);
};
const settle = () => { for (let i = 0; i < 90; i++) step(1 / 30); if (goal) render(); }; // still image when paused
/* 256 particle positions as [x, y, z, w, ...], or null if this device can't read them back */
const sample = () => {
  const out = new Float32Array(1024);
  while (gl.getError()) if (gl.isContextLost()) return null;
  gl.bindFramebuffer(gl.FRAMEBUFFER, P.read.fb);
  gl.readPixels(SIDE / 2 - 32, SIDE / 2, 64, 4, gl.RGBA, gl.FLOAT, out);
  return gl.getError() ? null : out;
};
const play = () => { if (running || reduced) return; running = true; prev = performance.now(); raf = requestAnimationFrame(loop); };
const pause = () => { running = false; cancelAnimationFrame(raf); };
const setShape = n => { if (n === shape) return; shape = n; if (running) burst = 1; else settle(); };
document.addEventListener('visibilitychange', () => { prev = performance.now(); }, { signal: ac.signal });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); canvas.hidden = true; }, { signal: ac.signal });
const destroy = () => { pause(); ac.abort(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
resize();
return { setFrame, setShape, setDark, play, pause, move, resize, settle, step, render, sample, destroy, get running() { return running; } };
}
