// Compiling the cloud's shaders takes a second or two on a first visit, and would freeze the page.
// This worker asks for them first and checks back until they are done, so nothing waits. The browser
// keeps the result, and the real cloud (js/cloud.js) then starts almost at once. Nothing here is shown.
self.document = { addEventListener() {} };
self.innerWidth = self.innerHeight = 64; self.devicePixelRatio = 1;

const gl2 = self.WebGL2RenderingContext && WebGL2RenderingContext.prototype, programs = [];
let ask;
if (gl2) {
  // The engine asks "did it work?" after each shader, and that question is what blocks. Say yes at once
  // and remember the program. The real cloud still asks properly.
  ask = gl2.getProgramParameter;
  const link = gl2.linkProgram;
  gl2.linkProgram = function (p) { programs.push(p); return link.call(this, p); };
  gl2.getShaderParameter = () => true;
  gl2.getProgramParameter = function (p, what) { return what === this.LINK_STATUS ? true : 0; };
}

self.onmessage = async ({ data: phone }) => {
  try {
    const { createCloud } = await import(`./cloud-engine.js${self.location.search}`);
    const canvas = Object.assign(new OffscreenCanvas(64, 64), { clientWidth: 64, clientHeight: 64 });
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    const later = gl && gl.getExtension('KHR_parallel_shader_compile');
    if (later) {
      createCloud(canvas, { phone });
      const done = () => programs.every((p) => ask.call(gl, p, later.COMPLETION_STATUS_KHR));
      while (!done()) await new Promise((r) => setTimeout(r, 30));
    }
  } catch { /* no WebGL here: the page finds out for itself */ }
  self.postMessage('ready');
};
