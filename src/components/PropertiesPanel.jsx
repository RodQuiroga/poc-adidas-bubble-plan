import { useState } from 'react'
import { useStore } from '../state/store'
import { getFurnitureTypeById } from '../data/furnitureCatalog'
import { CATEGORIES } from '../data/categories'

export default function PropertiesPanel({ movingInstanceId, onStartMove, onCancelMove }) {
  const selectedId = useStore((s) => s.selectedId)
  const placedFurniture = useStore((s) => s.placedFurniture)
  const setCategory = useStore((s) => s.setCategory)
  const rotateInstance = useStore((s) => s.rotateInstance)
  const removeInstance = useStore((s) => s.removeInstance)
  const [rotateBlocked, setRotateBlocked] = useState(false)

  const instance = placedFurniture.find((f) => f.id === selectedId) || null

  if (!instance) {
    return (
      <section className="panel-block">
        <h2 className="panel-title">Propiedades</h2>
        <p className="muted">Selecciona un mueble en el plano para ver sus propiedades.</p>
      </section>
    )
  }

  const type = getFurnitureTypeById(instance.typeId)
  const isMovingThis = movingInstanceId === instance.id

  function handleRotate() {
    const ok = rotateInstance(instance.id)
    if (!ok) {
      setRotateBlocked(true)
      setTimeout(() => setRotateBlocked(false), 1500)
    }
  }

  function handleToggleMove() {
    if (isMovingThis) {
      onCancelMove?.()
    } else {
      onStartMove?.(instance.id)
    }
  }

  return (
    <section className="panel-block">
      <h2 className="panel-title">Propiedades</h2>
      <div className="properties">
        <div className="properties__row">
          <span className="properties__label">Tipo</span>
          <span>{type.name}</span>
        </div>
        <div className="properties__row">
          <span className="properties__label">Capacidad</span>
          <span>SKU {instance.capacity.sku} · Piezas {instance.capacity.piezas}</span>
        </div>
        <div className="properties__row">
          <span className="properties__label">Rotación</span>
          <span>{instance.rotation}°{type.wallMounted ? ' (automática, contra el muro)' : ''}</span>
        </div>

        <label className="properties__row properties__row--field">
          <span className="properties__label">Categoría</span>
          <select
            value={instance.categoryId || ''}
            onChange={(e) => setCategory(instance.id, e.target.value || null)}
          >
            <option value="">Sin categoría</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>

        <div className="properties__actions">
          {!type.wallMounted && (
            <button type="button" className="btn" onClick={handleRotate}>
              Rotar 90°
            </button>
          )}
          <button
            type="button"
            className={`btn${isMovingThis ? ' btn--active' : ''}`}
            onClick={handleToggleMove}
          >
            {isMovingThis ? 'Cancelar' : 'Mover'}
          </button>
          <button type="button" className="btn btn--danger" onClick={() => removeInstance(instance.id)}>
            Eliminar
          </button>
        </div>
        {rotateBlocked && (
          <p className="properties__warning">
            No se puede rotar: no hay espacio libre para la nueva orientación.
          </p>
        )}
        {isMovingThis && (
          <div className="placement-hint">
            <p>Modo de movimiento activo: haz clic en una celda libre del piso para reubicar este mueble.</p>
          </div>
        )}
      </div>
    </section>
  )
}
