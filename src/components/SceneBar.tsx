import { Button } from 'tdesign-react'

export type Scene = 'normal' | 'loading' | 'plan-error' | 'api-error' | 'empty-floor'

const SCENES: { value: Scene; label: string }[] = [
  { value: 'normal', label: '正常' },
  { value: 'loading', label: '平面图加载中' },
  { value: 'plan-error', label: '平面图加载失败' },
  { value: 'api-error', label: '房源数据报错' },
  { value: 'empty-floor', label: '楼层空态' }
]

interface SceneBarProps {
  scene: Scene
  onChange: (scene: Scene) => void
}

export function SceneBar({ scene, onChange }: SceneBarProps) {
  return (
    <section className="scene-bar" aria-label="原型状态演示">
      <div className="scene-bar__label">
        <strong>原型状态演示</strong>
        <span>仅用于呈现异常与空态画板，不改变业务数据。</span>
      </div>
      <div className="scene-bar__actions">
        {SCENES.map((item) => (
          <Button
            key={item.value}
            size="small"
            variant={scene === item.value ? 'base' : 'outline'}
            theme={scene === item.value ? 'primary' : 'default'}
            data-scene={item.value}
            onClick={() => onChange(item.value)}
          >
            {item.label}
          </Button>
        ))}
      </div>
    </section>
  )
}
