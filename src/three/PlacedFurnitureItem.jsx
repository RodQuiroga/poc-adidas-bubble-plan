import * as THREE from 'three'
import { Clone } from '@react-three/drei'
import { useStore } from '../state/store'
import { getFurnitureTypeById } from '../data/furnitureCatalog'
import { getCategoryById, NEUTRAL_COLOR } from '../data/categories'
import { occupiedAreaCenterWorld, floorLayerY, FLOOR_LAYERS } from '../utils/grid'
import useFurnitureModel from './useFurnitureModel'

const noRaycast = () => null

export default function PlacedFurnitureItem({ instance }) {
  const gridInfo = useStore((s) => s.gridInfo)
  const selectedId = useStore((s) => s.selectedId)
  const selectInstance = useStore((s) => s.selectInstance)
  const type = getFurnitureTypeById(instance.typeId)
  const { template, scale, localPosition } = useFurnitureModel(instance.typeId)

  const area = occupiedAreaCenterWorld(gridInfo, instance.anchor, type.footprint, instance.rotation)
  const category = instance.categoryId ? getCategoryById(instance.categoryId) : null
  const markerColor = category ? category.color : NEUTRAL_COLOR
  const isSelected = instance.id === selectedId
  const markerWidth = area.spanCols * gridInfo.cellSize
  const markerDepth = area.spanRows * gridInfo.cellSize
  const markerY = floorLayerY(gridInfo, FLOOR_LAYERS.CATEGORY_MARKER)
  const highlightY = floorLayerY(gridInfo, FLOOR_LAYERS.SELECTION_HIGHLIGHT)

  function handleSelect(event) {
    event.stopPropagation()
    selectInstance(instance.id)
  }

  return (
    <group onClick={handleSelect}>
      {isSelected && (
        <mesh position={[area.x, highlightY, area.z]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <planeGeometry args={[markerWidth * 1.08, markerDepth * 1.08]} />
          <meshBasicMaterial color="#ffdd00" />
        </mesh>
      )}

      <mesh position={[area.x, markerY, area.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[markerWidth * 0.94, markerDepth * 0.94]} />
        <meshBasicMaterial color={markerColor} />
      </mesh>

      <group position={[area.x, area.y, area.z]} rotation={[0, THREE.MathUtils.degToRad(instance.rotation), 0]}>
        <Clone object={template} scale={scale} position={localPosition} />
      </group>
    </group>
  )
}
