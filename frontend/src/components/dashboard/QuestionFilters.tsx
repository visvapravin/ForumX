const filters = ['Newest', 'Active', 'Trending']

export const QuestionFilters = () => (
  <div className="flex flex-wrap gap-3" role="tablist" aria-label="Question filters">
    {filters.map((filter, index) => (
      <button
        aria-selected={index === 0}
        className={[
          'h-[42px] rounded-[18px] px-5 text-[15px] font-semibold transition',
          index === 0
            ? 'bg-[#2563eb] text-white shadow-[0_12px_28px_rgba(37,99,235,0.22)]'
            : 'border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#3b82f6] hover:text-[var(--text-primary)]',
        ].join(' ')}
        key={filter}
        role="tab"
        type="button"
      >
        {filter}
      </button>
    ))}
  </div>
)
