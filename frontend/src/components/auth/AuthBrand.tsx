import logo from '../../assets/logo.jpeg'

type AuthBrandProps = {
  compact?: boolean
}

export const AuthBrand = ({ compact = false }: AuthBrandProps) => (
  <div className={compact ? 'flex items-center justify-center gap-2.5' : 'flex items-center justify-center gap-3'}>
    <img
      alt="ForumX"
      className={['shrink-0 bg-white object-cover', compact ? 'size-[34px]' : 'size-[50px]'].join(' ')}
      src={logo}
    />
    <span
      className={[
        'font-black leading-none tracking-normal text-white [text-shadow:0_2px_0_rgba(54,91,164,0.8)]',
        compact ? 'text-[20px]' : 'text-[30px]',
      ].join(' ')}
    >
      Forum<span className="text-[#3b7cff]">X</span>
    </span>
  </div>
)
