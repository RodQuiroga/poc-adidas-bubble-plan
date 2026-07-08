import { CATEGORIES } from '../data/categories'

export default function CategoryLegend() {
  return (
    <footer className="legend">
      {CATEGORIES.map((cat) => (
        <div className="legend__chip" key={cat.id}>
          <span className="legend__swatch" style={{ backgroundColor: cat.color }} />
          <span>{cat.name}</span>
        </div>
      ))}
    </footer>
  )
}
