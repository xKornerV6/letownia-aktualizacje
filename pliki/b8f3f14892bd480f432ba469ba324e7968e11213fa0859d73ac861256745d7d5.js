'use strict';
// Grafika: światło i barwa, tekstury z normalnymi, drzewa, trawa i łagodne przenikanie zamiast wyskakiwania.
const GRAF = (() => {
const SC = THREE.ShaderChunk, uK = { value: new THREE.Vector3() }, uT = { value: 0 }, HAZE = '#b3c0c9';

// ---------- barwa: łagodne światła, mniej nasycenia ----------
SC.tonemapping_pars_fragment = SC.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping(vec3 c){
  c*=toneMappingExposure*.92;const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
  vec3 v=A*c;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);c=clamp(B*v,0.,1.);float l=dot(c,vec3(.2126,.7152,.0722));return clamp(mix(vec3(l),c,.96)*mix(vec3(.985,.995,1.02),vec3(1.012,1.,.975),smoothstep(.0,.5,l)),0.,1.);}`);
// mgiełka powietrza rośnie z odległością i kończy się kolorem nieba nad horyzontem
SC.fog_fragment = `#ifdef USE_FOG
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-vFogDepth/fogFar));
#endif`;
// dwa zasięgi cienia jednego słońca: ostry przy graczu i szeroki dalej, z płynnym przejściem
SC.lights_fragment_begin = SC.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', `#if defined( RE_Direct ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHTS == 2 && NUM_DIR_LIGHT_SHADOWS == 2
  {
    getDirectionalLightInfo(directionalLights[0],directLight);
    if(receiveShadow){
      vec2 e0=abs(vDirectionalShadowCoord[0].xy-.5)*2.,e1=abs(vDirectionalShadowCoord[1].xy-.5)*2.;float w0=1.-smoothstep(.80,.97,max(e0.x,e0.y)),w1=1.-smoothstep(.78,.98,max(e1.x,e1.y)),s0=1.,s1=1.;
      if(w0>0.)s0=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
      if(w0<1.&&w1>0.)s1=mix(1.,getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]),w1);
      directLight.color*=mix(s1,s0,w0);
    }
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);

// ---------- światła nocy: latarnie z siatki najbliższych i reflektory aut, liczone tak samo dla każdej powierzchni ----------
const NOC = { uNoc: { value: new THREE.Vector4(0, 1, 0, 0) }, uLI: { value: null }, uLP: { value: null }, uLB: { value: new THREE.Vector4(0, 0, 0, 0) }, uFP: { value: [...Array(6)].map(() => new THREE.Vector3()) }, uFD: { value: [...Array(6)].map(() => new THREE.Vector4()) }, uFK: { value: [...Array(6)].map(() => new THREE.Vector3()) }, uFN: { value: 0 } };
THREE.Material.prototype.onBeforeCompile = s => { Object.assign(s.uniforms, NOC); };
SC.lights_pars_begin += `
uniform vec4 uNoc;uniform sampler2D uLI,uLP;uniform vec4 uLB;uniform vec3 uFP[6];uniform vec4 uFD[6];uniform vec3 uFK[6];uniform int uFN;
vec3 swiatlaNocy(vec3 p,vec3 n){vec3 r=vec3(0.);
  if(uNoc.x>.003){vec2 c=floor((p.xz-uLB.xy)*uLB.z);if(c.x>=0.&&c.y>=0.&&c.x<uLB.w&&c.y<uLB.w){vec4 q=floor(texelFetch(uLI,ivec2(c),0)*255.+.5);
    for(int k=0;k<2;k++){float id=k==0?q.x+q.y*256.:q.z+q.w*256.;if(id<.5)continue;vec4 L=texelFetch(uLP,ivec2(int(id)-1,0),0);vec3 d=L.xyz-p;float d2=dot(d,d);if(d2>900.)continue;float a=max(0.,1.-d2/900.);d*=inversesqrt(d2+.0001);
      r+=vec3(1.,.70,.40)*(uNoc.x*L.w*a*a*smoothstep(.0,.42,d.y)*(max(dot(n,d)*.68+.32,0.)*.88+.12)*205./(d2+34.));}}}
  for(int i=0;i<6;i++){if(i>=uFN)break;vec3 d=p-uFP[i];float d2=dot(d,d);if(d2>4900.)continue;if(uFD[i].w<.5&&dot(d,uFD[i].xyz)<.05)continue;vec3 e=d*inversesqrt(d2+.0001);float l=max(dot(n,-e),0.);
    if(uFD[i].w>.5){float R2=uFD[i].w>1.5?34.:900.;if(d2<R2)r+=uFK[i]*(l*.8+.2)*max(0.,1.-d2/R2)*9./(d2+9.);continue;}
    vec3 k=uFD[i].xyz,s=normalize(vec3(-k.z,0.,k.x)),u=cross(s,k);float al=dot(d,k);if(al<.05)continue;float bo=max(abs(dot(d,s))-.55,0.)/(al+.5),gd=dot(d,u*sign(u.y))/(al+.8);if(gd>.075||bo>1.6)continue;
    float w=(exp(-bo*bo*11.)*.85+exp(-bo*bo*2.2)*.15)*(1.-smoothstep(-.02,.075,gd))*(.10+.90*smoothstep(-.75,-.05,gd)),a=1.-min(al/70.,1.);r+=uFK[i]*w*a*a*(l*.62+.38*smoothstep(-.02,.06,l))*(.35+.65*smoothstep(2.,14.,al))*7./(1.+al*al*.010);}
  return r;}`;
SC.lights_fragment_begin += `
#if defined( RE_Direct )
  if(uNoc.x>.003||uFN>0){mat3 iV=transpose(mat3(viewMatrix));reflectedLight.directDiffuse+=swiatlaNocy(cameraPosition+iV*geometryPosition,iV*geometryNormal)*BRDF_Lambert(material.diffuseColor);}
#endif`;
// ---------- dopiski do shaderów ----------
const SZ = 'float szumE(){return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));}\n';
function lata(m, klucz, fn) {
  if (!m._l) { m._l = []; m.onBeforeCompile = s => { Object.assign(s.uniforms, NOC); for (const q of m._l) q[1](s); }; m.customProgramCacheKey = () => m._l.map(q => q[0]).join('|'); }
  m._l.push([klucz, fn]); return m;
}
const wst = (s, w, a, b, po = true) => { s[w] = s[w].replace(a, po ? a + '\n' + b : b + '\n' + a); };
// przenikanie punktami: od..do metrów znika (albo się pojawia), alfa: przezroczyste gasną
function zanik(m, od, doo, tryb = 'znika') {
  const dr = m._z; m._z = true; return lata(m, `z${tryb}${od}_${doo}`, s => {
    s.uniforms.uK = uK; if (!dr) { wst(s, 'vertexShader', '#include <common>', 'varying vec2 vZz;'); wst(s, 'vertexShader', '#include <begin_vertex>', '{vec4 qz=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nqz=instanceMatrix*qz;\n#endif\nvZz=(modelMatrix*qz).xz;}');
    wst(s, 'fragmentShader', '#include <common>', 'varying vec2 vZz;uniform vec3 uK;float fZz;' + SZ); }
    const f = `fZz=smoothstep(${od.toFixed(1)},${doo.toFixed(1)},distance(vZz,uK.xz));`;
    wst(s, 'fragmentShader', '#include <map_fragment>', f + (tryb === 'alfa' ? 'diffuseColor.a*=1.-fZz;' : tryb === 'rosnie' ? 'if(fZz<=szumE())discard;' : 'if(fZz>szumE())discard;'));
  });
}

