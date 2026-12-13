export type StoredStatus = 'vacant' | 'reserved' | 'locked' | 'rented' | 'maintenance'
export type RoomStatus = StoredStatus | 'expiring'
export type FloorId = '3F' | '5F' | '6F'

export interface RoomGeometry {
  x: number
  y: number
  w: number
  h: number
}

export interface Room {
  /** Room code, also the business key shown on the plan block. */
  id: string
  floor: FloorId
  kind: 'office' | 'desk-area'
  areaSqm: number
  facing: string
  workstations: number
  /** Stored status; `expiring` is derived from leaseEnd instead of stored. */
  status: StoredStatus
  tenant: string | null
  leaseEnd: string | null
  /** Catalogue price stored as integer cents per month. */
  listPriceCents: number
  geometry: RoomGeometry
}

export interface Filters {
  areaMin: number | null
  areaMax: number | null
  facings: string[]
  minWorkstations: number
  statuses: RoomStatus[]
  leaseMonth: string
  keyword: string
}

export interface RoomStats {
  total: number
  vacant: number
  expiring: number
  rented: number
  rate: number
  byStatus: Record<RoomStatus, number>
}

/** Prototype data snapshot date: every lease window is evaluated against it. */
export const DEMO_AS_OF = '2026-12-15'
export const EXPIRING_WINDOW_DAYS = 90

export const STATUS_ORDER: RoomStatus[] = ['vacant', 'reserved', 'locked', 'rented', 'expiring', 'maintenance']

export const STATUS_META: Record<RoomStatus, { label: string; short: string; color: string }> = {
  vacant: { label: '空置', short: '空置', color: '#22a06b' },
  reserved: { label: '已预留', short: '预留', color: '#3b82f6' },
  locked: { label: '已锁定（报价中）', short: '报价中', color: '#8b5cf6' },
  rented: { label: '已出租', short: '已出租', color: '#0e8f8f' },
  expiring: { label: '即将到期（90 天内）', short: '将到期', color: '#e08a00' },
  maintenance: { label: '维修中', short: '维修中', color: '#78716c' }
}

export const FACING_OPTIONS = ['南', '北', '东', '西', '东南', '西南']

export function emptyFilters(): Filters {
  return { areaMin: null, areaMax: null, facings: [], minWorkstations: 0, statuses: [], leaseMonth: '', keyword: '' }
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86400000
}

export function daysUntil(iso: string, asOf: string): number {
  return Math.round(dayNumber(iso) - dayNumber(asOf))
}

export function deriveStatus(room: Room, asOf: string = DEMO_AS_OF): RoomStatus {
  if (room.status === 'rented' && room.leaseEnd) {
    const left = daysUntil(room.leaseEnd, asOf)
    if (left <= EXPIRING_WINDOW_DAYS) return 'expiring'
  }
  return room.status
}

export function roomStatus(room: Room, asOf: string = DEMO_AS_OF): RoomStatus {
  return deriveStatus(room, asOf)
}

export function computeStats(rooms: Room[], asOf: string = DEMO_AS_OF): RoomStats {
  const byStatus = STATUS_ORDER.reduce((acc, s) => {
    acc[s] = 0
    return acc
  }, {} as Record<RoomStatus, number>)
  for (const room of rooms) byStatus[deriveStatus(room, asOf)] += 1
  const total = rooms.length
  const rented = byStatus.rented + byStatus.expiring
  return {
    total,
    vacant: byStatus.vacant,
    expiring: byStatus.expiring,
    rented,
    rate: total === 0 ? 0 : rented / total,
    byStatus
  }
}

export function formatRate(rate: number): string {
  return `${(rate * 100).toFixed(1)}%`
}

const yuan = new Intl.NumberFormat('zh-CN')

export function formatPriceCents(cents: number): string {
  return `${yuan.format(cents / 100)} 元/月`
}

export function isMatched(room: Room, filters: Filters, asOf: string = DEMO_AS_OF): boolean {
  if (filters.areaMin !== null && room.areaSqm < filters.areaMin) return false
  if (filters.areaMax !== null && room.areaSqm > filters.areaMax) return false
  if (filters.facings.length > 0 && !filters.facings.includes(room.facing)) return false
  if (filters.minWorkstations > 0 && room.workstations < filters.minWorkstations) return false
  if (filters.statuses.length > 0 && !filters.statuses.includes(deriveStatus(room, asOf))) return false
  if (filters.leaseMonth !== '') {
    if (!room.leaseEnd || !room.leaseEnd.startsWith(filters.leaseMonth)) return false
  }
  if (filters.keyword.trim() !== '') {
    if (!room.id.toLowerCase().includes(filters.keyword.trim().toLowerCase())) return false
  }
  return true
}

export function filterRooms(rooms: Room[], filters: Filters, asOf: string = DEMO_AS_OF): Room[] {
  return rooms.filter((room) => isMatched(room, filters, asOf))
}

export function filtersActive(filters: Filters): boolean {
  return (
    filters.areaMin !== null ||
    filters.areaMax !== null ||
    filters.facings.length > 0 ||
    filters.minWorkstations > 0 ||
    filters.statuses.length > 0 ||
    filters.leaseMonth !== '' ||
    filters.keyword.trim() !== ''
  )
}

export function leaseMonths(rooms: Room[]): string[] {
  const months = new Set<string>()
  for (const room of rooms) if (room.leaseEnd) months.add(room.leaseEnd.slice(0, 7))
  return Array.from(months).sort()
}
