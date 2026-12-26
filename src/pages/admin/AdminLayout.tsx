import { useState } from 'react';
import { NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import { LayoutDashboard, Film, Radio, Tag, Users, Settings, LogOut, Menu, X, Shield, ExternalLink, FileText, Sparkles, Drama, CreditCard } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';

const NAV = [
  { path: '/admin/dashboard', icon: LayoutDashboard, label: 'ড্যাশবোর্ড' },
  { path: '/admin/content', icon: Film, label: 'কন্টেন্ট' },
  { path: '/admin/artists', icon: Drama, label: 'শিল্পী' },
  { path: '/admin/demo', icon: Sparkles, label: 'ডেমো কন্টেন্ট' },
  { path: '/admin/live-tv', icon: Radio, label: 'লাইভ টিভি' },
  { path: '/admin/genres', icon: Tag, label: 'জেনরে' },
  { path: '/admin/users', icon: Users, label: 'ব্যবহারকারী' },
  { path: '/admin/payments', icon: CreditCard, label: 'পেমেন্ট' },
  { path: '/admin/legal', icon: FileText, label: 'আইনি পেজ' },
  { path: '/admin/settings', icon: Settings, label: 'সেটিংস' },
];

export default function AdminLayout() {
  const { isAdmin, loading, email, logout } = useAdmin();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) return <div className="min-h-screen bg-surface-950" />;
  if (!isAdmin) return <Navigate to="/admin" replace />;

  const handleLogout = async () => { await logout(); navigate('/admin', { replace: true }); };

  return (
    <div className="min-h-screen bg-surface-950 flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-64 bg-surface-900 border-r border-surface-800 z-50 flex flex-col transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:static lg:flex`}>
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-surface-800">
          <div className="flex items-center gap-2.5">
            <img src="/Screenshot_2026-06-06_at_9.00.08_PM-removebg-preview.png" alt="Chameli"
              className="h-8 w-auto object-contain"
              style={{ filter: 'brightness(0) saturate(100%) invert(48%) sepia(83%) saturate(1600%) hue-rotate(346deg) brightness(104%)' }} />
            <span className="text-[10px] text-brand-400 font-bold uppercase tracking-widest bg-brand-500/10 px-1.5 py-0.5 rounded">Admin</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-surface-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-0.5 overflow-y-auto">
          {NAV.map(({ path, icon: Icon, label }) => (
            <NavLink key={path} to={path} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${isActive ? 'bg-brand-500/15 text-brand-400 border border-brand-500/20' : 'text-surface-400 hover:text-white hover:bg-surface-800'}`
              }>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Bottom */}
        <div className="px-3 py-4 border-t border-surface-800 space-y-1">
          <a href="/" target="_blank" rel="noreferrer"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-surface-400 hover:text-white hover:bg-surface-800 transition-colors">
            <ExternalLink className="w-4 h-4" />সাইট দেখুন
          </a>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-800/50 mt-1">
            <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-brand-400">A</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">Super Admin</p>
              <p className="text-[10px] text-surface-500 truncate">{email}</p>
            </div>
            <button onClick={handleLogout} title="লগআউট" className="text-surface-500 hover:text-red-400 transition-colors flex-shrink-0">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-surface-950/90 backdrop-blur-xl border-b border-surface-800 px-4 sm:px-6 py-3 flex items-center gap-4">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-surface-400 hover:text-white">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-400 hidden sm:block">সিস্টেম চালু</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
