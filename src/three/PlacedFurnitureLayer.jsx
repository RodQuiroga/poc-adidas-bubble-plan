import { Suspense } from 'react'
import { useStore } from '../state/store'
import PlacedFurnitureItem from './PlacedFurnitureItem'

export default function PlacedFurnitureLayer() {
  const placedFurniture = useStore((s) => s.placedFurniture)
  const gridInfo = useStore((s) => s.gridInfo)

  if (!gridInfo) return null

  return (
    <>
      {placedFurniture.map((instance) => (
        // Cada instancia tiene su propio Suspense: si un tipo de mueble nuevo
        // (pesado, hasta ~80MB) todavía se está cargando, solo esa instancia
        // queda en blanco mientras carga — el cascarón, la cuadrícula y el
        // resto del mobiliario ya colocado siguen visibles sin interrupción.
        <Suspense key={instance.id} fallback={null}>
          <PlacedFurnitureItem instance={instance} />
        </Suspense>
      ))}
    </>
  )
}
