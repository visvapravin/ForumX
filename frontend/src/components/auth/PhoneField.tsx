import { useState, useRef, useEffect } from 'react'
import { Phone, ChevronDown } from 'lucide-react'

type Country = {
  name: string
  code: string   // dial code e.g. "+91"
  iso: string    // ISO 3166-1 alpha-2 e.g. "IN"
  flag: string   // emoji flag
}

const COUNTRIES: Country[] = [
  { name: 'Afghanistan', code: '+93', iso: 'AF', flag: '🇦🇫' },
  { name: 'Albania', code: '+355', iso: 'AL', flag: '🇦🇱' },
  { name: 'Algeria', code: '+213', iso: 'DZ', flag: '🇩🇿' },
  { name: 'Argentina', code: '+54', iso: 'AR', flag: '🇦🇷' },
  { name: 'Australia', code: '+61', iso: 'AU', flag: '🇦🇺' },
  { name: 'Austria', code: '+43', iso: 'AT', flag: '🇦🇹' },
  { name: 'Bangladesh', code: '+880', iso: 'BD', flag: '🇧🇩' },
  { name: 'Belgium', code: '+32', iso: 'BE', flag: '🇧🇪' },
  { name: 'Brazil', code: '+55', iso: 'BR', flag: '🇧🇷' },
  { name: 'Canada', code: '+1', iso: 'CA', flag: '🇨🇦' },
  { name: 'Chile', code: '+56', iso: 'CL', flag: '🇨🇱' },
  { name: 'China', code: '+86', iso: 'CN', flag: '🇨🇳' },
  { name: 'Colombia', code: '+57', iso: 'CO', flag: '🇨🇴' },
  { name: 'Czech Republic', code: '+420', iso: 'CZ', flag: '🇨🇿' },
  { name: 'Denmark', code: '+45', iso: 'DK', flag: '🇩🇰' },
  { name: 'Egypt', code: '+20', iso: 'EG', flag: '🇪🇬' },
  { name: 'Ethiopia', code: '+251', iso: 'ET', flag: '🇪🇹' },
  { name: 'Finland', code: '+358', iso: 'FI', flag: '🇫🇮' },
  { name: 'France', code: '+33', iso: 'FR', flag: '🇫🇷' },
  { name: 'Germany', code: '+49', iso: 'DE', flag: '🇩🇪' },
  { name: 'Ghana', code: '+233', iso: 'GH', flag: '🇬🇭' },
  { name: 'Greece', code: '+30', iso: 'GR', flag: '🇬🇷' },
  { name: 'Hong Kong', code: '+852', iso: 'HK', flag: '🇭🇰' },
  { name: 'Hungary', code: '+36', iso: 'HU', flag: '🇭🇺' },
  { name: 'India', code: '+91', iso: 'IN', flag: '🇮🇳' },
  { name: 'Indonesia', code: '+62', iso: 'ID', flag: '🇮🇩' },
  { name: 'Iran', code: '+98', iso: 'IR', flag: '🇮🇷' },
  { name: 'Iraq', code: '+964', iso: 'IQ', flag: '🇮🇶' },
  { name: 'Ireland', code: '+353', iso: 'IE', flag: '🇮🇪' },
  { name: 'Israel', code: '+972', iso: 'IL', flag: '🇮🇱' },
  { name: 'Italy', code: '+39', iso: 'IT', flag: '🇮🇹' },
  { name: 'Japan', code: '+81', iso: 'JP', flag: '🇯🇵' },
  { name: 'Jordan', code: '+962', iso: 'JO', flag: '🇯🇴' },
  { name: 'Kenya', code: '+254', iso: 'KE', flag: '🇰🇪' },
  { name: 'South Korea', code: '+82', iso: 'KR', flag: '🇰🇷' },
  { name: 'Kuwait', code: '+965', iso: 'KW', flag: '🇰🇼' },
  { name: 'Malaysia', code: '+60', iso: 'MY', flag: '🇲🇾' },
  { name: 'Mexico', code: '+52', iso: 'MX', flag: '🇲🇽' },
  { name: 'Morocco', code: '+212', iso: 'MA', flag: '🇲🇦' },
  { name: 'Netherlands', code: '+31', iso: 'NL', flag: '🇳🇱' },
  { name: 'New Zealand', code: '+64', iso: 'NZ', flag: '🇳🇿' },
  { name: 'Nigeria', code: '+234', iso: 'NG', flag: '🇳🇬' },
  { name: 'Norway', code: '+47', iso: 'NO', flag: '🇳🇴' },
  { name: 'Pakistan', code: '+92', iso: 'PK', flag: '🇵🇰' },
  { name: 'Peru', code: '+51', iso: 'PE', flag: '🇵🇪' },
  { name: 'Philippines', code: '+63', iso: 'PH', flag: '🇵🇭' },
  { name: 'Poland', code: '+48', iso: 'PL', flag: '🇵🇱' },
  { name: 'Portugal', code: '+351', iso: 'PT', flag: '🇵🇹' },
  { name: 'Qatar', code: '+974', iso: 'QA', flag: '🇶🇦' },
  { name: 'Romania', code: '+40', iso: 'RO', flag: '🇷🇴' },
  { name: 'Russia', code: '+7', iso: 'RU', flag: '🇷🇺' },
  { name: 'Saudi Arabia', code: '+966', iso: 'SA', flag: '🇸🇦' },
  { name: 'Singapore', code: '+65', iso: 'SG', flag: '🇸🇬' },
  { name: 'South Africa', code: '+27', iso: 'ZA', flag: '🇿🇦' },
  { name: 'Spain', code: '+34', iso: 'ES', flag: '🇪🇸' },
  { name: 'Sri Lanka', code: '+94', iso: 'LK', flag: '🇱🇰' },
  { name: 'Sweden', code: '+46', iso: 'SE', flag: '🇸🇪' },
  { name: 'Switzerland', code: '+41', iso: 'CH', flag: '🇨🇭' },
  { name: 'Taiwan', code: '+886', iso: 'TW', flag: '🇹🇼' },
  { name: 'Tanzania', code: '+255', iso: 'TZ', flag: '🇹🇿' },
  { name: 'Thailand', code: '+66', iso: 'TH', flag: '🇹🇭' },
  { name: 'Turkey', code: '+90', iso: 'TR', flag: '🇹🇷' },
  { name: 'UAE', code: '+971', iso: 'AE', flag: '🇦🇪' },
  { name: 'Uganda', code: '+256', iso: 'UG', flag: '🇺🇬' },
  { name: 'Ukraine', code: '+380', iso: 'UA', flag: '🇺🇦' },
  { name: 'United Kingdom', code: '+44', iso: 'GB', flag: '🇬🇧' },
  { name: 'United States', code: '+1', iso: 'US', flag: '🇺🇸' },
  { name: 'Venezuela', code: '+58', iso: 'VE', flag: '🇻🇪' },
  { name: 'Vietnam', code: '+84', iso: 'VN', flag: '🇻🇳' },
]

