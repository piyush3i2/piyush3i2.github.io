export const noise = /* glsl */ `
  vec2 hash2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1.0 + 2.0*fract(sin(p)*43758.5453123); }
  float snoise(vec2 p){
    const float K1 = 0.366025404; const float K2 = 0.211324865;
    vec2 i = floor(p + (p.x+p.y)*K1);
    vec2 a = p - i + (i.x+i.y)*K2;
    float m = step(a.y,a.x);
    vec2 o = vec2(m,1.0-m);
    vec2 b = a - o + K2;
    vec2 c = a - 1.0 + 2.0*K2;
    vec3 h = max(0.5-vec3(dot(a,a), dot(b,b), dot(c,c)), 0.0);
    vec3 n = h*h*h*h*vec3(dot(a,hash2(i)), dot(b,hash2(i+o)), dot(c,hash2(i+1.0)));
    return dot(n, vec3(70.0));
  }
  float fbm(vec2 p){
    float f = 0.0; float a = 0.5;
    for(int i=0;i<5;i++){ f += a*snoise(p); p = p*2.03 + 17.1; a *= 0.5; }
    return 0.5 + 0.5*f;
  }
`

export const gateVert = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
`

export const gateFrag = /* glsl */ `
  uniform float uTime;
  uniform float uOpen;
  uniform float uSpin;
  uniform float uBoost;
  uniform float uDive;
  uniform vec3 uDeep;
  uniform vec3 uBright;
  varying vec2 vUv;
  ${noise}
  float sq(float x){ return x*x; }

  /*
    A rift seen from outside: the opening tears from a vertical slit, the
    interior is a tunnel receding to a white singularity (depth ~ 1/r), and
    the edge is a thin event horizon with chromatic fringes, plasma tendrils,
    arcs, and a dark lensing band where light is bent away.
    Output is premultiplied: rgb adds light, alpha occludes what is behind.
  */
  void main(){
    vec2 p = vUv*2.0 - 1.0;
    float open = clamp(uOpen, 0.0, 1.0);
    // tear open: a slit first, then it widens
    float wx = mix(0.04, 1.0, smoothstep(0.05, 0.75, open));
    float wy = mix(0.25, 1.0, smoothstep(0.0, 0.35, open));
    vec2 q = vec2(p.x/(0.62*wx), p.y/(0.80*wy));
    float r = length(q);
    float a = atan(q.y, q.x);
    vec2 dir = vec2(cos(a), sin(a));

    // living edge: slow lobes + fast flicker (angle only via cos/sin: no seam)
    float wob = (fbm(dir*1.3 + vec2(uTime*0.18, -uTime*0.11)) - 0.5)*0.10
              + snoise(dir*5.0 + vec2(uTime*1.2, uTime*0.7))*0.012;
    float R = r / (1.0 + wob);
    const float E = 0.965;
    float rd = R - E;
    float out_ = max(rd, 0.0);
    float inside = 1.0 - smoothstep(-0.025, 0.006, rd);

    // ---- tunnel ----
    float rr = max(R, 0.035);
    float depth = 0.42/rr;
    float travel = uTime*(0.22 + uBoost*0.5) + uDive*uDive*6.0;
    float d = depth - travel;
    float sw = a + depth*(0.55 + uBoost*0.4) - uSpin;
    vec2 sd = vec2(cos(sw), sin(sw));
    float w1 = fbm(sd*1.5 + vec2(d*0.8, -d*0.45));
    float w2 = fbm(sd*3.2 - vec2(d*1.6, d*1.05) + w1*1.3);
    float walls = smoothstep(0.38, 0.95, w1*0.62 + w2*0.62);
    float hoopBase = 0.5 + 0.5*sin(d*8.0 + w1*5.0);
    float hoops = hoopBase*hoopBase*hoopBase*hoopBase*hoopBase*hoopBase;
    float nearWall = smoothstep(0.05, 0.85, R);            // walls read near the rim
    vec3 tunnel = mix(uDeep*0.5, uBright, walls) * (0.10 + walls*1.35) * (0.25 + 0.75*nearWall);
    tunnel += uBright * hoops * 0.28 * nearWall * (0.6 + walls);
    // distance haze toward the far end, then the singularity
    tunnel = mix(tunnel, uBright*0.55, exp(-R*4.5)*0.6);
    tunnel += vec3(0.86, 0.95, 1.0) * exp(-R*R*22.0) * (1.4 + w2*0.9 + uDive*1.5);
    tunnel += uBright * exp(-R*2.6) * 0.22;
    // lip shadow just inside the edge gives the opening thickness
    tunnel *= 1.0 - smoothstep(E - 0.2, E - 0.015, R) * 0.6;

    // ---- event horizon ----
    float rimCore = exp(-sq(rd*70.0));
    float rimGlow = exp(-sq(rd*16.0));
    vec3 rim = vec3(0.93, 0.98, 1.0)*rimCore*2.6 + uBright*rimGlow*1.3;
    rim += vec3(0.45, 0.25, 1.0) * exp(-sq((rd - 0.028)*34.0)) * 0.55;  // violet outer fringe
    rim += vec3(0.25, 0.95, 1.0) * exp(-sq((rd + 0.022)*34.0)) * 0.45;  // cyan inner fringe

    // plasma tendrils licking outward
    float tn = fbm(dir*3.2 + vec2(out_*7.0 - uTime*0.7, uTime*0.25));
    float tendril = smoothstep(0.58, 0.86, tn) * exp(-out_*8.0) * step(0.0, rd);

    // arcs: thin crackling lines that flicker on and off
    float an = snoise(dir*4.5 + vec2(uTime*2.6, out_*16.0 - uTime*3.4));
    float arcOn = smoothstep(0.15, 0.6, snoise(vec2(uTime*2.2, 3.7))*0.5 + 0.5 + uBoost*0.4);
    float arc = (1.0 - smoothstep(0.0, 0.05, abs(an))) * exp(-out_*14.0) * step(0.0, rd) * arcOn;

    // lensing: a dark band just outside the edge, then the halo
    float lens = exp(-sq((rd - 0.07)*16.0)) * step(0.0, rd);
    float halo = exp(-out_*4.5) * step(0.0, rd);

    float vis = smoothstep(0.0, 0.08, open);
    vec3 c = tunnel*inside*vis
           + (rim + uBright*tendril*0.9 + vec3(0.82, 0.96, 1.0)*arc*1.8 + uBright*halo*0.2) * vis;
    c *= 1.0 + uBoost*0.6 + uDive*0.7;
    float alpha = clamp(inside*vis + (lens*0.55 + tendril*0.3) * vis, 0.0, 1.0);
    gl_FragColor = vec4(c, alpha);
  }
