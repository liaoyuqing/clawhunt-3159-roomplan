import { describe, expect, it } from 'vitest'
import { ROOMS } from '../data/rooms'
import {
  DEMO_AS_OF,
  EXPIRING_WINDOW_DAYS,
  STATUS_ORDER,
  computeStats,
  daysUntil,
  deriveStatus,
  filterRooms,
  formatPriceCents,
  formatRate,
  isMatched,
  leaseMonths,
  roomStatus,
  emptyFilters,
  type Filters
} from '../domain/rooms'

const byFloor = (floor: string) => ROOMS.filter((room) => room.floor === floor)

function filters(partial: Partial<Filters>): Filters {
  return { ...emptyFilters(), ...partial }
}

describe('inventory', () => {
  it('has 21 fictional rooms across three floors', () => {
    expect(ROOMS).toHaveLength(21)
    expect(byFloor('3F')).toHaveLength(8)
    expect(byFloor('5F')).toHaveLength(7)
    expect(byFloor('6F')).toHaveLength(6)
  })

  it('keeps room codes unique', () => {
    expect(new Set(ROOMS.map((room) => room.id)).size).toBe(ROOMS.length)
  })

  it('covers all six statuses on every floor', () => {
    for (const floor of ['3F', '5F', '6F']) {
      const present = new Set(byFloor(floor).map((room) => roomStatus(room, DEMO_AS_OF)))
      for (const status of STATUS_ORDER) expect(present.has(status)).toBe(true)
    }
  })

  it('stores monthly prices as integer cents', () => {
    for (const room of ROOMS) {
      expect(Number.isInteger(room.listPriceCents)).toBe(true)
      expect(room.listPriceCents).toBeGreaterThan(0)
    }
  })
})

describe('expiring derivation', () => {
  it('marks rented rooms with 90 days or less as expiring', () => {
    for (const room of ROOMS) {
      if (room.status === 'rented' && room.leaseEnd) {
        const left = daysUntil(room.leaseEnd, DEMO_AS_OF)
        expect(derived(room.id)).toBe(left <= EXPIRING_WINDOW_DAYS ? 'expiring' : 'rented')
      }
    }
  })

  it('produces exactly three expiring rooms in the snapshot', () => {
    const expiring = ROOMS.filter((room) => roomStatus(room, DEMO_AS_OF) === 'expiring')
    expect(expiring.map((room) => room.id).sort()).toEqual(['3F-305', '5F-502', '6F-6WA'])
    for (const room of expiring) expect(daysUntil(room.leaseEnd as string, DEMO_AS_OF)).toBeLessThanOrEqual(90)
  })

  it('does not derive expiring for vacant or reserved rooms', () => {
    expect(deriveStatus({ ...ROOMS[0], status: 'vacant', leaseEnd: '2027-01-01' })).toBe('vacant')
    expect(deriveStatus({ ...ROOMS[0], status: 'reserved', leaseEnd: '2027-01-01' })).toBe('reserved')
  })
})

function derived(id: string) {
  const room = ROOMS.find((item) => item.id === id)
  if (!room) throw new Error(`unknown room ${id}`)
  return roomStatus(room, DEMO_AS_OF)
}

describe('statistics', () => {
  it('computes the 3F snapshot: 8 rooms, 2 vacant, 3 rented, 1 expiring', () => {
    const stats = computeStats(byFloor('3F'), DEMO_AS_OF)
    expect(stats.total).toBe(8)
    expect(stats.vacant).toBe(2)
    expect(stats.expiring).toBe(1)
    expect(stats.rented).toBe(3)
    expect(stats.rate).toBeCloseTo(3 / 8, 10)
    expect(formatRate(stats.rate)).toBe('37.5%')
  })

  it('computes each floor and the whole inventory consistently', () => {
    const all = computeStats(ROOMS, DEMO_AS_OF)
    expect(all.total).toBe(21)
    expect(all.vacant).toBe(4)
    expect(all.expiring).toBe(3)
    expect(all.rented).toBe(8)
    expect(formatRate(all.rate)).toBe('38.1%')
    const sum = ['3F', '5F', '6F'].map((floor) => computeStats(byFloor(floor), DEMO_AS_OF))
    expect(sum.reduce((acc, item) => acc + item.total, 0)).toBe(all.total)
    expect(sum.reduce((acc, item) => acc + item.rented, 0)).toBe(all.rented)
    expect(sum.reduce((acc, item) => acc + item.expiring, 0)).toBe(all.expiring)
  })

  it('rates rented plus expiring against total', () => {
    const stats = computeStats(ROOMS, DEMO_AS_OF)
    expect(stats.rate).toBe((stats.byStatus.rented + stats.byStatus.expiring) / stats.total)
  })

  it('reports zero rate for an empty floor', () => {
    const stats = computeStats([], DEMO_AS_OF)
    expect(stats).toMatchObject({ total: 0, vacant: 0, expiring: 0, rented: 0, rate: 0 })
    expect(formatRate(stats.rate)).toBe('0.0%')
  })
})

