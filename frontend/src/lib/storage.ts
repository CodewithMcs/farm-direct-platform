/** localStorage that falls back to memory when the browser blocks it (private mode, tests). */
const memory = new Map<string, string>()

export const storage = {
  get<T>(key: string): T | null {
    let raw: string | null | undefined
    try { raw = localStorage.getItem(key) } catch { raw = undefined }
    raw ??= memory.get(key) ?? null
    try { return raw ? (JSON.parse(raw) as T) : null } catch { return null }
  },
  set(key: string, value: unknown) {
    const raw = JSON.stringify(value)
    memory.set(key, raw)
    try { localStorage.setItem(key, raw) } catch { /* memory copy is enough */ }
  },
  remove(key: string) {
    memory.delete(key)
    try { localStorage.removeItem(key) } catch { /* nothing to remove */ }
  },
}
