import { Route, Routes, useParams } from 'react-router';
import Navbar from './components/Navbar.jsx';
import ComingSoon from './components/ComingSoon.jsx';
import InboxPage from './pages/InboxPage.jsx';
import ConversationPage from './pages/ConversationPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// A new key per conversation, so switching threads starts with a clean page.
function ConversationRoute() {
  const { conversationId } = useParams();
  return <ConversationPage key={conversationId} />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          {/* Public pages */}
          <Route path="/" element={<ComingSoon title="Browse listings" feature="F6, F7" />} />
          <Route path="/listings/:id" element={<ComingSoon title="Listing detail" feature="F8" />} />
          <Route path="/users/:id" element={<ComingSoon title="Seller profile" feature="F12" />} />
          <Route path="/login" element={<ComingSoon title="Log in" feature="F2" />} />
          <Route path="/register" element={<ComingSoon title="Sign up" feature="F1" />} />

          {/* Pages that need login.
              TODO (Ertuğrul, task 1): put these routes inside <Route element={<ProtectedRoute />}>. */}
          <Route path="/sell" element={<ComingSoon title="Sell an item" feature="F4" />} />
          <Route path="/listings/:id/edit" element={<ComingSoon title="Edit listing" feature="F5" />} />
          <Route path="/my-listings" element={<ComingSoon title="My listings" feature="F11" />} />
          <Route path="/favorites" element={<ComingSoon title="Favorites" feature="F9" />} />
          <Route path="/profile" element={<ComingSoon title="Edit profile" feature="F12" />} />
          <Route path="/messages" element={<InboxPage />} />
          <Route path="/messages/:conversationId" element={<ConversationRoute />} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  );
}
