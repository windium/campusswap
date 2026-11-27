import { useCallback, useState } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { usePolling } from '../hooks/usePolling.js';
import { useAppStore } from '../store/useAppStore.js';
import { api } from '../api/client.js';
import styles from './Navbar.module.css';

const UNREAD_POLL_MS = 30_000;

export default function Navbar() {
  const { user, isLoggedIn, logout } = useAuth();
  const unreadCount = useAppStore((s) => s.unreadCount);
  const setUnreadCount = useAppStore((s) => s.setUnreadCount);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [menuOpen, setMenuOpen] = useState(false);

  const refreshUnread = useCallback(() => {
    api
      .get('/conversations/unread-count')
      .then((data) => setUnreadCount(data.unreadCount))
      .catch(() => {}); // the badge is not important enough to show an error
  }, [setUnreadCount]);
  usePolling(refreshUnread, UNREAD_POLL_MS, isLoggedIn);

  function handleSearch(event) {
    event.preventDefault();
    const q = search.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  }

  function handleLogout() {
    setMenuOpen(false);
    logout();
    setUnreadCount(0);
    navigate('/');
  }

  const linkClass = ({ isActive }) => (isActive ? `${styles.link} ${styles.active}` : styles.link);

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Link to="/" className={styles.logo}>
          CampusSwap
        </Link>

        <form className={styles.search} onSubmit={handleSearch} role="search">
          <input
            className="input"
            type="search"
            placeholder="Search listings"
            aria-label="Search listings"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        <nav className={styles.links}>
          <NavLink to="/sell" className={linkClass}>
            Sell
          </NavLink>
          <NavLink to="/favorites" className={linkClass}>
            Favorites
          </NavLink>
          <NavLink to="/messages" className={linkClass}>
            Messages
            {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
          </NavLink>

          {isLoggedIn ? (
            <div className={styles.account}>
              <button type="button" className={styles.link} onClick={() => setMenuOpen((open) => !open)}>
                {user.name.split(' ')[0]} ▾
              </button>
              {menuOpen && (
                <div className={styles.menu} onClick={() => setMenuOpen(false)}>
                  <Link to="/my-listings">My listings</Link>
                  <Link to="/profile">Edit profile</Link>
                  <Link to={`/users/${user.id}`}>Public profile</Link>
                  <button type="button" onClick={handleLogout}>
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>
                Log in
              </NavLink>
              <Link to="/register" className="btn btn-primary">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
