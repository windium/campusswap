import { useEffect } from 'react';
import { useAuth } from './hooks/useAuth.js';
import { useAppStore } from './store/useAppStore.js';
import { Route, Routes, useMatch, useParams, useSearchParams } from 'react-router';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Navbar from './components/Navbar.jsx';
import BrowsePage from './pages/BrowsePage.jsx';
import ListingDetailPage from './pages/ListingDetailPage.jsx';
import SellPage from './pages/SellPage.jsx';
import EditListingPage from './pages/EditListingPage.jsx';
import FavoritesPage from './pages/FavoritesPage.jsx';
import MyListingsPage from './pages/MyListingsPage.jsx';
import PublicProfilePage from './pages/PublicProfilePage.jsx';
import EditProfilePage from './pages/EditProfilePage.jsx';
import InboxPage from './pages/InboxPage.jsx';
import ConversationPage from './pages/ConversationPage.jsx';
import styles from './App.module.css';
import NotFoundPage from './pages/NotFoundPage.jsx';

// A new key per conversation, so switching threads starts with a clean page.
function ConversationRoute() {
  const { conversationId } = useParams();
  return <ConversationPage key={conversationId} />;
}

export default function App() {
  const { user } = useAuth();
  const userId = user?.id;
  const viewingFavorites = !!useMatch('/favorites');
  const loadFavorites = useAppStore((s) => s.loadFavorites);
  const resetFavorites = useAppStore((s) => s.resetFavorites);

  useEffect(() => {
    if (userId) loadFavorites();
    else resetFavorites();
  }, [userId, viewingFavorites, loadFavorites, resetFavorites]);

  const [params] = useSearchParams();
  return (
    <div className={styles.app}>
      <Navbar key={params.get('q')} />
      <main>
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<BrowsePage />} />
          <Route path="/listings/:id" element={<ListingDetailPage />} />
          <Route path="/users/:id" element={<PublicProfilePage />} />
          <Route path="/login" element={<AuthPage key="login" />} />
          <Route path="/register" element={<AuthPage key="register" signup />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/sell" element={<SellPage />} />
            <Route path="/listings/:id/edit" element={<EditListingPage />} />
            <Route path="/my-listings" element={<MyListingsPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/profile" element={<EditProfilePage />} />
            <Route path="/messages" element={<InboxPage />} />
            <Route path="/messages/:conversationId" element={<ConversationRoute />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}
