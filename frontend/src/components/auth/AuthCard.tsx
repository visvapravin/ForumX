import type { ReactNode } from 'react'
import { AuthBrand } from './AuthBrand'

type AuthCardProps = {
  title: string
  subtitle: string
  compact?: boolean
  children: ReactNode
}

export const AuthCard = ({ title, subtitle, compact = false, children }: AuthCardProps) => (
  <section
    className={[
      'w-full border border-[#20345b] bg-[#0b1426] shadow-[0_24px_76px_rgba(0,0,0,0.38)]',
      compact
        ? 'max-w-[490px] rounded-[18px] px-[38px] pb-[37px] pt-[37px]'
        : 'max-w-[490px] rounded-[18px] px-[38px] pb-[56px] pt-[49px]',
    ].join(' ')}
  >
    <AuthBrand compact={compact} />
    <header className={compact ? 'mt-[19px] text-center' : 'mt-[34px] text-center'}>
      <h1
        className={[
          'font-black leading-tight tracking-normal text-white [text-shadow:0_2px_0_rgba(54,91,164,0.8)]',
          compact ? 'text-[21px]' : 'text-[31px]',
        ].join(' ')}
      >
        {title}
      </h1>
      <p className={compact ? 'mt-[13px] text-[12px] text-[#8fb7ee]' : 'mt-[13px] text-[17px] text-[#8fb7ee]'}>
        {subtitle}
      </p>
    </header>
    {children}
  </section>
)
