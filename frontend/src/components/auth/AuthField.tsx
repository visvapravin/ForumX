import type { ComponentType, InputHTMLAttributes } from 'react'
import { Eye } from 'lucide-react'

type AuthFieldProps = {
  label: string
  icon: ComponentType<{ size?: number; className?: string; 'aria-hidden'?: boolean }>
  showPasswordToggle?: boolean
  compact?: boolean
} & InputHTMLAttributes<HTMLInputElement>

export const AuthField = ({
  label,
  icon: Icon,
  showPasswordToggle = false,
  compact = false,
  ...inputProps
}: AuthFieldProps) => (
  <label className={compact ? 'block space-y-[8px]' : 'block space-y-[11px]'}>
    <span
      className={[
        'block font-extrabold text-[#7fa9df] [text-shadow:0_1px_0_rgba(48,91,158,0.7)]',
        compact ? 'text-[11px]' : 'text-[15px]',
      ].join(' ')}
    >
      {label}
    </span>
    <span
      className={[
        'flex items-center border border-[#21395f] bg-[#080f20] text-[#7f9bc4] transition focus-within:border-[#377cff] focus-within:ring-2 focus-within:ring-[#377cff]/20',
        compact ? 'h-[37px] rounded-[7px] px-[13px]' : 'h-[55px] rounded-[11px] px-[15px]',
      ].join(' ')}
    >
      <Icon aria-hidden={true} className="shrink-0 text-[#5f7aa5]" size={compact ? 14 : 20} />
      <input
        className={[
          'min-w-0 flex-1 border-0 bg-transparent text-[#c3d5f2] outline-none placeholder:text-[#8fa3c3]',
          compact ? 'ml-3 text-[11px]' : 'ml-4 text-[17px]',
        ].join(' ')}
        {...inputProps}
      />
      {showPasswordToggle ? (
        <button
          aria-label="Show password"
          className="ml-3 inline-flex size-7 items-center justify-center rounded-md text-[#5f7aa5] transition hover:text-[#9bb9e6]"
          type="button"
        >
          <Eye aria-hidden="true" size={compact ? 13 : 18} />
        </button>
      ) : null}
    </span>
  </label>
)
