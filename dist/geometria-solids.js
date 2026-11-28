(() => {
  'use strict';
  function define(id, name, vertices, faces, footprint, faceColors) {
    const edges = new Set();
    for (const face of faces) {
      face.indices.forEach((a, i, loop) => {
        const b = loop[(i + 1) % loop.length];
        edges.add([Math.min(a, b), Math.max(a, b)].join('-'));
      });
      Object.freeze(face.indices);
      Object.freeze(face);
    }
    vertices.forEach(Object.freeze);
    return Object.freeze({id, name, vertices:Object.freeze(vertices), faces:Object.freeze(faces),
      baseFace:0, footprint:Object.freeze(footprint), faceColors:Object.freeze(faceColors),
      vertexCount:vertices.length, edgeCount:edges.size});
  }
  const face = (kind, ...indices) => ({kind, indices});
  const solids = new Map([
    ['lantern', define('lantern', 'Square pyramid', [
      [-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[0,Math.SQRT2,0]
    ], [face('square',0,1,2,3), face('triangle',0,4,1), face('triangle',1,4,2),
      face('triangle',2,4,3), face('triangle',3,4,0)], [2,2],
      ['#b5996b','#75a69c','#e4b86b','#8ac7b3','#558b80'])],
    ['gate', define('gate', 'Triangular prism', [
      [-1,0,-1.5],[1,0,-1.5],[0,Math.sqrt(3),-1.5],[-1,0,1.5],[1,0,1.5],[0,Math.sqrt(3),1.5]
    ], [face('rectangle',0,1,4,3), face('triangle',0,2,1), face('triangle',3,4,5),
      face('rectangle',1,2,5,4),face('rectangle',2,0,3,5)], [2,3],
      ['#c7b597','#edc474','#edc474','#71ab9e','#518c85'])]
  ]);
  const escape = str => String(str).replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
  const dot = (a,b) => a.reduce((sum,x,i) => sum+x*b[i],0);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = a => a.map(v => v/Math.hypot(...a));
  function posedVertices(id,faceIndex=0,quarterTurns=0) {
    const solid = solids.get(id);
    if (!solid) return [];
    const indices = (solid.faces[faceIndex] || solid.faces[0]).indices;
    const [a,b,c] = indices.map(i => solid.vertices[i]);
    // The inward face normal becomes world-up; keep the prism ridge lengthwise.
    const up = unit(cross(c.map((v,i) => v-a[i]),b.map((v,i) => v-a[i])));
    const right = Math.abs(up[2]) < .99 ? unit(cross(up,[0,0,1])) : [1,0,0];
    const front = cross(right,up);
    const center = [0,0,0];
    for (const i of indices) solid.vertices[i].forEach((v,k) => {center[k] += v/indices.length;});
    const turn = Number.isInteger(quarterTurns) ? quarterTurns*Math.PI/2 : 0;
    return solid.vertices.map(vertex => {
      const d = vertex.map((v,i) => v-center[i]), x = dot(d,right), z = dot(d,front);
      return [x*Math.cos(turn)-z*Math.sin(turn), dot(d,up), x*Math.sin(turn)+z*Math.cos(turn)];
    });
  }
  function render(id, options = {}) {
    const solid = solids.get(id);
    if (!solid) return '';
    const {faces} = solid;
    const vertices = posedVertices(id,options.supportFace,options.quarterTurn);
    const yaw = Number.isFinite(options.yaw) ? options.yaw : 0.63;
    const pitch = Number.isFinite(options.pitch) ? options.pitch : 0.41;
    const scale = id === 'gate' ? 39 : 46;
    const halfHeight = Math.max(...vertices.map(v => v[1])) / 2;
    const points = vertices.map(([x, baseY, z]) => {
      const y = baseY - halfHeight;
      const lateral = x * Math.cos(yaw) - z * Math.sin(yaw);
      const forward = x * Math.sin(yaw) + z * Math.cos(yaw);
      return [150 + lateral * scale, 86 - (y * Math.cos(pitch) - forward * Math.sin(pitch)) * scale,
        forward * Math.cos(pitch) + y * Math.sin(pitch)];
    });
    const available = Array.isArray(options.faceIndices) ? new Set(options.faceIndices) : null;
    const panels = faces.map((item, i) => {
      const coords = item.indices.map(j => points[j]);
      return {i, depth:coords.reduce((sum,v) => sum + v[2], 0) / coords.length,
        points:coords.map(v => v.slice(0,2).map(n => n.toFixed(2)).join(',')).join(' ')};
    }).sort((a,b) => a.depth - b.depth);
    let ghost = '', built = '', highlight = '';
    for (const panel of panels) {
      const attrs = ' points="' + panel.points + '" stroke-linejoin="round"';
      if (options.ghost && available && !available.has(panel.i)) {
        ghost += '<polygon' + attrs + ' fill="none" stroke="#71988a" stroke-dasharray="4 4" opacity=".65"/>';
      }
      if (!available || available.has(panel.i)) {
        built += '<polygon' + attrs + ' fill="' + solid.faceColors[panel.i] + '" stroke="#355f55" stroke-width="1.6"/>';
        if (options.highlight === panel.i) highlight = '<polygon' + attrs + ' fill="#fff1a4" fill-opacity=".32" stroke="#855d1e" stroke-width="2.8" stroke-dasharray="5 2"/>';
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 180" role="img" aria-label="' +
      escape(options.label || solid.name) + '"><ellipse cx="150" cy="151" rx="72" ry="10" fill="#416955" opacity=".10"/>' +
      ghost + built + highlight + '</svg>';
  }
  window.GeometriaSolids = Object.freeze({get:id => solids.get(id), posedVertices, render});
})();
