import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Button, Empty, RadioGroup } from 'tdesign-react'
import { ROOMS } from './data/rooms'
import {
  DEMO_AS_OF,
  STATUS_META,
  computeStats,
  emptyFilters,
  filterRooms,
  filtersActive,
  formatPriceCents,
  leaseMonths,
  roomStatus,
  type Filters,
  type FloorId,
  type Room
} from './domain/rooms'
import { FilterBar } from './components/FilterBar'
import { FloorPlan } from './components/FloorPlan'
import { Legend } from './components/Legend'
import { PlanSkeleton } from './components/PlanSkeleton'
import { RoomDrawer } from './components/RoomDrawer'
import { RoomTable } from './components/RoomTable'
import { SceneBar, type Scene } from './components/SceneBar'
import { StatsBar } from './components/StatsBar'

export type ViewMode = 'plan' | 'list'

export interface UiState {
  floor: FloorId
  view: ViewMode
  scene: Scene
  filters: Filters
}

export interface AppProps {
  initial?: Partial<Omit<UiState, 'filters'>> & { filters?: Partial<Filters> }
  syncUrl?: boolean
}

const FLOOR_IDS: FloorId[] = ['3F', '5F', '6F']
const SCENE_IDS: Scene[] = ['normal', 'loading', 'plan-error', 'api-error', 'empty-floor']

function defaultState(): UiState {
  return {
    floor: '3F',
    view: 'plan',
    scene: 'normal',
    filters: emptyFilters()
  }
}

function resolveInitial(initial?: AppProps['initial']): UiState {
  const fromUrl = typeof window !== 'undefined' ? parseQuery(window.location.search) : defaultState()
  return initial
    ? { ...fromUrl, ...initial, filters: { ...fromUrl.filters, ...(initial?.filters ?? {}) } }
    : fromUrl
}

function parseQuery(search: string): UiState {
  const params = new URLSearchParams(search)
  const floorParam = params.get('floor')
  const viewParam = params.get('view')
  const sceneParam = params.get('scene')
  const number = (key: string): number | null => {
    const raw = params.get(key)
    if (raw === null || raw.trim() === '') return null
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : null
  }
  const list = (key: string): string[] =>
    (params.get(key) ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item !== '')
  return {
    floor: FLOOR_IDS.find((f) => f === floorParam) ?? '3F',
    view: viewParam === 'list' ? 'list' : 'plan',
    scene: SCENE_IDS.find((s) => s === sceneParam) ?? 'normal',
    filters: {
      areaMin: number('areaMin'),
      areaMax: number('areaMax'),
      facings: list('facing'),
      minWorkstations: number('minDesks') ?? 0,
      statuses: list('status') as Filters['statuses'],
      leaseMonth: params.get('lease') ?? '',
      keyword: params.get('q') ?? ''
    }
  }
}

function serializeState(state: UiState): string {
  const params = new URLSearchParams()
  if (state.floor !== '3F') params.set('floor', state.floor)
  if (state.view !== 'plan') params.set('view', state.view)
  if (state.scene !== 'normal') params.set('scene', state.scene)
  if (state.filters.areaMin !== null) params.set('areaMin', String(state.filters.areaMin))
  if (state.filters.areaMax !== null) params.set('areaMax', String(state.filters.areaMax))
  if (state.filters.facings.length > 0) params.set('facing', state.filters.facings.join(','))
  if (state.filters.minWorkstations > 0) params.set('minDesks', String(state.filters.minWorkstations))
  if (state.filters.statuses.length > 0) params.set('status', state.filters.statuses.join(','))
  if (state.filters.leaseMonth !== '') params.set('lease', state.filters.leaseMonth)
  if (state.filters.keyword.trim() !== '') params.set('q', state.filters.keyword.trim())
  const query = params.toString()
  return query === '' ? '' : `?${query}`
}

interface HoverState {
  room: Room
  left: number
  top: number
}

