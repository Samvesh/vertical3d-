import { Environment, Html, OrbitControls, useGLTF } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { canopy } from '../products/canopy'
import { useConfigStore } from '../core/store'
import { splitGeometryBySections, type UvTriangle } from './splitGeometry'

type Props = { textures: Record<string, HTMLCanvasElement>; onUvLayout: (sectionId: string, triangles: UvTriangle[]) => void; onSplit: (result: Record<string, number>) => void }
export function Viewer({ textures, onUvLayout, onSplit }: Props) {
  const size = useConfigStore((state) => String(state.config.options.size))
  const url = canopy.models?.[size] ?? canopy.modelUrl
  const debugSections = new URLSearchParams(window.location.search).get('debug') === 'sections'
  const dpr = window.matchMedia('(max-width: 800px)').matches ? 1.5 : 2
  return <div className="viewer"><Canvas dpr={[1, dpr]} camera={{ position: [3, 2.2, 3], fov: 45 }} gl={{ preserveDrawingBuffer: true }}><color attach="background" args={['#e9edf2']} /><ambientLight intensity={0.32} /><Suspense fallback={<Html center>Loading {size} model…</Html>}><CanopyModel key={url} url={url} textures={textures} debugSections={debugSections} onUvLayout={onUvLayout} onSplit={onSplit} />{!debugSections && <Environment preset="city" environmentIntensity={0.38} />}</Suspense><OrbitControls makeDefault /></Canvas></div>
}
function CanopyModel({ url, textures, debugSections, onUvLayout, onSplit }: Props & { url: string; debugSections: boolean }) {
  const gltf = useGLTF(url), config = useConfigStore((state) => state.config), selectSection = useConfigStore((state) => state.selectSection)
  const scene = useMemo(() => {
    const clone = gltf.scene.clone(true)
    const faceCounts: Record<string, number> = {}, meshCounts: Record<string, number> = {}
    clone.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return
      const materials = Array.isArray(node.material) ? node.material : [node.material]
      // GLB hierarchy is `fabric` (parent node) → `Mesh`/`Mesh.003` (renderable node).
      // Product definitions use the stable parent name, but allow a direct mesh-name match too.
      const mappedNames = [node.name, node.parent?.name].filter((name): name is string => Boolean(name))
      const materialIndex = materials.findIndex((material) => canopy.sections.some((section) => mappedNames.some((name) => section.meshNames.includes(name)) && section.materialNames?.includes(material.name)))
      if (materialIndex < 0 || !node.parent) return
      const parts = splitGeometryBySections(node.geometry, canopy.sections, materialIndex)
      Object.entries(parts).forEach(([sectionId, part]) => {
        faceCounts[sectionId] = (faceCounts[sectionId] ?? 0) + part.faces
        const mesh = new THREE.Mesh(part.geometry, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }))
        mesh.name = `${node.name}-${sectionId}`; mesh.userData.sectionId = sectionId; node.parent!.add(mesh)
        meshCounts[sectionId] = (meshCounts[sectionId] ?? 0) + 1
      })
      // Preserve the original liner but remove the outer printable material group.
      const liner = materials.map((material, index) => index === materialIndex ? new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }) : material)
      node.material = Array.isArray(node.material) ? liner : liner[0]
      node.raycast = () => undefined
    })
    clone.userData.faceCounts = faceCounts
    return clone
  }, [gltf.scene])
  useEffect(() => () => { scene.traverse((node) => { if (!(node instanceof THREE.Mesh)) return; node.geometry.dispose(); const materials = Array.isArray(node.material) ? node.material : [node.material]; materials.forEach((material) => { const standard = material as THREE.MeshStandardMaterial; standard.map?.dispose(); material.dispose() }) }) }, [scene])
  useEffect(() => {
    scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return
      const sectionId = node.userData.sectionId as string | undefined
      if (!sectionId) return
      const design = config.sections[sectionId]
      if (!design) return
      const material = node.material as THREE.MeshStandardMaterial
      if (debugSections) {
        const debugMaterial = new THREE.MeshBasicMaterial({ color: sectionId === 'roof' ? '#0066ff' : '#14b85a', side: THREE.DoubleSide })
        node.material = debugMaterial
        return
      }
      material.color.set(design.color)
      const source = textures[sectionId]
      if (source) { const old = material.map; const texture = old instanceof THREE.CanvasTexture && old.image === source ? old : new THREE.CanvasTexture(source); if (texture !== old) old?.dispose(); texture.colorSpace = THREE.SRGBColorSpace; texture.flipY = false; texture.wrapS = THREE.ClampToEdgeWrapping; texture.wrapT = THREE.ClampToEdgeWrapping; texture.repeat.set(1, 1); texture.needsUpdate = true; material.map = texture; material.needsUpdate = true }
    })
  }, [scene, config, textures, debugSections])
  useEffect(() => {
    const layouts: Record<string, UvTriangle[]> = {}
    scene.traverse((node) => { const sectionId = node.userData.sectionId as string | undefined; if (!sectionId || !(node instanceof THREE.Mesh)) return; const uv = node.geometry.getAttribute('uv') as THREE.BufferAttribute; const triangles: UvTriangle[] = []; for (let i = 0; i < uv.count; i += 3) triangles.push([uv.getX(i), uv.getY(i), uv.getX(i + 1), uv.getY(i + 1), uv.getX(i + 2), uv.getY(i + 2)]); layouts[sectionId] = triangles })
    Object.entries(layouts).forEach(([id, triangles]) => onUvLayout(id, triangles)); onSplit(scene.userData.faceCounts as Record<string, number>)
  }, [scene, onUvLayout, onSplit])
  return <primitive object={scene} onClick={(event: { stopPropagation: () => void; object: THREE.Object3D }) => { const sectionId = event.object.userData.sectionId; if (sectionId) { event.stopPropagation(); selectSection(sectionId) } }} />
}
