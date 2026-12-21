const rad = Math.PI / 180;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function unitVector(point) {
  const [lon, lat] = point;
  if (!Number.isFinite(lon) || Math.abs(lon) > 180 || !Number.isFinite(lat) || Math.abs(lat) > 90) {
    throw new Error('请检查航线端点经纬度');
  }
  // MapLibre 的地球坐标系，正 Y 指向北极，正 Z 指向本初子午线。
  return [Math.sin(lon * rad) * Math.cos(lat * rad), Math.sin(lat * rad), Math.cos(lon * rad) * Math.cos(lat * rad)];
}

export function flightPath(from, to) {
  const start = unitVector(from);
  const end = unitVector(to);
  if (Math.hypot(...start.map((v, i) => v - end[i])) < 1e-8) throw new Error('航线起终点重合');
  const cosine = Math.max(-1, Math.min(1, dot(start, end)));
  const angle = Math.acos(cosine);
  // 对跖点有无数条最短弧，选一个不平行的向量确定大圆平面。
  const guide = cosine < -1 + 1e-14 ? (Math.abs(start[1]) < .9 ? [0, 1, 0] : [1, 0, 0]) : end;
  const tangent = guide.map((v, i) => v - dot(guide, start) * start[i]);
  const norm = Math.hypot(...tangent);
  const arc = [];
  for (let i = 0; i <= 128; i++) {
    const t = i / 128;
    const p = start.map((v, j) => v * Math.cos(angle * t) + tangent[j] / norm * Math.sin(angle * t));
    // 高度按航程夸张显示，两个端点仍位于球面上。
    const altitude = Math.min(.17, angle * .24) * Math.sin(Math.PI * t);
    arc.push(p.map(v => v * (1 + altitude)));
  }
  return arc;
}

export function project(point, {mainMatrix: m, clippingPlane: plane}, w, h) {
  // 海平面上的地平线是相机的切平面。高空点在它后方仍可能越过地平线可见。
  const d = -plane[3];
  const beyond = Math.sqrt(Math.max(0, (1 - d * d) * (dot(point, point) - 1)));
  if (dot(point, plane) < d - beyond) return null;
  const [x, y, z] = point;
  const transform = i => x * m[i] + y * m[4 + i] + z * m[8 + i] + m[12 + i];
  const depth = transform(3);
  if (depth <= 0) return null;
  return [(1 + transform(0) / depth) * w / 2, (1 - transform(1) / depth) * h / 2];
}

export function flightLayer(canvas, arcs) {
  const ctx = canvas.getContext('2d');
  return {
    id: 'flights', type: 'custom',
    render(gl, {defaultProjectionData}) {
      if (canvas.hidden) return;
      const w = gl.canvas.clientWidth, h = gl.canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== gl.canvas.width || canvas.height !== gl.canvas.height) {
        canvas.width = gl.canvas.width;
        canvas.height = gl.canvas.height;
      }
      ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineJoin = ctx.lineCap = 'round';
      // 合并描边，密集航线在枢纽相交时不会叠成一团亮斑。
      ctx.beginPath();
      for (const arc of arcs) {
        let joined = false;
        for (const p of arc) {
          const xy = project(p, defaultProjectionData, w, h);
          if (xy) {
            if (joined) ctx.lineTo(...xy);
            else ctx.moveTo(...xy);
          }
          joined = !!xy;
        }
      }
      const scale = Math.min(1.25, Math.max(.9, w / 780));
      ctx.shadowColor = 'aqua';
      ctx.shadowBlur = 6 * canvas.width / w;
      ctx.strokeStyle = 'rgba(0,255,255,.5)';
      ctx.lineWidth = 2.8 * scale;
      ctx.stroke();
      ctx.shadowBlur = 2 * canvas.width / w;
      ctx.strokeStyle = '#5dffff';
      ctx.lineWidth = 1.3 * scale;
      ctx.stroke();
    },
  };
}
