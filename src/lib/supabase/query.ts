/** PostgREST error code returned when the requested range starts after the last row. */
const RANGE_NOT_SATISFIABLE = 'PGRST103'

/** Default row cap applied by PostgREST to a single response. */
const POSTGREST_MAX_ROWS = 1000

/**
 * Run a counted query for one page. A page past the end is an empty page with the real total,
 * not an error: deleting the last row of the last page must not break the listing.
 */
export async function fetchPage<Q extends { range(from: number, to: number): PromiseLike<any> }>(
  query: Q,
  offset: number,
  limit: number
): Promise<Awaited<ReturnType<Q['range']>>> {
  const result = await query.range(offset, offset + limit - 1)
  if (result.error?.code !== RANGE_NOT_SATISFIABLE) return result

  const firstRow = await query.range(0, 0)
  return firstRow.error ? firstRow : { ...firstRow, data: [] }
}

/**
 * Read every row of a query in batches, because a single response is silently cut at 1000 rows.
 * The query must have a stable order.
 */
export async function fetchAllRows<T, E>(
  buildQuery: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: E | null }>
): Promise<{ data: T[]; error: E | null }> {
  const rows: T[] = []
  for (let from = 0; ; from += POSTGREST_MAX_ROWS) {
    const { data, error } = await buildQuery(from, from + POSTGREST_MAX_ROWS - 1)
    if (error) return { data: rows, error }
    rows.push(...(data ?? []))
    if (!data || data.length < POSTGREST_MAX_ROWS) return { data: rows, error: null }
  }
}
