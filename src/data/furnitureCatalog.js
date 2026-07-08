import exhibidorCalzadoImg from '../../iamges/ExibidorCalsado.png'
import maniquiRackColganteImg from '../../iamges/ManiquieRackColgante.png'
import islaDobleRackImg from '../../iamges/IslaDobleRack.png'

// Los .obj se sirven como estáticos (ver vite.config.js, publicDir: 'models').
// Se prefijan con BASE_URL (en vez de una ruta absoluta "/algo.obj") para que
// también funcionen desplegados bajo una subruta, como GitHub Pages
// (https://usuario.github.io/poc-adidas-bubble-plan/).
const modelUrl = (fileName) => `${import.meta.env.BASE_URL}${fileName}`

// Catálogo fijo de tipos de mobiliario (ver spec sección 5.2 y 6.2).
// El footprint (en celdas) se definió a partir de las proporciones reales
// medidas en cada archivo .obj (relación ancho/profundidad de su bounding box)
// con rotación 0°: { cols } = extensión en X, { rows } = extensión en Z.
export const FURNITURE_TYPES = [
  {
    id: 'exhibidor-calzado',
    name: 'Exhibidor de calzado',
    description: 'Vitrina elevada + base de exhibición + bloque de concreto',
    modelPath: modelUrl('RopaZapatos.obj'),
    image: exhibidorCalzadoImg,
    footprint: { cols: 2, rows: 1 },
    capacity: { sku: 10, piezas: 20 },
  },
  {
    id: 'mannequin-key-look',
    name: 'Mannequin con rack colgante',
    description: 'Mannequin de cuerpo completo + barra colgante (Key Look)',
    modelPath: modelUrl('Ropa.obj'),
    image: maniquiRackColganteImg,
    footprint: { cols: 1, rows: 1 },
    capacity: { sku: 6, piezas: 8 },
  },
  {
    id: 'isla-doble-racks',
    name: 'Isla doble de racks',
    description: 'Dos racks colgantes enfrentados + exhibidor central',
    modelPath: modelUrl('Zapatos.obj'),
    image: islaDobleRackImg,
    footprint: { cols: 2, rows: 1 },
    capacity: { sku: 22, piezas: 88 },
  },
]

export function getFurnitureTypeById(id) {
  return FURNITURE_TYPES.find((f) => f.id === id) || null
}

export const STORE_SHELL_MODEL_PATH = modelUrl('Tienda.obj')
