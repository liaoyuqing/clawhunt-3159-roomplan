import { Button, Input, InputNumber, Select } from 'tdesign-react'
import {
  FACING_OPTIONS,
  STATUS_META,
  STATUS_ORDER,
  emptyFilters,
  filtersActive,
  type Filters
} from '../domain/rooms'

interface FilterBarProps {
  filters: Filters
  monthOptions: string[]
  matchedCount: number
  totalCount: number
  onChange: (patch: Partial<Filters>) => void
  onReset: () => void
}

const WORKSTATION_OPTIONS = [
  { label: '不限', value: 0 },
  { label: '4 个及以上', value: 4 },
  { label: '8 个及以上', value: 8 },
  { label: '12 个及以上', value: 12 },
  { label: '20 个及以上', value: 20 }
]

export function FilterBar({ filters, monthOptions, matchedCount, totalCount, onChange, onReset }: FilterBarProps) {
  const monthSelectOptions = [{ label: '不限', value: '' }, ...monthOptions.map((m) => ({ label: m, value: m }))]
  const statusOptions = STATUS_ORDER.map((status) => ({ label: STATUS_META[status].label, value: status }))
  const facingOptions = FACING_OPTIONS.map((f) => ({ label: f, value: f }))
  const active = filtersActive(filters)
  return (
    <section className="filter-card" aria-label="房源筛选">
      <div className="filter-card__grid">
        <div className="field field--wide">
          <label className="field__label">面积区间（㎡）</label>
          <div className="field__inline">
            <InputNumber
              theme="normal"
              min={0}
              value={filters.areaMin ?? undefined}
              onChange={(value) => onChange({ areaMin: typeof value === 'number' ? value : null })}
            />
            <span className="field__dash">–</span>
            <InputNumber
              theme="normal"
              min={0}
              value={filters.areaMax ?? undefined}
              onChange={(value) => onChange({ areaMax: typeof value === 'number' ? value : null })}
            />
          </div>
        </div>
        <div className="field">
          <label className="field__label">朝向</label>
          <Select
            multiple
            clearable
            options={facingOptions}
            value={filters.facings}
            onChange={(value) => onChange({ facings: Array.isArray(value) ? (value as string[]) : [] })}
          />
        </div>
        <div className="field">
          <label className="field__label">工位数</label>
          <Select
            options={WORKSTATION_OPTIONS}
            value={filters.minWorkstations}
            onChange={(value) => onChange({ minWorkstations: typeof value === 'number' ? value : 0 })}
          />
        </div>
        <div className="field">
          <label className="field__label">状态</label>
          <Select
            multiple
            clearable
            options={statusOptions}
            value={filters.statuses}
            onChange={(value) => onChange({ statuses: Array.isArray(value) ? (value as Filters['statuses']) : [] })}
          />
        </div>
        <div className="field">
          <label className="field__label">到期月份</label>
          <Select
            options={monthSelectOptions}
            value={filters.leaseMonth}
            onChange={(value) => onChange({ leaseMonth: typeof value === 'string' ? value : '' })}
          />
        </div>
        <div className="field field--search">
          <label className="field__label">房源编号搜索</label>
          <Input
            clearable
            value={filters.keyword}
            onChange={(value) => onChange({ keyword: String(value) })}
          />
        </div>
        <div className="field field--actions">
          <Button variant="outline" disabled={!active} onClick={onReset}>
            重置筛选
          </Button>
        </div>
      </div>
      <p className="filter-card__summary" data-match-summary="true">
        当前楼层命中 {matchedCount} / {totalCount} 套
        {active ? (
          <span className="filter-card__active"> · 已启用筛选，不匹配的色块置灰保留</span>
        ) : (
          <span className="filter-card__idle"> · 未启用筛选</span>
        )}
      </p>
    </section>
  )
}

export function defaultFilterState(): Filters {
  return emptyFilters()
}