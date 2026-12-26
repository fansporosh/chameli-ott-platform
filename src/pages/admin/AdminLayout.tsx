import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import { LayoutDashboard, Film, Radio, Tag, Users, Settings, LogOut, Menu, X, LayoutGrid, ExternalLink, FileText, Sparkles, Drama, CreditCard } from 'lucide-react';
import { useAdmin } from '../../hooks/useAdmin';
import JasmineMark from '../../components/JasmineMark';
import Logo from '../../components/Logo';

const NAV_GROUPS = [
  { items: [{ path: '/admin/dashboard', icon: LayoutDashboard, label: 'ড্যাশবোর্ড' }] },
  {
    title: 'লাইব্রেরি',
    items: [
      { path: '/admin/content', icon: Film, label: 'কন্টেন্ট' },
      { path: '/admin/live-tv', icon: Radio, label: 'লাইভ টিভি' },
      { path: '/admin/artists', icon: Drama, label: 'শিল্পী' },
      { path: '/admin/categories', icon: LayoutGrid, label: 'ক্যাটাগরি' },
      { path: '/admin/genres', icon: Tag, label: 'জেনরে' },
      { path: '/admin/demo', icon: Sparkles, label: 'ডেমো কন্টেন্ট' },
    ],
  },
  {
    title: 'দর্শক',
    items: [
      { path: '/admin/users', icon: Users, label: 'ব্যবহারকারী' },
      { path: '/admin/payments', icon: CreditCard, label: 'পেমেন্ট' },
    ],
  },
  {
    title: 'সাইট',
    items: [
      { path: '/admin/legal', icon: FileText, label: 'আইনি পেজ' },
      { path: '/admin/settings', icon: Settings, label: 'সেটিংস' },
    ],
  },
];

const BAR_BUTTON = 'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-logo hover:bg-surface-800';

export default function AdminLayout() {
  const { isAdmin, loading, email, logout } = useAdmin();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) return <div className="min-h-screen bg-surface-950" />;
  if (!isAdmin) return <Navigate to="/admin" replace />;

  const handleLogout = async () => { await logout(); navigate('/admin', { replace: true }); };

  return (
    <div className="min-h-screen bg-surface-950 lg:flex">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`fixed left-0 top-0 z-50 flex h-dvh w-72 flex-col bg-surface-900 transition-[transform,visibility] duration-300 lg:visible lg:sticky lg:w-64 lg:flex-shrink-0 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : 'invisible -translate-x-full'}`}>
        <div className="flex h-16 flex-shrink-0 items-center justify-between pl-5 pr-3">
          <Link to="/admin/dashboard" onClick={() => setSidebarOpen(false)} className="flex items-center gap-3">
            <Logo className="h-8" />
            <span className="border-l border-surface-700 pl-3 text-sm font-medium text-surface-300">অ্যাডমিন</span>
          </Link>
          <button type="button" aria-label="মেনু বন্ধ করুন" onClick={() => setSidebarOpen(false)} className={`${BAR_BUTTON} lg:hidden`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="অ্যাডমিন মেনু" className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
          {NAV_GROUPS.map(({ title, items }) => (
            <div key={title ?? 'home'}>
              {title && <p className="mb-1 px-3 text-sm text-surface-400">{title}</p>}
              {items.map(({ path, icon: Icon, label }) => (
                <NavLink key={path} to={path} onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.9375rem] font-medium leading-snug transition-colors ${isActive ? 'bg-surface-800 text-surface-50' : 'text-surface-200 hover:bg-surface-800/60 hover:text-surface-50'}`
                  }>
                  {({ isActive }) => (
                    <>
                      <Icon className="h-[1.125rem] w-[1.125rem] flex-shrink-0 text-logo" />
                      <span className="flex-1">{label}</span>
                      {isActive && <JasmineMark className="h-4 w-4" />}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="border-t border-surface-800 p-3">
          <a href="/" target="_blank" rel="noreferrer"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.9375rem] font-medium text-surface-200 transition-colors hover:bg-surface-800/60 hover:text-surface-50">
            <ExternalLink className="h-[1.125rem] w-[1.125rem] text-logo" />সাইট দেখুন
          </a>
          <div className="flex items-center gap-3 pl-3">
            <p className="min-w-0 flex-1 truncate text-sm text-surface-400" title={email ?? undefined}>{email}</p>
            <button type="button" onClick={handleLogout} aria-label="লগআউট" title="লগআউট" className={BAR_BUTTON}>
              <LogOut className="h-[1.125rem] w-[1.125rem]" />
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 bg-surface-950/95 px-2 backdrop-blur-xl sm:px-4 lg:hidden">
          <button type="button" aria-label="মেনু খুলুন" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)} className={BAR_BUTTON}>
            <Menu className="h-5 w-5" />
          </button>
          <Logo className="h-7" />
        </header>

        <main className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8 lg:pt-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
