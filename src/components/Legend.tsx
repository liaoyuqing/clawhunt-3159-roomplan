import { STATUS_META, STATUS_ORDER, type RoomStatus } from '../domain/rooms'

interface LegendProps {
  countByStatus: Record<RoomStatus, number>
}

export function Legend({ countByStatus }: LegendProps) {
  return (
    <section className="legend-card" aria-label="房源状态图例">
      <div className="legend-card__head">
        <h2>图例 · 6 种房源状态</h2>
        <p>筛选后不匹配的色块显示为灰色，仍然保留在平面图中。</p>
      </div>
      <ul className="legend">
        {STATUS_ORDER.map((status) => (
          <li key={status} className="legend__item" data-legend-status={status}>
            <span className="legend__swatch" style={{ background: STATUS_META[status].color }} aria-hidden="true" />
            <span className="legend__label">{STATUS_META[status].label}</span>
            <span className="legend__count" data-legend-count={status}>
              {countByStatus[status]}
            </span>
          </li>
        ))}
      </ul>
      <div className="legend__divider" aria-hidden="true" />
      <div className="legend__dimmed-sample">
        <span className="legend__swatch legend__swatch--dimmed" aria-hidden="true" />
        <span className="legend__label">不符合筛选（灰色）</span>
      </div>
    </section>
  )
}
