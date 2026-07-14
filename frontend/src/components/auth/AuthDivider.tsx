type AuthDividerProps = {
  compact?: boolean
}

export const AuthDivider = ({ compact = false }: AuthDividerProps) => (
  <div className={compact ? 'my-[21px] flex items-center gap-3' : 'my-[37px] flex items-center gap-4'}>
    <span className="h-px flex-1 bg-[#213557]" />
    <span className={compact ? 'text-[10px] font-medium text-[#5573a1]' : 'text-[13px] font-medium text-[#5573a1]'}>
      OR
    </span>
    <span className="h-px flex-1 bg-[#213557]" />
  </div>
)
