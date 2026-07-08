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

// Centro (en mundo) del área total ocupada por una instancia, usado para
// posicionar el modelo y su marca de categoría cuando el footprint es > 1x1.
export function occupiedAreaCenterWorld(gridInfo, anchor, footprint, rotation) {
  const cells = getOccupiedCells(anchor, footprint, rotation)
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

// Convierte un punto del mundo (intersección de raycast sobre el piso) a la
// celda de cuadrícula más cercana. No garantiza que la celda exista o esté libre.
export function worldPointToCell(gridInfo, x, z) {
  const col = Math.floor((x - gridInfo.originX) / gridInfo.cellSize)
  const row = Math.floor((z - gridInfo.originZ) / gridInfo.cellSize)
  return { row, col }
}

// Deriva un número de celdas cuadradas "razonable" a partir del tamaño real
// del piso, sin asumir de antemano cuál eje (X o Z) es el más largo. Se pidió
// que la cuadrícula (y por lo tanto el mobiliario, que se escala en función
// del tamaño de celda) se vea el doble de grande — la mitad de celdas por eje
// duplica el tamaño lineal de cada celda manteniendo la misma área de piso.
export function computeGridDimensions(floorWidth, floorDepth) {
  const TARGET_LONG_CELLS = 6
  const longAxisLen = Math.max(floorWidth, floorDepth)
  const shortAxisLen = Math.min(floorWidth, floorDepth)

  const cellSize = longAxisLen / TARGET_LONG_CELLS
  const longCells = TARGET_LONG_CELLS
  const shortCells = Math.min(5, Math.max(3, Math.round(shortAxisLen / cellSize)))

  const widthIsLongAxis = floorWidth >= floorDepth
  return {
    cols: widthIsLongAxis ? longCells : shortCells,
    rows: widthIsLongAxis ? shortCells : longCells,
    cellSize,
  }
}
