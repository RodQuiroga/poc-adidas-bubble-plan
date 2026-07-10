import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { useStore } from '../state/store'
import { STORE_SHELL_MODEL_PATH } from '../data/furnitureCatalog'
import { cellKey, computeGridDimensions, computeWallCells } from '../utils/grid'

const SHELL_COLOR = '#aeb4bd'
// Fracción de la altura total del cascarón usada como tolerancia para decidir
// si un impacto de raycast corresponde al piso (bajo) o a un muro/columna (alto).
const FLOOR_HEIGHT_TOLERANCE_RATIO = 0.12
// Corre toda la cuadrícula "hacia adelante" (alejándola del muro del fondo,
// hacia el lado abierto/entrada de la tienda) — pedido para que no arranque
// pegada al fondo. Se expresa en fracción de celda, no en unidades absolutas.
const GRID_FORWARD_OFFSET_RATIO = 0.1

// Determina, para cada celda de la cuadrícula, si está libre (piso) o bloqueada
// por un muro/columna, lanzando rayos verticales contra la geometría real del
// modelo — así no se depende de asumir posiciones fijas de muros.
//
// Importante: la altura real de la superficie del piso NO se puede asumir como
// el mínimo Y de la bounding box (el piso puede tener espesor, y ese mínimo
// termina siendo la cara inferior de la losa, no la superficie caminable). Por
// eso primero se mide la altura real del piso lanzando un rayo al centro de
// cada celda y tomando la mediana de los impactos — robusto aunque algunas
// celdas caigan sobre un muro o la columna.
function computeBlockedCells(object3d, gridDims, bbox) {
  const { cols, rows, cellSize } = gridDims
  const originX = bbox.min.x + ((bbox.max.x - bbox.min.x) - cols * cellSize) / 2
  const originZ =
    bbox.min.z + ((bbox.max.z - bbox.min.z) - rows * cellSize) / 2 + cellSize * GRID_FORWARD_OFFSET_RATIO
  const totalHeight = Math.max(bbox.max.y - bbox.min.y, 1e-6)
  const rayOriginY = bbox.max.y + totalHeight + 0.1
  const tolerance = totalHeight * FLOOR_HEIGHT_TOLERANCE_RATIO

  const raycaster = new THREE.Raycaster()
  const down = new THREE.Vector3(0, -1, 0)

  function castCenter(row, col) {
    const x = originX + (col + 0.5) * cellSize
    const z = originZ + (row + 0.5) * cellSize
    raycaster.set(new THREE.Vector3(x, rayOriginY, z), down)
    const hits = raycaster.intersectObject(object3d, true)
    return hits.length > 0 ? hits[0].point.y : null
  }

  const centerHeights = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const y = castCenter(row, col)
      if (y !== null) centerHeights.push(y)
    }
  }
  centerHeights.sort((a, b) => a - b)
  const floorY = centerHeights.length
    ? centerHeights[Math.floor(centerHeights.length / 2)]
    : bbox.min.y

  const blocked = new Set()
  // Muestrea el centro de cada celda más 4 puntos cercanos a sus bordes, para
  // no dejar pasar muros delgados que no crucen justo por el centro.
  const sampleOffsets = [
    [0.5, 0.5],
    [0.15, 0.5],
    [0.85, 0.5],
    [0.5, 0.15],
    [0.5, 0.85],
  ]

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let isBlocked = false
      for (const [ox, oz] of sampleOffsets) {
        const x = originX + (col + ox) * cellSize
        const z = originZ + (row + oz) * cellSize
        raycaster.set(new THREE.Vector3(x, rayOriginY, z), down)
        const hits = raycaster.intersectObject(object3d, true)
        if (hits.length === 0 || hits[0].point.y > floorY + tolerance) {
          isBlocked = true
          break
        }
      }
      if (isBlocked) blocked.add(cellKey(row, col))
    }
  }
  return { blocked, originX, originZ, floorY }
}

export default function StoreShell() {
  const rawObject = useLoader(OBJLoader, STORE_SHELL_MODEL_PATH)
  const setGridInfo = useStore((s) => s.setGridInfo)

  const preparedObject = useMemo(() => {
    // Lambert: suficiente para el "volumen y sombreado" simple que pide la
    // spec (7.1) y más barato de sombrear que un material PBR — la malla del
    // cascarón por sí sola ya tiene ~89k caras.
    const material = new THREE.MeshLambertMaterial({
      color: SHELL_COLOR,
      side: THREE.DoubleSide,
    })
    rawObject.traverse((child) => {
      if (child.isMesh) {
        child.material = material
      }
    })
    return rawObject
  }, [rawObject])

  const gridInfo = useMemo(() => {
    const bbox = new THREE.Box3().setFromObject(preparedObject)
    const floorWidth = bbox.max.x - bbox.min.x
    const floorDepth = bbox.max.z - bbox.min.z
    const dims = computeGridDimensions(floorWidth, floorDepth)
    const { blocked, originX, originZ, floorY } = computeBlockedCells(preparedObject, dims, bbox)
    return {
      cols: dims.cols,
      rows: dims.rows,
      cellSize: dims.cellSize,
      originX,
      originZ,
      floorY,
      blocked,
      // Subconjunto de "blocked" que son tramos de muro (no la columna aislada)
      // — usado para orientar automáticamente el mobiliario de pared.
      wallCells: computeWallCells(blocked),
    }
  }, [preparedObject])

  useEffect(() => {
    setGridInfo(gridInfo)
  }, [gridInfo, setGridInfo])

  // Escenario fijo y no interactivo: no se puede seleccionar, mover ni eliminar.
  return <primitive object={preparedObject} />
}
