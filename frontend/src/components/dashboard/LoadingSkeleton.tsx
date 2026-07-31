export const LoadingSkeleton = () => (
  <div className="space-y-4" aria-label="Loading dashboard">
    {Array.from({ length: 2 }).map((_, index) => (
      <div
        className="h-[270px] animate-pulse rounded-[22px] border border-[var(--border-color)] bg-[var(--bg-card)]"
        key={index}
      />
    ))}
  </div>
)