// ---------- tekstury ----------
const T = {}, L2 = new THREE.TextureLoader();
const PLIKI = ['tynk.jpg', 'cegla.jpg', 'deski.jpg', 'dachowka.jpg', 'blacha.jpg', 'gont.jpg', 'asfalt.webp', 'beton.webp', 'kostka.webp', 'zwir.webp', 'polna.webp', 'sciezka.webp', 'kora.jpg', 'ziemia.jpg', 'lisc1.webp', 'lisc2.webp', 'swierk.webp', 'kepy.webp', ...['tynk', 'cegla', 'deski', 'dachowka', 'blacha', 'gont', 'asfalt', 'beton', 'kostka', 'zwir', 'kora'].map(n => n + '_n.jpg')];
const MATY = ['murawa', 'siano', 'gleba', 'zwir', 'grys', 'sciolka'], uMA = { value: null }, uMN = { value: null }, uMS = { value: MATY.map(() => new THREE.Vector3(1, 1, 1)) };
async function materialy() { // zdjęcia z góry: każdy kamyk i źdźbło osobno; w B normalnych siedzi wysokość
  const N = 1024, B = N * N * 4, A = [new Uint8Array(B * MATY.length), new Uint8Array(B * MATY.length)];
  await Promise.all(MATY.flatMap((n, i) => ['', '_n'].map(async (k, j) => { const b = await createImageBitmap(await (await fetch('tex/m_' + n + k + '.webp')).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), x = plotno(N, N, () => { }).getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); b.close(); const d = x.getImageData(0, 0, N, N).data; A[j].set(d, B * i);
    if (!j) { const q = [0, 0, 0]; let m = 0; for (let p = 0; p < B; p += 4 * 37, m++) for (let c = 0; c < 3; c++) q[c] += (d[p + c] / 255) ** 2.2; uMS.value[i].set(q[0] / m, q[1] / m, q[2] / m); } })));
  A.forEach((a, j) => { const t = new THREE.DataArrayTexture(a, N, N, MATY.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = j ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; (j ? uMN : uMA).value = t; });
}
// jedna próbka materiału: dwa obrócone ułożenia mieszane plamami, żeby nie było widać powtórek
const PROB = `uniform mediump sampler2DArray uMA,uMN;uniform vec3 uMS[6];
void probka(int k,vec2 p,float sk,float pl,vec2 dx,vec2 dy,inout vec3 kol,inout vec2 nor,inout float wys){float s=1./sk;vec2 a=p*s,b=vec2(p.y*.819+p.x*.574,p.y*.574-p.x*.819)*s*.83+.37;vec2 bx=vec2(dx.y*.819+dx.x*.574,dx.y*.574-dx.x*.819)*s*.83,by=vec2(dy.y*.819+dy.x*.574,dy.y*.574-dy.x*.819)*s*.83;float f=float(k);
  if(pl<.98){vec3 n=textureGrad(uMN,vec3(a,f),dx*s,dy*s).rgb;kol+=textureGrad(uMA,vec3(a,f),dx*s,dy*s).rgb*(1.-pl);nor+=(n.xy*2.-1.)*(1.-pl);wys+=n.z*(1.-pl);}
  if(pl>.02){vec3 n=textureGrad(uMN,vec3(b,f),bx,by).rgb;vec2 q=n.xy*2.-1.;kol+=textureGrad(uMA,vec3(b,f),bx,by).rgb*pl;nor+=vec2(q.x*.574-q.y*.819,q.x*.819+q.y*.574)*pl;wys+=n.z*pl;}}
`;
const wczytaj = () => Promise.all([materialy(), ...PLIKI.map(async p => { const t = await L2.loadAsync('tex/' + p), n = p.split('.')[0]; t.colorSpace = n.endsWith('_n') || n === 'ziemia' ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (!/lisc|swierk|kepy/.test(n)) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; T[n] = t; })]);
// normalne z jasności obrazka: dla tekstur malowanych w kodzie
function normalne(c, sila = 2, n = Math.min(c.width, 1024)) {
  const w = n, h = Math.round(c.height * n / c.width), k = plotno(w, h, g => g.drawImage(c, 0, 0, w, h)), a = k.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, l = new Float32Array(w * h), o = new Uint8Array(w * h * 4);
  for (let i = 0; i < l.length; i++) l[i] = (a[i * 4] * .3 + a[i * 4 + 1] * .59 + a[i * 4 + 2] * .11) / 255;
  for (let y = 0, q = 0; y < h; y++) { const g = (y ? y - 1 : h - 1) * w, d = (y < h - 1 ? y + 1 : 0) * w; for (let x = 0; x < w; x++, q++) { const X = (l[y * w + (x ? x - 1 : w - 1)] - l[y * w + (x < w - 1 ? x + 1 : 0)]) * sila, Y = (l[d + x] - l[g + x]) * sila, m = 127.5 / Math.sqrt(X * X + Y * Y + 1), p = ((h - 1 - y) * w + x) * 4; o[p] = X * m + 127.5; o[p + 1] = Y * m + 127.5; o[p + 2] = m + 127.5; o[p + 3] = 255; } }
  const t = new THREE.DataTexture(o, w, h); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// maska szyb: tylko szkło odbija niebo
let szyby = []; const szklo = (g, x, y, w, h) => szyby.push([g.getTransform(), x, y, w, h]);
function maska(c) { const L = szyby; szyby = []; const t = new THREE.CanvasTexture(plotno(c.width / 2, c.height / 2, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (const [m, x, y, a, b] of L) { g.setTransform(m.a / 2, 0, 0, m.d / 2, m.e / 2, m.f / 2); g.fillRect(x, y, a, b); } })); t.anisotropy = 4; return t; }
let OTO = null;
function otoczenie() { // niebo, linia drzew i ziemia do odbić w szybach, blachach i lakierze
  if (OTO) return OTO; const N = 128, sc = i => plotno(N, N, x => {
    if (i === 3) { x.fillStyle = '#55564d'; x.fillRect(0, 0, N, N); return; }
    const g = x.createLinearGradient(0, 0, 0, N); for (const [a, b] of i === 2 ? [[0, '#6e93bb'], [1, '#7499c0']] : [[0, '#7c9fc4'], [.3, '#a9c0d3'], [.45, '#c9d2d6'], [.5, '#c4ccce'], [.505, '#55604a'], [.62, '#4f553f'], [1, '#55564d']]) g.addColorStop(a, b); x.fillStyle = g; x.fillRect(0, 0, N, N);
    x.filter = 'blur(5px)'; for (let k = 0; k < 9; k++) { x.fillStyle = `rgba(245,246,246,${.25 + los(i * 9 + k) * .4})`; x.beginPath(); x.ellipse(los(i * 31 + k) * N, los(i * 17 + k * 3) * (i === 2 ? N : N * .42), 14 + los(k + i) * 18, 4 + los(k * 2 + i) * 6, 0, 0, 7); x.fill(); } x.filter = 'none';
    if (i !== 2) for (let k = 0; k < N; k += 2) { const h = 3 + los(i * 50 + (k >> 3)) * 7 + los(k + i) * 3; x.fillStyle = `rgb(${50 + los(k) * 14 | 0},${60 + los(k) * 14 | 0},${42})`; x.fillRect(k, N * .505 - h, 2, h + 1); }
  }); OTO = new THREE.CubeTexture([0, 1, 2, 3, 4, 5].map(sc)); OTO.colorSpace = THREE.SRGBColorSpace; OTO.generateMipmaps = true; OTO.minFilter = THREE.LinearMipmapLinearFilter; OTO.needsUpdate = true; return OTO;
}
const FREN = s => {
  // okna: kolor wierzchołka mówi, czy w środku ktoś zapala światło, i jakie; po zmroku świecą też szyldy sklepu
  s.fragmentShader = s.fragmentShader.replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
  #if defined( USE_SPECULARMAP ) && defined( USE_COLOR )
    if(uNoc.z>.003&&vColor.r>.995){float oT=clamp((vColor.b-.94)/.04,0.,1.);if(vColor.b<.985)totalEmissiveRadiance+=uNoc.z*(specularStrength*.88+.02)*mix(vec3(1.,.55,.20),vec3(1.,.80,.52),oT)*(.42+1.3*diffuseColor.g);else if(vColor.g<.99)totalEmissiveRadiance+=uNoc.z*diffuseColor.rgb*.75;}
  #endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <envmap_fragment>', 'specularStrength*=uNoc.y*mix(FR0,1.,pow(1.-abs(dot(normalize(vViewPosition),normal)),4.));\n#include <envmap_fragment>'); };
const lsni = (o, r0 = .3) => lata(new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, forceSinglePass: true, envMap: otoczenie(), combine: THREE.MixOperation, ...o }), 'fr' + r0, s => { FREN(s); s.fragmentShader = s.fragmentShader.replace('FR0', r0.toFixed(2)); });
const NS = { tynk: .7, cegla: 1, deski: .9, dachowka: 1.15, blacha: .9, gont: 1.1, asfalt: .75, beton: .7, kostka: .9, zwir: 1 };
const DROB = { asfalt: [4, '.95', '.80', '.50'], beton: [4, '.8', '.45', '.4'], zwir: [3, '1.1', '.45', '.8'], polna: [2, '1.7', '.2', '1.'], sciezka: [2, '1.6', '.35', '.9'] }; // warstwa, metry na powtórkę, ile zostaje dawnego koloru, siła wypukłości
function mat(n, o = {}) { const q = { map: T[n], ...(T[n + '_n'] ? { normalMap: T[n + '_n'], normalScale: new THREE.Vector2(1, 1).multiplyScalar(NS[n] || 1) } : {}), ...o }, d = DROB[n]; if (d) return lata(Lm(q), 'drob' + n, s => {
    Object.assign(s.uniforms, { uMA, uMN, uMS }); wst(s, 'vertexShader', '#include <common>', 'varying vec3 vWd;'); wst(s, 'vertexShader', '#include <begin_vertex>', '{vec4 qw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nqw=instanceMatrix*qw;\n#endif\nvWd=(modelMatrix*qw).xyz;}'); wst(s, 'fragmentShader', '#include <common>', 'varying vec3 vWd;' + PROB);
    wst(s, 'fragmentShader', '#include <map_fragment>', `vec2 nD=vec2(0.);{float dd=distance(vWd,cameraPosition),wD=1.-smoothstep(24.,60.,dd);if(wD>.01){vec2 dx=dFdx(vWd.xz),dy=dFdy(vWd.xz);vec3 k=vec3(0.);float h=0.,pl=smoothstep(.35,.65,.5+.5*sin(vWd.x*.71+sin(vWd.z*.43)*1.7)*sin(vWd.z*.57+1.3*sin(vWd.x*.37)));probka(${d[0]},vWd.xz,${d[1]},pl,dx,dy,k,nD,h);vec3 sr=uMS[${d[0]}];${n === 'asfalt' ? 'k=mix(sr,k,.72);' : n === 'zwir' ? 'k=mix(sr,k,.78)*vec3(.74,.70,.64);' : ''}float l0=dot(diffuseColor.rgb,vec3(.3,.59,.11)),l1=dot(sr,vec3(.3,.59,.11));vec3 r=diffuseColor.rgb*k/sr;diffuseColor.rgb=mix(diffuseColor.rgb,mix(k*mix(1.,l0/l1,.75),r,${d[2]}),wD);nD*=wD*${d[3]};${n === 'zwir' || n === 'polna' || n === 'sciezka' ? 'diffuseColor.a=mix(diffuseColor.a,smoothstep(.0,.35,diffuseColor.a*1.25-(1.-h)*.42),wD);' : ''}}}`);
    wst(s, 'fragmentShader', '#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(nD.x,0.,nD.y,0.)).xyz);'); });
  if (n === 'tynk') return lata(Lm(q), 'tynkB', s => { wst(s, 'vertexShader', '#include <common>', 'varying vec3 vWt;'); wst(s, 'vertexShader', '#include <begin_vertex>', '{vec4 qw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nqw=instanceMatrix*qw;\n#endif\nvWt=(modelMatrix*qw).xyz;}'); s.uniforms.uPl = { value: T.ziemia }; wst(s, 'fragmentShader', '#include <common>', 'varying vec3 vWt;uniform sampler2D uPl;'); wst(s, 'fragmentShader', '#include <map_fragment>', '{float hz=vWt.x*.8+vWt.z*.6;vec4 a1=texture2D(uPl,vec2(hz*.045,vWt.y*.05)),a2=texture2D(uPl,vec2(hz*.55,vWt.y*.022+.3));float pl=a1.r*.6+a1.b*.4,za=smoothstep(.52,.80,a2.g);diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.81,.75),smoothstep(.40,.75,pl)*.55+za*.35);diffuseColor.rgb*=.97+.06*a2.r;}'); });
  return n === 'blacha' ? lsni({ ...q, reflectivity: .34, shininess: 38, specular: '#4a4a4a' }, .22) : n === 'dachowka' ? lsni({ ...q, envMap: null, shininess: 14, specular: '#1d1b1a' }, 1) : Lm(q); }

