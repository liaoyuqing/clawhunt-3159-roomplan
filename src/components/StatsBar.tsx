import { formatRate, type FloorId, type RoomStats } from '../domain/rooms'

interface StatsBarProps {
  stats: RoomStats
  floor: FloorId
  filtersOn: boolean
}

export function StatsBar({ stats, floor, filtersOn }: StatsBarProps) {
  return (
    <section className="stats" aria-label="房态统计">
      <article className="stat-card" data-stat="total">
        <span className="stat-card__label">总房源数</span>
        <strong className="stat-card__value">{stats.total}</strong>
        <span className="stat-card__hint">当前楼层 {floor} · 套</span>
      </article>
      <article className="stat-card" data-stat="vacant">
        <span className="stat-card__label">空置数</span>
        <strong className="stat-card__value">{stats.vacant}</strong>
        <span className="stat-card__hint">状态为空置的房源</span>
      </article>
      <article className="stat-card stat-card--accent" data-stat="rate">
        <span className="stat-card__label">出租率</span>
        <strong className="stat-card__value" data-rate-text="true">
          {formatRate(stats.rate)}
        </strong>
        <span className="stat-card__hint">
          {stats.rented} / {stats.total} 套（已出租含即将到期）
        </span>
      </article>
      <article className="stat-card" data-stat="expiring">
        <span className="stat-card__label">即将到期数</span>
        <strong className="stat-card__value">{stats.expiring}</strong>
        <span className="stat-card__hint">合同 90 天内到期</span>
      </article>
      <p className="stats__scope">
        统计范围：{floor} 全部房源{filtersOn ? '（筛选只改变平面图高亮，不改变统计口径）' : ''}
      </p>
    </section>
  )
}
