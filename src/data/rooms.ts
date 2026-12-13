import type { Room } from '../domain/rooms'

/**
 * Fictional demo inventory. All room codes, tenant names and prices are invented.
 * `listPriceCents` stores the monthly catalogue price as integer cents.
 */
export const ROOMS: Room[] = [
  // ---- 3F ----
  { id: '3F-301', floor: '3F', kind: 'office', areaSqm: 68, facing: '南', workstations: 6, status: 'vacant', tenant: null, leaseEnd: null, listPriceCents: 1280000, geometry: { x: 3, y: 6, w: 21, h: 22 } },
  { id: '3F-302', floor: '3F', kind: 'office', areaSqm: 42, facing: '东', workstations: 4, status: 'reserved', tenant: '待签约企业甲', leaseEnd: null, listPriceCents: 860000, geometry: { x: 26, y: 6, w: 22, h: 22 } },
  { id: '3F-303', floor: '3F', kind: 'office', areaSqm: 96, facing: '南', workstations: 10, status: 'locked', tenant: null, leaseEnd: null, listPriceCents: 1880000, geometry: { x: 50, y: 6, w: 21, h: 22 } },
  { id: '3F-304', floor: '3F', kind: 'office', areaSqm: 55, facing: '西', workstations: 6, status: 'rented', tenant: '岚序科技', leaseEnd: '2027-09-30', listPriceCents: 1120000, geometry: { x: 73, y: 6, w: 23, h: 22 } },
  { id: '3F-305', floor: '3F', kind: 'office', areaSqm: 38, facing: '北', workstations: 4, status: 'rented', tenant: '木野设计', leaseEnd: '2027-02-28', listPriceCents: 760000, geometry: { x: 3, y: 36, w: 21, h: 22 } },
  { id: '3F-306', floor: '3F', kind: 'office', areaSqm: 120, facing: '东南', workstations: 12, status: 'maintenance', tenant: null, leaseEnd: null, listPriceCents: 2100000, geometry: { x: 26, y: 36, w: 22, h: 22 } },
  { id: '3F-3WA', floor: '3F', kind: 'desk-area', areaSqm: 90, facing: '南', workstations: 24, status: 'rented', tenant: '星屿咨询', leaseEnd: '2027-06-30', listPriceCents: 900000, geometry: { x: 50, y: 36, w: 21, h: 22 } },
  { id: '3F-3WB', floor: '3F', kind: 'desk-area', areaSqm: 60, facing: '北', workstations: 16, status: 'vacant', tenant: null, leaseEnd: null, listPriceCents: 560000, geometry: { x: 73, y: 36, w: 23, h: 22 } },

  // ---- 5F ----
  { id: '5F-501', floor: '5F', kind: 'office', areaSqm: 88, facing: '南', workstations: 10, status: 'rented', tenant: '青禾数据', leaseEnd: '2027-12-31', listPriceCents: 1960000, geometry: { x: 3, y: 6, w: 21, h: 22 } },
  { id: '5F-502', floor: '5F', kind: 'office', areaSqm: 52, facing: '东', workstations: 6, status: 'rented', tenant: '白露文化', leaseEnd: '2027-01-31', listPriceCents: 980000, geometry: { x: 26, y: 6, w: 22, h: 22 } },
  { id: '5F-503', floor: '5F', kind: 'office', areaSqm: 74, facing: '西', workstations: 8, status: 'vacant', tenant: null, leaseEnd: null, listPriceCents: 1420000, geometry: { x: 50, y: 6, w: 21, h: 22 } },
  { id: '5F-504', floor: '5F', kind: 'office', areaSqm: 46, facing: '北', workstations: 4, status: 'reserved', tenant: '待签约企业乙', leaseEnd: null, listPriceCents: 880000, geometry: { x: 73, y: 6, w: 23, h: 22 } },
  { id: '5F-505', floor: '5F', kind: 'office', areaSqm: 110, facing: '东南', workstations: 14, status: 'locked', tenant: null, leaseEnd: null, listPriceCents: 2180000, geometry: { x: 3, y: 36, w: 21, h: 22 } },
  { id: '5F-5WA', floor: '5F', kind: 'desk-area', areaSqm: 72, facing: '南', workstations: 20, status: 'rented', tenant: '远见咨询', leaseEnd: '2027-08-31', listPriceCents: 960000, geometry: { x: 26, y: 36, w: 22, h: 22 } },
  { id: '5F-5WB', floor: '5F', kind: 'desk-area', areaSqm: 44, facing: '北', workstations: 12, status: 'maintenance', tenant: null, leaseEnd: null, listPriceCents: 520000, geometry: { x: 50, y: 36, w: 21, h: 22 } },

  // ---- 6F ----
  { id: '6F-601', floor: '6F', kind: 'office', areaSqm: 130, facing: '南', workstations: 16, status: 'vacant', tenant: null, leaseEnd: null, listPriceCents: 2480000, geometry: { x: 3, y: 6, w: 21, h: 22 } },
  { id: '6F-602', floor: '6F', kind: 'office', areaSqm: 64, facing: '西', workstations: 8, status: 'rented', tenant: '澄海供应链', leaseEnd: '2027-05-31', listPriceCents: 1260000, geometry: { x: 26, y: 6, w: 22, h: 22 } },
  { id: '6F-603', floor: '6F', kind: 'office', areaSqm: 48, facing: '东', workstations: 6, status: 'reserved', tenant: '待签约企业丙', leaseEnd: null, listPriceCents: 920000, geometry: { x: 50, y: 6, w: 21, h: 22 } },
  { id: '6F-604', floor: '6F', kind: 'office', areaSqm: 80, facing: '北', workstations: 10, status: 'locked', tenant: null, leaseEnd: null, listPriceCents: 1560000, geometry: { x: 73, y: 6, w: 23, h: 22 } },
  { id: '6F-605', floor: '6F', kind: 'office', areaSqm: 36, facing: '南', workstations: 4, status: 'maintenance', tenant: null, leaseEnd: null, listPriceCents: 700000, geometry: { x: 3, y: 36, w: 21, h: 22 } },
  { id: '6F-6WA', floor: '6F', kind: 'desk-area', areaSqm: 100, facing: '东南', workstations: 28, status: 'rented', tenant: '栖原设计', leaseEnd: '2027-03-01', listPriceCents: 1680000, geometry: { x: 26, y: 36, w: 45, h: 22 } }
]

export const FLOORS = ['3F', '5F', '6F'] as const
