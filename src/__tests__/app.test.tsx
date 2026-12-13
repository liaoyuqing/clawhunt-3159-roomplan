import { afterEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import App from '../App'
import { ROOMS } from '../data/rooms'
import { DEMO_AS_OF, computeStats } from '../domain/rooms'

function renderApp(initial?: Parameters<typeof App>[0]['initial']) {
  return render(<App initial={initial} syncUrl={false} />)
}

function blocks(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>('[data-room-id]'))
}

describe('AC1 legend and six statuses', () => {
  it('renders six legend entries with distinct swatch colours', () => {
    const { container } = renderApp()
    const entries = Array.from(container.querySelectorAll('[data-legend-status]'))
    expect(entries).toHaveLength(6)
    expect(entries.map((entry) => entry.getAttribute('data-legend-status'))).toEqual([
      'vacant', 'reserved', 'locked', 'rented', 'expiring', 'maintenance'
    ])
    const colours = entries.map((entry) => (entry.querySelector('.legend__swatch') as HTMLElement).style.background)
    expect(new Set(colours).size).toBe(6)
  })

  it('renders at least one plan block per status on every floor', () => {
    for (const floor of ['3F', '5F', '6F'] as const) {
      const { container, unmount } = renderApp({ floor })
      const all = blocks(container)
      expect(all).toHaveLength(ROOMS.filter((room) => room.floor === floor).length)
      for (const status of ['vacant', 'reserved', 'locked', 'rented', 'expiring', 'maintenance']) {
        expect(container.querySelectorAll(`[data-status="${status}"]`).length).toBeGreaterThanOrEqual(1)
      }
      unmount()
    }
  })
})

describe('AC2 top statistics', () => {
  it('shows four stat items with values matching the floor snapshot', () => {
    const { container } = renderApp()
    const stats = computeStats(ROOMS.filter((room) => room.floor === '3F'), DEMO_AS_OF)
    const value = (key: string) => (container.querySelector(`[data-stat="${key}"] .stat-card__value`) as HTMLElement).textContent
    expect(screen.getByText('总房源数')).toBeInTheDocument()
    expect(screen.getByText('空置数')).toBeInTheDocument()
    expect(screen.getByText('出租率')).toBeInTheDocument()
    expect(screen.getByText('即将到期数')).toBeInTheDocument()
    expect(value('total')).toBe(String(stats.total))
    expect(value('vacant')).toBe(String(stats.vacant))
    expect(value('expiring')).toBe(String(stats.expiring))
    expect(value('rate')).toBe('37.5%')
    expect(container.textContent).toContain('3 / 8 套（已出租含即将到期）')
  })

  it('recomputes the rate for another floor', () => {
    const { container } = renderApp({ floor: '5F' })
    expect((container.querySelector('[data-stat="rate"] .stat-card__value') as HTMLElement).textContent).toBe('42.9%')
  })
})

describe('AC3 filters keep non-matching blocks and grey them', () => {
  it('keeps all blocks mounted and marks non-matching blocks as dimmed', () => {
    const { container } = renderApp({ filters: { statuses: ['vacant'] } })
    const all = blocks(container)
    expect(all).toHaveLength(8)
    const dimmed = all.filter((block) => block.getAttribute('data-dimmed') === 'true')
    expect(dimmed).toHaveLength(6)
    for (const block of dimmed) expect(block.className).toContain('is-dimmed')
    const matched = all.filter((block) => block.getAttribute('data-dimmed') === 'false')
    expect(matched.map((block) => block.getAttribute('data-room-id'))).toEqual(['3F-301', '3F-3WB'])
  })

  it('dims every block when the filter matches nothing but still keeps them', () => {
    const { container } = renderApp({ filters: { areaMin: 400, areaMax: 500 } })
    expect(blocks(container)).toHaveLength(8)
    expect(container.querySelectorAll('[data-dimmed="true"]')).toHaveLength(8)
  })

  it('shows the filter summary and keeps grey blocks out of the loud colour palette', () => {
    const { container } = renderApp({ filters: { keyword: '3F-304' } })
    expect(container.querySelector('[data-dimmed="false"]')?.getAttribute('data-room-id')).toBe('3F-304')
    expect(container.querySelectorAll('[data-dimmed="true"]')).toHaveLength(7)
    expect(screen.getByText(/当前楼层命中 1 \/ 8 套/)).toBeInTheDocument()
  })
})

