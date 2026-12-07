import { useEffect, useState } from 'react'
import { Info, MessageSquare } from 'lucide-react'
import { engagementService } from '../../services/engagementService'
import { platformMeta } from '../../lib/utils'

const field = 'block w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink-1'
const button = 'rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold text-primary hover:bg-hover disabled:opacity-50'
const panel = 'rounded-2xl border border-line bg-white'
const labels = { pending: 'Pending review', reviewed: 'Reviewed', unread: 'Unread', read: 'Read', resolved: 'Resolved' }
const actions = { pending: 'Return to review', reviewed: 'Mark reviewed', unread: 'Mark unread', read: 'Mark read', resolved: 'Resolve' }
const startQuery = { page: 1, limit: 20, q: '', platform: '', account_id: '', status: '' }
const CSV_MAX_BYTES = 256 * 1024

function Filter({ label, children, ...props }) {
  return (
    <label className="block text-xs font-semibold text-ink-2">
      {label}
      <select className={`${field} mt-1`} {...props}>{children}</select>
    </label>
  )
}

function ImportForm({ accounts, busy, runAction, service }) {
  const [accountId, setAccountId] = useState('')
  const [file, setFile] = useState(null)

  function submit(event) {
    event.preventDefault()
    const fileInput = event.currentTarget.elements.namedItem('csv')
    runAction('import', async () => {
      if (!accountId || !file) throw new Error('Select an account and a CSV file.')
      if (file.size > CSV_MAX_BYTES) throw new Error('CSV exceeds 256 KiB.')
      let csv
      try {
        csv = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
      } catch {
        throw new Error('Could not read the file as UTF-8 CSV.')
      }
      const { imported, duplicates } = await service.importCsv(accountId, csv)
      fileInput.value = ''
      setFile(null)
      return `${imported} imported; ${duplicates} duplicate${duplicates === 1 ? '' : 's'} skipped.`
    })
  }

  return (
    <details className={`${panel} p-4`}>
      <summary className="cursor-pointer text-sm font-semibold text-primary">Import CSV</summary>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <p className="text-sm text-ink-2">
          Import only records you’re authorized to store. Pick the account that the file belongs to.
          Existing records and their triage states are not overwritten.
        </p>
        <p className="text-sm text-ink-2">
          Use UTF-8, up to 100 data rows and 256 KiB. Header: <code className="break-all text-ink-1">external_id,author_name,content,occurred_at</code>.
          Use stable record IDs, quote fields containing commas or line breaks, and use UTC timestamps such as <code>2026-01-09T14:30:00Z</code>.
        </p>
        {accounts.length === 0 ? <p className="text-sm text-ink-1">Add a non-demo social account before importing.</p> : (
          <fieldset disabled={!!busy} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <Filter label="Import into account" value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
              <option value="">Choose an account</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.account_name} · {platformMeta(a.platform).label}</option>)}
            </Filter>
            <label className="text-xs font-semibold text-ink-2">
              CSV file
              <input type="file" name="csv" required accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className={`${field} mt-1 file:mr-2 file:font-semibold file:text-primary`} />
            </label>
            <button className={button} disabled={!file || !accountId}>{busy === 'import' ? 'Importing…' : 'Import'}</button>
          </fieldset>
        )}
      </form>
    </details>
  )
}