`

/* particles drawn into the rift along a tightening spiral */
export const inflowVert = /* glsl */ `
  attribute float aSeed;
  attribute float aAng;
  uniform float uPhase;
  uniform float uSize;
  uniform float uOpen;
  varying float vA;
  varying float vHot;
  void main(){
    float life = fract(aSeed*7.13 + uPhase*(0.16 + aSeed*0.2));
    float k = life*life*life;                      // accelerates as it falls in
    float rad = mix(2.4, 0.97, k);
    float ang = aAng + k*2.8;
    vec3 p = vec3(cos(ang)*3.6*rad, sin(ang)*4.63*rad, mix((aSeed - 0.5)*4.0, 0.0, k));
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.4 + aSeed*0.9) * (1.0 + k) * (14.0 / max(-mv.z, 0.5));
    vA = smoothstep(0.0, 0.2, life) * (1.0 - smoothstep(0.88, 1.0, life)) * uOpen;
    vHot = k;
  }
`

export const inflowFrag = /* glsl */ `
  uniform vec3 uCol;
  varying float vA;
  varying float vHot;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.0, 0.5, d);
    a *= a;
    vec3 col = mix(uCol, vec3(0.9, 0.97, 1.0), vHot*0.8);
    gl_FragColor = vec4(col * (1.0 + vHot*1.5), a * vA);
  }
`

/* warp tunnel wrapped around the camera while it crosses the gate */
export const warpVert = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

export const warpFrag = /* glsl */ `
  uniform float uPhase;
  uniform float uAmt;
  uniform float uTime;
  uniform vec3 uCol;
  uniform vec3 uDeep;
  varying vec2 vUv;
  ${noise}
  float hash(float n){ return fract(sin(n*91.345)*43758.5453); }
  void main(){
    float ang = vUv.x*6.2831853;
    vec2 dir = vec2(cos(ang), sin(ang));
    float z = vUv.y;                                  // 0 far, 1 at the camera
    // swirling walls
    float w = fbm(dir*2.2 + vec2(z*3.0 - uPhase*0.9, z*1.7 + uPhase*0.4));
    vec3 c = mix(uDeep, uCol, smoothstep(0.35, 0.9, w)) * (0.25 + w*0.9);
    // light streaks rushing past
    float lanes = 160.0;
    float lane = floor(vUv.x*lanes);
    float h = hash(lane);
    float across = 1.0 - abs(fract(vUv.x*lanes) - 0.5)*2.0;
    float s = fract(z*(1.2 + h*2.0) + uPhase*(0.7 + h) + h*13.0);
    float dash = smoothstep(0.0, 0.03, s) * (1.0 - smoothstep(0.03, 0.5, s));
    float streak = dash * across*across * step(0.45, h);
    c += mix(uCol, vec3(0.9, 0.97, 1.0), h) * streak * 2.2;
    float ends = smoothstep(0.0, 0.35, z) * (1.0 - smoothstep(0.88, 1.0, z));
    gl_FragColor = vec4(c * ends * uAmt, 1.0);
  }
