// Small JSON fetch helper. Throws an Error with .errors (field messages) and .status.
export async function api(path, { method = 'GET', body, form } = {}) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    })
  } catch {
    const e = new Error('We could not reach our server. Check your connection and try again.')
    e.status = 0
    throw e
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) {
    const e = new Error(data.message || 'Something went wrong. Please try again.')
    e.status = res.status
    e.errors = data.errors || {}
    throw e
  }
  return data
}
