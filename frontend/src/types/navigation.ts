import type { LucideIcon } from 'lucide-react'
import type { RoutePath } from '../routes/routePaths'

export type NavigationItem = {
  label: string
  path: RoutePath
  icon: LucideIcon
}
