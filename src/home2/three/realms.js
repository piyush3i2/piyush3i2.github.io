import { noise } from './shaders'

/* =====================================================================
   Four realms, blended by chapter:
     fog    (prologue)       screen-space mist + light shafts
     chip   (status..gates)  3D silicon die: routing, vias, macros, pulses
     scope  (skills)         screen-space oscilloscope with a morphing trace
     ink    (arise)          screen-space shadow smoke from the edges
   Note: pow() is only ever given non-negative bases (undefined otherwise).
   ===================================================================== */

/* ---------- backdrop: fog + scope + ink, one full-screen pass ---------- */

export const backdropVert = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

export const backdropFrag = /* glsl */ `
  uniform float uTime;
  uniform float uAspect;
  uniform float uFog;
  uniform float uScope;
  uniform float uInk;
  uniform float uScroll;
  uniform float uMode;
  uniform vec3 uCol;
  uniform vec3 uDeep;
  uniform vec3 uInkCol;
  varying vec2 vUv;
  ${noise}

  float sq(float x){ return x*x; }

  // 0 = sine, 1 = square, 2 = PPG heartbeat; fractional values morph
  float wave(float x, float m){
    float s = sin(x*6.2831853);
    float q = clamp(s*7.0, -1.0, 1.0);
    float ph = fract(x);
    float ppg = exp(-sq((ph-0.22)*10.0))*1.15 + exp(-sq((ph-0.42)*13.0))*0.4 - 0.35;
    float a = clamp(m, 0.0, 1.0);
    float b = clamp(m - 1.0, 0.0, 1.0);
    return mix(mix(s, q, a), ppg*1.5, b);
  }

  void main(){
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uAspect, 1.0);
    vec3 col = vec3(0.010, 0.016, 0.040) + uDeep * 0.22 * (1.0 - uv.y);

    // ---- fog + light shafts ----
    if (uFog > 0.001) {
      float m = fbm(p*1.4 + vec2(uTime*0.015, -uTime*0.008));
      float mist = m*m;
      vec2 src = vec2(-0.32*uAspect, 0.78);
      vec2 d = p - src;
      float ang = atan(d.x, -d.y);
      float shafts = fbm(vec2(ang*7.0, uTime*0.03));
      shafts = smoothstep(0.45, 0.95, shafts);
      float fall = exp(-length(d)*1.1);
      float low = 1.0 - smoothstep(0.0, 0.45, uv.y);   // ground haze
      col += uCol * (mist*0.30 + shafts*fall*0.55 + low*mist*0.25) * uFog;
    }

    // ---- oscilloscope ----
    if (uScope > 0.001) {
      vec2 g = vec2(uv.x*12.0*uAspect/1.6, uv.y*8.0);
      vec2 gw = abs(fract(g - 0.5) - 0.5) / fwidth(g);
      float grid = 1.0 - min(min(gw.x, gw.y), 1.0);
      vec2 aw = abs(uv - 0.5) / fwidth(uv);
      float axes = 1.0 - min(min(aw.x, aw.y)*0.6, 1.0);
      vec2 tk = abs(fract(g*5.0 - 0.5) - 0.5) / fwidth(g*5.0);
      float ticks = (1.0 - min(tk.x, 1.0)) * step(abs(uv.y-0.5), 0.008)
                  + (1.0 - min(tk.y, 1.0)) * step(abs(uv.x-0.5), 0.006);

      float x = uv.x*2.2*uAspect/1.6 + uScroll + uTime*0.12;
      float amp = 0.15;
      float y0 = 0.5 + wave(x, uMode)*amp;
      float e = 0.0015;
      float dy = (wave(x+e, uMode) - wave(x-e, uMode)) * amp / (2.0*e) / (2.2*uAspect/1.6);
      float dist = abs(uv.y - y0) / sqrt(1.0 + dy*dy);
      float core = exp(-sq(dist*420.0));
      float glow = exp(-dist*55.0);
      // phosphor persistence: a fainter ghost trace lagging behind
      float y1 = 0.5 + wave(x - 0.05, uMode)*amp;
      float ghost = exp(-sq(abs(uv.y - y1)*160.0)) * 0.25;

      vec3 phos = mix(uCol, vec3(0.88, 0.97, 1.0), 0.55);
      vec3 s = uCol*(grid*0.07 + axes*0.12 + ticks*0.18) + phos*(core*1.7 + glow*0.35 + ghost);
      float vig = 1.0 - smoothstep(0.35, 0.75, length(p*vec2(0.75, 1.0)));
      col += s * uScope * (0.35 + 0.65*vig);
    }

    // ---- shadow ink ----
    if (uInk > 0.001) {
      vec2 q = p*1.5;
      vec2 w = vec2(fbm(q + uTime*0.05), fbm(q + vec2(5.2, 1.3) - uTime*0.045));
      float n = fbm(q + 2.4*w + vec2(0.0, -uTime*0.07));
      float edge = smoothstep(0.2, 0.9, length(p*vec2(0.75, 1.0)));
      float smoke = smoothstep(0.42, 0.88, n) * (0.25 + edge*1.1);
      float rise = fbm(vec2(p.x*2.6, p.y*1.1 - uTime*0.22) + w*1.3);
      float wisps = smoothstep(0.55, 0.92, rise) * (1.0 - uv.y);
      float veins = (1.0 - smoothstep(0.0, 0.015, abs(n - 0.6))) * edge;    // thin bright filaments
      col *= 1.0 - uInk*0.45;
      col += uInkCol * (smoke*0.42 + wisps*0.38 + veins*0.45) * uInk;
    }

    gl_FragColor = vec4(col, 1.0);
  }
`

