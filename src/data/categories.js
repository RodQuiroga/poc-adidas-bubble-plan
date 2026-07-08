// Catálogo fijo de categorías de producto (mock data para la POC).
// El orden define el orden de la paleta categórica: no se debe reordenar
// ni generar colores nuevos al agregar categorías (ver spec sección 6.1).
export const CATEGORIES = [
  { id: 'training-woman', name: 'Training Woman', gender: 'Women', color: '#2a78d6' },
  { id: 'training-men', name: 'Training Men', gender: 'Men', color: '#1baf7a' },
  { id: 'running-woman', name: 'Running Woman', gender: 'Women', color: '#eda100' },
  { id: 'running-men', name: 'Running Men', gender: 'Men', color: '#008300' },
  { id: 'sportswear-woman', name: 'Sportswear Woman', gender: 'Women', color: '#4a3aa7' },
  { id: 'sportswear-men', name: 'Sportswear Men', gender: 'Men', color: '#e34948' },
  { id: 'motorsport', name: 'Motorsport', gender: 'Dual Gender', color: '#eb6834' },
  { id: 'football', name: 'Football', gender: 'Dual Gender', color: '#e87ba4' },
  { id: 'kids', name: 'Kids', gender: 'Kids', color: '#9c5a1f' },
  { id: 'ftw', name: 'FTW', gender: 'Dual Gender', color: '#0f9b9b' },
]

export const NEUTRAL_COLOR = '#9aa0a6'

export function getCategoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || null
}

// La tabla Share Category agrupa por categoría "base" (ej. "Training"), con
// una fila por género dentro de ese bloque — ver spec sección 7.6, donde el
// encabezado de ejemplo es "TRAINING" y no "Training Woman"/"Training Men".
export function getBaseGroupName(category) {
  return category.name.replace(/ (Woman|Men)$/, '')
}
