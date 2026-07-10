import * as THREE from 'three'
import { Clone } from '@react-three/drei'
import { useStore } from '../state/store'
import { getFurnitureTypeById } from '../data/furnitureCatalog'
import { getCategoryById, NEUTRAL_COLOR } from '../data/categories'
import {
  occupiedAreaCenterWorld,
  areaCenterWorldFromCells,
  getWallFacingCells,
  floorLayerY,
  FLOOR_LAYERS,
  getWallOffset,
} from '../utils/grid'
import useFurnitureModel from './useFurnitureModel'

const noRaycast = () => null

export default function PlacedFurnitureItem({ instance }) {
  const gridInfo = useStore((s) => s.gridInfo)
  const selectedId = useStore((s) => s.selectedId)
  const selectInstance = useStore((s) => s.selectInstance)
  const type = getFurnitureTypeById(instance.typeId)
  const { template, scale, localPosition, halfDepth } = useFurnitureModel(instance.typeId)

  const area = occupiedAreaCenterWorld(gridInfo, instance.anchor, type.footprint, instance.rotation)
  const category = instance.categoryId ? getCategoryById(instance.categoryId) : null
  const markerColor = category ? category.color : NEUTRAL_COLOR
  const isSelected = instance.id === selectedId

  // El marcador de categoría normalmente representa toda la huella ocupada.
  // Pero en mobiliario de pared, esa huella incluye una fila/columna extra
  // "de relleno" que no toca el muro (solo existe para que la escala en
  // celdas dé un número entero — ver furnitureCatalog.js) y donde el mueble,
  // al ser delgado, no llega a ocupar nada visualmente. Mostrar el marcador
  // ahí daba la sensación de una base más grande de lo necesario. Por eso el
  // marcador de un mueble de pared usa solo la fila que toca el muro
  // (getWallFacingCells), no toda la huella.
  const markerArea =
    type.wallMounted && instance.wallDirection
      ? areaCenterWorldFromCells(
          gridInfo,
          getWallFacingCells(instance.anchor, type.footprint, instance.rotation, instance.wallDirection)
        )
      : area
  const markerWidth = markerArea.spanCols * gridInfo.cellSize
  const markerDepth = markerArea.spanRows * gridInfo.cellSize
  const markerY = floorLayerY(gridInfo, FLOOR_LAYERS.CATEGORY_MARKER)
  const highlightY = floorLayerY(gridInfo, FLOOR_LAYERS.SELECTION_HIGHLIGHT)

  // El modelo 3D, si es mobiliario de pared, se corre desde el centro de su
  // huella hasta pegar su cara trasera contra el muro contiguo — si no,
  // quedaba flotando a mitad de celda con espacio libre de sobra de los dos
  // lados. La dirección se toma de la instancia (no se recalcula desde
  // anchor: para muros "sur"/"este" el anchor queda del lado de la sala, no
  // del lado del muro — ver resolveWallAnchor en utils/grid.js y store.js).
  let modelX = area.x
  let modelZ = area.z
  if (type.wallMounted && instance.wallDirection) {
    const margin = gridInfo.cellSize * 0.02
    // La profundidad ocupada contra el muro es footprint.rows celdas (el eje
    // angosto/trasero a rotación 0°), sin importar a qué rotación final haya
    // quedado el mueble.
    const depthWorldSize = type.footprint.rows * gridInfo.cellSize
    const distance = Math.max(depthWorldSize / 2 - halfDepth - margin, 0)
    const { dx, dz } = getWallOffset(instance.wallDirection, distance)
    modelX += dx
    modelZ += dz
  }

  function handleSelect(event) {
    event.stopPropagation()
    selectInstance(instance.id)
  }

  return (
    <group onClick={handleSelect}>
      {isSelected && (
        <mesh
          position={[markerArea.x, highlightY, markerArea.z]}
          rotation={[-Math.PI / 2, 0, 0]}
          raycast={noRaycast}
        >
          <planeGeometry args={[markerWidth * 1.08, markerDepth * 1.08]} />
          <meshBasicMaterial color="#ffdd00" />
        </mesh>
      )}

      <mesh position={[markerArea.x, markerY, markerArea.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[markerWidth * 0.94, markerDepth * 0.94]} />
        <meshBasicMaterial color={markerColor} />
      </mesh>

      <group position={[modelX, area.y, modelZ]} rotation={[0, THREE.MathUtils.degToRad(instance.rotation), 0]}>
        <Clone object={template} scale={scale} position={localPosition} />
      </group>
    </group>
  )
}
