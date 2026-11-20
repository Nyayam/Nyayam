// Shared by the landing page's two WebGL layers (ink.js, hero.js; DEC-066).

/** Whether this browser can make a WebGL context, probed on a scratch canvas so that OGL never logs a failure. */
export function webglAvailable() {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2') || probe.getContext('webgl');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return Boolean(gl);
}
