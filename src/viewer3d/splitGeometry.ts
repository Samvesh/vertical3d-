import * as THREE from 'three'
import type { ProductSection } from '../core/types'

export type UvTriangle = [number, number, number, number, number, number]
export type SplitResult = Record<string, { geometry: THREE.BufferGeometry; uvTriangles: UvTriangle[]; faces: number }>

/** Separates a printable geometry with product-defined triangle-normal rules. */
export function splitGeometryBySections(source: THREE.BufferGeometry, sections: ProductSection[], materialIndex: number): SplitResult {
  const geometry = source.index ? source.toNonIndexed() : source.clone()
  ensureUv(geometry)
  const position = geometry.getAttribute('position') as THREE.BufferAttribute
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute
  const bins = Object.fromEntries(sections.filter((section) => section.splitRule).map((section) => [section.id, { values: [] as number[], uvs: [] as number[], faces: 0 }]))
  const printableGroups = geometry.groups.filter((group) => group.materialIndex === materialIndex)
  const isPrintableTriangle = (start: number) => printableGroups.some((group) => start >= group.start && start + 3 <= group.start + group.count)
  for (let start = 0; start < position.count; start += 3) {
    if (printableGroups.length && !isPrintableTriangle(start)) continue
    const a = new THREE.Vector3(position.getX(start), position.getY(start), position.getZ(start))
    const b = new THREE.Vector3(position.getX(start + 1), position.getY(start + 1), position.getZ(start + 1))
    const c = new THREE.Vector3(position.getX(start + 2), position.getY(start + 2), position.getZ(start + 2))
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    // Some source triangles are reverse-wound (normal.y <= -0.5). Product config assigns
    // those to the roof fallback so the printable shell remains watertight.
    const section = sections.find((item) => item.splitRule && matches(normal, item.splitRule)) ?? sections.find((item) => item.splitRule?.fallback)
    if (!section) continue
    const bin = bins[section.id]
    for (let point = start; point < start + 3; point++) { bin.values.push(position.getX(point), position.getY(point), position.getZ(point)); bin.uvs.push(uv.getX(point), uv.getY(point)) }
    bin.faces++
  }
  return Object.fromEntries(Object.entries(bins).map(([id, bin]) => {
    const output = new THREE.BufferGeometry()
    output.setAttribute('position', new THREE.Float32BufferAttribute(bin.values, 3))
    output.setAttribute('uv', new THREE.Float32BufferAttribute(bin.uvs, 2))
    output.computeVertexNormals()
    const triangles: UvTriangle[] = []
    for (let index = 0; index < bin.uvs.length; index += 6) triangles.push([bin.uvs[index], bin.uvs[index + 1], bin.uvs[index + 2], bin.uvs[index + 3], bin.uvs[index + 4], bin.uvs[index + 5]])
    return [id, { geometry: output, uvTriangles: triangles, faces: bin.faces }]
  }))
}

function matches(normal: THREE.Vector3, rule: NonNullable<ProductSection['splitRule']>) { return rule.normalY === 'lessThanAbs' ? Math.abs(normal.y) < rule.threshold : normal.y >= rule.threshold }
function ensureUv(geometry: THREE.BufferGeometry) { if (geometry.getAttribute('uv')) return; const p = geometry.getAttribute('position') as THREE.BufferAttribute; geometry.computeBoundingBox(); const box = geometry.boundingBox!; const width = Math.max(box.max.x - box.min.x, Number.EPSILON), depth = Math.max(box.max.z - box.min.z, Number.EPSILON), values = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { values[i * 2] = (p.getX(i) - box.min.x) / width; values[i * 2 + 1] = (p.getZ(i) - box.min.z) / depth } geometry.setAttribute('uv', new THREE.BufferAttribute(values, 2)) }
