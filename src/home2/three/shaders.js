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
  uniform vec3 uDeep;
  uniform vec3 uBright;
  varying vec2 vUv;
  ${noise}
  void main(){
    vec2 p = vUv*2.0 - 1.0;
    vec2 q = vec2(p.x/0.62, p.y/0.80);
    float r = length(q);
    float a = atan(q.y, q.x);

    // inward spiral: angle offset grows toward the centre
    float sw = a + (1.2 - r)*(3.2 + uBoost*1.5) - uSpin;
    vec2 sp = vec2(cos(sw), sin(sw)) * (0.4 + r*1.6);
    float n  = fbm(sp*1.8 + vec2(0.0, uTime*0.05));
    float n2 = fbm(q*2.6 - vec2(uTime*0.12, uTime*0.07));

    float edgeWobble = (n2 - 0.5)*0.06;
    float R = r + edgeWobble;
    float inside = (1.0 - smoothstep(0.93, 1.0, R)) * uOpen;
    float rd = (R - 0.965)*18.0;          // pow() is undefined for negative bases
    float rim = exp(-rd*rd) * uOpen;
    float core = pow((1.0 - smoothstep(0.0, 0.85, r)), 2.0);

    float bands = smoothstep(0.42, 0.95, n*0.85 + n2*0.35);
    vec3 col = mix(uDeep, uBright, bands);
    vec3 c = col * (0.18 + bands*1.25) * inside;
    c += uBright * rim * 2.4;
    c += vec3(0.75, 0.92, 1.0) * core * (0.25 + n*0.6) * inside;

    float halo = exp(-max(R - 1.0, 0.0)*7.0) * step(1.0, R);
    c += uBright * halo * 0.28 * uOpen;

    // sparks crawling on the rim
    float sparks = pow(max(snoise(vec2(a*6.0, uTime*1.4)), 0.0), 6.0) * rim * 6.0;
    c += vec3(0.85,0.97,1.0) * sparks;

    c *= 1.0 + uBoost*0.75;            // charged by the hero CTA
    float alpha = clamp(inside + rim + halo*0.6, 0.0, 1.0);
    gl_FragColor = vec4(c, alpha);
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
