import defaultAvatar from '../../assets/default-avatar.png'

type UserAvatarProps = {
  name: string
  size?: 'sm' | 'md' | 'lg'
}

const sizeClasses = {
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-12',
}

export const UserAvatar = ({ name, size = 'md' }: UserAvatarProps) => (
  <span
    aria-label={name}
    className={`${sizeClasses[size]} inline-flex shrink-0 overflow-hidden rounded-full bg-[#dde8f0]`}
    title={name}
  >
    <img
      alt={name}
      className="size-full object-cover"
      src={defaultAvatar}
    />
  </span>
)
