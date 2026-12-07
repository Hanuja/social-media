import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts'
import { dashboardService } from '../../services/dashboardService'
import { useFetch } from '../../hooks/useFetch'
import { PageHeader, Card, CardHeader, LoadingState, ErrorState, EmptyState, Badge, chartTooltipStyle, ChartHatch } from '../../components/common'
import { formatNumber, platformMeta } from '../../lib/utils'


export default function PlatformComparison() {
  const { data, loading, error, reload } = useFetch(() => dashboardService.analytics({ days: 30 }))

  const rows = (data?.engagement_by_platform || []).map((p) => ({
    name: platformMeta(p.platform).label, raw: p.platform,
    posts: Number(p.posts), likes: Number(p.likes), comments: Number(p.comments),
    shares: Number(p.shares), impressions: Number(p.impressions),
    engagement: Number(p.likes) + Number(p.comments) + Number(p.shares),
  })).sort((a, b) => b.engagement - a.engagement)

  return (
    <div>
      <PageHeader title="Platform Comparison" subtitle="How each platform performs for detected & published content" />
      {loading ? <Card><LoadingState /></Card>
        : error ? <Card><ErrorState message={error.message} onRetry={reload} /></Card>
        : rows.length === 0 ? <Card><EmptyState title="No platform data" hint="Data appears once posts are detected or published." /></Card>
        : (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title="Posts per Platform" />
                <div className="h-72 p-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={rows} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--color-hover)' }} />
                      <Bar dataKey="posts" fill="var(--color-primary)" radius={[6, 6, 0, 0]} name="Posts" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <Card>
                <CardHeader title="Engagement per Platform" />
                <div className="h-72 p-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={rows} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: 'var(--color-ink-2)' }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: 'var(--color-hover)' }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} iconSize={8} />
                      <defs><ChartHatch id="platform-shares" /></defs>
                      <Bar dataKey="likes" stackId="e" fill="var(--color-primary)" name="Likes" />
                      <Bar dataKey="comments" stackId="e" fill="var(--color-light)" stroke="var(--color-primary)" name="Comments" />
                      <Bar dataKey="shares" stackId="e" fill="url(#platform-shares)" stroke="var(--color-primary)" name="Shares" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            <Card>
              <CardHeader title="Detailed Comparison" />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-[10px] font-bold uppercase tracking-wider text-ink-2">
                      <th className="px-5 py-3">Platform</th>
                      <th className="px-4 py-3 text-right">Posts</th>
                      <th className="px-4 py-3 text-right">Likes</th>
                      <th className="px-4 py-3 text-right">Comments</th>
                      <th className="px-4 py-3 text-right">Shares</th>
                      <th className="px-4 py-3 text-right">Impressions</th>
                      <th className="px-4 py-3 text-right">Total Engagement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.raw} className="border-b border-line/60 transition hover:bg-hover">
                        <td className="px-5 py-3 font-bold text-ink-1">{p.name}</td>
                        <td className="px-4 py-3 text-right text-ink-2">{formatNumber(p.posts)}</td>
                        <td className="px-4 py-3 text-right text-ink-2">{formatNumber(p.likes)}</td>
                        <td className="px-4 py-3 text-right text-ink-2">{formatNumber(p.comments)}</td>
                        <td className="px-4 py-3 text-right text-ink-2">{formatNumber(p.shares)}</td>
                        <td className="px-4 py-3 text-right text-ink-2">{formatNumber(p.impressions)}</td>
                        <td className="px-4 py-3 text-right"><Badge tone="navy">{formatNumber(p.engagement)}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
    </div>
  )
}
