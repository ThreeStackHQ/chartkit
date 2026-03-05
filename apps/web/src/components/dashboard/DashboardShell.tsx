'use client'

import { useState } from 'react'
import { Menu, Bell } from 'lucide-react'
import { Sidebar } from './Sidebar'

interface DashboardShellProps {
  children: React.ReactNode
  userEmail?: string | null
  userName?: string | null
}

export function DashboardShell({ children, userEmail, userName }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      <Sidebar
        userEmail={userEmail}
        userName={userName}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Top header */}
        <header className="flex h-16 items-center gap-4 border-b border-slate-800 bg-slate-950 px-4 lg:px-6 flex-shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2">
            <span className="text-slate-400 text-sm">Workspace</span>
            <span className="text-slate-600">/</span>
            <span className="text-white text-sm font-medium">My Project</span>
          </div>

          <div className="ml-auto flex items-center gap-3">
            {/* Credits badge */}
            <div className="flex items-center gap-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 px-3 py-1">
              <div className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span className="text-amber-400 text-xs font-medium">4,200 credits</span>
            </div>

            <button className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
              <Bell className="h-4 w-4" />
            </button>

            {/* Avatar */}
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold">
              {(userName ?? userEmail ?? 'U').charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
