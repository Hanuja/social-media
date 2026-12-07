import { Inbox as InboxIcon } from 'lucide-react'
import { EngagementQueue } from './Comments'

export default function Inbox() {
  return <EngagementQueue kind="messages" title="Message Inbox" subtitle="Read and resolve imported direct messages." itemLabel="messages" icon={InboxIcon} />
}
