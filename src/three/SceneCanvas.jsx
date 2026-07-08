import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useStore } from '../state/store'
import StoreShell from './StoreShell'
import GridFloor from './GridFloor'
import PlacedFurnitureLayer from './PlacedFurnitureLayer'

// Posiciona la cámara en un ángulo elevado tipo planta/isométrico apenas se
// conoce el tamaño real del piso (una sola vez), y deja el control orbital
// libre para el usuario a partir de ahí.
function CameraRig({ controlsRef }) {
  const gridInfo = useStore((s) => s.gridInfo)
  const { camera } = useThree()
  const didInit = useRef(false)

  useEffect(() => {
    if (!gridInfo || didInit.current) return
    didInit.current = true

    const width = gridInfo.cols * gridInfo.cellSize
    const depth = gridInfo.rows * gridInfo.cellSize
    const centerX = gridInfo.originX + width / 2
    const centerZ = gridInfo.originZ + depth / 2
    const maxDim = Math.max(width, depth)

    camera.position.set(centerX + maxDim * 0.85, maxDim * 1.15, centerZ + maxDim * 0.85)
    camera.near = maxDim / 200
    camera.far = maxDim * 50
    camera.updateProjectionMatrix()
    camera.lookAt(centerX, gridInfo.floorY, centerZ)

    if (controlsRef.current) {
      controlsRef.current.target.set(centerX, gridInfo.floorY, centerZ)
      controlsRef.current.update()
    }
  }, [gridInfo, camera, controlsRef])

  return null
}

export default function SceneCanvas({ armedTypeId, movingInstanceId, onDone }) {
  const controlsRef = useRef(null)

  return (
    <Canvas camera={{ position: [4, 4, 4], fov: 50, near: 0.01, far: 1000 }} gl={{ alpha: true }}>
      {/* Sin color de fondo propio: el canvas queda transparente y se ve el
          degradado radial oscuro definido en CSS sobre .scene-area. */}
      <ambientLight intensity={0.8} />
      <directionalLight position={[6, 10, 6]} intensity={1} />
      <directionalLight position={[-6, 6, -6]} intensity={0.4} />
      <hemisphereLight args={['#ffffff', '#666666', 0.5]} />

      {/* Suspense propio para el cascarón: mientras carga, sólo la escena
          arranca vacía. El mobiliario colocado se gestiona con un Suspense
          por instancia dentro de PlacedFurnitureLayer, para que cargar un
          tipo de mueble nuevo no oculte el resto de la escena ya cargada. */}
      <Suspense fallback={null}>
        <StoreShell />
      </Suspense>
      <GridFloor armedTypeId={armedTypeId} movingInstanceId={movingInstanceId} onDone={onDone} />
      <PlacedFurnitureLayer />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minPolarAngle={0.15}
        maxPolarAngle={Math.PI / 2 - 0.02}
      />
      <CameraRig controlsRef={controlsRef} />
    </Canvas>
  )
}
