// Shared state that changes often and is used by distant components (Zustand).
import { create } from 'zustand';

export const useAppStore = create((set) => ({
  // Unread messages for the navbar badge (updated by the Navbar and the conversation page).
  unreadCount: 0,
  setUnreadCount: (unreadCount) => set({ unreadCount }),

  // TODO (Ertuğrul, F9): favorites live here too, e.g.
  // favoriteIds: new Set(), loadFavorites(), toggleFavorite(listingId)
}));
