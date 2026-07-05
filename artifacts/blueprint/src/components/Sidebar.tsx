import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  LayoutDashboard, BarChart3, ClipboardList, Building2, BookOpen, LogOut, Menu, X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';

const NAV_ITEMS = [
  { label: 'Dashboard',        href: '/',          icon: LayoutDashboard },
  { label: 'Financials',       href: '/finance',   icon: BarChart3 },
  { label: 'CEO Review',       href: '/reviews',   icon: ClipboardList },
  { label: 'Share Tracker',    href: '/shares',    icon: Building2 },
  { label: 'Decision Journal', href: '/decisions', icon: BookOpen },
];

export function Sidebar() {
  const [location] = useLocation();
  const { logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const Links = () => (
    <nav className="flex-1 space-y-0.5 px-2">
      {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
        const active = location === href;
        return (
          <Link key={href} href={href} onClick={() => setMobileOpen(false)}>
            <div className={`
              group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium
              transition-all duration-150 cursor-pointer select-none
              ${active
                ? 'bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04]'}
            `}>
              <Icon className={`w-[17px] h-[17px] flex-shrink-0 transition-colors ${active ? 'text-indigo-400' : 'text-zinc-600 group-hover:text-zinc-400'}`} strokeWidth={active ? 2 : 1.75} />
              <span className="truncate">{label}</span>
              {active && (
                <div className="ml-auto w-1 h-1 rounded-full bg-indigo-400" />
              )}
            </div>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        className="md:hidden fixed top-4 right-4 z-50 p-2 rounded-xl bg-zinc-900 border border-white/[0.08] shadow-xl"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen
          ? <X className="w-5 h-5 text-zinc-300" strokeWidth={1.75} />
          : <Menu className="w-5 h-5 text-zinc-300" strokeWidth={1.75} />}
      </button>

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-40 w-60
        bg-[hsl(240,5%,5%)]/95 backdrop-blur-2xl border-r border-white/[0.05]
        transform transition-transform duration-300 ease-out
        md:translate-x-0 flex flex-col
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 h-16 border-b border-white/[0.04] flex-shrink-0">
          <div className="relative w-6 h-6">
            <div className="absolute inset-0 rounded-lg bg-indigo-500/20 border border-indigo-500/30" />
            <div className="absolute inset-[5px] rounded-sm bg-indigo-400" />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-white">Blueprint</span>
        </div>

        <div className="flex flex-col flex-1 overflow-hidden py-4">
          <Links />
        </div>

        {/* Footer */}
        <div className="px-3 pb-4 pt-3 border-t border-white/[0.04] flex-shrink-0">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium
              text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.04] transition-all duration-150"
          >
            <LogOut className="w-[17px] h-[17px] flex-shrink-0" strokeWidth={1.75} />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Mobile backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
