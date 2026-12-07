import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { campaignService } from '../../services/campaignService'
import { postService } from '../../services/postService'
import { useFetch } from '../../hooks/useFetch'
import { PageHeader, Card, CardHeader, LoadingState, ErrorState, EmptyState, StatCard, Badge, chartTooltipStyle, ChartHatch } from '../../components/common'
import { formatNumber, platformMeta } from '../../lib/utils'
import { Gauge, Megaphone, CalendarClock, CheckCircle2 } from 'lucide-react'


export default function CampaignPerformance() {
  const campaigns = useFetch(() => campaignService.list({}))
  const published = useFetch(() => postService.published({ limit: 100 }))
  const schedule = useFetch(() => postService.schedule({}))

  const items = campaigns.data?.items || []
  const pubs = published.data?.items || []
  const sched = schedule.data?.items || []

  const loading = campaigns.loading || published.loading || schedule.loading
  const error = campaigns.error || published.error || schedule.error

  const chartData = items.map((c) => {
    const cp = sched.filter((s) => s.campaign_id === c.id || s.campaign_name === c.name)
    return {
      name: c.name.length > 18 ? c.name.slice(0, 18) + '…' : c.name,
      scheduled: cp.length,
      published: cp.filter((s) => s.status === 'published').length,
      failed: cp.filter((s) => s.status === 'failed').length,
    }
  })

  const totals = {
    campaigns: items.length,
    active: items.filter((c) => c.status === 'active').length,
    scheduled: sched.length,
    published: pubs.length,
  }

  return (
    <div>
      <PageHeader title="Campaign Performance" subtitle="Delivery status of scheduled campaign content" />

      {loading ? <Card><LoadingState /></Card>
        : error ? <Card><ErrorState message={error.message} onRetry={() => { campaigns.reload(); published.reload(); schedule.reload() }} /></Card>
        : items.length === 0 ? <Card><EmptyState title="No campaigns" hint="Create campaigns to track performance." /></Card>
        : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard icon={Megaphone} label="Total Campaigns" value={totals.campaigns} tone="navy" />
              <StatCard icon={CheckCircle2} label="Active" value={totals.active} tone="green" />
              <StatCard icon={CalendarClock} label="Scheduled Posts" value={totals.scheduled} tone="flag" />
              <StatCard icon={Gauge} label="Published" value={totals.published} tone="blue" />
            </div>

            <Card>
              <CardHeader title="Delivery by Campaign" subtitle="Scheduled vs published vs failed" />
              <div className="h-80 p-4">
                {chartData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} interval={0} angle={-20} textAnchor="end" height={50} />
                      <YAxis tick={{ fontSize: 10, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--color-hover)' }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} iconSize={8} />
                      <defs><ChartHatch id="campaign-failed" fill="var(--color-surface)" /></defs>
                      <Bar dataKey="scheduled" fill="var(--color-light)" stroke="var(--color-primary)" name="Scheduled" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="published" fill="var(--color-primary)" name="Published" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="failed" fill="url(#campaign-failed)" stroke="var(--color-ink-1)" name="Failed" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <EmptyState title="No campaign data" />}
              </div>
            </Card>

            <Card>
              <CardHeader title="Campaign Status" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-[10px] font-bold uppercase tracking-wider text-ink-2">
                      <th className="px-5 py-3">Campaign</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Scheduled</th>
                      <th className="px-4 py-3 text-right">Published</th>
                      <th className="px-4 py-3 text-right">Failed</th>
                      <th className="px-4 py-3">Platforms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((c) => {
                      const cp = sched.filter((s) => s.campaign_id === c.id || s.campaign_name === c.name)
                      return (
                        <tr key={c.id} className="border-b border-line/60">
                          <td className="px-5 py-3 font-bold text-ink-1">{c.name}</td>
                          <td className="px-4 py-3"><Badge tone={c.status === 'active' ? 'green' : c.status === 'archived' ? 'slate' : 'amber'} className="capitalize">{c.status}</Badge></td>
                          <td className="px-4 py-3 text-right text-ink-2">{cp.length}</td>
                          <td className="px-4 py-3 text-right text-primary font-semibold">{cp.filter((s) => s.status === 'published').length}</td>
                          <td className="px-4 py-3 text-right text-ink-1 font-semibold">{cp.filter((s) => s.status === 'failed').length}</td>
                          <td className="px-4 py-3 text-[11px] text-ink-2">{(c.platforms || []).map((p) => platformMeta(p).label).join(', ') || '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
    </div>
  )
}
