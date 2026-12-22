import fs from 'node:fs'
import path from 'node:path'
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { AuthContext } from '@/lib/auth'

const session = vi.hoisted(() => ({ current: null as unknown }))

vi.mock('@/lib/auth', () => ({ getAuthContext: async () => session.current }))
vi.mock('@/lib/supabase/server', () => {
  const unreachable = () => {
    throw new Error('The database must not be reached before the access check')
  }
  return {
    isSupabaseConfigured: () => true,
    isSupabaseServiceRoleConfigured: () => true,
    createClient: unreachable,
    createAdminClient: unreachable,
    createStorageClient: unreachable,
  }
})

const user = { id: '00000000-0000-0000-0000-000000000002' }
const as = (over: Partial<AuthContext>) =>
  ({ user: null, profile: null, isAuthenticated: false, isActive: false, isAdmin: false, ...over }) as AuthContext

const ANONYMOUS = as({})
const STUDENT = as({ user: user as never, isAuthenticated: true, isActive: true })
const SUSPENDED = as({ user: user as never, isAuthenticated: true })

type Access = 'public' | 'member' | 'admin'

/** Who may call each handler. A new handler must be added here, or the inventory test fails. */
const ACCESS: Record<string, Record<string, Access>> = {
  'activity-logs': { GET: 'admin' },
  'admin/gdrive/auth': { GET: 'admin', DELETE: 'admin' },
  'admin/gdrive/callback': { GET: 'public' }, // redirects instead of answering in JSON
  'admin/gdrive/files': { GET: 'admin' },
  'admin/gdrive/import': { POST: 'admin' },
  'admin/gdrive/status': { GET: 'admin' },
  'admin/stats': { GET: 'admin' },
  'admin/upload': { POST: 'admin', DELETE: 'admin' },
  'admin/upload/sign': { POST: 'admin' },
  'admin/users': { GET: 'admin', PATCH: 'admin' },
  announcements: { GET: 'public', POST: 'admin', PUT: 'admin', DELETE: 'admin' },
  'auth/local': { GET: 'public', POST: 'public', DELETE: 'public' },
  categories: { GET: 'public', POST: 'admin', PUT: 'admin', DELETE: 'admin' },
  contact: { POST: 'public' },
  documents: { GET: 'public', POST: 'admin', DELETE: 'admin' },
  'documents/[id]': { GET: 'public', PUT: 'admin', DELETE: 'admin' },
  'download/[id]': { GET: 'member' },
  downloads: { GET: 'member' },
  favorites: { GET: 'member', POST: 'member', DELETE: 'member' },
  reports: { GET: 'admin', POST: 'public', PATCH: 'admin' },
  search: { GET: 'public' },
  stats: { GET: 'public' },
  tests: { GET: 'admin' },
}

const API_DIR = path.resolve(__dirname, '../src/app/api')

async function call(route: string, method: string) {
  const handlers = await import(/* @vite-ignore */ path.join(API_DIR, route, 'route.ts'))
  const request = new NextRequest(`http://localhost/api/${route}`, {
    method,
    ...(method === 'GET' ? {} : { body: '{}', headers: { 'content-type': 'application/json' } }),
  })
  return (await handlers[method](request, {
    params: Promise.resolve({ id: '00000000-0000-0000-0000-000000000099' }),
  })) as Response
}

const guarded = Object.entries(ACCESS).flatMap(([route, methods]) =>
  Object.entries(methods)
    .filter(([, access]) => access !== 'public')
    .map(([method, access]) => ({ route, method, access }))
)

beforeEach(() => {
  session.current = ANONYMOUS
})

test('every API handler has a declared access level', () => {
  const found = (fs.readdirSync(API_DIR, { recursive: true }) as string[])
    .filter((file) => path.basename(file) === 'route.ts')
    .flatMap((file) => {
      const route = path.dirname(file).split(path.sep).join('/')
      const source = fs.readFileSync(path.join(API_DIR, file), 'utf8')
      return [...source.matchAll(/export async function (GET|POST|PUT|PATCH|DELETE)\b/g)].map((m) => `${m[1]} ${route}`)
    })
  const declared = Object.entries(ACCESS).flatMap(([route, methods]) =>
    Object.keys(methods).map((method) => `${method} ${route}`)
  )
  expect(declared.sort()).toEqual(found.sort())
})

describe.each(guarded)('$method /api/$route', ({ route, method, access }) => {
  test('rejects an anonymous visitor', async () => {
    const response = await call(route, method)
    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ success: false, error: expect.any(String) })
  })

  test('rejects a suspended account', async () => {
    session.current = SUSPENDED
    expect((await call(route, method)).status).toBe(403)
  })

  test.runIf(access === 'admin')('rejects a student', async () => {
    session.current = STUDENT
    const response = await call(route, method)
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ success: false, error: expect.any(String) })
  })
})
