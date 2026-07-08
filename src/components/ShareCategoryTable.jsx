import { useMemo } from 'react'
import { useStore } from '../state/store'
import { CATEGORIES, getBaseGroupName, getCategoryById } from '../data/categories'

const numberFormat = (n) => n.toLocaleString('en-US')

function buildShareData(placedFurniture) {
  const baseOrder = []
  const baseGroups = new Map()

  for (const item of placedFurniture) {
    if (!item.categoryId) continue
    const category = getCategoryById(item.categoryId)
    if (!category) continue
    const baseName = getBaseGroupName(category)

    if (!baseGroups.has(baseName)) {
      baseGroups.set(baseName, { name: baseName, color: category.color, genders: new Map() })
      baseOrder.push(baseName)
    }
    const group = baseGroups.get(baseName)
    if (!group.genders.has(category.gender)) {
      group.genders.set(category.gender, { sku: 0, piezas: 0 })
    }
    const totals = group.genders.get(category.gender)
    totals.sku += item.capacity.sku
    totals.piezas += item.capacity.piezas
  }

  // Orden estable según el orden del catálogo de categorías (sección 6.1).
  const catalogOrder = CATEGORIES.map((c) => getBaseGroupName(c))
  baseOrder.sort((a, b) => catalogOrder.indexOf(a) - catalogOrder.indexOf(b))

  const groups = baseOrder.map((name) => {
    const group = baseGroups.get(name)
    const genderRows = Array.from(group.genders.entries()).map(([gender, totals]) => ({
      gender,
      ...totals,
    }))
    const subtotal = genderRows.reduce(
      (acc, row) => ({ sku: acc.sku + row.sku, piezas: acc.piezas + row.piezas }),
      { sku: 0, piezas: 0 }
    )
    return { name: group.name, color: group.color, genderRows, subtotal }
  })

  const grandTotal = groups.reduce(
    (acc, g) => ({ sku: acc.sku + g.subtotal.sku, piezas: acc.piezas + g.subtotal.piezas }),
    { sku: 0, piezas: 0 }
  )

  return { groups, grandTotal }
}

export default function ShareCategoryTable() {
  const placedFurniture = useStore((s) => s.placedFurniture)
  const { groups, grandTotal } = useMemo(() => buildShareData(placedFurniture), [placedFurniture])

  return (
    <section className="panel-block share-table">
      <h2 className="panel-title">Share Category</h2>

      {groups.length === 0 ? (
        <p className="muted">Aún no hay mobiliario categorizado en el plano.</p>
      ) : (
        <>
          <div className="share-table__groups">
            {groups.map((group) => (
              <div className="share-group" key={group.name}>
                <div className="share-group__header" style={{ backgroundColor: group.color }}>
                  {group.name.toUpperCase()}
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Género</th>
                      <th>SKU</th>
                      <th>Piezas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.genderRows.map((row) => (
                      <tr key={row.gender}>
                        <td>{row.gender}</td>
                        <td>{numberFormat(row.sku)}</td>
                        <td>{numberFormat(row.piezas)}</td>
                      </tr>
                    ))}
                    <tr className="share-group__total">
                      <td>TOTAL</td>
                      <td>{numberFormat(group.subtotal.sku)}</td>
                      <td>{numberFormat(group.subtotal.piezas)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <div className="share-grand-total">
            <div>
              <span className="share-grand-total__label">SKU</span>
              <span className="share-grand-total__value">{numberFormat(grandTotal.sku)}</span>
            </div>
            <div>
              <span className="share-grand-total__label">Piezas</span>
              <span className="share-grand-total__value">{numberFormat(grandTotal.piezas)}</span>
            </div>
          </div>
        </>
      )}
    </section>
  )
}
