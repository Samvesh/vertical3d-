import { readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'

const modelsDir = resolve('public/models')
const files = (await readdir(modelsDir, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.glb'))
  .map((entry) => join(modelsDir, entry.name))

if (!files.length) console.log('No .glb files found in public/models/.')

for (const file of files) {
  const document = await new NodeIO().read(file)
  const root = document.getRoot()
  console.log(`\nGLB: ${file}`)
  console.log('Node hierarchy:')
  for (const scene of root.listScenes()) {
    console.log(`  Scene: ${scene.getName() || '(unnamed)'}`)
    for (const node of scene.listChildren()) printNode(node, '    ')
  }
  console.log('Meshes:')
  for (const mesh of root.listMeshes()) {
    console.log(`  ${mesh.getName() || '(unnamed mesh)'}`)
    mesh.listPrimitives().forEach((primitive, index) => {
      const position = primitive.getAttribute('POSITION')
      const uv = primitive.getAttribute('TEXCOORD_0')
      const material = primitive.getMaterial()
      const size = position?.getElementSize() ?? 0
      const min = position ? position.getMin(new Array(size)) : []
      const max = position ? position.getMax(new Array(size)) : []
      console.log(`    primitive ${index}: material=${material?.getName() || '(none)'}, vertices=${position?.getCount() ?? 0}, bbox=[${min.join(', ')}] → [${max.join(', ')}], TEXCOORD_0=${uv ? 'yes' : 'no'}`)
      if (material?.getName() === 'fabric_Mat' && position) {
        const values = position.getArray()
        const indices = primitive.getIndices()?.getArray()
        const counts = { roof: 0, valance: 0, unclassified: 0 }
        const read = (offset) => indices ? indices[offset] : offset
        for (let offset = 0; offset < (indices?.length ?? position.getCount()); offset += 3) {
          const ia = read(offset) * 3, ib = read(offset + 1) * 3, ic = read(offset + 2) * 3
          const ab = [values[ib] - values[ia], values[ib + 1] - values[ia + 1], values[ib + 2] - values[ia + 2]]
          const ac = [values[ic] - values[ia], values[ic + 1] - values[ia + 1], values[ic + 2] - values[ia + 2]]
          const ny = ab[2] * ac[0] - ab[0] * ac[2], length = Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], ny, ab[0] * ac[1] - ab[1] * ac[0]) || 1
          if (ny / length >= 0.5) counts.roof++; else if (Math.abs(ny / length) < 0.5) counts.valance++; else counts.unclassified++
        }
        console.log(`    split @ normal.y 0.5: roof=${counts.roof}, valance=${counts.valance}, unclassified=${counts.unclassified}`)
      }
    })
  }
  console.log(`Materials: ${root.listMaterials().map((material) => material.getName() || '(unnamed)').join(', ') || '(none)'}`)
}

function printNode(node, indent) {
  const mesh = node.getMesh()
  console.log(`${indent}${node.getName() || '(unnamed node)'}${mesh ? ` → mesh: ${mesh.getName() || '(unnamed)'}` : ''}`)
  node.listChildren().forEach((child) => printNode(child, `${indent}  `))
}
