import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useStore, computeOccupiedKeys } from '../state/store'
import { getFurnitureTypeById } from '../data/furnitureCatalog'
import {
  cellsAreFree,
  cellsWithinBounds,
  getOccupiedCells,
  worldPointToCell,
  floorLayerY,
  FLOOR_LAYERS,
} from '../utils/grid'

const noRaycast = () => null

function buildGridLinesGeometry(gridInfo) {
  const { cols, rows, cellSize, originX, originZ } = gridInfo
  const y = floorLayerY(gridInfo, FLOOR_LAYERS.GRID_LINES)
  const width = cols * cellSize
  const depth = rows * cellSize
  const points = []
  for (let c = 0; c <= cols; c++) {
    const x = originX + c * cellSize
    points.push(x, y, originZ, x, y, originZ + depth)
  }
  for (let r = 0; r <= rows; r++) {
    const z = originZ + r * cellSize
    points.push(originX, y, z, originX + width, y, z)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  return geometry
}

function CellSquare({ gridInfo, row, col, color, opacity, layer }) {
  const { cellSize, originX, originZ } = gridInfo
  const x = originX + (col + 0.5) * cellSize
  const z = originZ + (row + 0.5) * cellSize
  const y = floorLayerY(gridInfo, layer)
  return (
    <mesh position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} raycast={noRaycast}>
      <planeGeometry args={[cellSize * 0.92, cellSize * 0.92]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  )
}

export default function GridFloor({ armedTypeId, movingInstanceId, onDone }) {
  const gridInfo = useStore((s) => s.gridInfo)
  const placeFurniture = useStore((s) => s.placeFurniture)
  const moveInstance = useStore((s) => s.moveInstance)
  const placedFurniture = useStore((s) => s.placedFurniture)
  const occupiedKeys = useStore((s) => computeOccupiedKeys(s.placedFurniture, movingInstanceId))
  const [hoveredCell, setHoveredCell] = useState(null)
  const [invalidFlash, setInvalidFlash] = useState(null)
  const flashTimeoutRef = useRef(null)

  const linesGeometry = useMemo(
    () => (gridInfo ? buildGridLinesGeometry(gridInfo) : null),
    [gridInfo]
  )

  if (!gridInfo) return null

  // Dos modos mutuamente excluyentes: colocar una instancia nueva desde el
  // catálogo, o reubicar una ya colocada (ver spec sección 8, con la
  // extensión de "mover" agregada sobre ese mismo mecanismo de snap-to-grid).
  const movingInstance = movingInstanceId
    ? placedFurniture.find((f) => f.id === movingInstanceId)
    : null
  const movingType = movingInstance ? getFurnitureTypeById(movingInstance.typeId) : null
  const armedType = !movingInstance && armedTypeId ? getFurnitureTypeById(armedTypeId) : null

  const activeFootprint = armedType?.footprint ?? movingType?.footprint ?? null
  const activeRotation = movingInstance ? movingInstance.rotation : 0
  const isActive = Boolean(armedType || movingInstance)

  const previewCells = (() => {
    if (!isActive || !hoveredCell || !activeFootprint) return null
    const cells = getOccupiedCells(hoveredCell, activeFootprint, activeRotation)
    const valid =
      cellsWithinBounds(gridInfo, cells) && cellsAreFree(gridInfo, cells, occupiedKeys)
    return { cells, valid }
  })()

  function handlePointerMove(event) {
    if (!isActive) {
      if (hoveredCell) setHoveredCell(null)
      return
    }
    event.stopPropagation()
    const cell = worldPointToCell(gridInfo, event.point.x, event.point.z)
    setHoveredCell((prev) => (prev && prev.row === cell.row && prev.col === cell.col ? prev : cell))
  }

  function handlePointerOut() {
    setHoveredCell(null)
  }

  function handleClick(event) {
    if (!isActive) return
    event.stopPropagation()
    const anchor = worldPointToCell(gridInfo, event.point.x, event.point.z)
    const success = movingInstance
      ? moveInstance(movingInstance.id, anchor)
      : placeFurniture(armedType.id, anchor)
    if (success) {
      setHoveredCell(null)
      onDone?.()
    } else {
      const cells = getOccupiedCells(anchor, activeFootprint, activeRotation)
      setInvalidFlash(cells)
      if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current)
      flashTimeoutRef.current = setTimeout(() => setInvalidFlash(null), 550)
    }
  }

  const { cols, rows, cellSize, originX, originZ } = gridInfo
  const interactiveY = floorLayerY(gridInfo, FLOOR_LAYERS.INTERACTIVE)

  return (
    <group>
      {/* Plano invisible: única superficie interactiva para hover/click */}
      <mesh
        position={[originX + (cols * cellSize) / 2, interactiveY, originZ + (rows * cellSize) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <planeGeometry args={[cols * cellSize, rows * cellSize]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {linesGeometry && (
        <lineSegments geometry={linesGeometry} raycast={noRaycast}>
          <lineBasicMaterial color="#3d4147" transparent opacity={isActive ? 0.95 : 0.7} />
        </lineSegments>
      )}

      {Array.from(gridInfo.blocked).map((key) => {
        const [row, col] = key.split(',').map(Number)
        return (
          <CellSquare
            key={`blocked-${key}`}
            gridInfo={gridInfo}
            row={row}
            col={col}
            color="#5a2a2a"
            opacity={0.35}
            layer={FLOOR_LAYERS.BLOCKED}
          />
        )
      })}

      {previewCells &&
        previewCells.cells.map((c) => (
          <CellSquare
            key={`preview-${c.row}-${c.col}`}
            gridInfo={gridInfo}
            row={c.row}
            col={c.col}
            color={previewCells.valid ? '#3ddc73' : '#e0473e'}
            opacity={0.55}
            layer={FLOOR_LAYERS.HOVER_PREVIEW}
          />
        ))}

      {invalidFlash &&
        invalidFlash.map((c) => (
          <CellSquare
            key={`invalid-${c.row}-${c.col}`}
            gridInfo={gridInfo}
            row={c.row}
            col={c.col}
            color="#ff2f2f"
            opacity={0.7}
            layer={FLOOR_LAYERS.INVALID_FLASH}
          />
        ))}
    </group>
  )
}