// ---------- wspólna obróbka zdjęcia lotniczego: ziemia i trawa mają ten sam kolor ----------
const BARWA = `vec3 barwa(vec3 o,float bl,out float zi){float mx=max(o.r,max(o.g,o.b)),mi=min(o.r,min(o.g,o.b)),L=dot(o,vec3(.3,.59,.11));
  float ci=(1.-smoothstep(.06,.2,L))*smoothstep(-.012,.004,o.b-o.g*.84)*bl;o=mix(o,vec3(.062,.072,.036)+L*vec3(.75,.80,.52),ci);
  o=mix(o,L*vec3(.98,1.03,.74),smoothstep(-.012,.02,o.b-o.g*.93)*(1.-smoothstep(.3,.5,L))*bl*.85);
  float br=smoothstep(.2,.42,L)*(1.-smoothstep(.42,.6,(mx-mi)/mx))*(1.-smoothstep(.02,.06,o.g-o.r))*bl;o=mix(o,vec3(L)*vec3(.60,.575,.53),br*.95);
  zi=smoothstep(.0,.03,o.g-max(o.r*.98,o.b*1.02))*(1.-br);float l2=dot(o,vec3(.3,.59,.11));
  o=mix(o,mix(vec3(l2),o,.84)*vec3(1.01,.985,.90),bl*(1.-br));return o;}\n`;

return { SC, NOC, uK, uT, HAZE, SZ, BARWA, PROB, uMA, uMN, uMS, T, NS, lata, wst, zanik, wczytaj, normalne, szklo, maska, otoczenie, lsni, mat };
})();

