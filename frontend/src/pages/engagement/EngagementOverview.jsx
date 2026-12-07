import { HeartHandshake, Info } from 'lucide-react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { dashboardService } from '../../services/dashboardService'
import { useFetch } from '../../hooks/useFetch'
import { PageHeader, Card, StatCard, LoadingState, ErrorState, Badge, chartTooltipStyle, ChartHatch } from '../../components/common'
import { formatNumber, platformMeta } from '../../lib/utils'
import { Heart, MessageCircle, Share2, Eye } from 'lucide-react'


export default function EngagementOverview() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.analytics({ days: 30 }))

  const byPlatform = (data?.engagement_by_platform || []).map((p) => ({
    name: platformMeta(p.platform).label,
    likes: Number(p.likes), comments: Number(p.comments), shares: Number(p.shares), impressions: Number(p.impressions),
  }))
  const totals = byPlatform.reduce((acc, p) => ({
    likes: acc.likes + p.likes, comments: acc.comments + p.comments,
    shares: acc.shares + p.shares, impressions: acc.impressions + p.impressions,
  }), { likes: 0, comments: 0, shares: 0, impressions: 0 })

  return (
    <div>
      <PageHeader title="Engagement Overview" subtitle="Aggregated likes, comments, shares & views from authorized data" />

      <div className="mb-5 flex items-start gap-2 rounded-2xl border border-line bg-hover px-4 py-3 text-xs text-ink-1">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>Metrics reflect only what platform APIs expose for connected accounts. Unavailable metrics are omitted rather than estimated.</p>
      </div>

      {loading ? <Card><LoadingState /></Card>
        : error ? <Card><ErrorState message={error.message} onRetry={reload} /></Card>
        : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard icon={Heart} label="Total Likes" value={formatNumber(totals.likes)} tone="red" />
              <StatCard icon={MessageCircle} label="Comments" value={formatNumber(totals.comments)} tone="blue" />
              <StatCard icon={Share2} label="Shares" value={formatNumber(totals.shares)} tone="green" />
              <StatCard icon={Eye} label="Impressions" value={formatNumber(totals.impressions)} tone="navy" />
            </div>

            <Card>
              <div className="border-b border-line px-5 py-4">
                <h3 className="text-sm font-bold text-ink-1">Platform Comparison</h3>
                <p className="mt-0.5 text-xs text-ink-2">Engagement split across platforms (last 30 days)</p>
              </div>
              <div className="p-5">
                {byPlatform.length === 0 ? (
                  <p className="py-10 text-center text-sm text-ink-2">No engagement data yet.</p>
                ) : (
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={byPlatform} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} />
                        <YAxis tick={{ fontSize: 10, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--color-hover)' }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} iconSize={8} />
                        <defs><ChartHatch id="overview-shares" /></defs>
                        <Bar dataKey="likes" stackId="e" fill="var(--color-primary)" name="Likes" />
                        <Bar dataKey="comments" stackId="e" fill="var(--color-light)" stroke="var(--color-primary)" name="Comments" />
                        <Bar dataKey="shares" stackId="e" fill="url(#overview-shares)" stroke="var(--color-primary)" name="Shares" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </Card>
          </div>
        )}
    </div>
  )
}