`

export const floorVert = /* glsl */ `
  varying vec3 vWorld;
  void main(){
    vec4 w = modelMatrix * vec4(position,1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

export const floorFrag = /* glsl */ `
  uniform vec3 uCol;
  uniform float uTime;
  uniform float uGate;
  varying vec3 vWorld;
  float grid(vec2 p, float s, float w){
    vec2 g = abs(fract(p/s - 0.5) - 0.5) / (fwidth(p/s) * w);
    return 1.0 - min(min(g.x, g.y), 1.0);
  }
  void main(){
    vec2 p = vWorld.xz;
    float d = length(cameraPosition.xz - p);
    float fade = exp(-d*0.045);
    float lane = (1.0 - smoothstep(1.5, 9.0, abs(p.x)));
    float g = grid(p, 8.0, 1.4)*0.22; // faint: the hero ground is mostly mist and gate light
    // energy pulse travelling down the corridor
    float pulse = smoothstep(0.0, 1.0, sin(p.y*0.18 + uTime*1.6)*0.5+0.5);
    vec3 c = uCol * g * (0.18 + 0.25*lane*pulse);
    float gate = exp(-length(p - vec2(0.0, 0.0))*0.22) * uGate;
    c += uCol * gate * 0.55;
    gl_FragColor = vec4(c * fade, 1.0);
  }
`

export const crystalVert = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  varying vec3 vN;
  varying vec3 vView;
  varying float vSeed;
  varying float vH;
  void main(){
    vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0);
    w.y += sin(uTime*0.5 + aSeed*6.2831)*0.22;
    vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    vView = cameraPosition - w.xyz;
    vSeed = aSeed;
    vH = position.y;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

export const crystalFrag = /* glsl */ `
  uniform vec3 uCol;
  uniform vec3 uDeep;
  uniform vec3 uHot;
  uniform float uTime;
  varying vec3 vN;
  varying vec3 vView;
  varying float vSeed;
  varying float vH;
  void main(){
    float dist = length(vView);
    vec3 v = normalize(vView);
    vec3 n = normalize(vN);
    float facing = abs(dot(n, v));
    float fres = pow(1.0 - facing, 3.0);
    float flicker = 0.7 + 0.3*sin(uTime*1.3 + vSeed*40.0);
    // dark obsidian body, faint internal glow, luminous facet rims
    float facet = 0.5 + 0.5*n.y;
    vec3 body = uDeep * (0.25 + 0.35*facet);
    vec3 c = body + uCol * fres * 1.9 * flicker + uHot * pow(fres, 6.0) * 1.4;
    c += uCol * (1.0 - smoothstep(-1.2, 0.4, vH)) * 0.18;
    c += uHot * smoothstep(1.6, 2.5, vH) * 0.55 * flicker;
    float fog = exp(-dist*0.038);
    gl_FragColor = vec4(c*fog, 1.0);
  }
`

export const emberVert = /* glsl */ `
  attribute float aSeed;
  uniform float uPhase;
  uniform float uSize;
  uniform float uTime;
  varying float vA;
  varying float vSeed;
  void main(){
    vec3 p = position;
    float h = 16.0;
    p.y = -0.4 + mod(p.y + uPhase*(0.35 + aSeed*0.9), h);
    p.x += sin(uTime*0.35 + aSeed*31.0)*0.6;
    p.z += cos(uTime*0.27 + aSeed*17.0)*0.6;
    vec4 mv = modelViewMatrix * vec4(p,1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.35 + aSeed*1.1) * (14.0 / max(-mv.z, 0.5));
    float y = p.y + 0.4;
    vA = smoothstep(0.0, 1.5, y) * (1.0 - smoothstep(h - 5.0, h, y)) * (1.0 - smoothstep(6.0, 70.0, -mv.z));
    vSeed = aSeed;
  }
`

export const emberFrag = /* glsl */ `
  uniform vec3 uCol;
  uniform float uBoost;
  varying float vA;
  varying float vSeed;
  void main(){
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = (1.0 - smoothstep(0.0, 0.5, d));
    a = a*a;
    vec3 col = mix(uCol, vec3(1.0), (1.0 - smoothstep(0.0, 0.18, d))*0.7);
    gl_FragColor = vec4(col * (1.0 + uBoost), a * vA * (0.5 + vSeed*0.5));
  }
`