// ---------- drzewa: z bliska pełne gałęzie, dalej ich zdjęcia z ośmiu stron ----------
const DRZ = (() => {
const { uK, uT, T, lata, wst, SZ } = GRAF, NK = 8, OD = 36, DO = 58, V = [];
const biel = (v, r = 1, g = 1, b = 1) => new THREE.Color(v * r, v * g, v * b);
class Kr extends Siatka { // jak Siatka, ale z własnymi normalnymi
  constructor() { super(); this.n = []; }
  qn(P, N, K, U = [[0, 0], [1, 0], [1, 1], [0, 1]]) { for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[i]); this.n.push(...N[i]); this.u.push(...U[i]); const k = K[i]; this.c.push(k.r, k.g, k.b); } }
  geo() { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); return g; }
}
const nrm = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); }, krz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function rura(S, P, R, k, il = 8) { // gładki pień lub konar przez punkty P o promieniach R
  const kol = []; let L = 0; for (let j = 0; j < P.length; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], d = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), e = nrm(krz(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), f = krz(d, e); if (j) L += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1], P[j][2] - P[j - 1][2]); kol.push([...Array(il + 1)].map((_, i) => { const w = i / il * 6.28318, n = [0, 1, 2].map(q => e[q] * Math.cos(w) + f[q] * Math.sin(w)); return { p: P[j].map((q, i2) => q + n[i2] * R[j]), n, u: [i / il, L * 5] }; })); }
  for (let j = 1; j < kol.length; j++) for (let i = 0; i < il; i++) { const A = kol[j - 1][i], B = kol[j - 1][i + 1], C2 = kol[j][i + 1], D = kol[j][i], q = [A, B, C2, D]; S.qn(q.map(o => o.p), q.map(o => o.n), [k, k, k, k], q.map(o => o.u)); }
}
function platek(S, c, r, a, b, n, k, k2 = k) { const ux = Math.cos(a), uz = Math.sin(a), vx = -uz * Math.sin(b), vy = Math.cos(b), vz = ux * Math.sin(b), P = (s, t) => [c[0] + (ux * s + vx * t) * r, c[1] + vy * t * r, c[2] + (uz * s + vz * t) * r]; const Q = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)]; S.qn(Q, Q.map(q => nrm([n[0] + (q[0] - c[0]) * 1.6, n[1] + (q[1] - c[1]) * 1.6, n[2] + (q[2] - c[2]) * 1.6])), [k, k, k2, k2]); }
function lisciaste(z, { y0, ry, rx, il, rl, kep, tex, kora, st = 1 }) { // kopuły liści na konarach
  const S = new Kr(), Lz = new Kr(), r = n => los(z * 17.3 + n * 1.37), kp = [], kk = kora, giec = (r(1) - .5) * .05, giec2 = (r(2) - .5) * .05, pn = t => [giec * Math.sin(t * 3), t * (y0 + ry * .9), giec2 * Math.sin(t * 2.4)];
  rura(S, [0, .03, .1, .3, .55, .8, 1].map(t => { const p = pn(t); return t ? p : [p[0], -.04, p[2]]; }), [.040, .027, .0225, .020, .015, .009, .004].map(q => q * st), kk, 9);
  for (let i = 0; i < kep; i++) { const f = (i + .5) / kep, y = 1 - 2 * f, h = Math.sqrt(1 - y * y), a = i * 2.39996 + r(3) * 6, q = .62 + r(i + 10) * .28; kp.push([Math.cos(a) * h * rx * q, y0 + ry * (1 + y * q * .92), Math.sin(a) * h * rx * q, (.135 + r(i + 40) * .06) * (.8 + .3 * h)]); }
  kp.push([0, y0 + ry * 1.0, 0, .17], [giec, y0 + ry * 1.55, giec2, .13]);
  kp.forEach((k, i) => { const t = zacisk((k[1] - .12 - Math.hypot(k[0], k[2]) * .55) / (y0 + ry * .9), .22, .9), a = pn(t), m = [(a[0] + k[0]) / 2, (a[1] + k[1]) / 2 - .015, (a[2] + k[2]) / 2]; rura(S, [a, m, [k[0], k[1], k[2]]], [.0085 * st * (1.1 - t * .5), .0055 * st, .002], kk, 5); });
  for (let i = 0; i < il; i++) { const k = kp[i % kp.length], y = 1 - 2 * r(i * 2.3 + 60), a = r(i * 1.7 + 61) * 6.283, h = Math.sqrt(1 - y * y), q = .35 + .78 * r(i * 3.1), n = [Math.cos(a) * h, y, Math.sin(a) * h], c = [k[0] + n[0] * k[3] * q, k[1] + n[1] * k[3] * q * .85, k[2] + n[2] * k[3] * q];
    const wz = nrm([c[0] / rx, (c[1] - y0 - ry) / ry, c[2] / rx]), gl = zacisk(Math.hypot(c[0] / rx, (c[1] - y0 - ry) / ry, c[2] / rx), 0, 1.15), no = nrm([wz[0] * .6 + n[0] * .5, wz[1] * .6 + n[1] * .5 + .32, wz[2] * .6 + n[2] * .5]), ao = (.56 + .48 * gladko(.35, 1.02, gl)) * (.84 + .18 * gladko(-1, .7, n[1])) * (.90 + .14 * gladko(-.9, .8, wz[1])) * (.9 + r(i * 1.9) * .2);
    platek(Lz, c, rl * (.8 + r(i * 2.9) * .45), r(i * 4.1) * 6.283, (r(i * 5.3) - .5) * 2.6, no, biel(ao * .98, 1.03, 1, .92), biel(ao * 1.18, 1.04, 1, .90)); }
  return { S, L: Lz, tex, w: (rx + .16) * 2 };
}
function swierk(z, { il, R, lp }) {
  const S = new Kr(), Lz = new Kr(), r = n => los(z * 13.7 + n * 1.91); rura(S, [[0, -.04, 0], [0, .04, 0], [0, .35, 0], [0, .98, 0]], [.021, .0155, .011, .0015], kolor('#8b7768'), 8);
  for (let i = 0; i < il; i++) { const f = i / il, y = .10 + .87 * f ** .92 + r(i) * .012, L = (R * (1 - f) ** .80 + .016) * (.82 + r(i * 2.1) * .32), a = i * 2.39996 + r(i * 3) * .5, c = Math.cos(a), s = Math.sin(a), op = .55 - f * .5 + r(i * 5) * .2, dl = L * 1.12, ko = Math.cos(op), si = Math.sin(op);
    for (const kr of [-1, 1]) { const w = L * .62, t = kr * (.55 + r(i * 7) * .3), sx = -s * Math.cos(t), sz2 = c * Math.cos(t), sy = Math.sin(t), P = (u, v) => [c * ko * dl * v + sx * u * w, y - si * dl * v + sy * u * w, s * ko * dl * v + sz2 * u * w], Q = [P(-1, 1), P(1, 1), P(1, 0), P(-1, 0)], n = nrm([c * .8, .62, s * .8]), kz = biel((.92 + .2 * r(i * 11)) * (.8 + f * .3)), kw = biel(.42 + f * .3); Lz.qn(Q, Q.map(q => nrm([n[0] + q[0] * .8, n[1], n[2] + q[2] * .8])), [kz, kz, kw, kw]); } }
  for (let i = 0; i < 3; i++) { const a = i * 1.047, c = Math.cos(a) * .035, s = Math.sin(a) * .035, Q = [[-c, .86, -s], [c, .86, s], [c, 1.02, s], [-c, 1.02, -s]]; Lz.qn(Q, Q.map(() => [0, 1, 0]), [biel(1), biel(1), biel(1.1), biel(1.1)]); }
  return { S, L: Lz, tex: 'swierk', w: (R * 1.12 + .03) * 2 };
}
function krzak(z) { const Lz = new Kr(), r = n => los(z * 7.7 + n * 1.3); for (let i = 0; i < 70; i++) { const a = r(i) * 6.283, q = Math.sqrt(r(i * 1.9)), y = r(i * 2.7), R = .46 * (1 - y * y * .55), c = [Math.cos(a) * R * q, .12 + y * .72, Math.sin(a) * R * q], ao = (.42 + .58 * Math.max(q, y)) * (.75 + .3 * y); platek(Lz, c, .20 * (.8 + r(i * 3) * .5), r(i * 4) * 6.283, (r(i * 5) - .5) * 2.4, nrm([Math.cos(a) * q, .7 + y * .4, Math.sin(a) * q]), biel(ao * .9), biel(ao * 1.05)); } return { S: null, L: Lz, tex: i2(z), w: 1.34 }; }
const i2 = z => z % 2 ? 'lisc1' : 'lisc2';

