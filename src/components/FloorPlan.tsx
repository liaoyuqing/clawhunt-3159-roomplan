import type { CSSProperties } from 'react'
import { STATUS_META, roomStatus, type FloorId, type Room } from '../domain/rooms'

interface FloorPlanProps {
  floor: FloorId
  rooms: Room[]
  matchedIds: Set<string>
  asOf: string
  onHover: (room: Room | null, rect?: DOMRect) => void
  onSelect: (room: Room) => void
}

export function FloorPlan({ floor, rooms, matchedIds, asOf, onHover, onSelect }: FloorPlanProps) {
  return (
    <div className="floor-plan" role="group" aria-label={`${floor} 楼层平面示意`} data-floor={floor}>
      <div className="floor-plan__corridor" aria-hidden="true">公共走廊</div>
      <div className="floor-plan__core" aria-hidden="true">电梯厅</div>
      {rooms.map((room) => {
        const status = roomStatus(room, asOf)
        const meta = STATUS_META[status]
        const dimmed = !matchedIds.has(room.id)
        const style: CSSProperties = {
          left: `${room.geometry.x}%`,
          top: `${room.geometry.y}%`,
          width: `${room.geometry.w}%`,
          height: `${room.geometry.h}%`,
          background: dimmed ? undefined : meta.color
        }
        return (
          <button
            key={room.id}
            type="button"
            className={`room-block${dimmed ? ' is-dimmed' : ''}`}
            style={style}
            data-room-id={room.id}
            data-status={status}
            data-dimmed={dimmed ? 'true' : 'false'}
            aria-label={`${room.id}，${room.areaSqm} 平方米，${meta.label}${dimmed ? '，不符合当前筛选' : ''}`}
            onMouseEnter={(event) => onHover(room, event.currentTarget.getBoundingClientRect())}
            onMouseLeave={() => onHover(null)}
            onFocus={(event) => onHover(room, event.currentTarget.getBoundingClientRect())}
            onBlur={() => onHover(null)}
            onClick={() => onSelect(room)}
          >
            <span className="room-block__id">{room.id}</span>
            <span className="room-block__area">{room.areaSqm}㎡</span>
            <span className="room-block__status">{dimmed ? '不符合筛选' : meta.short}</span>
          </button>
        )
      })}
    </div>
  )
}
