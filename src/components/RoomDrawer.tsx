import { Button, Drawer, Tag } from 'tdesign-react'
import { STATUS_META, formatPriceCents, roomStatus, type Room } from '../domain/rooms'

interface RoomDrawerProps {
  room: Room | null
  asOf: string
  onClose: () => void
}

export function RoomDrawer({ room, asOf, onClose }: RoomDrawerProps) {
  const status = room ? roomStatus(room, asOf) : null
  return (
    <Drawer
      visible={room !== null}
      header={room ? `房源详情 · ${room.id}` : '房源详情'}
      size="440px"
      onClose={onClose}
      footer={
        <Button variant="outline" onClick={onClose}>
          关闭
        </Button>
      }
    >
      {room && status ? (
        <div className="drawer-body" data-drawer-room={room.id}>
          <div className="drawer-body__title">
            <span className="drawer-body__id">{room.id}</span>
            <Tag variant="light" style={{ background: `${STATUS_META[status].color}1f`, color: STATUS_META[status].color }}>
              {STATUS_META[status].label}
            </Tag>
          </div>
          <dl className="drawer-body__fields">
            <div><dt>楼层</dt><dd>{room.floor}</dd></div>
            <div><dt>房源类型</dt><dd>{room.kind === 'office' ? '独立办公室' : '工位区'}</dd></div>
            <div><dt>面积</dt><dd>{room.areaSqm}㎡</dd></div>
            <div><dt>朝向</dt><dd>{room.facing}</dd></div>
            <div><dt>工位数</dt><dd>{room.workstations}</dd></div>
            <div><dt>目录价</dt><dd>{formatPriceCents(room.listPriceCents)}</dd></div>
            <div><dt>当前租户</dt><dd>{room.tenant ?? '—'}</dd></div>
            <div><dt>合同到期</dt><dd>{room.leaseEnd ?? '—'}</dd></div>
          </dl>
          <p className="drawer-body__note">
            合同、带看记录与租户联系人等详情数据待接入，本原型只展示侧栏骨架。
          </p>
        </div>
      ) : null}
    </Drawer>
  )
}