describe('AC4 plan failure degrades to list', () => {
  it('renders the failure notice and the list view when the plan fails', () => {
    const { container } = renderApp({ scene: 'plan-error' })
    expect(screen.getByText('平面图加载失败，已自动降级为列表视图')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-room-id]')).toHaveLength(0)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(9)
    expect(screen.getByText('房源列表')).toBeInTheDocument()
  })
})

describe('list view', () => {
  it('renders the seven agreed columns', () => {
    const { container } = renderApp({ view: 'list' })
    const headers = Array.from(container.querySelectorAll('thead th')).map((th) => th.textContent)
    expect(headers).toEqual(['房源编号', '楼层', '面积', '工位数', '状态', '当前租户', '到期日'])
    expect(container.querySelectorAll('tbody tr')).toHaveLength(8)
    const row = container.querySelector('[data-row-room="3F-304"]') as HTMLElement
    expect(row.textContent).toContain('岚序科技')
    expect(row.textContent).toContain('2027-09-30')
  })
})

describe('states and interaction', () => {
  it('renders the loading skeleton', () => {
    renderApp({ scene: 'loading' })
    expect(screen.getByText('平面图加载中…')).toBeInTheDocument()
  })

  it('renders the floor empty state', () => {
    renderApp({ scene: 'empty-floor' })
    expect(screen.getByText('3F 暂无房源')).toBeInTheDocument()
  })

  it('renders the data error state and recovers with retry', () => {
    renderApp({ scene: 'api-error' })
    expect(screen.getByText('房源数据加载失败')).toBeInTheDocument()
    fireEvent.click(screen.getByText('重试'))
    expect(screen.getByText('平面图')).toBeInTheDocument()
  })

  it('shows a hover card with area, workstations, price and status', () => {
    const { container } = renderApp()
    const block = container.querySelector('[data-room-id="3F-301"]') as HTMLElement
    fireEvent.mouseEnter(block)
    const card = container.querySelector('[data-hover-room="3F-301"]') as HTMLElement
    expect(card).toBeTruthy()
    expect(card.textContent).toContain('68㎡')
    expect(card.textContent).toContain('工位数')
    expect(card.textContent).toContain('12,800 元/月')
    expect(card.textContent).toContain('空置')
  })

  it('opens the room drawer when a block is clicked', () => {
    const { container } = renderApp()
    fireEvent.click(container.querySelector('[data-room-id="3F-304"]') as HTMLElement)
    const drawer = container.ownerDocument.querySelector('[data-drawer-room="3F-304"]') as HTMLElement
    expect(drawer).toBeTruthy()
    expect(drawer.textContent).toContain('岚序科技')
    expect(drawer.textContent).toContain('已出租')
  })

  it('switches to the list view through the view control', () => {
    const { container } = renderApp()
    expect(container.querySelectorAll('[data-room-id]')).toHaveLength(8)
    fireEvent.click(screen.getByText('列表'))
    expect(container.querySelectorAll('[data-room-id]')).toHaveLength(0)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(8)
  })
})
describe('URL deep link', () => {
  afterEach(() => window.history.replaceState(null, '', '/'))

  it('honours floor, view and filters from the URL', () => {
    window.history.replaceState(null, '', '/?floor=3F&view=list&status=vacant')
    const { container } = render(<App syncUrl={false} />)
    expect(container.textContent).toContain('3F')
    const rows = Array.from(container.querySelectorAll('tbody tr'))
    expect(rows).toHaveLength(2)
    expect(rows.map((row) => row.getAttribute('data-row-room'))).toEqual(['3F-301', '3F-3WB'])
    expect(container.querySelector('.table-card__foot')?.textContent).toContain('另有 6 套不符合当前筛选')
  })

  it('opens the plan-error artboard directly from the URL', () => {
    window.history.replaceState(null, '', '/?floor=3F&scene=plan-error')
    render(<App syncUrl={false} />)
    expect(screen.getByText('平面图加载失败，已自动降级为列表视图')).toBeInTheDocument()
  })
})