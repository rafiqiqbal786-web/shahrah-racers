// Picture finishing: the scene is drawn into a bright-range (HDR) picture, lights that are brighter than white
// bleed into a soft bloom, and the result is graded, vignetted, streaked by speed and tone-mapped onto the screen.
import * as THREE from '../lib/three.module.min.js';

const LEVELS = 4;
// Brightness where bloom starts, how gently it fades in below that, and its strength.
const THRESHOLD = 1.5, KNEE = 0.5, STRENGTH = 0.13;

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const HEAD = 'varying vec2 vUv; uniform sampler2D map; uniform vec2 texel;';
// Four taps on the corners of a pixel: with linear filtering this averages a 4x4 block while shrinking.
const TAPS = 'texture2D(map, vUv + texel * vec2(-1.0, -1.0)) + texture2D(map, vUv + texel * vec2(1.0, -1.0)) + texture2D(map, vUv + texel * vec2(-1.0, 1.0)) + texture2D(map, vUv + texel)';
const SHADERS = {
  // Keeps only what is brighter than the threshold, capped so one glint cannot flood the screen.
  bright: `${HEAD} void main() {
    vec3 c = min((${TAPS}).rgb * 0.25, vec3(2.8));
    float peak = max(c.r, max(c.g, c.b)), soft = clamp(peak - ${THRESHOLD} + ${KNEE}, 0.0, 2.0 * ${KNEE});
    gl_FragColor = vec4(c * max(soft * soft / (4.0 * ${KNEE}), peak - ${THRESHOLD}) / max(peak, 1e-4), 1.0);
  }`,
  blur: `${HEAD} void main() { gl_FragColor = (${TAPS}) * 0.25; }`,
  // rush: 0..1 speed streaking toward the edges. boost: 0..1 nitro (colour fringing and a cold tint).
  final: `${HEAD} uniform sampler2D glow; uniform float rush; uniform float boost;
    void main() {
      vec2 away = vUv - vec2(0.5, 0.46);
      float edge = dot(away, away);
      vec3 c = vec3(0.0);
      for (int k = 0; k < 5; k++) c += texture2D(map, vUv - away * rush * edge * 0.025 * float(k)).rgb;
      c *= 0.2;
      c.r = mix(c.r, texture2D(map, vUv - away * 0.004 * boost).r, 0.5 * boost);
      c += texture2D(glow, vUv).rgb * ${STRENGTH};
      float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(grey), c, 1.14);
      c *= mix(vec3(1.0), vec3(0.94, 1.0, 1.1), boost * 0.5);
      c *= 1.0 - smoothstep(0.16, 0.62, edge) * 0.42;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    this.on = true;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    const material = (fragmentShader, extra) => new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false, ...extra,
      uniforms: { map: { value: null }, texel: { value: new THREE.Vector2() }, glow: { value: null }, rush: { value: 0 }, boost: { value: 0 } },
    });
    this.materials = { bright: material(SHADERS.bright), shrink: material(SHADERS.blur), grow: material(SHADERS.blur, { blending: THREE.AdditiveBlending }), final: material(SHADERS.final) };
    const target = (samples) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples, depthBuffer: samples > 0 });
    this.scene = target(4);
    this.chain = Array.from({ length: LEVELS }, () => target(0));
  }

  // on: false draws straight to the screen (low graphics).
  resize(on) {
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.on = on;
    this.scene.setSize(size.x, size.y);
    this.chain.forEach((level, k) => level.setSize(Math.max(2, size.x >> (k + 1)), Math.max(2, size.y >> (k + 1))));
  }

  // Draws source through one of the materials into target (null is the screen). spread: tap distance in source pixels.
  pass(name, source, target, spread = 1) {
    const { uniforms } = this.materials[name];
    uniforms.map.value = source.texture;
    uniforms.texel.value.set(spread / source.width, spread / source.height);
    this.quad.material = this.materials[name];
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.quad, this.camera);
  }

  // rush and boost: 0..1, see the final shader.
  render(scene, camera, rush = 0, boost = 0) {
    const { renderer, chain } = this, { uniforms } = this.materials.final;
    if (!this.on) return renderer.render(scene, camera);
    renderer.setRenderTarget(this.scene);
    renderer.render(scene, camera);
    this.pass('bright', this.scene, chain[0]);
    for (let k = 1; k < LEVELS; k++) this.pass('shrink', chain[k - 1], chain[k]);
    renderer.autoClear = false;
    for (let k = LEVELS - 1; k > 0; k--) this.pass('grow', chain[k], chain[k - 1], 0.5);
    renderer.autoClear = true;
    uniforms.glow.value = chain[0].texture;
    uniforms.rush.value = rush;
    uniforms.boost.value = boost;
    this.pass('final', this.scene, null);
  }
}
