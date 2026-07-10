import { useMemo } from 'react'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useStore } from '../state/store'
import { getFurnitureTypeById } from '../data/furnitureCatalog'

const FURNITURE_COLOR = '#7d838c'
// Deja un margen dentro de la(s) celda(s) para que el mueble no toque los
// bordes y se note el marco de color de categoría alrededor de su base.
const FOOTPRINT_PADDING = 0.82

// El objeto que devuelve useLoader es compartido (cacheado por r3f) entre
// TODAS las instancias colocadas del mismo tipo. Preparamos el material y la
// escala una sola vez por tipo (guardado en userData del propio objeto),
// aunque se coloquen muchas instancias — evita repetir bounding boxes sobre
// mallas de cientos de miles de vértices por cada mueble agregado.
function prepareTemplate(rawObject, cellSize, footprint) {
  if (rawObject.userData.__prepared) return rawObject.userData.__prepared

  // Lambert (en vez de un material PBR tipo Standard) alcanza de sobra el
  // "volumen y sombreado simple" que pide la spec, y es notablemente más
  // barato de sombrear — relevante porque algunos de estos .obj superan el
  // millón de triángulos.
  const material = new THREE.MeshLambertMaterial({ color: FURNITURE_COLOR })
  rawObject.traverse((child) => {
    if (child.isMesh) child.material = material
  })

  const bbox = new THREE.Box3().setFromObject(rawObject)
  const sizeX = Math.max(bbox.max.x - bbox.min.x, 1e-6)
  const sizeZ = Math.max(bbox.max.z - bbox.min.z, 1e-6)
  const targetX = footprint.cols * cellSize * FOOTPRINT_PADDING
  const targetZ = footprint.rows * cellSize * FOOTPRINT_PADDING
  const scale = Math.min(targetX / sizeX, targetZ / sizeZ)
  const centerX = (bbox.min.x + bbox.max.x) / 2
  const centerZ = (bbox.min.z + bbox.max.z) / 2

  const prepared = {
    scale,
    // Posición local para centrar el modelo en X/Z y apoyar su base en y=0.
    localPosition: [-centerX * scale, -bbox.min.y * scale, -centerZ * scale],
    // Medio-espesor real (ya escalado) a lo largo del eje "profundidad" (Z
    // local, el que corresponde a footprint.rows a rotación 0°) — lo usa el
    // mobiliario de pared para pegar su cara trasera contra el muro en vez
    // de quedar centrado en medio de la celda (ver PlacedFurnitureItem).
    halfDepth: ((bbox.max.z - bbox.min.z) * scale) / 2,
  }
  rawObject.userData.__prepared = prepared
  return prepared
}

export default function useFurnitureModel(typeId) {
  const type = getFurnitureTypeById(typeId)
  const cellSize = useStore((s) => s.gridInfo?.cellSize)
  const rawObject = useLoader(OBJLoader, type.modelPath)

  return useMemo(() => {
    const prepared = prepareTemplate(rawObject, cellSize, type.footprint)
    return { template: rawObject, ...prepared }
  }, [rawObject, cellSize, type.footprint])
}
