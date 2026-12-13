import { STATUS_META, formatPriceCents, roomStatus, type Room } from '../domain/rooms'

interface RoomTableProps {
  rooms: Room[]
  matchedIds: Set<string>
  asOf: string
  filtersOn: boolean
}

const COLUMNS = ['房源编号', '楼层', '面积', '工位数', '状态', '当前租户', '到期日']

export function RoomTable({ rooms, matchedIds, asOf, filtersOn }: RoomTableProps) {
  const rows = rooms.filter((room) => !filtersOn || matchedIds.has(room.id))
  const hidden = rooms.length - rows.length
  return (
    <div className="table-card">
      <div className="table-card__head">
        <h2>房源列表</h2>
        <span>共 {rows.length} 套</span>
      </div>
      <table className="room-table">
        <thead>
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} scope="col">{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((room) => {
            const status = roomStatus(room, asOf)
            return (
              <tr key={room.id} data-row-room={room.id} data-row-status={status}>
                <td className="room-table__id">{room.id}</td>
                <td>{room.floor}</td>
                <td>{room.areaSqm}㎡</td>
                <td>{room.workstations}</td>
                <td>
                  <span className="status-chip">
                    <span className="status-chip__dot" style={{ background: STATUS_META[status].color }} aria-hidden="true" />
                    {STATUS_META[status].label}
                  </span>
                </td>
                <td>{room.tenant ?? '—'}</td>
                <td>{room.leaseEnd ?? '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="table-card__foot">
        目录价按分存储，示例：{rows[0] ? formatPriceCents(rows[0].listPriceCents) : '—'}
        {hidden > 0 ? `；另有 ${hidden} 套不符合当前筛选，列表仅展示命中项。` : '。'}
      </p>
    </div>
  )
}
