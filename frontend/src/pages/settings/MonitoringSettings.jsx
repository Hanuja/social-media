import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Save, Radio } from 'lucide-react'
import { monitoringService } from '../../services/monitoringService'
import { settingsService } from '../../services/settingsService'
import { useFetch } from '../../hooks/useFetch'
import { PageHeader, Card, CardHeader, Button, Toggle, LoadingState, ErrorState } from '../../components/common'

export default function MonitoringSettings() {
  const { data, loading, error, reload } = useFetch(() => monitoringService.syncStatus())
  const { register, handleSubmit, watch, setValue, formState: { isSubmitting } } = useForm({
    defaultValues: { auto_sync: true, notify_new_mentions: true, notify_approvals: true, notify_keyword_alerts: true, frequency_hours: 6 },
  })

  useEffect(() => {
    if (!data) return
    const s = data.settings || {}
    setValue('auto_sync', s.monitoring_auto_sync !== '0')
    setValue('notify_new_mentions', s.monitoring_notify_mentions !== '0')
    setValue('notify_approvals', s.monitoring_notify_approvals !== '0')
    setValue('notify_keyword_alerts', s.monitoring_notify_keywords !== '0')
    setValue('frequency_hours', Number(s.monitoring_frequency_hours) || 6)
  }, [data, setValue])

  const submit = async (v) => {
    try {
      await settingsService.update({
        monitoring_auto_sync: v.auto_sync ? '1' : '0',
        monitoring_notify_mentions: v.notify_new_mentions ? '1' : '0',
        monitoring_notify_approvals: v.notify_approvals ? '1' : '0',
        monitoring_notify_keywords: v.notify_keyword_alerts ? '1' : '0',
        monitoring_frequency_hours: String(v.frequency_hours),
      })
      toast.success('Monitoring settings saved')
    } catch (e) { toast.error(e.message) }
  }

  const caps = data?.platforms || {}
  const platformRows = Object.entries(caps).map(([p, c]) => ({
    platform: p,
    label: p.charAt(0).toUpperCase() + p.slice(1),
    canSync: c.sync,
    note: c.note,
  }))

  return (
    <div>
      <PageHeader title="Monitoring Settings" subtitle="Keywords, leaders and sync behaviour" />

      {loading ? <Card><LoadingState /></Card>
        : error ? <Card><ErrorState message={error.message} onRetry={reload} /></Card>
        : (
          <form onSubmit={handleSubmit(submit)} className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <CardHeader title="Sync behaviour" icon={Radio} subtitle="How the monitoring service runs" />
              <div className="space-y-4">
                <Toggle label="Automatic synchronization" description="Periodically sync posts from connected platforms" checked={watch('auto_sync')} onChange={(e) => setValue('auto_sync', e.target.checked)} />
                <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-ink-1">Sync frequency</p>
                    <p className="text-[11px] text-ink-2">Hours between monitoring runs</p>
                  </div>
                  <select {...register('frequency_hours')} className="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink-1 outline-none focus:border-primary">
                    {[1, 2, 6, 12, 24].map((h) => <option key={h} value={h}>Every {h}h</option>)}
                  </select>
                </div>
                <Toggle label="Notify on new public mentions" description="Alert when monitored content is detected" checked={watch('notify_new_mentions')} onChange={(e) => setValue('notify_new_mentions', e.target.checked)} />
                <Toggle label="Notify on approval requests" description="Alert when posts need review" checked={watch('notify_approvals')} onChange={(e) => setValue('notify_approvals', e.target.checked)} />
                <Toggle label="Notify on keyword alerts" description="Alert when tracked keywords are mentioned" checked={watch('notify_keyword_alerts')} onChange={(e) => setValue('notify_keyword_alerts', e.target.checked)} />
              </div>
            </Card>

            <div className="space-y-6">
              <Card className="p-6">
                <CardHeader title="Platform monitoring capability" subtitle="What the backend can actually sync" />
                <div className="space-y-2.5">
                  {platformRows.map((p) => (
                    <div key={p.platform} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
                      <span className={`h-2.5 w-2.5 rounded-full ${p.canSync ? 'bg-primary' : 'bg-line'}`} />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-ink-1 capitalize">{p.label}</p>
                        <p className="text-[10px] text-ink-2">{p.note || (p.canSync ? 'Sync supported' : 'Sync not supported by platform API')}</p>
                      </div>
                      <span className={`rounded-lg px-2 py-1 text-[10px] font-bold ${p.canSync ? 'bg-active text-ink-1' : 'bg-background text-ink-2'}`}>
                        {p.canSync ? 'SYNC' : 'READ-ONLY'}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>

              <div className="flex justify-end">
                <Button type="submit" icon={Save} loading={isSubmitting}>Save monitoring settings</Button>
              </div>
            </div>
          </form>
        )}
    </div>
  )
}
