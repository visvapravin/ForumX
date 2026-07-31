import { Search } from 'lucide-react'

export const SearchBar = () => (
  <label className="group flex h-[38px] min-w-0 flex-1 items-center gap-2.5 rounded-[12px] border border-[var(--border-color)] bg-[var(--bg-input)] px-4 text-[var(--text-secondary)] transition focus-within:border-[#3b82f6] focus-within:shadow-[0_0_0_4px_rgba(59,130,246,0.14)]">
    <Search aria-hidden="true" className="shrink-0 transition group-focus-within:text-[#3b82f6]" size={16} />
    <input
      className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]"
      placeholder="Search questions..."
      type="search"
    />
  </label>
)
