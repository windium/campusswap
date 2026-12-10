// Shared state that changes often and is used by distant components (Zustand).
import { create } from 'zustand';
import { api, tokenStore } from '../api/client.js';

let favoritesRequest = 0;

const totalUnread = (conversations) => conversations.reduce((sum, c) => sum + c.unreadCount, 0);

export const useAppStore = create((set, get) => ({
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

  favoriteIds: new Set(),
  favorites: null,
  favoritesError: '',
  resetFavorites: () => set({ favoriteIds: new Set(), favorites: null, favoritesError: '' }),

  loadFavorites: async () => {
    const token = tokenStore.get();
    const request = ++favoritesRequest;
    set({ favoritesError: '', favorites: null });
    try {
      const { items } = await api.get('/favorites');
      if (request !== favoritesRequest || token !== tokenStore.get()) return;
      set({ favorites: items, favoriteIds: new Set(items.map((item) => item.id)) });
    } catch (err) {
      if (request === favoritesRequest && token === tokenStore.get()) set({ favoritesError: err.message });
    }
  },

  toggleFavorite: async (listingId) => {
    const token = tokenStore.get();
    const saved = get().favoriteIds.has(listingId);
    const path = `/favorites/${listingId}`;
    if (saved) await api.del(path);
    else await api.put(path);
    if (token !== tokenStore.get()) return;

    set((state) => {
      const favoriteIds = new Set(state.favoriteIds);
      if (saved) favoriteIds.delete(listingId);
      else favoriteIds.add(listingId);
      return { favoriteIds };
    });
    // Refresh the cards too, including the server's newest-first order.
    await get().loadFavorites();
  },
}));
