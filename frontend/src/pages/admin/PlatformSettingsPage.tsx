import { useState } from 'react'

export const PlatformSettingsPage = () => {
  const [allowPublicQuestions, setAllowPublicQuestions] = useState(true)
  const [allowPrivateTickets, setAllowPrivateTickets] = useState(true)
  const [moderatorSelfAssign, setModeratorSelfAssign] = useState(true)

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">Platform Settings</h1>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">Manage global platform configuration.</p>
      </div>

      {/* Permissions Card */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-6 space-y-6 shadow-sm">
        <h2 className="text-base font-extrabold text-[var(--text-primary)]">Permissions</h2>

        <div className="space-y-4 divide-y divide-[var(--border-subtle)] text-xs">
          {/* Allow Public Questions */}
          <div className="flex items-center justify-between pt-2">
            <span className="font-semibold text-[var(--text-primary)]">Allow Public Questions</span>
            <div className="flex items-center gap-4">
              <span className="font-extrabold text-[var(--text-primary)]">{allowPublicQuestions ? 'Yes' : 'No'}</span>
              <button
                type="button"
                onClick={() => setAllowPublicQuestions(!allowPublicQuestions)}
                className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-hover)] px-3 py-1 text-[11px] font-bold text-[var(--text-primary)] transition hover:bg-[var(--border-color)]"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Allow Private Tickets */}
          <div className="flex items-center justify-between pt-4">
            <span className="font-semibold text-[var(--text-primary)]">Allow Private Tickets</span>
            <div className="flex items-center gap-4">
              <span className="font-extrabold text-[var(--text-primary)]">{allowPrivateTickets ? 'Yes' : 'No'}</span>
              <button
                type="button"
                onClick={() => setAllowPrivateTickets(!allowPrivateTickets)}
                className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-hover)] px-3 py-1 text-[11px] font-bold text-[var(--text-primary)] transition hover:bg-[var(--border-color)]"
              >
                Edit
              </button>
            </div>
          </div>

          {/* Moderator Self-Assign */}
          <div className="flex items-center justify-between pt-4">
            <span className="font-semibold text-[var(--text-primary)]">Moderator Self-Assign</span>
            <div className="flex items-center gap-4">
              <span className="font-extrabold text-[var(--text-primary)]">{moderatorSelfAssign ? 'Enabled' : 'Disabled'}</span>
              <button
                type="button"
                onClick={() => setModeratorSelfAssign(!moderatorSelfAssign)}
                className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-hover)] px-3 py-1 text-[11px] font-bold text-[var(--text-primary)] transition hover:bg-[var(--border-color)]"
              >
                Edit
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
