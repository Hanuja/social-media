import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ExternalLink, Heart, MessageCircle, Share2, Eye, Search, Download } from 'lucide-react'
import { monitoringService } from '../../services/monitoringService'
import { leaderService } from '../../services/leaderService'
import { dashboardService } from '../../services/dashboardService'
import { useFetch } from '../../hooks/useFetch'
import { useDebounce } from '../../hooks/useDebounce'
import {
  PageHeader, Card, Badge, Input, Select, Pagination,
  LoadingState, ErrorState, EmptyState,
} from '../../components/common'
import {
  platformMeta, SENTIMENT_META, POST_STATUS_META, formatNumber, timeAgo, formatDateTime,
} from '../../lib/utils'
import { exportCsv } from '../../services/analyticsService'
import toast from 'react-hot-toast'

export default function DetectedPosts() {
  const [params, setParams] = useSearchParams()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState({
    platform: params.get('platform') || '',
    leader_id: params.get('leader_id') || '',
    keyword_id: params.get('keyword_id') || '',
    sentiment: '', status: '', q: params.get('q') || '',
    date_from: '', date_to: '',
  })
  const dq = useDebounce(filters.q)

  const leaders = useFetch(() => leaderService.list({ limit: 100 }))
  const keywords = useFetch(() => dashboardService.keywords())

  const feed = useFetch(
    () => monitoringService.detectedPosts({
      platform: filters.platform || undefined,
      leader_id: filters.leader_id || undefined,
      keyword_id: filters.keyword_id || undefined,
      sentiment: filters.sentiment || undefined,
      status: filters.status || undefined,
      q: dq || undefined,
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
      page, limit: 12,
    }),
    {}, { deps: [filters.platform, filters.leader_id, filters.keyword_id, filters.sentiment, filters.status, dq, filters.date_from, filters.date_to, page] },
  )

  const items = feed.data?.items || []
  const total = feed.data?.total || 0

  const set = (k) => (e) => { setFilters({ ...filters, [k]: e.target.value }); setPage(1) }
  const reset = () => { setFilters({ platform: '', leader_id: '', keyword_id: '', sentiment: '', status: '', q: '', date_from: '', date_to: '' }); setPage(1) }

  const exportData = () => {
    const rows = items.map((p) => ({
      platform: p.platform, author: p.author_handle || p.author_name, leader: p.leader_name,
      keyword: p.keyword, content: (p.content || '').slice(0, 200), sentiment: p.sentiment,
      status: p.status, likes: p.likes, comments: p.comments, shares: p.shares,
      published_at: p.published_at, detected_at: p.detected_at, url: p.post_url,
    }))
    if (!rows.length) { toast.error('Nothing to export'); return }
    exportCsv(`detected-posts-page${page}.csv`, rows)
    toast.success('Exported')
  }

  return (
    <div>
      <PageHeader
        title="Detected Public Posts"
        subtitle={`${total} posts matching your monitoring criteria`}
        actions={<Button variant="outline" icon={Download} onClick={exportData}>Export</Button>}
      />

      {/* Filters */}
      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" />
            <Input value={filters.q} onChange={(e) => set('q')(e)} placeholder="Search post content…" className="pl-9" />
          </div>
          <Select value={filters.platform} onChange={set('platform')}>
            <option value="">All platforms</option>
            {['facebook', 'instagram', 'youtube', 'tiktok', 'linkedin', 'x'].map((p) => <option key={p} value={p}>{platformMeta(p).label}</option>)}
          </Select>
          <Select value={filters.sentiment} onChange={set('sentiment')}>
            <option value="">All sentiment</option>
            <option value="positive">Positive</option>
            <option value="neutral">Neutral</option>
            <option value="negative">Negative</option>
          </Select>
          <Select value={filters.leader_id} onChange={set('leader_id')}>
            <option value="">All leaders</option>
            {(leaders.data?.items || []).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </Select>
          <Select value={filters.keyword_id} onChange={set('keyword_id')}>
            <option value="">All keywords</option>
            {(keywords.data?.items || []).map((k) => <option key={k.id} value={k.id}>#{k.keyword}</option>)}
          </Select>
          <Select value={filters.status} onChange={set('status')}>
            <option value="">All statuses</option>
            <option value="new">New</option>
            <option value="verified">Verified</option>
            <option value="flagged">Flagged</option>
            <option value="dismissed">Dismissed</option>
          </Select>
          <div className="flex gap-2">
            <Input type="date" value={filters.date_from} onChange={set('date_from')} title="From" />
            <Input type="date" value={filters.date_to} onChange={set('date_to')} title="To" />
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <button onClick={reset} className="text-xs font-bold text-ink-1 hover:underline">Reset filters</button>
        </div>
      </Card>

      {/* Feed */}
      {feed.loading ? <Card><LoadingState label="Scanning public posts…" /></Card>
        : feed.error ? <Card><ErrorState message={feed.error.message} onRetry={feed.reload} /></Card>
        : items.length === 0 ? <Card><EmptyState title="No posts detected" hint="No public posts match the current filters. Try broadening your criteria." /></Card>
        : (
          <div className="grid gap-4 lg:grid-cols-2">
            {items.map((p, i) => {
              const meta = platformMeta(p.platform)
              const Icon = meta.icon
              const sent = SENTIMENT_META[p.sentiment] || SENTIMENT_META.neutral
              const stat = POST_STATUS_META[p.status] || POST_STATUS_META.new
              return (
                <motion.div key={p.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Card hover className="flex h-full flex-col p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-surface">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <p className="text-sm font-bold text-ink-1">{p.author_name || p.author_handle || 'Unknown author'}</p>
                          <span className="text-[10px] text-ink-2">{meta.label} · {timeAgo(p.published_at || p.detected_at)}</span>
                        </div>
                        {p.leader_name && (
                          <p className="mt-0.5 text-[11px] font-semibold text-primary">
                            Associated leader: {p.leader_name}{p.leader_party ? ` (${p.leader_party})` : ''}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <Badge tone={null} className={sent.classes}><span className={`h-1.5 w-1.5 rounded-full ${sent.dot}`} />{sent.label}</Badge>
                        <Badge tone={null} className={stat.classes}>{stat.label}</Badge>
                      </div>
                    </div>

                    <p className="mt-3 line-clamp-4 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-2">{p.content}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                      {p.keyword && <Badge tone="flag">#{p.keyword}</Badge>}
                      <span className="text-ink-2">Published {formatDateTime(p.published_at)} · Detected {timeAgo(p.detected_at)}</span>
                    </div>

                    <div className="mt-3 flex items-center gap-4 border-t border-line pt-3 text-[11px] font-semibold text-ink-2">
                      <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5 text-ink-1" />{formatNumber(p.likes)}</span>
                      <span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5 text-ink-1" />{formatNumber(p.comments)}</span>
                      <span className="flex items-center gap-1"><Share2 className="h-3.5 w-3.5 text-primary" />{formatNumber(p.shares)}</span>
                      <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5 text-ink-2" />{formatNumber(p.impressions)}</span>
                      {p.post_url && (
                        <a href={p.post_url} target="_blank" rel="noreferrer"
                          className="ml-auto flex items-center gap-1 font-bold text-ink-1 hover:underline">
                          Original post <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        )}
      <div className="mt-5">
        <Pagination page={feed.data?.page || page} limit={feed.data?.limit || 12} total={total} onChange={setPage} />
      </div>
      <p className="mt-3 text-center text-[11px] text-ink-2">
        Data sourced via authorized platform APIs only. Coverage depends on each platform's API permissions.
      </p>
    </div>
  )
}