// barwa drzewa i rozmiar zależą tylko od miejsca, więc z bliska i z daleka wychodzą te same
const war = d => { const l = los(d.x * 3.1 + d.z * 1.7); return d.t === 1 ? 3 + (l * 2 | 0) : d.t === 2 ? 5 : l < .42 ? 0 : l < .66 ? 1 : 2; };
const szer = d => d.h * (d.t === 2 ? 1 : zacisk(1.5 - d.h * .03, .8, 1.35)) * (.88 + los(d.z) * .28), obr = d => los(d.x * 1.3 + d.z) * 6.283;
const tint = d => { const j = .82 + d.j * .042, e = los(d.x * 1.9 + d.z * .7); return [j * (.86 + e * .17), j * (.97 + e * .02), j * (1.04 - e * .22)]; };

const WZROST = 1.08, DOL = -.02;
let uA, uN, uR;
function wypiecz(R) { // zdjęcia modeli z ośmiu stron: kolor i normalne
  const FW = 256, FH = 320, W2 = FW * NK, H2 = FH * V.length, opc = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, at = [0, 1].map(() => { const t = new THREE.WebGLRenderTarget(W2, H2, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); t.texture.anisotropy = 4; return t; }), tmp = new THREE.WebGLRenderTarget(FW * 3, FH * 3, opc);
  const sc = new THREE.Scene(), k = new THREE.OrthographicCamera(-.5, .5, .5, -.5, .1, 10), mm = (tex, tr, ob) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexColors: true, uniforms: { m: { value: tex }, tr: { value: tr } }, vertexShader: 'varying vec2 u;varying vec3 n,c,w;void main(){u=uv;n=normal;c=color;w=(viewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D m;uniform float tr;varying vec2 u;varying vec3 n,c,w;void main(){vec4 t=texture2D(m,u);${ob ? 'if(t.a<.42||abs(normalize(cross(dFdx(w),dFdy(w))).z)<.2)discard;' : ''}gl_FragColor=tr>.5?vec4(normalize(n)*.5+.5,1.):vec4(sqrt(clamp(t.rgb*c,0.,1.)),1.);}` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { m: { value: tmp.texture } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D m;varying vec2 u;void main(){vec4 s=vec4(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=texture2D(m,u+vec2(float(i),float(j))/vec2(768.,960.));gl_FragColor=s/9.;}' })), sq = new THREE.Scene(); q.frustumCulled = false; sq.add(q); const k2 = new THREE.Camera();
  const st = [R.getClearColor(new THREE.Color()), R.getClearAlpha(), R.autoClear]; R.setClearColor(0, 0); R.autoClear = true;
  V.forEach((v, j) => { const M2 = [0, 1].map(tr => [v.gS && new THREE.Mesh(v.gS, mm(T.kora, tr, false)), new THREE.Mesh(v.gL, mm(T[v.tex], tr, true))]); k.left = -v.w / 2; k.right = v.w / 2; k.bottom = DOL; k.top = DOL + WZROST; k.updateProjectionMatrix();
    for (let i = 0; i < NK; i++) { const a = i / NK * 6.283185; k.position.set(Math.sin(a) * 4, 0, Math.cos(a) * 4); k.lookAt(0, 0, 0); k.updateMatrixWorld(); for (const tr of [0, 1]) { sc.clear(); for (const o of M2[tr]) if (o) sc.add(o); R.setRenderTarget(tmp); R.render(sc, k); const A = at[tr]; A.viewport.set(i * FW, j * FH, FW, FH); A.scissor.set(i * FW, j * FH, FW, FH); A.scissorTest = true; A.texture.generateMipmaps = i === NK - 1 && j === V.length - 1; R.setRenderTarget(A); R.render(sq, k2); } } });
  R.setRenderTarget(null); R.setClearColor(st[0], st[1]); R.autoClear = st[2]; tmp.dispose(); uA = { value: at[0].texture }; uN = { value: at[1].texture };
}
const WIERZ = `attribute vec4 iP,iQ;uniform vec3 uK;uniform float uR[NV];varying vec3 vU,vF;varying vec4 vTi;`;
const wierz = kd => `float dK=distance(iP.xz,uK.xz);vec2 kd=${kd};float an=atan(kd.x,kd.y)-iQ.y,fr=an/6.2831853*${NK}.,wa=floor(iQ.x);float dal=iQ.w<0.?DAL:DALO;
  vF=vec3(floor(fr),fract(fr),wa);vec2 pr=vec2(kd.y,-kd.x);float sw=uR[int(wa+.5)]*iQ.z;
  vec3 transformed=vec3(iP.x+pr.x*position.x*sw,iP.y+(${DOL}+position.y*${WZROST})*iP.w,iP.z+pr.y*position.x*sw);if(dK<${OD - 1}.||dK>dal)transformed=vec3(0.,-9999.,0.);
  float ej=fract(iQ.x)*1.25,jj=abs(iQ.w);vU=vec3(position.x+.5,position.y,iQ.y);vTi=vec4(jj*(.86+ej*.17),jj*(.97+ej*.02),jj*(1.04-ej*.22),smoothstep(${OD}.,${DO}.,dK)*(1.-smoothstep(dal*.86,dal,dK)));`;
const PROBA = `float szE=szumE();if(vTi.a<=szE)discard;float kl=mod(vF.x+step(fract(szE*7.31),smoothstep(.2,.8,vF.y)),${NK}.);vec2 sk=vec2(1./${NK}.,1./float(NV)),uw=(vec2(kl,vF.z)+clamp(vU.xy,.004,.996))*sk,gx=dFdx(vU.xy)*sk,gy=dFdy(vU.xy)*sk;
  vec4 tA=textureGrad(uA,uw,gx,gy);float lod=max(0.,.5*log2(max(dot(gx*WYM,gx*WYM),dot(gy*WYM,gy*WYM))));if(tA.a*(1.+lod*.30)<.46)discard;`;
