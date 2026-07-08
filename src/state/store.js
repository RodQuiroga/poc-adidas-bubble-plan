import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getFurnitureTypeById } from '../data/furnitureCatalog'
import {
  cellKey,
  cellsAreFree,
  cellsWithinBounds,
  getOccupiedCells,
} from '../utils/grid'

// Todas las celdas ocupadas actualmente por mobiliario colocado (excluyendo,
// opcionalmente, una instancia dada — usado al validar su propia rotación).
export function computeOccupiedKeys(placedFurniture, excludeId = null) {
  const keys = new Set()
  for (const item of placedFurniture) {
    if (item.id === excludeId) continue
    const type = getFurnitureTypeById(item.typeId)
    if (!type) continue
    for (const cell of getOccupiedCells(item.anchor, type.footprint, item.rotation)) {
      keys.add(cellKey(cell.row, cell.col))
    }
  }
  return keys
}

export const useStore = create(
  persist(
    (set, get) => ({
      // Información de la cuadrícula derivada del modelo de tienda (sección 5.1/8).
      // Se recalcula en cada carga a partir del .obj real, nunca se persiste.
      gridInfo: null,
      setGridInfo: (gridInfo) => set({ gridInfo }),

      // Mobiliario colocado en el plano (sección 6.3) — estado principal de negocio.
      placedFurniture: [],
      selectedId: null,

      placeFurniture: (typeId, anchor) => {
        const { gridInfo, placedFurniture } = get()
        const type = getFurnitureTypeById(typeId)
        if (!gridInfo || !type) return false

        const rotation = 0
        const cells = getOccupiedCells(anchor, type.footprint, rotation)
        if (!cellsWithinBounds(gridInfo, cells)) return false

        const occupiedKeys = computeOccupiedKeys(placedFurniture)
        if (!cellsAreFree(gridInfo, cells, occupiedKeys)) return false

        const instance = {
          id: crypto.randomUUID(),
          typeId,
          anchor,
          rotation,
          categoryId: null,
          capacity: { ...type.capacity },
        }
        set({ placedFurniture: [...placedFurniture, instance], selectedId: instance.id })
        return true
      },

      selectInstance: (id) => set({ selectedId: id }),
      clearSelection: () => set({ selectedId: null }),

      setCategory: (id, categoryId) => {
        set({
          placedFurniture: get().placedFurniture.map((item) =>
            item.id === id ? { ...item, categoryId } : item
          ),
        })
      },

      rotateInstance: (id) => {
        const { gridInfo, placedFurniture } = get()
        const item = placedFurniture.find((f) => f.id === id)
        const type = item && getFurnitureTypeById(item.typeId)
        if (!gridInfo || !item || !type) return false

        const nextRotation = (item.rotation + 90) % 360
        const cells = getOccupiedCells(item.anchor, type.footprint, nextRotation)
        if (!cellsWithinBounds(gridInfo, cells)) return false

        const occupiedKeys = computeOccupiedKeys(placedFurniture, id)
        if (!cellsAreFree(gridInfo, cells, occupiedKeys)) return false

        set({
          placedFurniture: placedFurniture.map((f) =>
            f.id === id ? { ...f, rotation: nextRotation } : f
          ),
        })
        return true
      },

      // Reubica una instancia ya colocada a otra celda, conservando su tipo,
      // rotación, categoría y capacidad. Es un atajo sobre "eliminar y volver
      // a colocar": valida límites y celdas libres igual que placeFurniture,
      // excluyendo las propias celdas actuales de la instancia (sección 8).
      moveInstance: (id, anchor) => {
        const { gridInfo, placedFurniture } = get()
        const item = placedFurniture.find((f) => f.id === id)
        const type = item && getFurnitureTypeById(item.typeId)
        if (!gridInfo || !item || !type) return false

        const cells = getOccupiedCells(anchor, type.footprint, item.rotation)
        if (!cellsWithinBounds(gridInfo, cells)) return false

        const occupiedKeys = computeOccupiedKeys(placedFurniture, id)
        if (!cellsAreFree(gridInfo, cells, occupiedKeys)) return false

        set({
          placedFurniture: placedFurniture.map((f) => (f.id === id ? { ...f, anchor } : f)),
        })
        return true
      },

      removeInstance: (id) => {
        const { placedFurniture, selectedId } = get()
        set({
          placedFurniture: placedFurniture.filter((item) => item.id !== id),
          selectedId: selectedId === id ? null : selectedId,
        })
      },
    }),
    {
      name: 'bubble-plan-3d-poc',
      partialize: (state) => ({ placedFurniture: state.placedFurniture }),
    }
  )
)

export function selectOccupiedKeys(state) {
  return computeOccupiedKeys(state.placedFurniture)
}