describe('filters', () => {
  it('matches nothing for an impossible area window', () => {
    expect(filterRooms(byFloor('3F'), filters({ areaMin: 400, areaMax: 500 }), DEMO_AS_OF)).toHaveLength(0)
  })

  it('filters by area range inclusively', () => {
    const ids = filterRooms(byFloor('3F'), filters({ areaMin: 60, areaMax: 96 }), DEMO_AS_OF).map((room) => room.id)
    expect(ids.sort()).toEqual(['3F-301', '3F-303', '3F-3WA', '3F-3WB'])
  })

  it('filters by facing and minimum workstations', () => {
    expect(filterRooms(byFloor('3F'), filters({ facings: ['南'] }), DEMO_AS_OF).map((room) => room.id).sort()).toEqual([
      '3F-301', '3F-303', '3F-3WA'
    ])
    expect(filterRooms(byFloor('3F'), filters({ minWorkstations: 12 }), DEMO_AS_OF).map((room) => room.id).sort()).toEqual([
      '3F-306', '3F-3WA', '3F-3WB'
    ])
  })

  it('filters by derived status, including expiring', () => {
    expect(filterRooms(byFloor('3F'), filters({ statuses: ['expiring'] }), DEMO_AS_OF).map((room) => room.id)).toEqual(['3F-305'])
    expect(filterRooms(byFloor('3F'), filters({ statuses: ['rented'] }), DEMO_AS_OF).map((room) => room.id).sort()).toEqual(['3F-304', '3F-3WA'])
  })

  it('filters by lease month and ignores rooms without a lease', () => {
    expect(filterRooms(byFloor('3F'), filters({ leaseMonth: '2027-02' }), DEMO_AS_OF).map((room) => room.id)).toEqual(['3F-305'])
    expect(filterRooms(byFloor('3F'), filters({ leaseMonth: '2027-01' }), DEMO_AS_OF)).toHaveLength(0)
  })

  it('searches room codes case-insensitively', () => {
    expect(filterRooms(byFloor('3F'), filters({ keyword: '3f-30' }), DEMO_AS_OF).map((room) => room.id).sort()).toEqual([
      '3F-301', '3F-302', '3F-303', '3F-304', '3F-305', '3F-306'
    ])
    expect(filterRooms(byFloor('3F'), filters({ keyword: '3WA' }), DEMO_AS_OF).map((room) => room.id)).toEqual(['3F-3WA'])
  })

  it('combines conditions with AND semantics', () => {
    const result = filterRooms(byFloor('3F'), filters({ facings: ['南'], statuses: ['vacant'] }), DEMO_AS_OF)
    expect(result.map((room) => room.id)).toEqual(['3F-301'])
  })

  it('exposes lease months sorted', () => {
    expect(leaseMonths(ROOMS)).toEqual([
      '2027-01', '2027-02', '2027-03', '2027-05', '2027-06', '2027-08', '2027-09', '2027-12'
    ])
  })

  it('formats cents as yuan per month', () => {
    expect(formatPriceCents(1280000)).toBe('12,800 元/月')
  })

  it('keeps every room matched when no condition is set', () => {
    for (const room of ROOMS) expect(isMatched(room, emptyFilters(), DEMO_AS_OF)).toBe(true)
  })
})