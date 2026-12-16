/** Photos that could not be sent are kept in the browser and sent when the connection returns. */
export interface QueuedScan {
  id?: number
  farmId: string
  consentShare: boolean
  /** 'yes', 'no' or '' for not sure. */
  sudden?: string
  spreading?: string
  image: Blob
  savedAt: number
}

function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('agrosentinel', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('scans', { keyPath: 'id', autoIncrement: true })
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const transaction = open.result.transaction('scans', mode)
      const request = run(transaction.objectStore('scans'))
      transaction.oncomplete = () => { resolve(request.result); open.result.close() }
      transaction.onerror = () => reject(transaction.error)
    }
  })
}

export const queueScan = (scan: QueuedScan) => store('readwrite', (s) => s.add(scan))
export const queuedScans = () => store<QueuedScan[]>('readonly', (s) => s.getAll())
const forget = (id: number) => store('readwrite', (s) => s.delete(id))

export function scanForm(scan: Omit<QueuedScan, 'savedAt' | 'id'>) {
  const form = new FormData()
  form.set('farmId', scan.farmId)
  if (scan.consentShare) form.set('consentShare', 'on')
  if (scan.sudden) form.set('sudden', scan.sudden)
  if (scan.spreading) form.set('spreading', scan.spreading)
  form.set('image', scan.image, 'leaf.jpg')
  return form
}

/** Sends what is waiting, oldest first. Stops on the first failure that may succeed later. */
export async function sendQueued(): Promise<number> {
  let sent = 0
  for (const scan of await queuedScans()) {
    const response = await fetch('/api/scans', { method: 'POST', body: scanForm(scan) }).catch(() => null)
    if (!response || response.status === 401 || response.status === 429 || response.status >= 500) break
    // Accepted, or refused for good (deleted plot, bad file): either way it leaves the queue.
    await forget(scan.id!)
    if (response.ok) sent++
  }
  return sent
}
