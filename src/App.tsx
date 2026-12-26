import { BrowserRouter, Routes, Route, Outlet, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}
import { AuthProvider, useAuth } from './hooks/useAuth';
import { LanguageProvider, useLanguage } from './hooks/useLanguage';
import { suspendedText } from './lib/account';
import { AdminProvider, useAdmin } from './hooks/useAdmin';
import { useSiteSettings } from './hooks/useSiteSettings';
import MaintenancePage from './pages/MaintenancePage';
import DeleteAccountPage from './pages/DeleteAccountPage';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import ContentDetailPage from './pages/ContentDetailPage';
import MoviesPage from './pages/MoviesPage';
import SeriesPage from './pages/SeriesPage';
import GenresPage from './pages/GenresPage';
import PlansPage from './pages/PlansPage';
import CheckoutPage from './pages/CheckoutPage';
import PaymentPage from './pages/PaymentPage';
import ProfilePage from './pages/ProfilePage';
import WatchlistPage from './pages/WatchlistPage';
import WatchPage from './pages/WatchPage';
import LiveTVPage from './pages/LiveTVPage';
import CategoriesPage from './pages/CategoriesPage';
import NatokPage from './pages/NatokPage';
import TelefilmPage from './pages/TelefilmPage';
import ShortFilmsPage from './pages/ShortFilmsPage';
import MusicPage from './pages/MusicPage';
import SportsPage from './pages/SportsPage';
import ReelsPage from './pages/ReelsPage';
import ArtistPage from './pages/ArtistPage';
import ComingSoonPage from './pages/ComingSoonPage';
import TermsPage from './pages/TermsPage';
import PrivacyPage from './pages/PrivacyPage';
import CookiesPage from './pages/CookiesPage';
import ContentGuidePage from './pages/ContentGuidePage';
import AdminLogin from './pages/admin/AdminLogin';
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminContent from './pages/admin/AdminContent';
import AdminArtists from './pages/admin/AdminArtists';
import AdminDemo from './pages/admin/AdminDemo';
import AdminLiveTV from './pages/admin/AdminLiveTV';
import AdminGenres from './pages/admin/AdminGenres';
import AdminCategories from './pages/admin/AdminCategories';
import AdminUsers from './pages/admin/AdminUsers';
import AdminPayments from './pages/admin/AdminPayments';
import AdminSettings from './pages/admin/AdminSettings';
import AdminLegalPages from './pages/admin/AdminLegalPages';

/** App stores require these to load at any time. */
const ALWAYS_OPEN = ['/delete-account', '/privacy'];

function Layout() {
  const { pathname } = useLocation();
  const { settings } = useSiteSettings();
  const { isAdmin, loading } = useAdmin();
  const { language } = useLanguage();

  if (settings.maintenance_mode && !isAdmin && !ALWAYS_OPEN.includes(pathname)) {
    return loading ? <div className="min-h-screen bg-surface-950" /> : <MaintenancePage />;
  }
  return (
    <>
      <SiteLayout />
      {settings.maintenance_mode && isAdmin && (
        <Link to="/admin/settings?tab=system" className="fixed bottom-[calc(var(--tabbar-h)+1rem)] left-4 z-40 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-2xl hover:bg-brand-600">
          {language === 'bn' ? 'মেইনটেনেন্স মোড চালু, শুধু অ্যাডমিনরা সাইট দেখছেন' : 'Maintenance mode is on. Only admins see the site.'}
        </Link>
      )}
    </>
  );
}

function SiteLayout() {
  const { pathname } = useLocation();
  const { suspended } = useAuth();
  const { language } = useLanguage();
  // The player starts at the top of the watch page, so it needs to clear the fixed navbar
  const clearNavbar = pathname.startsWith('/watch/');

  return (
    <div className="min-h-screen bg-surface-950 pb-[var(--tabbar-h)]">
      <Navbar />
      {suspended && (
        <p role="alert" className="fixed inset-x-4 bottom-[calc(var(--tabbar-h)+1rem)] z-50 mx-auto max-w-lg rounded-lg border border-surface-700 bg-surface-900 p-4 text-center font-medium text-surface-50 shadow-2xl">
          {suspendedText(language === 'bn')}
        </p>
      )}
      <main className={clearNavbar ? 'pt-nav' : undefined}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <AdminProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/movie/:slug" element={<ContentDetailPage />} />
                <Route path="/series/:slug" element={<ContentDetailPage />} />
                <Route path="/movies" element={<MoviesPage />} />
                <Route path="/series" element={<SeriesPage />} />
                <Route path="/live-tv" element={<LiveTVPage />} />
                <Route path="/reels" element={<ReelsPage />} />
                <Route path="/natok" element={<NatokPage />} />
                <Route path="/telefilm" element={<TelefilmPage />} />
                <Route path="/short-films" element={<ShortFilmsPage />} />
                <Route path="/music" element={<MusicPage />} />
                <Route path="/sports" element={<SportsPage />} />
                <Route path="/coming-soon" element={<ComingSoonPage />} />
                <Route path="/genres" element={<GenresPage />} />
                <Route path="/genre/:slug" element={<MoviesPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/category/:slug" element={<MoviesPage />} />
                <Route path="/artist/:slug" element={<ArtistPage />} />
                <Route path="/plans" element={<PlansPage />} />
                <Route path="/checkout/:plan" element={<CheckoutPage />} />
                <Route path="/payment/:id" element={<PaymentPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/watchlist" element={<WatchlistPage />} />
                <Route path="/watch/:slug" element={<WatchPage />} />
                <Route path="/watch/:slug/:episodeSlug" element={<WatchPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/delete-account" element={<DeleteAccountPage />} />
                <Route path="/cookies" element={<CookiesPage />} />
                <Route path="/content-guide" element={<ContentGuidePage />} />
              </Route>
              <Route path="/admin" element={<AdminLogin />} />
              <Route path="/admin/*" element={<AdminLayout />}>
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="content" element={<AdminContent />} />
                <Route path="artists" element={<AdminArtists />} />
                <Route path="demo" element={<AdminDemo />} />
                <Route path="live-tv" element={<AdminLiveTV />} />
                <Route path="genres" element={<AdminGenres />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="payments" element={<AdminPayments />} />
                <Route path="legal" element={<AdminLegalPages />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AdminProvider>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
