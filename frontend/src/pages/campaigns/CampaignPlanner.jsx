import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Route as RouteIcon, ArrowRight, CalendarDays } from 'lucide-react'
import { campaignService } from '../../services/campaignService'
import { postService } from '../../services/postService'
import { useFetch } from '../../hooks/useFetch'
import { PageHeader, Card, Badge, Button, LoadingState, ErrorState, EmptyState } from '../../components/common'
import { formatDate, formatNumber, platformMeta } from '../../lib/utils'
import { PLATFORM_LIMITS } from '../../constants/platforms'

// Campaign planner: timeline view of campaigns with their scheduled posts.
export default function CampaignPlanner() {
  const [selected, setSelected] = useState(null)
  const campaigns = useFetch(() => campaignService.list({}))
  const schedule = useFetch(() => postService.schedule({}))

  const items = campaigns.data?.items || []
  const scheduled = schedule.data?.items || []

  const campaignPosts = (cid) => scheduled.filter((s) => String(s.campaign_id) === String(cid) || s.campaign_name)

  return (
    <div>
      <PageHeader
        title="Campaign Planner"
        subtitle="Timeline of active campaigns and their scheduled content"
        actions={<Link to="/campaigns"><Button variant="outline" icon={ArrowRight}>All campaigns</Button></Link>}
      />

      {campaigns.loading || schedule.loading ? <Card><LoadingState /></Card>
        : campaigns.error ? <Card><ErrorState message={campaigns.error.message} onRetry={campaigns.reload} /></Card>
        : items.length === 0 ? <Card><EmptyState title="No campaigns planned" hint="Create a campaign first, then assign posts to it." /></Card>
        : (
          <div className="space-y-5">
            {items.map((c) => {
              const posts = scheduled.filter((s) => s.campaign_id === c.id || s.campaign_name === c.name)
              const open = selected === c.id
              return (
                <Card key={c.id} className="overflow-hidden">
                  <button onClick={() => setSelected(open ? null : c.id)} className="flex w-full flex-wrap items-center gap-4 p-5 text-left transition hover:bg-hover">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-hover text-ink-1">
                      <RouteIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-ink-1">{c.name}</p>
                        <Badge tone={c.status === 'active' ? 'green' : 'slate'} className="capitalize">{c.status}</Badge>
                      </div>
                      <p className="mt-0.5 flex items-center gap-3 text-[11px] text-ink-2">
                        <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" />{formatDate(c.start_date)} → {formatDate(c.end_date)}</span>
                        <span>{formatNumber(posts.length)} scheduled posts</span>
                        {(c.platforms || []).map((p) => <span key={p} className="font-semibold">{PLATFORM_LIMITS[p]?.label || p}</span>)}
                      </p>
                    </div>
                    <ArrowRight className={`h-4 w-4 text-ink-2 transition-transform ${open ? 'rotate-90' : ''}`} />
                  </button>

                  {open && (
                    <div className="border-t border-line bg-background/50 p-5">
                      {posts.length === 0 ? (
                        <p className="text-xs text-ink-2">No posts scheduled for this campaign yet. Assign a campaign when creating a post.</p>
                      ) : (
                        <div className="space-y-2">
                          {posts.map((s) => {
                            const meta = platformMeta(s.platform)
                            return (
                              <div key={s.schedule_id || s.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-surface">
                                  <meta.icon className="h-3.5 w-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-bold text-ink-1">{s.title || 'Untitled'}</p>
                                  <p className="text-[10px] text-ink-2">{formatDate(s.scheduled_for)} · {s.account_name}</p>
                                </div>
                                <Badge tone="navy" className="capitalize">{s.status}</Badge>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        )}
    </div>
  )
}
