import { useState } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, Megaphone, Users } from 'lucide-react'
import { campaignService } from '../../services/campaignService'
import { useFetch } from '../../hooks/useFetch'
import {
  PageHeader, Card, Button, Badge, Input, Textarea, Select, Field, Modal,
  LoadingState, ErrorState, EmptyState, Avatar, ConfirmDialog,
} from '../../components/common'
import { formatDate, formatNumber } from '../../lib/utils'
import { ALL_PLATFORMS, PLATFORM_LIMITS } from '../../constants/platforms'

const STATUS_TONE = { draft: 'slate', active: 'green', paused: 'amber', completed: 'blue', archived: 'slate' }
const schema = z.object({
  name: z.string().min(3, 'Name required'),
  description: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
  status: z.string(),
  platforms: z.array(z.string()),
  budget: z.string().optional(),
})

export default function Campaigns() {
  const [status, setStatus] = useState('')
  const [modal, setModal] = useState(null) // 'create' | campaign
  const [deleteId, setDeleteId] = useState(null)
  const [busy, setBusy] = useState(null)

  const { data, loading, error, reload } = useFetch(
    () => campaignService.list({ status: status || undefined }),
    {}, { deps: [status] },
  )
  const items = data?.items || []

  const doDelete = async () => {
    setBusy(deleteId)
    try {
      await campaignService.remove(deleteId)
      toast.success('Campaign removed')
      setDeleteId(null); reload()
    } catch (e) { toast.error(e.message) } finally { setBusy(null) }
  }

  return (
    <div>
      <PageHeader
        title="Campaign Overview"
        subtitle="Group posts into coordinated campaigns"
        actions={<Button icon={Plus} onClick={() => setModal('create')}>New Campaign</Button>}
      />

      <div className="mb-5 flex gap-1.5">
        {['', 'draft', 'active', 'paused', 'completed', 'archived'].map((s) => (
          <button key={s} onClick={() => setStatus(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${status === s ? 'bg-active text-ink-1' : 'bg-surface text-ink-2 hover:bg-hover hover:text-ink-1'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? <Card><LoadingState /></Card>
        : error ? <Card><ErrorState message={error.message} onRetry={reload} /></Card>
        : items.length === 0 ? <Card><EmptyState title="No campaigns" hint="Create a campaign to group related posts." action={<Button size="sm" icon={Plus} onClick={() => setModal('create')}>New Campaign</Button>} /></Card>
        : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card hover className="flex h-full flex-col p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-hover text-ink-1">
                      <Megaphone className="h-5 w-5" />
                    </div>
                    <Badge tone={STATUS_TONE[c.status] || 'slate'} className="capitalize">{c.status}</Badge>
                  </div>
                  <h3 className="mt-3 font-bold text-ink-1">{c.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-2">{c.description || 'No description'}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(c.platforms || []).map((p) => <Badge key={p} tone="slate" className="capitalize">{PLATFORM_LIMITS[p]?.label || p}</Badge>)}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    {[
                      ['Posts', formatNumber(c.posts_count)],
                      ['Start', formatDate(c.start_date)],
                      ['End', formatDate(c.end_date)],
                    ].map(([l, v]) => (
                      <div key={l} className="rounded-xl bg-background px-2 py-2">
                        <p className="truncate text-xs font-extrabold text-ink-1">{v}</p>
                        <p className="text-[9px] font-bold uppercase tracking-wide text-ink-2">{l}</p>
                      </div>
                    ))}
                  </div>
                  {c.budget && <p className="mt-2 text-[11px] font-semibold text-ink-2">Budget: ${Number(c.budget).toLocaleString()}</p>}
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                    <span className="flex items-center gap-1.5 text-[11px] text-ink-2"><Users className="h-3.5 w-3.5" />{c.created_by_name || 'System'}</span>
                    <div className="flex gap-1">
                      <button onClick={() => setModal(c)} className="rounded-lg p-1.5 text-ink-2 hover:bg-hover hover:text-primary"><Pencil className="h-4 w-4" /></button>
                      <button onClick={() => setDeleteId(c.id)} className="rounded-lg p-1.5 text-ink-2 hover:bg-hover hover:text-ink-1"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

      <CampaignModal campaign={modal === 'create' ? null : modal} open={!!modal} onClose={() => setModal(null)} onDone={() => { setModal(null); reload() }} />
      <ConfirmDialog open={!!deleteId} onClose={() => setDeleteId(null)} danger
        title="Delete campaign?" message="Campaigns with linked posts are archived instead of deleted."
        confirmLabel="Delete" loading={busy === deleteId} onConfirm={doDelete} />
    </div>
  )
}

function CampaignModal({ campaign, open, onClose, onDone }) {
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: campaign?.name || '', description: campaign?.description || '',
      start_date: campaign?.start_date || '', end_date: campaign?.end_date || '',
      status: campaign?.status || 'draft',
      platforms: campaign?.platforms || [], budget: campaign?.budget ?? '',
    },
  })
  const platforms = watch('platforms') || []

  const togglePlatform = (p) => {
    setValue('platforms', platforms.includes(p) ? platforms.filter((x) => x !== p) : [...platforms, p], { shouldDirty: true })
  }

  const submit = async (v) => {
    try {
      const payload = { ...v, budget: v.budget || null }
      if (campaign) await campaignService.update(campaign.id, payload)
      else await campaignService.create(payload)
      toast.success(campaign ? 'Campaign updated' : 'Campaign created')
      onDone()
    } catch (e) { toast.error(e.message) }
  }

  return (
    <Modal open={open} onClose={onClose} title={campaign ? 'Edit Campaign' : 'New Campaign'} wide>
      <form onSubmit={handleSubmit(submit)} className="grid gap-4 sm:grid-cols-2">
        <Field label="Campaign name" error={errors.name?.message} required>
          <Input {...register('name')} placeholder="e.g. Youth Employment Drive" />
        </Field>
        <Field label="Status">
          <Select {...register('status')}>
            {['draft', 'active', 'paused', 'completed', 'archived'].map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
          </Select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Description">
            <Textarea rows={3} {...register('description')} placeholder="Campaign goals and messaging…" />
          </Field>
        </div>
        <Field label="Start date"><Input type="date" {...register('start_date')} /></Field>
        <Field label="End date"><Input type="date" {...register('end_date')} /></Field>
        <Field label="Budget (USD)"><Input type="number" step="0.01" {...register('budget')} placeholder="Optional" /></Field>
        <Field label="Target platforms">
          <div className="flex flex-wrap gap-1.5 pt-1">
            {ALL_PLATFORMS.map((p) => (
              <button type="button" key={p} onClick={() => togglePlatform(p)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${platforms.includes(p) ? 'border-primary bg-active text-ink-1' : 'border-line text-ink-2 hover:border-primary hover:bg-hover hover:text-ink-1'}`}>
                {PLATFORM_LIMITS[p].label}
              </button>
            ))}
          </div>
        </Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="outline" type="button" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isSubmitting}>{campaign ? 'Save changes' : 'Create campaign'}</Button>
        </div>
      </form>
    </Modal>
  )
}