export default function App({ initial, syncUrl = true }: AppProps) {
  const [ui, setUi] = useState<UiState>(() => resolveInitial(initial))
  const [hover, setHover] = useState<HoverState | null>(null)
  const [selected, setSelected] = useState<Room | null>(null)

  useEffect(() => {
    if (!syncUrl || initial) return
    const query = serializeState(ui)
    window.history.replaceState(null, '', `${window.location.pathname}${query}`)
  }, [ui, syncUrl, initial])

  const floorRooms = useMemo(() => {
    if (ui.scene === 'empty-floor') return []
    return ROOMS.filter((room) => room.floor === ui.floor)
  }, [ui.floor, ui.scene])
  const stats = useMemo(() => computeStats(floorRooms, DEMO_AS_OF), [floorRooms])
  const matched = useMemo(() => filterRooms(floorRooms, ui.filters, DEMO_AS_OF), [floorRooms, ui.filters])
  const matchedIds = useMemo(() => new Set(matched.map((room) => room.id)), [matched])
  const months = useMemo(() => leaseMonths(floorRooms), [floorRooms])
  const filtersOn = filtersActive(ui.filters)

  const patchFilters = useCallback((patch: Partial<Filters>) => {
    setUi((prev) => ({ ...prev, filters: { ...prev.filters, ...patch } }))
  }, [])

  const resetFilters = useCallback(() => {
    setUi((prev) => ({ ...prev, filters: emptyFilters() }))
  }, [])

  const handleHover = useCallback((room: Room | null, rect?: DOMRect) => {
    if (!room || !rect) {
      setHover(null)
      return
    }
    const left = Math.max(16, Math.min(rect.right + 14, window.innerWidth - 300))
    const top = Math.max(16, Math.min(rect.top, window.innerHeight - 240))
    setHover({ room, left, top })
  }, [])

  const renderContent = () => {
    if (ui.scene === 'api-error') {
      return (
        <div className="state-panel" data-state="api-error">
          <Alert
            theme="error"
            title="房源数据加载失败"
            message="房态服务暂时不可用，请稍后重试。原型中点击重试即可恢复。"
          />
          <Button theme="primary" onClick={() => setUi((prev) => ({ ...prev, scene: 'normal' }))}>
            重试
          </Button>
        </div>
      )
    }
    if (ui.scene === 'loading') {
      return <PlanSkeleton />
    }
    if (ui.scene === 'plan-error') {
      return (
        <div className="state-panel" data-state="plan-error">
          <Alert
            theme="warning"
            title="平面图加载失败，已自动降级为列表视图"
            message="楼层平面资源加载失败，房源数据未受影响；可点击重试恢复平面图。"
          />
          <div className="state-panel__actions">
            <Button size="small" variant="outline" onClick={() => setUi((prev) => ({ ...prev, scene: 'normal', view: 'plan' }))}>
              重试平面图
            </Button>
          </div>
          <RoomTable rooms={floorRooms} matchedIds={matchedIds} asOf={DEMO_AS_OF} filtersOn={filtersOn} />
        </div>
      )
    }
    if (floorRooms.length === 0) {
      return (
        <div className="state-panel" data-state="empty-floor">
          <Empty description={`${ui.floor} 暂无房源`} />
          <p className="state-panel__hint">该楼层的房源尚未录入，可切换其他楼层查看。</p>
        </div>
      )
    }
    const noMatch = matched.length === 0
    return (
      <div className="content-stack" data-state={noMatch ? 'no-match' : 'ready'}>
        {noMatch ? (
          <Alert
            theme="info"
            message="当前筛选条件下没有匹配的房源，平面图与列表中的房源已全部置灰。"
            operation={
              <Button size="small" variant="outline" onClick={resetFilters}>
                清除筛选条件
              </Button>
            }
          />
        ) : null}
        {ui.view === 'list' ? (
          <RoomTable rooms={floorRooms} matchedIds={matchedIds} asOf={DEMO_AS_OF} filtersOn={filtersOn} />
        ) : (
          <FloorPlan
            floor={ui.floor}
            rooms={floorRooms}
            matchedIds={matchedIds}
            asOf={DEMO_AS_OF}
            onHover={handleHover}
            onSelect={(room) => setSelected(room)}
          />
        )}
      </div>
    )
  }

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="breadcrumb">销售工作台 / 房态图</p>
          <h1>房态图</h1>
          <p className="subtitle">
            会员空间 · SL-ROOMS · 路径 /sales/rooms · 数据快照 {DEMO_AS_OF}（全部为虚构样例）
          </p>
        </div>
        <div className="topbar__actions">
          <span className="topbar__label">视图</span>
          <RadioGroup
            theme="button"
            variant="default-filled"
            value={ui.view}
            options={[
              { label: '平面图', value: 'plan' },
              { label: '列表', value: 'list' }
            ]}
            onChange={(value) =>
              setUi((prev) => ({ ...prev, view: value === 'list' ? 'list' : 'plan', scene: prev.scene === 'plan-error' ? 'normal' : prev.scene }))
            }
          />
        </div>
      </header>

      {ui.scene !== 'api-error' ? (
        <StatsBar stats={stats} floor={ui.floor} filtersOn={filtersOn} />
      ) : null}

      <FilterBar
        filters={ui.filters}
        monthOptions={months}
        matchedCount={matched.length}
        totalCount={floorRooms.length}
        onChange={patchFilters}
        onReset={resetFilters}
      />

      <Legend countByStatus={stats.byStatus} />

      <section className="plan-card" aria-label="楼层平面与房源列表">
        <div className="plan-card__toolbar">
          <div className="floor-switch">
            <span className="topbar__label">楼层</span>
            <RadioGroup
              theme="button"
              variant="default-filled"
              value={ui.floor}
              options={FLOOR_IDS.map((floor) => ({ label: floor, value: floor }))}
              onChange={(value) => {
                const next = FLOOR_IDS.find((floor) => floor === value)
                if (next) setUi((prev) => ({ ...prev, floor: next, scene: prev.scene === 'empty-floor' ? 'normal' : prev.scene }))
              }}
            />
          </div>
          <span className="plan-card__count" data-floor-count="true">
            {ui.floor} · {floorRooms.length} 套房源 · {ui.view === 'plan' ? '平面图' : '列表'}视图
          </span>
        </div>
        <div className="plan-card__body" data-view={ui.view} data-scene={ui.scene}>
          {renderContent()}
        </div>
      </section>

      <SceneBar scene={ui.scene} onChange={(scene) => setUi((prev) => ({ ...prev, scene }))} />

      {hover ? (
        <div
          className="hover-card"
          role="tooltip"
          data-hover-room={hover.room.id}
          style={{ left: hover.left, top: hover.top }}
        >
          <div className="hover-card__head">
            <strong>{hover.room.id}</strong>
            <span
              className="hover-card__badge"
              style={{ background: `${STATUS_META[roomStatus(hover.room, DEMO_AS_OF)].color}1f`, color: STATUS_META[roomStatus(hover.room, DEMO_AS_OF)].color }}
            >
              {STATUS_META[roomStatus(hover.room, DEMO_AS_OF)].label}
            </span>
          </div>
          <dl className="hover-card__fields">
            <div><dt>面积</dt><dd>{hover.room.areaSqm}㎡</dd></div>
            <div><dt>工位数</dt><dd>{hover.room.workstations}</dd></div>
            <div><dt>目录价</dt><dd>{formatPriceCents(hover.room.listPriceCents)}</dd></div>
            <div><dt>状态</dt><dd>{STATUS_META[roomStatus(hover.room, DEMO_AS_OF)].label}</dd></div>
          </dl>
          {!matchedIds.has(hover.room.id) ? (
            <p className="hover-card__note">该房源不符合当前筛选条件，色块已置灰。</p>
          ) : null}
        </div>
      ) : null}

      <RoomDrawer room={selected} asOf={DEMO_AS_OF} onClose={() => setSelected(null)} />
    </div>
  )
}