export function EngagementQueue({ kind, title, subtitle, itemLabel, icon: Icon }) {
  const service = engagementService[kind]
  const [query, setQuery] = useState(startQuery)
  const [search, setSearch] = useState('')
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    service.list(Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '')), controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        const lastPage = Math.max(1, Math.ceil(data.total / data.limit))
        if (query.page > lastPage) setQuery((current) => current === query ? { ...query, page: lastPage } : current)
        else setResult({ query, revision, data })
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ query, revision, error })
      })
    return () => controller.abort()
  }, [query, revision, service])

  const activeResult = result?.query === query && result.revision === revision ? result : null
  const data = result?.data
  const accounts = data?.accounts ?? []
  const platforms = [...new Set(accounts.map((a) => a.platform))]
  const filtered = query.q || query.platform || query.account_id || query.status
  const caps = data?.capabilities
  const forbidden = activeResult?.error?.status === 403

  function filter(values) {
    setQuery((current) => ({ ...current, ...values, page: 1 }))
  }

  async function runAction(key, callback) {
    setBusy(key)
    setNotice(null)
    try {
      setNotice({ message: await callback() })
      setRevision((current) => current + 1)
    } catch (error) {
      setNotice({ message: error.message, error: true })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-1">{title}</h1>
        <p className="mt-1 text-sm text-ink-2">{subtitle}</p>
      </header>

      <div className="flex items-start gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-sm text-ink-2">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>{data?.note || 'This is a local inbox. Provider sync and outbound replies are unavailable.'}</p>
      </div>

      {caps?.can_import_csv && <ImportForm accounts={accounts} busy={busy} runAction={runAction} service={service} />}
      {notice && <p role={notice.error ? 'alert' : 'status'} className="rounded-xl border border-line bg-surface p-3 text-sm text-ink-1">{notice.message}</p>}

      {!forbidden && (
        <form onSubmit={(e) => { e.preventDefault(); filter({ q: search.trim() }) }} className={`${panel} grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4`}>
          <div>
            <label htmlFor={`${kind}-search`} className="block text-xs font-semibold text-ink-2">Search</label>
            <span className="mt-1 flex gap-1">
              <input id={`${kind}-search`} type="search" className={field} value={search} maxLength={120} onChange={(e) => setSearch(e.target.value)} placeholder="Name or text" />
              <button className={button}>Apply</button>
            </span>
          </div>
          <Filter label="Platform" value={query.platform} onChange={(e) => filter({ platform: e.target.value, account_id: '' })}>
            <option value="">All platforms</option>
            {platforms.map((p) => <option key={p} value={p}>{platformMeta(p).label}</option>)}
          </Filter>
          <Filter label="Account" value={query.account_id} onChange={(e) => filter({ account_id: e.target.value })}>
            <option value="">All accounts</option>
            {accounts.filter((a) => !query.platform || a.platform === query.platform).map((a) => (
              <option key={a.id} value={a.id}>{a.account_name} · {platformMeta(a.platform).label}</option>
            ))}
          </Filter>
          <Filter label="Status" value={query.status} onChange={(e) => filter({ status: e.target.value })}>
            <option value="">All statuses</option>
            {data?.statuses.map((status) => <option key={status} value={status}>{labels[status]}</option>)}
          </Filter>
        </form>
      )}

      <section aria-label={`${title} records`} className={panel} aria-busy={!activeResult}>
        {!activeResult ? <p role="status" className="p-6 text-sm text-ink-2">Loading {itemLabel}…</p> : activeResult.error ? (
          <div className="flex flex-wrap items-center gap-3 p-6">
            <p role="alert" className="text-sm text-ink-1">{forbidden && kind === 'messages' ? 'Direct messages are restricted to administrators and editors.' : activeResult.error.message}</p>
            {!forbidden && <button type="button" className={button} onClick={() => setRevision((current) => current + 1)}>Retry</button>}
          </div>
        ) : !data.items.length ? (
          <div className="p-8 text-center">
            <Icon className="mx-auto mb-2 h-6 w-6 text-primary" aria-hidden="true" />
            <p className="font-semibold text-ink-1">{filtered ? `No matching ${itemLabel}` : `No ${itemLabel} imported`}</p>
            <p className="mt-1 text-sm text-ink-2">{filtered ? 'Try removing filters or changing your search.' : 'Administrators can import authorized records from CSV.'}</p>
            {filtered && <button type="button" className={`${button} mt-3`} onClick={() => { setSearch(''); setQuery(startQuery) }}>Clear filters</button>}
          </div>
        ) : (
          <>
            <ul>
              {data.items.map((item) => (
                <li className="border-b border-line p-4" key={item.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words font-semibold text-ink-1">{item.author_name}</p>
                      <p className="break-words text-xs text-ink-2">{platformMeta(item.platform).label} · {item.account_name}{item.handle && ` (${item.handle})`}</p>
                    </div>
                    <span className="rounded-full border border-line bg-active px-2.5 py-1 text-xs font-semibold text-ink-1">{labels[item.status]}</span>
                  </div>
                  <p className="my-2 whitespace-pre-wrap break-words text-sm text-ink-1">{item.content}</p>
                  <p className="text-xs text-ink-2">
                    <time dateTime={item.occurred_at}>{new Date(item.occurred_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>
                    {' · '}{item.source === 'admin_csv' ? 'Administrator CSV import' : item.source}
                  </p>
                  {caps?.can_triage && <div className="mt-3 flex flex-wrap gap-2">
                    {data.statuses.filter((status) => status !== item.status).map((status) => (
                      <button key={status} type="button" className={button} disabled={!!busy} onClick={() => runAction(item.id, async () => {
                        await service.setStatus(item.id, status)
                        return `Local status updated: ${labels[status]}.`
                      })}>{actions[status]}</button>
                    ))}
                  </div>}
                </li>
              ))}
            </ul>
            <nav aria-label="Queue pagination" className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-ink-2">
              <span>{data.total} {data.total === 1 ? itemLabel.slice(0, -1) : itemLabel} · Page {data.page} of {Math.ceil(data.total / data.limit)}</span>
              {data.total > data.limit && <div className="flex flex-wrap gap-2">
                <button type="button" className={button} disabled={data.page <= 1} onClick={() => setQuery({ ...query, page: data.page - 1 })}>Previous</button>
                <button type="button" className={button} disabled={data.page * data.limit >= data.total} onClick={() => setQuery({ ...query, page: data.page + 1 })}>Next</button>
              </div>}
            </nav>
          </>
        )}
      </section>
    </div>
  )
}

export default function Comments() {
  return <EngagementQueue kind="comments" title="Comments Management" subtitle="Review and resolve imported public comments." itemLabel="comments" icon={MessageSquare} />
}
