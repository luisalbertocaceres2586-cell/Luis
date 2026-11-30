/* entorno-reactivo.js
 * Agua con reflejos y ondas, hierba y bambú que se mecen con el viento
 * y se apartan cuando Sakura pasa. Funciona con Three.js (r150+).
 *
 * Uso:
 *   const entorno = new EntornoReactivo(THREE, scene, { calidad: 'alta', viento: 1 });
 *   entorno.crearAgua({ x: 0, z: 0, y: 0.05, ancho: 12, largo: 6 });
 *   entorno.crearHierba({ x: -8, z: 0, ancho: 6, largo: 4, cantidad: 3000, suelo: (x, z) => 0 });
 *   entorno.crearBambu({ x: 8, z: -1, ancho: 5, largo: 3, cantidad: 40, altura: 5 });
 *   // En el bucle del juego:
 *   entorno.actualizar(dt, sakura.position);
 *   // Si Sakura cae al agua:  entorno.salpicar(x, z, 1.5);
 */
(function (global) {
  const GLSL_DOBLAR = `
    uniform float uTime; uniform vec3 uJugador; uniform float uViento; uniform float uRadio;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec3 doblar(vec3 wp, vec3 base, float h, float rigidez, float empuje){
      float f = h * h;
      float fase = hash(base.xz) * 6.2831;
      float s = sin(uTime * 1.6 + base.x * 0.8 + base.z * 0.5 + fase) * 0.5
              + sin(uTime * 2.9 + base.x * 1.7 + fase) * 0.2;
      wp.x += s * uViento * f * rigidez;
      wp.z += cos(uTime * 1.3 + base.x * 0.6 + fase) * 0.25 * uViento * f * rigidez;
      vec3 d = base - uJugador; d.y = 0.0;
      float dist = length(d);
      float p = smoothstep(uRadio, 0.0, dist) * smoothstep(3.0, 1.0, abs(base.y - uJugador.y));
      vec3 dir = d / max(dist, 0.001);
      wp.xz += dir.xz * p * f * empuje;
      wp.y  -= p * f * empuje * 0.3;
      return wp;
    }`;

  class EntornoReactivo {
    constructor(THREE, scene, opts = {}) {
      this.THREE = THREE;
      this.scene = scene;
      this.sinProf = !!opts.sinProfundidad; // true: el juego ordena con renderOrder (sin depth test)
      this.t = 0;
      this.mult = { baja: 0.35, media: 0.6, alta: 1 }[opts.calidad || 'alta'] || 1;
      this.u = {
        uTime: { value: 0 },
        uJugador: { value: new THREE.Vector3(1e5, 0, 1e5) },
        uViento: { value: opts.viento ?? 1 },
        uRadio: { value: opts.radio ?? 1.6 },
      };
      this._suave = new THREE.Vector3(1e5, 0, 1e5);
      this._prev = new THREE.Vector3(1e5, 0, 1e5);
      this._aguas = [];
      this._objs = [];
    }

    setViento(v) { this.u.uViento.value = v; }

    // Material de instancias que se doblan (hierba, bambú, hojas)
    _material(frag, extra, hExpr, rigidez, empuje) {
      return new this.THREE.ShaderMaterial({
        side: this.THREE.DoubleSide, depthTest: !this.sinProf, depthWrite: !this.sinProf,
        uniforms: Object.assign({}, this.u, extra),
        vertexShader: `${GLSL_DOBLAR}
          varying float vH; varying float vTono; varying float vAlt;
          void main(){
            float h = ${hExpr};
            vH = h;
            mat4 m = modelMatrix * instanceMatrix;
            vec3 base = (m * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            vTono = hash(base.xz * 1.7);
            vec3 wp = (m * vec4(position, 1.0)).xyz;
            vAlt = wp.y;
            wp = doblar(wp, base, h, ${rigidez.toFixed(2)}, ${empuje.toFixed(2)});
            gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
          }`,
        fragmentShader: frag,
      });
    }

    _instanciar(geo, mat, n, colocar) {
      const T = this.THREE;
      const mesh = new T.InstancedMesh(geo, mat, n);
      const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(),
            p = new T.Vector3(), s = new T.Vector3();
      for (let i = 0; i < n; i++) {
        colocar(i, p, e, s);
        q.setFromEuler(e);
        mesh.setMatrixAt(i, m.compose(p, q, s));
      }
      mesh.frustumCulled = false; // el viento mueve los vértices fuera de la caja original
      this.scene.add(mesh);
      this._objs.push(mesh);
      return mesh;
    }

    crearHierba({ x = 0, z = 0, ancho = 6, largo = 4, cantidad = 2500, suelo = /** @type {(x: number, z: number) => number} */ (() => 0),
                  colorBase = 0x2f6b2a, colorPunta = 0x9be26a, alto = [0.45, 1.15] } = {}) {
      const T = this.THREE, n = Math.floor(cantidad * this.mult);
      const geo = new T.PlaneGeometry(0.14, 1, 1, 4);
      geo.translate(0, 0.5, 0);
      const pos = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) pos.setX(i, pos.getX(i) * (1 - uv.getY(i) * 0.85));
      const mat = this._material(`
        varying float vH; varying float vTono;
        uniform vec3 uBase; uniform vec3 uPunta;
        void main(){
          vec3 c = mix(uBase, uPunta, vH) * (0.85 + vTono * 0.3);
          gl_FragColor = vec4(c, 1.0);
        }`, { uBase: { value: new T.Color(colorBase) }, uPunta: { value: new T.Color(colorPunta) } },
        'uv.y', 0.45, 0.9);
      return this._instanciar(geo, mat, n, (i, p, e, s) => {
        const px = x + (Math.random() - 0.5) * ancho, pz = z + (Math.random() - 0.5) * largo;
        p.set(px, suelo(px, pz), pz);
        e.set(0, Math.random() * Math.PI, 0);
        const h = alto[0] + Math.random() * (alto[1] - alto[0]);
        s.set(1, h, 1);
      });
    }

    crearBambu({ x = 0, z = 0, ancho = 4, largo = 3, cantidad = 30, altura = 5, suelo = /** @type {(x: number, z: number) => number} */ (() => 0),
                 colorTallo = 0x6fa84a, colorNudo = 0x3e6b2a, colorHoja = 0x7fcf4f } = {}) {
      const T = this.THREE, n = Math.max(3, Math.floor(cantidad * this.mult));
      const tallos = [];
      for (let i = 0; i < n; i++) {
        const px = x + (Math.random() - 0.5) * ancho, pz = z + (Math.random() - 0.5) * largo;
        tallos.push({ px, py: suelo(px, pz), pz, h: altura * (0.7 + Math.random() * 0.5) });
      }
      // Tallos
      const geoT = new T.CylinderGeometry(0.05, 0.07, 1, 6, 12, true);
      geoT.translate(0, 0.5, 0);
      const matT = this._material(`
        varying float vH; varying float vTono; varying float vAlt;
        uniform vec3 uTallo; uniform vec3 uNudo;
        void main(){
          float f = fract(vAlt / 0.9);
          float anillo = smoothstep(0.07, 0.0, min(f, 1.0 - f));
          vec3 c = mix(uTallo, uNudo, anillo) * (0.85 + vTono * 0.3);
          gl_FragColor = vec4(c, 1.0);
        }`, { uTallo: { value: new T.Color(colorTallo) }, uNudo: { value: new T.Color(colorNudo) } },
        'uv.y', 0.35, 0.55);
      const mT = this._instanciar(geoT, matT, n, (i, p, e, s) => {
        const t = tallos[i];
        p.set(t.px, t.py, t.pz); e.set(0, 0, 0); s.set(1, t.h, 1);
      });
      // Hojas cerca de la punta
      const porTallo = 4, nh = n * porTallo;
      const geoH = new T.PlaneGeometry(0.55, 0.12, 4, 1);
      geoH.translate(0.27, 0, 0);
      const matH = this._material(`
        varying float vH; varying float vTono;
        uniform vec3 uHoja;
        void main(){ gl_FragColor = vec4(uHoja * (0.8 + vTono * 0.4), 1.0); }`,
        { uHoja: { value: new T.Color(colorHoja) } }, '0.88 + uv.x * 0.1', 0.35, 0.55);
      const mH = this._instanciar(geoH, matH, nh, (i, p, e, s) => {
        const t = tallos[Math.floor(i / porTallo)];
        p.set(t.px, t.py + t.h * (0.75 + Math.random() * 0.22), t.pz);
        e.set((Math.random() - 0.5) * 0.6, Math.random() * Math.PI * 2, -0.2 - Math.random() * 0.5);
        s.set(1, 1, 1);
      });
      return [mT, mH];
    }

    crearAgua({ x = 0, z = 0, y = 0, ancho = 10, largo = 5,
                colorProfundo = 0x0d3b5c, colorSomero = 0x2e8fa8, colorCielo = 0xbfe3ff, forma = 'rect' } = {}) {
      const T = this.THREE;
      const geo = new T.PlaneGeometry(ancho, largo, 1, 1);
      geo.rotateX(-Math.PI / 2);
      const ondas = Array.from({ length: 8 }, () => new T.Vector4(0, 0, -999, 0));
      const mat = new T.ShaderMaterial({
        transparent: true, depthWrite: false, depthTest: !this.sinProf,
        uniforms: {
          uTime: this.u.uTime, uOndas: { value: ondas },
          uProfundo: { value: new T.Color(colorProfundo) }, uSomero: { value: new T.Color(colorSomero) },
          uCielo: { value: new T.Color(colorCielo) }, uSol: { value: new T.Vector3(0.4, 0.8, 0.3) }, uEl: { value: forma === 'elipse' ? 1 : 0 },
        },
        vertexShader: `varying vec3 vMundo; varying vec2 vUv;
          void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vMundo = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `
          uniform float uTime; uniform vec4 uOndas[8];
          uniform vec3 uProfundo; uniform vec3 uSomero; uniform vec3 uCielo; uniform vec3 uSol; uniform float uEl;
          varying vec3 vMundo; varying vec2 vUv;
          float altura(vec2 p){
            float h = sin(p.x * 1.7 + uTime * 1.1) * 0.5 + sin(p.y * 2.3 - uTime * 0.9) * 0.35
                    + sin((p.x + p.y) * 3.1 + uTime * 1.7) * 0.2;
            h *= 0.04;
            for (int i = 0; i < 8; i++) {
              vec4 o = uOndas[i]; float edad = uTime - o.z;
              if (o.z < 0.0 || edad > 3.0) continue;
              float d = distance(p, o.xy);
              float frente = edad * 1.6;
              float env = exp(-abs(d - frente) * 4.0) * exp(-edad * 1.1) * o.w;
              h += sin((d - frente) * 18.0) * env * 0.05;
            }
            return h;
          }
          void main(){
            vec2 p = vMundo.xz; float e = 0.02;
            float h0 = altura(p);
            vec3 n = normalize(vec3(h0 - altura(p + vec2(e, 0.0)), e, h0 - altura(p + vec2(0.0, e))));
            vec3 v = normalize(cameraPosition - vMundo);
            float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
            vec3 r = reflect(-v, n);
            vec3 refl = mix(uCielo * 0.6, uCielo, clamp(r.y * 1.5 + 0.3, 0.0, 1.0));
            float brillo = pow(max(dot(r, normalize(uSol)), 0.0), 120.0);
            vec3 col = mix(uSomero, uProfundo, clamp(0.5 + h0 * 4.0, 0.0, 1.0));
            col = mix(col, refl, 0.25 + fres * 0.6) + brillo * 0.8;
            float borde = uEl > 0.5 ? 1.0 - smoothstep(0.75, 1.0, length(vUv * 2.0 - 1.0)) : 1.0;
            gl_FragColor = vec4(col, (0.82 + fres * 0.15) * borde);
          }`,
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this._objs.push(mesh);
      this._aguas.push({ x, z, y, ancho, largo, ondas, i: 0, ultimo: -1, el: forma === 'elipse' });
      return mesh;
    }

    _dentro(a, px, pz) {
      const dx = (px - a.x) / (a.ancho / 2), dz = (pz - a.z) / (a.largo / 2);
      return a.el ? dx * dx + dz * dz < 1 : Math.abs(dx) < 1 && Math.abs(dz) < 1;
    }

    _onda(agua, px, pz, fuerza) {
      agua.ondas[agua.i++ % 8].set(px, pz, this.t, fuerza);
      agua.ultimo = this.t;
    }

    // Salpicadura manual (por ejemplo, al caer al agua)
    salpicar(px, pz, fuerza = 1.5) {
      for (const a of this._aguas)
        if (this._dentro(a, px, pz)) this._onda(a, px, pz, fuerza);
    }

    actualizar(dt, pos) {
      dt = Math.min(dt, 0.05);
      this.t += dt;
      this.u.uTime.value = this.t;
      if (this._suave.x > 1e4) this._suave.copy(pos);
      this._suave.lerp(pos, 1 - Math.exp(-8 * dt)); // suaviza para que las plantas no "salten"
      this.u.uJugador.value.copy(this._suave);
      const vel = this._prev.x > 1e4 ? 0 : pos.distanceTo(this._prev) / Math.max(dt, 1e-4);
      this._prev.copy(pos);
      for (const a of this._aguas) {
        const dentro = this._dentro(a, pos.x, pos.z);
        if (dentro && Math.abs(pos.y - a.y) < 0.6 && vel > 0.3 && this.t - a.ultimo > 0.22)
          this._onda(a, pos.x, pos.z, Math.min(1.2, 0.4 + vel * 0.15));
      }
    }

    dispose() {
      for (const o of this._objs) {
        this.scene.remove(o); o.geometry.dispose(); o.material.dispose();
      }
      this._objs.length = 0; this._aguas.length = 0;
    }
  }

  global.EntornoReactivo = EntornoReactivo;
  if (typeof module !== 'undefined') module.exports = EntornoReactivo;
})(typeof window !== 'undefined' ? window : globalThis);
