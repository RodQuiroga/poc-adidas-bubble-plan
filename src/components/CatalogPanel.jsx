import { FURNITURE_TYPES } from '../data/furnitureCatalog'

export default function CatalogPanel({ armedTypeId, onArm }) {
  return (
    <section className="panel-block">
      <h2 className="panel-title">Catálogo de mobiliario</h2>
      <div className="catalog-list">
        {FURNITURE_TYPES.map((type) => {
          const active = armedTypeId === type.id
          return (
            <button
              key={type.id}
              type="button"
              className={`catalog-card${active ? ' catalog-card--active' : ''}`}
              onClick={() => onArm(active ? null : type.id)}
            >
              <img className="catalog-card__image" src={type.image} alt={type.name} />
              <span className="catalog-card__body">
                <span className="catalog-card__name">{type.name}</span>
                <span className="catalog-card__desc">{type.description}</span>
                <span className="catalog-card__meta">
                  SKU {type.capacity.sku} · Piezas {type.capacity.piezas}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {armedTypeId && (
        <div className="placement-hint">
          <p>
            Modo de colocación activo: haz clic en una celda libre del piso para colocar
            «{FURNITURE_TYPES.find((t) => t.id === armedTypeId)?.name}».
          </p>
          <button type="button" className="btn btn--ghost" onClick={() => onArm(null)}>
            Cancelar
          </button>
        </div>
      )}
    </section>
  )
}
