import { useEffect, useState } from 'react'
import { Loader } from '@react-three/drei'
import { useStore } from './state/store'
import SceneCanvas from './three/SceneCanvas'
import BrandHeader from './components/BrandHeader'
import CatalogPanel from './components/CatalogPanel'
import PropertiesPanel from './components/PropertiesPanel'
import CategoryLegend from './components/CategoryLegend'
import ShareCategoryTable from './components/ShareCategoryTable'

export default function App() {
  // Qué mueble del catálogo está "armado" para colocarse, y qué instancia ya
  // colocada está "armada" para moverse: son detalles de interacción de UI,
  // no estado de negocio, por lo que viven fuera del store global (ver spec
  // sección 4). Ambos modos son mutuamente excluyentes.
  const [armedTypeId, setArmedTypeId] = useState(null)
  const [movingInstanceId, setMovingInstanceId] = useState(null)
  const selectedId = useStore((s) => s.selectedId)

  // Si se pierde la selección de la instancia que se estaba moviendo (por
  // ejemplo, se seleccionó otro mueble), se cancela el modo de movimiento.
  useEffect(() => {
    if (movingInstanceId && movingInstanceId !== selectedId) {
      setMovingInstanceId(null)
    }
  }, [selectedId, movingInstanceId])

  function handleArm(typeId) {
    setMovingInstanceId(null)
    setArmedTypeId(typeId)
  }

  function handleStartMove(instanceId) {
    setArmedTypeId(null)
    setMovingInstanceId(instanceId)
  }

  function handleInteractionDone() {
    setArmedTypeId(null)
    setMovingInstanceId(null)
  }

  const isInteracting = Boolean(armedTypeId || movingInstanceId)

  return (
    <div className="app">
      <BrandHeader />

      <aside className="sidebar sidebar--left">
        <CatalogPanel armedTypeId={armedTypeId} onArm={handleArm} />
        <PropertiesPanel
          movingInstanceId={movingInstanceId}
          onStartMove={handleStartMove}
          onCancelMove={() => setMovingInstanceId(null)}
        />
      </aside>

      <main className={`scene-area${isInteracting ? ' scene-area--placing' : ''}`}>
        <SceneCanvas
          armedTypeId={armedTypeId}
          movingInstanceId={movingInstanceId}
          onDone={handleInteractionDone}
        />
        <Loader />
      </main>

      <aside className="sidebar sidebar--right">
        <ShareCategoryTable />
      </aside>

      <CategoryLegend />
    </div>
  )
}
