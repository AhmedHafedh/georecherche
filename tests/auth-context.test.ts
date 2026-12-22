import { expect, test, vi } from 'vitest'

vi.mock('next/headers', () => ({
  cookies: async () => {
    throw new Error('DYNAMIC_SERVER_USAGE')
  },
}))

test('getAuthContext lets the « dynamic page » signal of Next.js through', async () => {
  const { getAuthContext } = await import('@/lib/auth')
  await expect(getAuthContext()).rejects.toThrow('DYNAMIC_SERVER_USAGE')
})
