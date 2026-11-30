// Shared state that changes often and is used by distant components (Zustand).
import { create } from 'zustand';
import { api } from '../api/client.js';

const totalUnread = (conversations) => conversations.reduce((sum, c) => sum + c.unreadCount, 0);

export const useAppStore = create((set) => ({
  // Unread messages for the navbar badge.
  unreadCount: 0,
  setUnreadCount: (unreadCount) => set({ unreadCount }),
  // Recounts from the inbox (GET /api/conversations). Errors are ignored: the badge is not critical.
  refreshUnread: async () => {
    try {
      const { conversations } = await api.get('/conversations');
      set({ unreadCount: totalUnread(conversations) });
    } catch {
      // keep the old count
    }
  },
  setUnreadFromInbox: (conversations) => set({ unreadCount: totalUnread(conversations) }),

  // TODO (Ertuğrul, F9): favorites live here too, e.g.
  // favoriteIds: new Set(), loadFavorites(), toggleFavorite(listingId)
}));