type PhoneFieldProps = {
  label?: string
  error?: string
  name?: string
  compact?: boolean
}

export const PhoneField = ({
  label = 'Mobile number',
  error,
  name = 'phoneNumber',
  compact = false,
}: PhoneFieldProps) => {
  const [selected, setSelected] = useState<Country>(
    COUNTRIES.find((c) => c.iso === 'IN') ?? COUNTRIES[0],
  )
  const [digits, setDigits] = useState('')
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const filtered = search.trim()
    ? COUNTRIES.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.code.includes(search),
      )
    : COUNTRIES

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Focus search input when dropdown opens
  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 50)
    }
  }, [open])

  const handleDigits = (value: string) => {
    // Only allow digits, max 10
    const clean = value.replace(/\D/g, '').slice(0, 10)
    setDigits(clean)
  }

  const fullNumber = digits ? `${selected.code}${digits}` : ''

  return (
    <div className={compact ? 'block space-y-[8px]' : 'block space-y-[11px]'}>
      {/* Hidden input carries the full value for form submission */}
      <input name={name} type="hidden" value={fullNumber} />

      <span
        className={[
          'block font-extrabold text-[#7fa9df] [text-shadow:0_1px_0_rgba(48,91,158,0.7)]',
          compact ? 'text-[11px]' : 'text-[15px]',
        ].join(' ')}
      >
        {label}
      </span>

      <div className="relative flex gap-[6px]" ref={dropdownRef}>
        {/* Country selector button */}
        <button
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label="Select country code"
          className={[
            'flex shrink-0 items-center gap-[5px] border border-[#21395f] bg-[#080f20] text-[#c3d5f2] transition hover:border-[#2563eb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2563eb]',
            compact ? 'h-[37px] rounded-[7px] px-[10px] text-[11px]' : 'h-[55px] rounded-[11px] px-[13px] text-[14px]',
            open ? 'border-[#2563eb] ring-2 ring-[#2563eb]/20' : '',
          ].join(' ')}
          type="button"
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="text-[16px] leading-none">{selected.flag}</span>
          <span className="font-semibold text-[#9bbde0]">{selected.code}</span>
          <ChevronDown
            aria-hidden
            className={['text-[#5f7aa5] transition-transform', open ? 'rotate-180' : ''].join(' ')}
            size={compact ? 12 : 14}
          />
        </button>

        {/* Dropdown */}
        {open && (
          <div
            className="absolute left-0 top-full z-50 mt-[4px] w-[240px] overflow-hidden rounded-[10px] border border-[#21395f] bg-[#0b1426] shadow-[0_8px_32px_rgba(0,0,0,0.5)]"
            role="listbox"
          >
            {/* Search */}
            <div className="border-b border-[#1a2d4d] p-[8px]">
              <input
                ref={searchRef}
                className="w-full rounded-[6px] border border-[#21395f] bg-[#080f20] px-[10px] py-[6px] text-[11px] text-[#c3d5f2] outline-none placeholder:text-[#5f7aa5] focus:border-[#2563eb]"
                placeholder="Search country or code…"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* List */}
            <ul className="max-h-[200px] overflow-y-auto" role="presentation">
              {filtered.length === 0 ? (
                <li className="px-[12px] py-[8px] text-[11px] text-[#5f7aa5]">No results</li>
              ) : (
                filtered.map((country) => (
                  <li key={`${country.iso}-${country.code}`} role="option" aria-selected={selected.iso === country.iso}>
                    <button
                      className={[
                        'flex w-full items-center gap-[10px] px-[12px] py-[8px] text-left text-[11px] transition hover:bg-[#0f1f3d]',
                        selected.iso === country.iso ? 'bg-[#0f1f3d] text-[#5b9bff]' : 'text-[#c3d5f2]',
                      ].join(' ')}
                      type="button"
                      onClick={() => {
                        setSelected(country)
                        setOpen(false)
                        setSearch('')
                      }}
                    >
                      <span className="text-[15px] leading-none">{country.flag}</span>
                      <span className="flex-1 truncate">{country.name}</span>
                      <span className="shrink-0 font-semibold text-[#5f7aa5]">{country.code}</span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}

        {/* Number input */}
        <span
          className={[
            'flex flex-1 items-center border border-[#21395f] bg-[#080f20] text-[#7f9bc4] transition focus-within:border-[#2563eb] focus-within:ring-2 focus-within:ring-[#2563eb]/20',
            compact ? 'h-[37px] rounded-[7px] px-[13px]' : 'h-[55px] rounded-[11px] px-[15px]',
          ].join(' ')}
        >
          <Phone aria-hidden className="shrink-0 text-[#5f7aa5]" size={compact ? 14 : 20} />
          <input
            aria-invalid={Boolean(error)}
            aria-label="Phone number (10 digits)"
            autoComplete="tel-national"
            className={[
              'min-w-0 flex-1 border-0 bg-transparent text-[#c3d5f2] outline-none placeholder:text-[#8fa3c3]',
              compact ? 'ml-3 text-[11px]' : 'ml-4 text-[17px]',
            ].join(' ')}
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit number"
            type="text"
            value={digits}
            onChange={(e) => handleDigits(e.target.value)}
          />
          <span
            className={[
              'shrink-0 font-semibold tabular-nums',
              compact ? 'text-[10px]' : 'text-[12px]',
              digits.length === 10 ? 'text-[#4caf84]' : 'text-[#3a5070]',
            ].join(' ')}
          >
            {digits.length}/10
          </span>
        </span>
      </div>

      {error ? (
        <span className={compact ? 'block text-[11px] text-[#ff8f8f]' : 'block text-[13px] text-[#ff8f8f]'}>
          {error}
        </span>
      ) : null}
    </div>
  )
}
