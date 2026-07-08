import { useState } from 'react'
import { Loader } from '@react-three/drei'
import SceneCanvas from './three/SceneCanvas'
import BrandHeader from './components/BrandHeader'
import CatalogPanel from './components/CatalogPanel'
import PropertiesPanel from './components/PropertiesPanel'
import CategoryLegend from './components/CategoryLegend'
import ShareCategoryTable from './components/ShareCategoryTable'

export default function App() {
  // Qué mueble del catálogo está "armado" para colocarse: es un detalle de
  // interacción de UI, no estado de negocio, por lo que vive fuera del store
  // global (ver spec sección 4).
  const [armedTypeId, setArmedTypeId] = useState(null)

  return (
    <div className="app">
      <BrandHeader />

      <aside className="sidebar sidebar--left">
        <CatalogPanel armedTypeId={armedTypeId} onArm={setArmedTypeId} />
        <PropertiesPanel />
      </aside>

      <main className={`scene-area${armedTypeId ? ' scene-area--placing' : ''}`}>
        <SceneCanvas armedTypeId={armedTypeId} onPlaced={() => setArmedTypeId(null)} />
        <Loader />
      </main>

      <aside className="sidebar sidebar--right">
        <ShareCategoryTable />
      </aside>

      <CategoryLegend />
    </div>
  )
}
