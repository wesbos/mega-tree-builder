// A rolling-ball fillet is a closing: offset the outside by R, fuse it, then
// offset the exposed surface inward by R. This also rounds three-way junctions.
import type { Manifold, ManifoldToplevel, Vec2, Vec3 } from 'manifold-3d'
import { BufferAttribute, BufferGeometry, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'

export interface Barrel {
  start: Vec3
  axis: Vec3 // unit vector
  length: number
  radius: number
  edge: number
  // Optional travel perpendicular to the axis creates a capsule-shaped shoe.
  sweep?: Vec3
  // CCW polygon in the barrel’s transverse plane; its rounded offset forms a web.
  footprint?: Vec2[]
}

export function filletedJunction(
  M: ManifoldToplevel['Manifold'],
  barrel: (radius: number, height: number, lip: number) => Manifold,
  bodies: Barrel[],
  radius: number
) {
  // Transverse basis matching the Y-then-Z rotation of the turned barrel.
  const planes = bodies.map(({ axis: [x, y, z], footprint }) => {
    if (!footprint) return
    const azimuth = Math.atan2(y, x), c = Math.cos(azimuth), s = Math.sin(azimuth)
    const u: Vec3 = [z * c, z * s, -Math.hypot(x, y)]
    const v: Vec3 = [-s, c, 0]
    return { u, v }
  })
  const skins = bodies.map((b, i) => {
    const [x, y, z] = b.axis
    const skin = barrel(
      b.radius + radius,
      b.length + 2 * radius,
      b.edge + radius
    )
      .translate([0, 0, -radius])
      .rotate([
        0,
        (Math.acos(z) * 180) / Math.PI,
        (Math.atan2(y, x) * 180) / Math.PI,
      ])
      .translate(b.start)
    const plane = planes[i]
    if (b.footprint && plane) {
      const { u, v } = plane
      return M.hull(b.footprint.map(([a, b]) => skin.translate([
        a * u[0] + b * v[0], a * u[1] + b * v[1], a * u[2] + b * v[2],
      ])))
    }
    return b.sweep ? M.hull([skin, skin.translate(b.sweep)]) : skin
  })
  const expanded = M.union(skins)
  const mesh = expanded.getMesh()
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(mesh.vertProperties, 3))
  geometry.setIndex(new BufferAttribute(mesh.triVerts, 1))
  const boundary = new MeshBVH(geometry)
  const point = new Vector3()
  const hit = { point: new Vector3(), distance: 0, faceIndex: 0 }
  const fields = bodies.map((b, i) => ({
    ...b,
    plane: planes[i],
    edges: b.footprint?.map(([x, y], i, polygon) => {
      const next = polygon[(i + 1) % polygon.length]
      const dx = next[0] - x, dy = next[1] - y
      return { x, y, dx, dy, lengthSquared: dx * dx + dy * dy }
    }),
    inverseTravelSquared: b.sweep
      ? 1 / (b.sweep[0] ** 2 + b.sweep[1] ** 2 + b.sweep[2] ** 2)
      : 0,
  }))
  function distance([x, y, z]: Vec3) {
    let first = Infinity,
      second = Infinity
    for (const b of fields) {
      let dx = x - b.start[0],
        dy = y - b.start[1],
        dz = z - b.start[2]
      if (b.sweep) {
        const [sx, sy, sz] = b.sweep
        const t = Math.max(
          0,
          Math.min(1, (dx * sx + dy * sy + dz * sz) * b.inverseTravelSquared)
        )
        dx -= t * sx
        dy -= t * sy
        dz -= t * sz
      }
      const axial = dx * b.axis[0] + dy * b.axis[1] + dz * b.axis[2]
      let radial = Math.sqrt(
        Math.max(0, dx * dx + dy * dy + dz * dz - axial * axial)
      )
      if (b.edges && b.plane) {
        const { u, v } = b.plane
        const a = dx * u[0] + dy * u[1] + dz * u[2]
        const h = dx * v[0] + dy * v[1] + dz * v[2]
        // Transverse distance to the filled polygon, before the round offset.
        let inside = true
        let nearestSquared = Infinity
        for (const edge of b.edges) {
          const px = a - edge.x, py = h - edge.y
          if (edge.dx * py - edge.dy * px < 0) inside = false
          const t = Math.max(0, Math.min(1, (px * edge.dx + py * edge.dy) / edge.lengthSquared))
          nearestSquared = Math.min(nearestSquared, (px - t * edge.dx) ** 2 + (py - t * edge.dy) ** 2)
        }
        radial = inside ? 0 : Math.sqrt(nearestSquared)
      }
      const u = radial - b.radius + b.edge,
        v = Math.abs(axial - b.length / 2) - b.length / 2 + b.edge
      const d =
        Math.min(Math.max(u, v), 0) +
        Math.hypot(Math.max(u, 0), Math.max(v, 0)) -
        b.edge
      if (d < first) {
        second = first
        first = d
      } else second = Math.min(second, d)
    }
    // Beyond the blend, a rolling ball touches only one barrel. Use its
    // analytic surface, keeping the socket lips and flat end faces precise.
    if (first >= radius || first < -2 || second > 2 * radius + 2) return -first
    const nearest = boundary.closestPointToPoint(
      point.set(x, y, z),
      hit,
      0,
      radius + 2
    )
    return nearest ? nearest.distance - radius : 2
  }
  // Sample the offset surface before drilling. The final bores, stops, and
  // pilots are high-resolution revolved cuts independent of the sampling grid.
  const result = M.levelSet(
    distance,
    expanded.boundingBox(),
    1.25,
    0,
    0.008
  ).simplify(0.018)
  geometry.dispose()
  return result
}
