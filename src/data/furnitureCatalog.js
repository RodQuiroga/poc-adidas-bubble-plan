import exhibidorCalzadoImg from '../../iamges/ExibidorCalsado.png'
import maniquiRackColganteImg from '../../iamges/ManiquieRackColgante.png'
import islaDobleRackImg from '../../iamges/IslaDobleRack.png'
import rackParedImg from '../../iamges/RackPared.png'

// Los .obj se sirven como estáticos (ver vite.config.js, publicDir: 'models').
// Se prefijan con BASE_URL (en vez de una ruta absoluta "/algo.obj") para que
// también funcionen desplegados bajo una subruta, como GitHub Pages
// (https://usuario.github.io/poc-adidas-bubble-plan/).
const modelUrl = (fileName) => `${import.meta.env.BASE_URL}${fileName}`

// Catálogo fijo de tipos de mobiliario (ver spec sección 5.2 y 6.2).
// El footprint (en celdas) se definió a partir de las proporciones reales
// medidas en cada archivo .obj (relación ancho/profundidad de su bounding box)
// con rotación 0°: { cols } = extensión en X, { rows } = extensión en Z.
//
// Los valores están duplicados respecto a la proporción real 2:1 / 1:1
// medida en cada modelo — se pidió duplicar la resolución de la cuadrícula
// (celdas la mitad de chicas) sin cambiar el tamaño visual de los muebles;
// como la escala sale de footprint × cellSize, duplicar el footprint junto
// con la cantidad de celdas mantiene el mismo tamaño físico (ver
// computeGridDimensions en utils/grid.js).
export const FURNITURE_TYPES = [
  {
    id: 'exhibidor-calzado',
    name: 'Exhibidor de calzado',
    description: 'Vitrina elevada + base de exhibición + bloque de concreto',
    modelPath: modelUrl('RopaZapatos.obj'),
    image: exhibidorCalzadoImg,
    footprint: { cols: 4, rows: 2 },
    capacity: { sku: 10, piezas: 20 },
  },
  {
    id: 'mannequin-key-look',
    name: 'Mannequin con rack colgante',
    description: 'Mannequin de cuerpo completo + barra colgante (Key Look)',
    modelPath: modelUrl('Ropa.obj'),
    image: maniquiRackColganteImg,
    footprint: { cols: 2, rows: 2 },
    capacity: { sku: 6, piezas: 8 },
  },
  {
    id: 'isla-doble-racks',
    name: 'Isla doble de racks',
    description: 'Dos racks colgantes enfrentados + exhibidor central',
    modelPath: modelUrl('Zapatos.obj'),
    image: islaDobleRackImg,
    footprint: { cols: 4, rows: 2 },
    capacity: { sku: 22, piezas: 88 },
  },
  {
    id: 'rack-pared',
    name: 'Rack de pared',
    description: 'Rack de pared con dos barras colgantes + repisa superior para gorras',
    modelPath: modelUrl('RackPared.obj'),
    image: rackParedImg,
    footprint: { cols: 4, rows: 2 },
    capacity: { sku: 8, piezas: 16 },
    // Este mueble va contra un muro, no en cualquier celda libre del piso: su
    // rotación se calcula automáticamente según el muro contiguo a la celda
    // elegida (ver getWallAdjacentRotation en utils/grid.js), no la elige el
    // usuario con el botón Rotar.
    wallMounted: true,
  },
]

export function getFurnitureTypeById(id) {
  return FURNITURE_TYPES.find((f) => f.id === id) || null
}

export const STORE_SHELL_MODEL_PATH = modelUrl('Tienda.obj')
