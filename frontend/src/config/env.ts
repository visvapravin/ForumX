export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api',
  defaultTenantSlug: import.meta.env.VITE_DEFAULT_TENANT_SLUG ?? 'default',
  googleClientId: import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '',
} as const
