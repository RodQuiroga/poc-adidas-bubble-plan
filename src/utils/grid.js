// Utilidades puras de cuadrícula: conversión mundo<->celda, rotación de
// footprint y cálculo de las celdas ocupadas por una instancia de mobiliario.
// gridInfo: { cols, rows, cellSize, originX, originZ, floorY, blocked: Set<string> }

export function cellKey(row, col) {
  return `${row},${col}`
}

// Capas verticales usadas para dibujar sobre el piso sin z-fighting entre sí
// ni con la malla real del piso del cascarón. El offset se expresa como una
// fracción del tamaño de celda (no un valor absoluto) porque no se puede
// asumir en qué unidades viene modelado el .obj de la tienda.
// El halo de selección es más grande que el marcador de categoría y va DEBAJO
// de él a propósito: así el marcador (más chico) se ve encima con su color
// real, y el halo solo asoma como borde alrededor — si fuera al revés, al ser
// opaco y más grande, taparía por completo el color de categoría.
export const FLOOR_LAYERS = {
  INTERACTIVE: 1,
  BLOCKED: 2,
  GRID_LINES: 3,
  HOVER_PREVIEW: 4,
  INVALID_FLASH: 5,
  SELECTION_HIGHLIGHT: 6,
  CATEGORY_MARKER: 7,
}

export function floorLayerY(gridInfo, layer) {
  return gridInfo.floorY + gridInfo.cellSize * 0.004 * layer
}

// A rotación 0°/180° el footprint conserva su forma; a 90°/270° se intercambian
// las dimensiones (una huella de 1 columna x 2 filas pasa a 2 columnas x 1 fila).
export function getEffectiveSpan(footprint, rotation) {
  const swapped = rotation === 90 || rotation === 270
  return swapped
    ? { spanCols: footprint.rows, spanRows: footprint.cols }
    : { spanCols: footprint.cols, spanRows: footprint.rows }
}

// La celda "anchor" (fila, columna) es la esquina de menor fila/columna del
// área ocupada. Devuelve la lista de celdas {row, col} que ocupa la instancia.
export function getOccupiedCells(anchor, footprint, rotation) {
  const { spanCols, spanRows } = getEffectiveSpan(footprint, rotation)
  const cells = []
  for (let r = anchor.row; r < anchor.row + spanRows; r++) {
    for (let c = anchor.col; c < anchor.col + spanCols; c++) {
      cells.push({ row: r, col: c })
    }
  }
  return cells
}

export function cellsWithinBounds(gridInfo, cells) {
  return cells.every(
    ({ row, col }) => row >= 0 && row < gridInfo.rows && col >= 0 && col < gridInfo.cols
  )
}

export function cellsAreFree(gridInfo, cells, occupiedKeys) {
  return cells.every(({ row, col }) => {
    const key = cellKey(row, col)
    return !gridInfo.blocked.has(key) && !occupiedKeys.has(key)
  })
}

export function cellCenterWorld(gridInfo, row, col) {
  return {
    x: gridInfo.originX + (col + 0.5) * gridInfo.cellSize,
    z: gridInfo.originZ + (row + 0.5) * gridInfo.cellSize,
    y: gridInfo.floorY,
  }
}

// Centro (en mundo) de una lista de celdas ya calculada — factorizado de
// occupiedAreaCenterWorld para poder reusarlo con un subconjunto de celdas
// (por ejemplo, solo la fila que toca el muro, ver PlacedFurnitureItem).
export function areaCenterWorldFromCells(gridInfo, cells) {
  const rows = cells.map((c) => c.row)
  const cols = cells.map((c) => c.col)
  const minRow = Math.min(...rows)
  const maxRow = Math.max(...rows)
  const minCol = Math.min(...cols)
  const maxCol = Math.max(...cols)
  return {
    x: gridInfo.originX + (minCol + (maxCol - minCol + 1) / 2) * gridInfo.cellSize,
    z: gridInfo.originZ + (minRow + (maxRow - minRow + 1) / 2) * gridInfo.cellSize,
    y: gridInfo.floorY,
    spanCols: maxCol - minCol + 1,
    spanRows: maxRow - minRow + 1,
  }
}

// Centro (en mundo) del área total ocupada por una instancia, usado para
// posicionar el modelo y su marca de categoría cuando el footprint es > 1x1.
export function occupiedAreaCenterWorld(gridInfo, anchor, footprint, rotation) {
  return areaCenterWorldFromCells(gridInfo, getOccupiedCells(anchor, footprint, rotation))
}

