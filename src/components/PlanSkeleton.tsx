export function PlanSkeleton() {
  return (
    <div className="plan-skeleton" aria-busy="true" aria-live="polite">
      <p className="plan-skeleton__hint">平面图加载中…</p>
      <div className="plan-skeleton__grid">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="plan-skeleton__block" />
        ))}
      </div>
    </div>
  )
}
