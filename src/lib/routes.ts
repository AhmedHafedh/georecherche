/** Pages behind a sign-in. The middleware protects them and robots.txt keeps search engines out. */
export const ADMIN_ROUTE_PREFIXES = [
  '/dashboard',
  '/resources',
  '/users',
  '/categories',
  '/announcements',
  '/logs',
  '/trash',
  '/reports',
] as const

export const STUDENT_ROUTE_PREFIXES = ['/profile', '/favorites', '/downloads'] as const