// Convierte un punto del mundo (intersección de raycast sobre el piso) a la
// celda de cuadrícula más cercana. No garantiza que la celda exista o esté libre.
export function worldPointToCell(gridInfo, x, z) {
  const col = Math.floor((x - gridInfo.originX) / gridInfo.cellSize)
  const row = Math.floor((z - gridInfo.originZ) / gridInfo.cellSize)
  return { row, col }
}

// De las celdas bloqueadas, distingue cuáles forman parte de un muro (tienen
// al menos otra celda bloqueada contigua, ya que los muros son tramos
// continuos) de obstáculos aislados como la columna (sin vecinos bloqueados).
// No se puede distinguir por posición en el perímetro: con una cuadrícula
// chica la columna puede caer igual de "al borde" que un muro real.
export function computeWallCells(blocked) {
  const wallCells = new Set()
  for (const key of blocked) {
    const [row, col] = key.split(',').map(Number)
    const neighbors = [
      cellKey(row - 1, col),
      cellKey(row + 1, col),
      cellKey(row, col - 1),
      cellKey(row, col + 1),
    ]
    if (neighbors.some((n) => blocked.has(n))) wallCells.add(key)
  }
  return wallCells
}

// A qué rotación debe quedar un mueble de pared (footprint {cols, rows} con
// el eje "cols" siendo el ancho y "rows" el lado angosto/trasero a rotación
// 0°) para que su lado trasero quede contra el muro vecino de esa celda.
export const WALL_DIRECTION_ROTATION = { north: 180, south: 0, west: 90, east: 270 }

// Determina si una celda es contigua a una celda de muro y, si lo es, de qué
// lado (para saber tanto la rotación del mueble como dónde dibujar el
// resaltado sobre la pared). Devuelve null si no es contigua a ningún muro.
export function getWallAdjacentDirection(gridInfo, anchor) {
  const { row, col } = anchor
  const checks = [
    ['north', cellKey(row - 1, col)],
    ['south', cellKey(row + 1, col)],
    ['west', cellKey(row, col - 1)],
    ['east', cellKey(row, col + 1)],
  ]
  for (const [direction, key] of checks) {
    if (gridInfo.wallCells.has(key)) return direction
  }
  return null
}

export function getWallAdjacentRotation(gridInfo, anchor) {
  const direction = getWallAdjacentDirection(gridInfo, anchor)
  return direction ? WALL_DIRECTION_ROTATION[direction] : null
}

// getOccupiedCells siempre extiende la huella desde "anchor" hacia índices
// crecientes de fila/columna. Eso alcanza para 'north'/'west' (el muro queda
// del lado de índice menor, así que crecer desde el clic ya se aleja de él),
// pero para 'south'/'east' el muro está del lado de índice MAYOR — si la
// huella tiene más de una celda de profundidad, crecer desde el clic la haría
// entrar al propio muro en vez de alejarse. Esta función reubica el "anchor"
// para que la celda donde el usuario hizo clic sea siempre la que toca el
// muro, y la huella se extienda desde ahí hacia la sala.
export function resolveWallAnchor(clickedCell, direction, footprint, rotation) {
  const { spanCols, spanRows } = getEffectiveSpan(footprint, rotation)
  let { row, col } = clickedCell
  if (direction === 'south') row -= spanRows - 1
  if (direction === 'east') col -= spanCols - 1
  return { row, col }
}

// Subconjunto de las celdas ocupadas que efectivamente tocan el muro (una
// celda de ancho, no toda la profundidad) — el que hay que usar para dibujar
// el resaltado sobre la pared, a diferencia de getOccupiedCells que incluye
// también las celdas más profundas (que no tocan ningún muro y no tienen un
// tramo de pared propio contra el cual dibujarse).
export function getWallFacingCells(anchor, footprint, rotation, direction) {
  const { spanCols, spanRows } = getEffectiveSpan(footprint, rotation)
  const cells = []
  if (direction === 'north') {
    for (let c = anchor.col; c < anchor.col + spanCols; c++) cells.push({ row: anchor.row, col: c })
  } else if (direction === 'south') {
    const row = anchor.row + spanRows - 1
    for (let c = anchor.col; c < anchor.col + spanCols; c++) cells.push({ row, col: c })
  } else if (direction === 'west') {
    for (let r = anchor.row; r < anchor.row + spanRows; r++) cells.push({ row: r, col: anchor.col })
  } else if (direction === 'east') {
    const col = anchor.col + spanCols - 1
    for (let r = anchor.row; r < anchor.row + spanRows; r++) cells.push({ row: r, col })
  }
  return cells
}

