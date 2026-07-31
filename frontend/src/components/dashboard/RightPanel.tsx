import type { DashboardStats } from '../../types/dashboard'
import { TagBadge } from './TagBadge'
import { UserAvatar } from './UserAvatar'

type RightPanelProps = {
  stats: DashboardStats
}

export const RightPanel = ({ stats }: RightPanelProps) => (
  <aside className="hidden w-[320px] shrink-0 space-y-4 2xl:block">
    <section className="rounded-[22px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
      <h2 className="text-[16px] font-bold text-[var(--text-primary)]">Trending Tags</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {stats.trendingTags.map((tag) => (
          <TagBadge key={tag} label={tag} />
        ))}
      </div>
    </section>

    <section className="rounded-[22px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
      <h2 className="text-[16px] font-bold text-[var(--text-primary)]">Top Contributors</h2>
      <div className="mt-4 space-y-3">
        {stats.topContributors.map((contributor) => (
          <div className="flex items-center gap-3 text-[13px] text-[var(--text-secondary)]" key={contributor.name}>
            <UserAvatar name={contributor.name} size="sm" />
            <span className="font-semibold">{contributor.name}</span>
          </div>
        ))}
      </div>
    </section>

    <section className="rounded-[22px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
      <h2 className="text-[16px] font-bold text-[var(--text-primary)]">Community Statistics</h2>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="text-[18px] font-bold text-[var(--text-primary)]">{stats.communityStats.questions}</p>
          <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">Questions</p>
        </div>
        <div>
          <p className="text-[18px] font-bold text-[var(--text-primary)]">{stats.communityStats.answers}</p>
          <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">Answers</p>
        </div>
        <div>
          <p className="text-[18px] font-bold text-[var(--text-primary)]">{stats.communityStats.members}</p>
          <p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">Members</p>
        </div>
      </div>
    </section>

    <section className="rounded-[22px] border border-[var(--border-color)] bg-[var(--bg-card)] p-5">
      <h2 className="text-[16px] font-bold text-[var(--text-primary)]">Recent Activity</h2>
      <ul className="mt-4 space-y-2 text-[12px] text-[var(--text-secondary)]">
        {stats.recentActivity.map((activity) => (
          <li key={activity}>{activity}</li>
        ))}
      </ul>
    </section>
  </aside>
)
