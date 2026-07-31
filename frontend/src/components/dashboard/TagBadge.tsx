type TagBadgeProps = {
  label: string
}

export const TagBadge = ({ label }: TagBadgeProps) => (
  <span
    className="inline-flex h-6 items-center rounded-2xl px-3 text-[11px] font-semibold transition"
    style={{
      border: '1px solid rgba(59,130,246,0.4)',
      background: 'rgba(59,130,246,0.1)',
      color: 'var(--accent)',
    }}
  >
    {label}
  </span>
)