// Desplazamiento en mundo (dx, dz) para correr el mueble desde el centro de
// su celda hasta pegar su cara trasera contra el muro contiguo. "distance"
// es cuánto correrlo (normalmente cellSize/2 menos el medio-espesor real del
// modelo, para que la cara trasera quede justo en el borde del muro, no el
// centro del mueble).
const WALL_DIRECTION_VECTOR = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
}

export function getWallOffset(direction, distance) {
  const [dx, dz] = WALL_DIRECTION_VECTOR[direction] ?? [0, 0]
  return { dx: dx * distance, dz: dz * distance }
}

// Rectángulo vertical (en mundo) del tramo de muro contiguo a una celda, para
// dibujar ahí la cuadrícula/resaltado de colocación del mobiliario de pared
// — en vez de en el piso, como pidió el usuario ("debe iluminarse la
// cuadrícula en la pared"). "height" es cuánto del muro, desde el piso hacia
// arriba, cubre el resaltado. `normalRotationY` es la rotación en Y (rad)
// que hace que una malla con normal +Z por defecto quede mirando hacia
// afuera de la pared, hacia la celda libre.
export function wallCellRect(gridInfo, cell, direction, height) {
  const { cellSize, originX, originZ, floorY } = gridInfo
  const x0 = originX + cell.col * cellSize
  const z0 = originZ + cell.row * cellSize
  const y = floorY + height / 2
  switch (direction) {
    case 'north':
      return { x: x0 + cellSize / 2, y, z: z0, width: cellSize, height, normalRotationY: 0 }
    case 'south':
      return { x: x0 + cellSize / 2, y, z: z0 + cellSize, width: cellSize, height, normalRotationY: Math.PI }
    case 'west':
      return { x: x0, y, z: z0 + cellSize / 2, width: cellSize, height, normalRotationY: Math.PI / 2 }
    case 'east':
      return { x: x0 + cellSize, y, z: z0 + cellSize / 2, width: cellSize, height, normalRotationY: -Math.PI / 2 }
    default:
      return null
  }
}

// Todas las celdas libres contiguas a un muro, con su dirección — usado para
// dibujar la franja de cuadrícula sobre cada muro mientras se coloca/mueve
// mobiliario de pared.
export function getAllWallAdjacentCells(gridInfo) {
  const result = []
  for (let row = 0; row < gridInfo.rows; row++) {
    for (let col = 0; col < gridInfo.cols; col++) {
      const key = cellKey(row, col)
      if (gridInfo.blocked.has(key)) continue
      const direction = getWallAdjacentDirection(gridInfo, { row, col })
      if (direction) result.push({ row, col, direction })
    }
  }
  return result
}

// Deriva un número de celdas cuadradas "razonable" a partir del tamaño real
// del piso, sin asumir de antemano cuál eje (X o Z) es el más largo.
//
// Se pidió duplicar la resolución de la cuadrícula (el doble de celdas, cada
// una la mitad de chica) sin cambiar el tamaño visual del mobiliario. Como la
// escala de cada mueble se deriva de footprint × cellSize (ver
// useFurnitureModel), duplicar solo la cantidad de celdas aquí requiere
// duplicar también el footprint (en celdas) de cada tipo en furnitureCatalog
// — así el producto footprint × cellSize, y por lo tanto el tamaño físico
// real, no cambia.
export function computeGridDimensions(floorWidth, floorDepth) {
  const TARGET_LONG_CELLS = 12
  const longAxisLen = Math.max(floorWidth, floorDepth)
  const shortAxisLen = Math.min(floorWidth, floorDepth)

  const cellSize = longAxisLen / TARGET_LONG_CELLS
  const longCells = TARGET_LONG_CELLS
  const shortCells = Math.min(10, Math.max(6, Math.round(shortAxisLen / cellSize)))

  const widthIsLongAxis = floorWidth >= floorDepth
  return {
    cols: widthIsLongAxis ? longCells : shortCells,
    rows: widthIsLongAxis ? shortCells : longCells,
    cellSize,
  }
}