/* ---------- the silicon die ---------- */

export const chipVert = /* glsl */ `
  varying vec3 vWorld;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

export const chipFrag = /* glsl */ `
  uniform float uTime;
  uniform float uVis;
  uniform vec3 uCol;
  uniform vec3 uHot;
  uniform vec3 uDeep;
  uniform vec3 uGold;
  varying vec3 vWorld;

  float h1(float n){ return fract(sin(n*127.1 + 3.7)*43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
  // anti-aliased line: 1 inside half-width w of distance d
  float aaLine(float d, float w){ float fw = fwidth(d); return 1.0 - smoothstep(w - fw, w + fw, d); }

  void main(){
    vec2 p = vWorld.xz;
    float dist = length(cameraPosition - vWorld);
    float fade = exp(-dist*0.028);
    float near = exp(-dist*0.06);

    vec3 c = uDeep*0.16;

    // standard-cell rows (only resolved up close)
    float rows = aaLine(abs(fract(p.y*2.0) - 0.5), 0.04);
    c += uDeep*0.25*rows*near;

    // ---- macro blocks on a 14-unit lattice ----
    vec2 mc = floor(p/14.0);
    vec2 mf = fract(p/14.0);
    float isBlock = step(0.58, h2(mc));
    vec2 bmin = vec2(0.10) + 0.12*vec2(h2(mc+3.1), h2(mc+7.7));
    vec2 bmax = vec2(0.90) - 0.12*vec2(h2(mc+1.9), h2(mc+5.3));
    vec2 ins = step(bmin, mf) * step(mf, bmax);
    float inB = ins.x*ins.y*isBlock;
    vec2 bd = min(mf - bmin, bmax - mf)*14.0;
    float border = inB * aaLine(min(bd.x, bd.y), 0.05);
    // memory-array texture inside macros
    vec2 ap = fract(p*2.5) - 0.5;
    float cells = inB * aaLine(0.5 - max(abs(ap.x), abs(ap.y)), 0.06);
    // pad ring dots along the border
    float pads = inB * step(min(bd.x, bd.y), 0.45) * aaLine(length(fract(p*1.25) - 0.5), 0.16);
    c += uCol*(border*1.1 + cells*0.10*near) + uGold*pads*0.35;

    // ---- Manhattan routing ----
    float pitch = 0.9;
    float rowId = floor(p.y/pitch);
    float ry = abs(fract(p.y/pitch) - 0.5)*pitch;
    float colId = floor(p.x/pitch);
    float rx = abs(fract(p.x/pitch) - 0.5)*pitch;

    float hasH = step(0.5, h1(rowId)) * (1.0 - inB);
    float lenH = 3.0 + 10.0*h1(rowId + 11.0);
    float segH = floor((p.x + h1(rowId + 3.0)*50.0)/lenH);
    float onH = hasH * step(0.35, h2(vec2(segH, rowId)));
    float trH = onH * aaLine(ry, 0.045);

    float hasV = step(0.62, h1(colId + 71.0)) * (1.0 - inB);
    float lenV = 3.0 + 10.0*h1(colId + 19.0);
    float segV = floor((p.y + h1(colId + 9.0)*50.0)/lenV);
    float onV = hasV * step(0.4, h2(vec2(colId, segV + 31.0)));
    float trV = onV * aaLine(rx, 0.045);

    float tr = max(trH, trV);
    c += uCol*tr*0.32;
    float via = onH*onV*aaLine(length(vec2(rx, ry)), 0.11);
    c += uGold*via*0.9;

    // ---- signal pulses travelling along the routing ----
    float fH = fract(p.x/26.0 - uTime*(0.10 + 0.18*h1(rowId + 5.0)) + h1(rowId + 2.0));
    float fV = fract(-p.y/26.0 - uTime*(0.10 + 0.18*h1(colId + 8.0)) + h1(colId + 4.0));
    float pulse = trH*pow(fH, 24.0) + trV*pow(fV, 24.0);
    c += uHot*pulse*3.2;
    // light bleed around pulses so they read from altitude
    float bleedH = onH*exp(-ry*14.0)*pow(fH, 30.0);
    float bleedV = onV*exp(-rx*14.0)*pow(fV, 30.0);
    c += uCol*(bleedH + bleedV)*0.6;

    gl_FragColor = vec4(c, fade*uVis);
  }
`

/* ---------- raised macros / packages sitting on the die ---------- */

export const blockVert = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vWorld;
  void main(){
    vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`

export const blockFrag = /* glsl */ `
  uniform float uVis;
  uniform float uTime;
  uniform vec3 uCol;
  uniform vec3 uHot;
  uniform vec3 uDeep;
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vWorld;
  float aaLine(float d, float w){ float fw = fwidth(d); return 1.0 - smoothstep(w - fw, w + fw, d); }
  void main(){
    float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float rim = aaLine(edge, 0.02);
    float top = step(0.5, vN.y);
    vec2 gp = abs(fract(vUv*vec2(9.0, 9.0)) - 0.5);
    float grid = top * aaLine(0.5 - max(gp.x, gp.y), 0.05);
    float dist = length(cameraPosition - vWorld);
    float fade = exp(-dist*0.028);
    float breathe = 0.75 + 0.25*sin(uTime*1.2 + vWorld.x*0.3 + vWorld.z*0.2);
    vec3 c = uDeep*(0.12 + 0.1*top) + uCol*rim*(0.8 + 0.6*top)*breathe + uCol*grid*0.12;
    c += uHot*rim*top*0.25;
    gl_FragColor = vec4(c*fade, uVis);   // dissolve (not darken) when the die fades out
  }
`
