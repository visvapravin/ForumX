import logo from '../../assets/logo.jpeg'

type AuthBrandProps = {
  compact?: boolean
}

export const AuthBrand = ({ compact = false }: AuthBrandProps) => (
  <div className={compact ? 'flex items-center justify-center gap-2.5' : 'flex items-center justify-center gap-3'}>
    <div
      className={[
        'flex shrink-0 items-center justify-center rounded-full bg-[#2563eb] shadow-[0_4px_14px_rgba(37,99,235,0.4)]',
        compact ? 'size-[40px]' : 'size-[56px]',
      ].join(' ')}
    >
      <img
        alt="ForumX"
        className={[
          'rounded-full object-cover',
          compact ? 'size-[28px]' : 'size-[40px]',
        ].join(' ')}
        src={logo}
      />
    </div>
    <span
      className={[
        'font-black leading-none tracking-tight text-white',
        compact ? 'text-[24px]' : 'text-[34px]',
      ].join(' ')}
      style={{ fontFamily: "'Nunito', sans-serif" }}
    >
      Forum<span className="text-[#2563eb]">X</span>
    </span>
  </div>
)