function material(cien, DAL, DALO) {
  const m = cien ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }) : new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, forceSinglePass: true });
  return lata(m, 'imp' + cien, s => {
    Object.assign(s.uniforms, { uK, uR, uA, uN }); const zam = t => t.replace(/NV/g, V.length).replace(/DALO/g, DALO + '.').replace(/DAL/g, DAL + '.').replace(/WYM/g, `vec2(${256 * NK}.,${320 * V.length}.)`), sl = 'uSl'; if (cien) { s.uniforms.uSl = DRZ.uSl; s.vertexShader = 'uniform vec2 uSl;\n' + s.vertexShader; }
    wst(s, 'vertexShader', '#include <common>', zam(WIERZ)); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', zam(wierz(cien ? sl : 'normalize(cameraPosition.xz-iP.xz)')));
    wst(s, 'fragmentShader', '#include <common>', 'uniform sampler2D uA,uN;varying vec3 vU,vF;varying vec4 vTi;' + SZ);
    if (cien) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', zam(PROBA.replace('float szE=szumE();if(vTi.a<=szE)discard;', 'float szE=.5;')));
    else { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', zam(PROBA) + 'vec3 kA=tA.rgb/tA.a;diffuseColor.rgb=kA*kA*vTi.rgb;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec4 tN=textureGrad(uN,uw,gx,gy);vec3 nO=normalize(tN.rgb/max(tN.a,.01)*2.-1.);float cz=cos(vU.z),szz=sin(vU.z);vec3 normal=normalize((viewMatrix*vec4(cz*nO.x+szz*nO.z,nO.y,-szz*nO.x+cz*nO.z,0.)).xyz);vec3 nonPerturbedNormal=normal;'); }
  });
}
const bloki = []; let bl = [], ost = [1e9, 1e9], KW2, DALB = 1000, DALO = 2700;
function start(scena, R) {
  V.push(lisciaste(1, { y0: .19, ry: .40, rx: .285, il: 350, rl: .072, kep: 22, tex: 'lisc1', kora: kolor('#b9a797') }), lisciaste(2, { y0: .20, ry: .395, rx: .20, il: 290, rl: .062, kep: 19, tex: 'lisc2', kora: kolor('#fbf6ee'), st: .72 }), lisciaste(5, { y0: .14, ry: .425, rx: .325, il: 370, rl: .076, kep: 25, tex: 'lisc1', kora: kolor('#a39485'), st: 1.15 }), swierk(3, { il: 150, R: .185 }), swierk(8, { il: 130, R: .225 }), krzak(6));
  for (const v of V) { v.gL = v.L.geo(); v.gS = v.S && v.S.geo(); } uR = { value: V.map(v => v.w) }; wypiecz(R);
  // bliskie
  const zblizenie = m => lata(m, 'bliz', s => { s.uniforms.uK = uK; s.uniforms.uT = uT; wst(s, 'vertexShader', '#include <common>', 'varying float vBl;uniform vec3 uK;uniform float uT;'); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed=position;vBl=smoothstep(${OD}.,${DO}.,distance(instanceMatrix[3].xz,uK.xz));float fz=instanceMatrix[3].x*.3+instanceMatrix[3].z*.21,wi=position.y*position.y;transformed.x+=(sin(uT*1.1+fz)*.006+sin(uT*2.7+fz+position.z*22.)*.0022)*wi;transformed.z+=(cos(uT*.9+fz)*.005+cos(uT*3.1+fz+position.x*19.)*.0022)*wi;`); wst(s, 'fragmentShader', '#include <common>', 'varying float vBl;' + SZ); wst(s, 'fragmentShader', '#include <map_fragment>', 'if(vBl>szumE())discard;' + (m.alphaTest ? 'vec3 fN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));if(smoothstep(.16,.44,abs(dot(fN,normalize(vViewPosition))))<=szumE())discard;' : '')); });
  const mL = {}, mP = zblizenie(new THREE.MeshLambertMaterial({ map: T.kora, normalMap: T.kora_n, vertexColors: true })); for (const t of ['lisc1', 'lisc2', 'swierk']) mL[t] = zblizenie(plaski(new THREE.MeshLambertMaterial({ map: T[t], alphaTest: .42, vertexColors: true, side: THREE.DoubleSide, forceSinglePass: true })));
  const inst = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = true; q.receiveShadow = m === mP; q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); scena.add(q); return q; }, NB = 520;
  bl = V.map(v => [v.gS && inst(v.gS, mP, NB), inst(v.gL, mL[v.tex], NB)].filter(Boolean));
  // dalekie: wszystkie drzewa okolicy raz na zawsze w pamięci karty, w blokach 256 m
  const mD = material(false, DALB, DALO), mC = material(true, 300, 300), baza = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), nor = new Float32Array(12); for (let i = 1; i < 12; i += 3) nor[i] = 1;
  for (let J = 0; J < DH; J += 4) for (let I = 0; I < DW; I += 4) { const A = [[], []]; let mn = 1e9, mx = -1e9; for (let j = J; j < Math.min(DH, J + 4); j++) for (let i = I; i < Math.min(DW, I + 4); i++) { const k = j * DW + i; for (let n = dStart[k]; n < dStart[k + 1]; n++) { if (!DR.b[n * 4 + 2]) continue; const d = drzewo(n, k), y = teren(d.x, d.z) - .1, e = los(d.x * 1.9 + d.z * .7); mn = Math.min(mn, y); mx = Math.max(mx, y + d.h); A[dOsob[n] ? 0 : 1].push(d.x, y, d.z, d.h, war(d) + e * .8, obr(d), szer(d), (.82 + d.j * .042) * (dOsob[n] ? 1 : -1)); } }
    const n0 = A[0].length / 8, F = new Float32Array(A[0].concat(A[1])); if (!F.length) continue; const g = new THREE.InstancedBufferGeometry(), B = new THREE.InstancedInterleavedBuffer(F, 8); g.setIndex(baza.index); g.setAttribute('position', baza.attributes.position); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', baza.attributes.uv); g.setAttribute('iP', new THREE.InterleavedBufferAttribute(B, 4, 0)); g.setAttribute('iQ', new THREE.InterleavedBufferAttribute(B, 4, 4)); g.instanceCount = F.length / 8;
    const x = X0 + (I + 2) * DC, z = Z0 + (J + 2) * DC; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, (mn + mx) / 2, z), Math.hypot(186, (mx - mn) / 2) + 6); const m = new THREE.Mesh(g, mD); m.customDepthMaterial = mC; m.castShadow = true; m.matrixAutoUpdate = false; scena.add(m); bloki.push({ m, g, x, z, n0, n: F.length / 8 }); }
}
function akt(x, z, start) {
  if (start || Swiat.klatka % 6 === 0) for (const b of bloki) { const d = Math.hypot(b.x - x, b.z - z) - 186; b.g.instanceCount = d < DALB ? b.n : b.n0; b.m.visible = d < DALO && b.g.instanceCount > 0; b.m.castShadow = d < 260; }
  if (Math.hypot(x - ost[0], z - ost[1]) < 5) return; ost = [x, z]; const n = V.map(() => 0);
  drzewaBlisko(x, z, DO + 6, d => { if (Math.hypot(d.x - x, d.z - z) > DO + 6) return; const v = war(d), i = n[v]; if (i >= 520) return; n[v]++; const k = obr(d), c = Math.cos(k), s = Math.sin(k), w = szer(d), y = teren(d.x, d.z) - .1, t = tint(d); for (const q of bl[v]) { const a = q.instanceMatrix.array, o = i * 16; a[o] = c * w; a[o + 2] = -s * w; a[o + 5] = d.h; a[o + 8] = s * w; a[o + 10] = c * w; a[o + 12] = d.x; a[o + 13] = y; a[o + 14] = d.z; a[o + 15] = 1; a[o + 1] = a[o + 3] = a[o + 4] = a[o + 6] = a[o + 7] = a[o + 9] = a[o + 11] = 0; if (q.material.map === T.kora) q.instanceColor.array.fill(.95, i * 3, i * 3 + 3); else q.instanceColor.array.set(t, i * 3); } });
  bl.forEach((L, v) => { for (const q of L) { q.count = n[v]; for (const b of [q.instanceMatrix, q.instanceColor]) { b.clearUpdateRanges(); b.addUpdateRange(0, Math.max(1, n[v]) * b.itemSize); b.needsUpdate = true; } } }); Swiat.stat.drzewa = n;
}
return { uSl: { value: new THREE.Vector2(SLON.x, SLON.z).normalize() }, start, akt, V, bloki, atlas: () => [uA, uN] };
})();

// ---------- trawa: stałe płachty 10 m liczone raz, kolor z tego samego zdjęcia co ziemia ----------
const TRAWA = (() => {
const { uK, uT, T, lata, wst, BARWA } = GRAF, B = 10, R = 60, ST = .40, NB = Math.ceil(B / ST), NN = NB * NB, IL = Math.ceil(Math.PI * ((R + B) / B) ** 2 * 1.05); let P, Q, g, plachty = new Map(), wolne = [], ost = [1e9, 1e9], kol = [];
function start(scena, calosc) {
  const S = new Siatka(); for (const a of [0, 1.571]) { const c = Math.cos(a) * .5, s = Math.sin(a) * .5; S.q([-c, 0, -s], [c, 0, s], [c, 1, s], [-c, 1, -s], kolor('#fff')); } const b = S.geo(true); g = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, b.attributes[n]);
  P = new THREE.InstancedBufferAttribute(new Float32Array(NN * IL * 4), 4); Q = new THREE.InstancedBufferAttribute(new Float32Array(NN * IL * 4), 4); P.setUsage(THREE.DynamicDrawUsage); Q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', P); g.setAttribute('iQ', Q); g.instanceCount = NN * IL; for (let i = IL - 1; i >= 0; i--) wolne.push(i);
  const m = plaski(lata(new THREE.MeshLambertMaterial({ map: T.kepy, alphaTest: .36, side: THREE.DoubleSide, forceSinglePass: true }), 'trawa', s => {
    Object.assign(s.uniforms, { uK, uT, uC: { value: calosc }, uO: { value: new THREE.Vector4(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0)) } }); wst(s, 'vertexShader', '#include <common>', 'attribute vec4 iP,iQ;uniform vec3 uK;uniform float uT;uniform sampler2D uC;uniform vec4 uO;varying vec3 vG,vZi;varying float vH;' + BARWA);
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `float dK=distance(iP.xz,uK.xz),za=1.-smoothstep(${R - 24}.,${R - 2}.,dK),wy=iP.w*za;float c=cos(iQ.x),e=sin(iQ.x),sk=iQ.w*(1.+smoothstep(10.,45.,dK)*.5);vec3 transformed=vec3(iP.x+(c*position.x+e*position.z)*sk,iP.y+position.y*wy-.02,iP.z+(-e*position.x+c*position.z)*sk);
      float pod=sin(uT*1.4+iP.x*.35+iP.z*.22)*.6+sin(uT*3.3+iP.x*1.3)*.3;transformed.x+=pod*.10*position.y*wy;transformed.z+=pod*.06*position.y*wy;if(wy<.01)transformed=vec3(0.,-9999.,0.);
      vMapUv=vec2((iQ.y+mix(.02,.98,uv.x))*.25,uv.y);float zi;vec3 gr=barwa(texture2D(uC,(iP.xz-uO.xy)*uO.zw).rgb,1.,zi);gr*=mix(vec3(.92,.88,.80),vec3(.70,.84,.52),zi);vZi=gr*.86;vG=mix(gr,vec3(.078,.122,.030),mix(.35,.66,zi))*iQ.z*mix(vec3(.94,1.,.95),vec3(1.12,1.,.82),fract(iQ.x*3.7)*.8);vH=mix(uv.y,1.,smoothstep(16.,50.,dK)*.6);`).replace('#include <uv_vertex>', '#include <uv_vertex>');
    wst(s, 'fragmentShader', '#include <common>', 'varying vec3 vG,vZi;varying float vH;' + GRAF.SZ); wst(s, 'fragmentShader', '#include <map_fragment>', 'float lT=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(1.),diffuseColor.rgb/max(lT,.004)*vec3(.95,.92,2.4),.40)*vG*(.50+.50*min(lT*7.4,2.1))*(.66+.44*vH);diffuseColor.rgb=mix(vZi,diffuseColor.rgb,smoothstep(.02,.38,vH));if(vH<.20*fract(sin(vMapUv.x*911.)*437.5))discard;');
  })); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; q.matrixAutoUpdate = false; scena.add(q); TRAWA.siatka = q;
}
function licz(k, i, j) {
  const s0 = wolne.pop(); if (s0 === undefined) return false; let n = s0 * NN; const a = P.array, b = Q.array, k0 = n; plachty.set(k, s0);
  for (let u = 0; u < NB; u++) for (let v = 0; v < NB; v++) { const s = (i * NB + u) * 12.9898 + (j * NB + v) * 78.233, X = i * B + (u + los(s)) * ST, Z = j * B + (v + los(s + 1)) * ST, t = trawaTu(X, Z); if (!t) continue; const l2 = los(s + 2), pl = .5 + .5 * Math.sin(X * .31 + Math.sin(Z * .17) * 2) * Math.sin(Z * .27 + 1.3 * Math.sin(X * .13)); if (l2 > (t > 1 ? .72 + .28 * pl : .42 + .3 * pl)) continue; const kp = window.KOSZENIE?.wPolu(X, Z) ? .24 : 1, D = droga(X, Z); if (D.d < .22 || D.k === 1 && D.d < 5 && CHODNIK(X, Z) > -1e8 || wDomu(X, Z, .3) || window.BUDOWA?.wPolu(X, Z)) continue;
    const r = los(s + 4), p = D.d < 1.6 ? .75 : 1, o = n * 4, w = los(s + 5); a[o] = X; a[o + 1] = teren(X, Z); a[o + 2] = Z; a[o + 3] = (.30 + r * .42 + pl * .16) * (t > 2 ? .62 : 1) * p * (dSiatka.has(klucz(X, Z)) ? .62 : 1) * kp; b[o] = los(s + 3) * 6.283; b[o + 1] = w < .60 ? 0 : w < .74 ? 1 : w < .90 ? 2 : 3; b[o + 2] = .80 + los(s + 6) * .36; b[o + 3] = .62 + r * .34; n++; }
  a.fill(0, n * 4, (k0 + NN) * 4); for (const q of [P, Q]) q.addUpdateRange(k0 * 4, NN * 4); return true;
}
function akt(x, z, start) {
  if (start || Math.hypot(x - ost[0], z - ost[1]) > 3) { ost = [x, z]; for (const [k, s] of plachty) { const i = Math.floor(k / 4096) - 2048, j = k % 4096 - 2048; if (Math.hypot((i + .5) * B - x, (j + .5) * B - z) > R + B * .8) { plachty.delete(k); wolne.push(s); P.array.fill(0, s * NN * 4, (s + 1) * NN * 4); P.addUpdateRange(s * NN * 4, NN * 4); P.needsUpdate = true; } }
    kol = []; for (let i = Math.floor((x - R) / B); i <= (x + R) / B; i++) for (let j = Math.floor((z - R) / B); j <= (z + R) / B; j++) { const k = (i + 2048) * 4096 + j + 2048, d = Math.hypot((i + .5) * B - x, (j + .5) * B - z); if (d < R + 5 && !plachty.has(k)) kol.push([d, k, i, j]); } kol.sort((a, b) => b[0] - a[0]); }
  let n = start ? 999 : 2; while (n-- > 0 && kol.length) { const [, k, i, j] = kol.pop(); if (!licz(k, i, j)) break; P.needsUpdate = Q.needsUpdate = true; }
}
// po zmianie w jednym miejscu (skoszona łąka) płachty wokół liczą się od nowa
function odswiez(x, z, r) { for (const [k, s] of plachty) { const i = Math.floor(k / 4096) - 2048, j = k % 4096 - 2048; if (Math.hypot((i + .5) * B - x, (j + .5) * B - z) < r + B) { plachty.delete(k); wolne.push(s); P.array.fill(0, s * NN * 4, (s + 1) * NN * 4); P.addUpdateRange(s * NN * 4, NN * 4); P.needsUpdate = true; } } ost = [1e9, 1e9]; ZDZBLA.odswiez(x, z, r); }
return { start, akt, odswiez, siatka: null };
})();
// źdźbła z bliska: każde ma swój kształt; tylko kilkanaście metrów wokół gracza
const ZDZBLA = (() => {
const { uK, uT, lata, wst, BARWA } = GRAF, B = 3, R = 10, ST = .21, NB = Math.ceil(B / ST), NN = NB * NB, IL = Math.ceil(Math.PI * ((R + B) / B) ** 2 * 1.1), ZD = 6; let P, Q, g, plachty = new Map(), wolne = [], ost = [1e9, 1e9], kol = [];
function start(scena, calosc) {
  const p = [], n = [], u = []; for (let i = 0; i < ZD; i++) { const a = i * 2.4 + los(i) * 1.2, r = .03 + los(i + 9) * .085, x = Math.cos(a) * r, z = Math.sin(a) * r, k = a + (los(i + 3) - .5) * 1.6, dx = Math.cos(k), dz = Math.sin(k), w = .0036 + los(i + 5) * .0030, h = .55 + los(i + 7) * .45, gi = .10 + los(i + 11) * .30, W = t => { const s = w * (1 - t ** 1.8), e = gi * t * t; return [[x + dx * e - dz * s, h * t * (1 - gi * .4 * t), z + dz * e + dx * s, t], [x + dx * e + dz * s, h * t * (1 - gi * .4 * t), z + dz * e - dx * s, t]]; };
    const T3 = [0, .38, .72, 1].map(W); for (let j = 0; j < 3; j++) { const [a0, b0] = T3[j], [a1, b1] = T3[j + 1]; for (const q of j < 2 ? [a0, b0, b1, a0, b1, a1] : [a0, b0, a1]) { p.push(q[0], q[1], q[2]); n.push(-dx * .55, .8, -dz * .55); u.push(los(i + 21), q[3]); } } }
  g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  P = new THREE.InstancedBufferAttribute(new Float32Array(NN * IL * 4), 4); Q = new THREE.InstancedBufferAttribute(new Float32Array(NN * IL * 4), 4); P.setUsage(THREE.DynamicDrawUsage); Q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', P); g.setAttribute('iQ', Q); g.instanceCount = NN * IL; for (let i = IL - 1; i >= 0; i--) wolne.push(i);
  const m = plaski(lata(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, forceSinglePass: true }), 'zdzbla', s => {
    Object.assign(s.uniforms, { uK, uT, uC: { value: calosc }, uO: { value: new THREE.Vector4(X0, Z0, 1 / (X1 - X0), 1 / (Z1 - Z0)) } }); wst(s, 'vertexShader', '#include <common>', 'attribute vec4 iP,iQ;uniform vec3 uK;uniform float uT;uniform sampler2D uC;uniform vec4 uO;varying vec3 vG;varying float vH;' + BARWA);
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `float dK=distance(iP.xz,uK.xz),za=1.-smoothstep(${R - 6}.,${R - .5},dK),wy=iP.w*za;float c=cos(iQ.x),e=sin(iQ.x);vec3 q0=vec3(c*position.x+e*position.z,position.y*wy,-e*position.x+c*position.z);q0.xz*=iQ.w*(.6+wy*1.6);
      float pod=sin(uT*1.4+iP.x*.35+iP.z*.22)*.6+sin(uT*3.3+iP.x*1.3+uv.x*9.)*.4;q0.x+=pod*.16*uv.y*uv.y*wy;q0.z+=pod*.09*uv.y*uv.y*wy;vec3 transformed=wy<.01?vec3(0.,-9999.,0.):vec3(iP.x,iP.y-.012,iP.z)+q0;
      float zi;vec3 gr=barwa(texture2D(uC,(iP.xz-uO.xy)*uO.zw).rgb,1.,zi);gr*=mix(vec3(.92,.88,.80),vec3(.70,.84,.52),zi);float su=fract(uv.x*7.3+iQ.y);vec3 zd=mix(vec3(.070,.115,.022),vec3(.150,.190,.050),fract(uv.x*3.1+iQ.z));zd=mix(zd,vec3(.36,.30,.15),step(su,mix(.75,.14,zi)));vG=mix(zd,gr,.30)*(.85+.3*fract(iQ.z*5.7));vH=uv.y;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(cos(iQ.x)*normal.x+sin(iQ.x)*normal.z,normal.y*1.6,-sin(iQ.x)*normal.x+cos(iQ.x)*normal.z));');
    wst(s, 'fragmentShader', '#include <common>', 'varying vec3 vG;varying float vH;'); wst(s, 'fragmentShader', '#include <map_fragment>', 'diffuseColor.rgb=vG*mix(.30,1.25,smoothstep(.0,.85,vH));');
  })); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.receiveShadow = true; q.matrixAutoUpdate = false; scena.add(q); ZDZBLA.siatka = q;
}
function licz(k, i, j) {
  const s0 = wolne.pop(); if (s0 === undefined) return false; let n = s0 * NN; const a = P.array, b = Q.array, k0 = n; plachty.set(k, s0);
  for (let u = 0; u < NB; u++) for (let v = 0; v < NB; v++) { const s = (i * NB + u) * 12.9898 + (j * NB + v) * 78.233 + 5, X = i * B + (u + los(s)) * ST, Z = j * B + (v + los(s + 1)) * ST, t = trawaTu(X, Z); if (!t) continue; const pl = .5 + .5 * Math.sin(X * .31 + Math.sin(Z * .17) * 2) * Math.sin(Z * .27 + 1.3 * Math.sin(X * .13)); if (los(s + 2) > (t > 1 ? .92 : .50 + .3 * pl)) continue; const D = droga(X, Z); if (D.d < .10 || D.k === 1 && D.d < 5 && CHODNIK(X, Z) > -1e8 || wDomu(X, Z, .2) || window.BUDOWA?.wPolu(X, Z)) continue; const kp = window.KOSZENIE?.wPolu(X, Z) ? .3 : 1;
    const r = los(s + 4), o = n * 4; a[o] = X; a[o + 1] = teren(X, Z); a[o + 2] = Z; a[o + 3] = (.075 + r * r * .15 + pl * .05) * (D.d < .8 ? .6 : 1) * kp; b[o] = los(s + 3) * 6.283; b[o + 1] = los(s + 5); b[o + 2] = los(s + 6); b[o + 3] = 1.1 + r * .7; n++; }
  a.fill(0, n * 4, (k0 + NN) * 4); for (const q of [P, Q]) q.addUpdateRange(k0 * 4, NN * 4); return true;
}
function akt(x, z, start) {
  if (start || Math.hypot(x - ost[0], z - ost[1]) > 1) { ost = [x, z]; for (const [k, s] of plachty) { const i = Math.floor(k / 16384) - 8192, j = k % 16384 - 8192; if (Math.hypot((i + .5) * B - x, (j + .5) * B - z) > R + B * .8) { plachty.delete(k); wolne.push(s); P.array.fill(0, s * NN * 4, (s + 1) * NN * 4); P.addUpdateRange(s * NN * 4, NN * 4); P.needsUpdate = true; } }
    kol = []; for (let i = Math.floor((x - R) / B); i <= (x + R) / B; i++) for (let j = Math.floor((z - R) / B); j <= (z + R) / B; j++) { const k = (i + 8192) * 16384 + j + 8192, d = Math.hypot((i + .5) * B - x, (j + .5) * B - z); if (d < R + 1.5 && !plachty.has(k)) kol.push([d, k, i, j]); } kol.sort((a, b) => b[0] - a[0]); }
  let n = start ? 999 : 2; while (n-- > 0 && kol.length) { const [, k, i, j] = kol.pop(); if (!licz(k, i, j)) break; P.needsUpdate = Q.needsUpdate = true; }
}
function odswiez(x, z, r) { for (const [k, s] of plachty) { const i = Math.floor(k / 16384) - 8192, j = k % 16384 - 8192; if (Math.hypot((i + .5) * B - x, (j + .5) * B - z) < r + B) { plachty.delete(k); wolne.push(s); P.array.fill(0, s * NN * 4, (s + 1) * NN * 4); P.addUpdateRange(s * NN * 4, NN * 4); P.needsUpdate = true; } } ost = [1e9, 1e9]; }
return { start, akt, odswiez, siatka: null };
})();

