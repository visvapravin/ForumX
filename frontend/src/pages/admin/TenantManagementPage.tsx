import { useState } from 'react'
import { Building2, Search, Plus, CheckCircle, Database, HardDrive } from 'lucide-react'

type WorkspaceTenant = {
  id: number
  name: string
  slug: string
  status: 'ACTIVE' | 'SUSPENDED'
  plan: 'FREE' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE'
  maxUsers: number
  storageQuotaMb: number
}

const mockTenants: WorkspaceTenant[] = [
  {
    id: 1,
    name: 'Default Workspace',
    slug: 'default',
    status: 'ACTIVE',
    plan: 'FREE',
    maxUsers: 50,
    storageQuotaMb: 1024,
  },
  {
    id: 2,
    name: 'Acme Enterprise',
    slug: 'acme-corp',
    status: 'ACTIVE',
    plan: 'ENTERPRISE',
    maxUsers: 500,
    storageQuotaMb: 10240,
  },
]

export const TenantManagementPage = () => {
  const [tenants, setTenants] = useState<WorkspaceTenant[]>(mockTenants)
  const [searchTerm, setSearchTerm] = useState('')

  const filtered = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.slug.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Building2 size={22} className="text-amber-400" />
            <h1 className="text-2xl font-black text-white">Multi-Tenant Workspaces</h1>
          </div>
          <p className="mt-1 text-xs text-[#a49bb5]">
            Manage isolated workspace tenants, subscription plans, and storage quotas.
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={15} />
          <input
            className="rounded-xl border border-[#2a1b4e] bg-[#0d091e] pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            placeholder="Search workspace slug..."
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#2a1b4e] bg-[#0d091e] shadow-2xl">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#2a1b4e] bg-[#140e28] text-[11px] font-extrabold uppercase tracking-wider text-[#7c64a4]">
            <tr>
              <th className="px-5 py-3.5">Workspace Name</th>
              <th className="px-5 py-3.5">Tenant Slug</th>
              <th className="px-5 py-3.5">Subscription Plan</th>
              <th className="px-5 py-3.5">User Limit</th>
              <th className="px-5 py-3.5">Storage Quota</th>
              <th className="px-5 py-3.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2a1b4e] text-slate-300">
            {filtered.map((t) => (
              <tr key={t.id} className="transition hover:bg-[#150f2e]">
                <td className="px-5 py-4 font-bold text-white">{t.name}</td>
                <td className="px-5 py-4 font-mono text-amber-300">{t.slug}</td>
                <td className="px-5 py-4 font-bold text-purple-300">{t.plan}</td>
                <td className="px-5 py-4 text-slate-300">{t.maxUsers} Users</td>
                <td className="px-5 py-4 text-slate-300">{t.storageQuotaMb} MB</td>
                <td className="px-5 py-4 text-right">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/20">
                    <CheckCircle size={10} /> ACTIVE
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
