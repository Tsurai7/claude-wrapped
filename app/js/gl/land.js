// Land mask for the globe: Natural Earth 110m (world-atlas TopoJSON) rasterised to an
// equirectangular canvas and blurred, so the shader gets soft "thermal" coastlines.

function decodeArcs(topo) {
  const [sx, sy] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;
  return topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      x += dx; y += dy;
      return [x * sx + tx, y * sy + ty];
    });
  });
}

function ringPoints(ring, arcs) {
  const pts = [];
  for (const i of ring) {
    const a = i < 0 ? [...arcs[~i]].reverse() : arcs[i];
    pts.push(...(pts.length ? a.slice(1) : a));
  }
  return pts;
}

export async function landCanvas(url, width = 1024) {
  const topo = await fetch(url).then((r) => r.json());
  const arcs = decodeArcs(topo);
  const height = width / 2;
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, width, height);
  g.filter = `blur(${Math.round(width / 260)}px)`;
  g.fillStyle = '#fff';
  const geoms = topo.objects.land.geometries || [topo.objects.land];
  for (const geom of geoms) {
    const polys = geom.type === 'Polygon' ? [geom.arcs] : geom.arcs;
    for (const poly of polys) {
      // Rings that cross the antimeridian jump from +180 to -180. Unwrap the longitudes
      // so each ring is continuous, then draw it again one map-width left and right.
      // A ring that wraps the whole globe (Antarctica) is closed along the pole edge.
      for (const shift of [-width, 0, width]) {
        g.beginPath();
        for (const ring of poly) {
          let prev = null, off = 0, first = null, last = null;
          ringPoints(ring, arcs).forEach(([lon, lat], k) => {
            if (prev !== null && Math.abs(lon - prev) > 180) off += lon < prev ? 360 : -360;
            prev = lon;
            const x = ((lon + off + 180) / 360) * width + shift;
            const y = ((90 - lat) / 180) * height;
            if (k) g.lineTo(x, y); else { g.moveTo(x, y); first = [x, y]; }
            last = [x, y];
          });
          if (off !== 0 && first) {
            const edge = first[1] > height / 2 ? height + 4 : -4;
            g.lineTo(last[0], edge);
            g.lineTo(first[0], edge);
          }
          g.closePath();
        }
        g.fill('evenodd');
      }
    }
  }
  return c;
}
