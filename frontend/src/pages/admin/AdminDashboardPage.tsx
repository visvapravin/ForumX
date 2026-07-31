import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, Building2, ShieldAlert, Cpu, Activity, Database, CheckCircle2, ArrowUpRight, Lock, Key } from 'lucide-react'
import { routePaths } from '../../routes/routePaths'

export const AdminDashboardPage = () => {
  const navigate = useNavigate()

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Title Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black text-white sm:text-3xl">
            Executive Admin Control Panel
          </h1>
          <p className="mt-1 text-xs text-[#a49bb5] sm:text-sm">
            High-level platform telemetry, user governance, and infrastructure metrics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-black transition hover:bg-amber-400"
            type="button"
            onClick={() => navigate(routePaths.adminUsers)}
          >
            <Users size={14} />
            Manage Users &amp; Roles
          </button>
        </div>
      </div>

      {/* Top 4 Metrics Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1 */}
        <div className="rounded-2xl border border-[#2a1b4e] bg-[#0f0a21] p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#a49bb5]">Total Registered Users</span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-black text-white">128</span>
            <span className="flex items-center text-xs font-bold text-emerald-400">
              +14% <ArrowUpRight size={14} />
            </span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="rounded-2xl border border-[#2a1b4e] bg-[#0f0a21] p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#a49bb5]">Active Workspace Tenants</span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Building2 size={18} />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-black text-white">12</span>
            <span className="text-xs font-bold text-slate-400">Multi-tenant</span>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="rounded-2xl border border-[#2a1b4e] bg-[#0f0a21] p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#a49bb5]">System Health Uptime</span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Activity size={18} />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-black text-white">99.98%</span>
            <span className="text-xs font-bold text-emerald-400">Optimal</span>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="rounded-2xl border border-[#2a1b4e] bg-[#0f0a21] p-5 shadow-xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#a49bb5]">Flagged Moderation Queue</span>
            <div className="flex size-9 items-center justify-center rounded-xl bg-red-500/10 text-red-400 border border-red-500/20">
              <ShieldAlert size={18} />
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-3xl font-black text-white">0</span>
            <span className="text-xs font-bold text-slate-400">All clear</span>
          </div>
        </div>
      </div>

      {/* Main Admin Quick Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* User Governance Quick Control */}
        <div className="rounded-2xl border border-[#2a1b4e] bg-[#0d091e] p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
                <Lock size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Role Governance</h3>
                <p className="text-xs text-[#a49bb5]">Manage USER, MODERATOR, and ADMIN privileges</p>
              </div>
            </div>

            <button
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-500/20 transition"
              type="button"
              onClick={() => navigate(routePaths.adminUsers)}
            >
              Open Governance →
            </button>
          </div>

          <div className="space-y-2 rounded-xl border border-[#1f143a] bg-[#070412] p-4 text-xs">
            <div className="flex items-center justify-between py-1">
              <span className="font-semibold text-slate-300">Moderator Account</span>
              <span className="font-mono text-amber-300">shreyas13@gmail.com</span>
            </div>
            <div className="flex items-center justify-between py-1 border-t border-[#1f143a]">
              <span className="font-semibold text-slate-300">Admin Account</span>
              <span className="font-mono text-purple-300">Shreyas1331@gmail.com</span>
            </div>
            <div className="flex items-center justify-between py-1 border-t border-[#1f143a]">
              <span className="font-semibold text-slate-300">Default Auth Strategy</span>
              <span className="font-bold text-emerald-400">Stateless JWT (HS512)</span>
            </div>
          </div>
        </div>

        {/* Database & Infrastructure Panel */}
        <div className="rounded-2xl border border-[#2a1b4e] bg-[#0d091e] p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                <Database size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Database &amp; Flyway Schema</h3>
                <p className="text-xs text-[#a49bb5]">PostgreSQL / Flyway V14 Migrations</p>
              </div>
            </div>

            <span className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 size={12} /> Connected
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-[#1f143a] bg-[#070412] p-3">
              <span className="text-[#a49bb5]">HikariCP Pool</span>
              <p className="mt-1 text-base font-bold text-white">10 Active Connections</p>
            </div>
            <div className="rounded-xl border border-[#1f143a] bg-[#070412] p-3">
              <span className="text-[#a49bb5]">Flyway Version</span>
              <p className="mt-1 text-base font-bold text-amber-400">V14 Migrated</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
