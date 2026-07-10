import { useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useStore, computeOccupiedKeys } from '../state/store'
import { getFurnitureTypeById } from '../data/furnitureCatalog'
import {
  cellsAreFree,
  cellsWithinBounds,
  getOccupiedCells,
  getWallAdjacentDirection,
  getAllWallAdjacentCells,
  getWallFacingCells,
  resolveWallAnchor,
  WALL_DIRECTION_ROTATION,
  wallCellRect,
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

// Igual que CellSquare, pero parada verticalmente contra el muro (no acostada
// sobre el piso) — así el mobiliario de pared "ilumina" la cuadrícula de la
// pared a la que se va a pegar, en vez de una del piso.
function WallCellSquare({ gridInfo, row, col, direction, color, opacity }) {
  const rect = wallCellRect(gridInfo, { row, col }, direction, gridInfo.cellSize)
  if (!rect) return null
  // Suficientemente separado del muro real para que no se le meta adentro
  // (con un offset muy chico, la malla del muro tapaba parte del resaltado).
  const eps = gridInfo.cellSize * 0.1
  const offsetX = eps * Math.sin(rect.normalRotationY)
  const offsetZ = eps * Math.cos(rect.normalRotationY)
  return (
    <mesh
      position={[rect.x + offsetX, rect.y, rect.z + offsetZ]}
      rotation={[0, rect.normalRotationY, 0]}
      raycast={noRaycast}
    >
      <planeGeometry args={[rect.width * 0.92, rect.height * 0.85]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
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
  const wallAdjacentCells = useMemo(
    () => (gridInfo ? getAllWallAdjacentCells(gridInfo) : []),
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

  const activeType = armedType ?? movingType ?? null
  const activeFootprint = activeType?.footprint ?? null
  const isActive = Boolean(armedType || movingInstance)
  const isWallMode = Boolean(activeType?.wallMounted)

  // El mobiliario de pared no tiene una rotación ni un anchor fijos al
  // armarse/moverse: se calculan según el muro contiguo a la celda donde hizo
  // clic el usuario (null si esa celda no toca ningún muro, lo que la vuelve
  // inválida para este tipo de mueble). El anchor se reubica con
  // resolveWallAnchor para que la huella crezca siempre hacia la sala, nunca
  // hacia adentro del muro (ver utils/grid.js).
  function resolvePlacement(clickedCell) {
    if (isWallMode) {
      const direction = getWallAdjacentDirection(gridInfo, clickedCell)
      if (!direction) return null
      const rotation = WALL_DIRECTION_ROTATION[direction]
      const anchor = resolveWallAnchor(clickedCell, direction, activeFootprint, rotation)
      const cells = getOccupiedCells(anchor, activeFootprint, rotation)
      const wallFacingCells = getWallFacingCells(anchor, activeFootprint, rotation, direction)
      return { anchor, rotation, direction, cells, wallFacingCells }
    }
    const rotation = movingInstance ? movingInstance.rotation : 0
    const cells = getOccupiedCells(clickedCell, activeFootprint, rotation)
    return { anchor: clickedCell, rotation, direction: null, cells, wallFacingCells: null }
  }

  const previewCells = (() => {
    if (!isActive || !hoveredCell || !activeFootprint) return null
    const resolved = resolvePlacement(hoveredCell)
    if (!resolved) return { cells: [hoveredCell], wallFacingCells: null, valid: false, direction: null }
    const valid =
      cellsWithinBounds(gridInfo, resolved.cells) && cellsAreFree(gridInfo, resolved.cells, occupiedKeys)
    return { ...resolved, valid }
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
    const clickedCell = worldPointToCell(gridInfo, event.point.x, event.point.z)
    const success = movingInstance
      ? moveInstance(movingInstance.id, clickedCell)
      : placeFurniture(armedType.id, clickedCell)
    if (success) {
      setHoveredCell(null)
      onDone?.()
    } else {
      const resolved = resolvePlacement(clickedCell)
      const cells = resolved?.wallFacingCells ?? resolved?.cells ?? [clickedCell]
      setInvalidFlash({ cells, direction: resolved?.direction ?? null })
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

      {/* Cuadrícula de pared: se ilumina tenue mientras hay un mueble de
          pared armado o en movimiento, marcando dónde se puede pegar. */}
      {isWallMode &&
        wallAdjacentCells.map(({ row, col, direction }) => (
          <WallCellSquare
            key={`wall-grid-${row}-${col}`}
            gridInfo={gridInfo}
            row={row}
            col={col}
            direction={direction}
            color="#ffffff"
            opacity={0.25}
          />
        ))}

      {previewCells &&
        (isWallMode && previewCells.direction
          ? previewCells.wallFacingCells.map((c) => (
              <WallCellSquare
                key={`preview-${c.row}-${c.col}`}
                gridInfo={gridInfo}
                row={c.row}
                col={c.col}
                direction={previewCells.direction}
                color={previewCells.valid ? '#3ddc73' : '#e0473e'}
                opacity={0.75}
              />
            ))
          : previewCells.cells.map((c) => (
              <CellSquare
                key={`preview-${c.row}-${c.col}`}
                gridInfo={gridInfo}
                row={c.row}
                col={c.col}
                color={previewCells.valid ? '#3ddc73' : '#e0473e'}
                opacity={0.55}
                layer={FLOOR_LAYERS.HOVER_PREVIEW}
              />
            )))}

      {invalidFlash &&
        (isWallMode && invalidFlash.direction
          ? invalidFlash.cells.map((c) => (
              <WallCellSquare
                key={`invalid-${c.row}-${c.col}`}
                gridInfo={gridInfo}
                row={c.row}
                col={c.col}
                direction={invalidFlash.direction}
                color="#ff2f2f"
                opacity={0.85}
              />
            ))
          : invalidFlash.cells.map((c) => (
              <CellSquare
                key={`invalid-${c.row}-${c.col}`}
                gridInfo={gridInfo}
                row={c.row}
                col={c.col}
                color="#ff2f2f"
                opacity={0.7}
                layer={FLOOR_LAYERS.INVALID_FLASH}
              />
            )))}
    </group>
  )
}
