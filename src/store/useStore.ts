import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Channel = {
  id: string;
  name: string;
  logo: string;
  url: string;
  category: string;
  group: 'live' | 'movie' | 'series';
  epgId?: string;
};

export type Category = {
  id: string;
  name: string;
  group: 'live' | 'movie' | 'series';
};

interface AppState {
  channels: Channel[];
  categories: Category[];
  favorites: string[]; // Channel IDs
  history: string[]; // Recent Channel IDs
  currentChannel: Channel | null;
  serverUrl: string;
  username: string;
  setLoginData: (url: string, user: string) => void;
  setPlaylist: (channels: Channel[], categories: Category[]) => void;
  setCurrentChannel: (channel: Channel | null) => void;
  toggleFavorite: (channelId: string) => void;
  clearHistory: () => void;
  logout: () => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      channels: [],
      categories: [],
      favorites: [],
      history: [],
      currentChannel: null,
      serverUrl: '',
      username: '',
      setLoginData: (url, username) => set({ serverUrl: url, username }),
      setPlaylist: (channels, categories) => set({ channels, categories }),
      setCurrentChannel: (channel) => 
        set((state) => {
          if (!channel) return { currentChannel: null };
          // Add to history, max 20
          const filteredHistory = state.history.filter(id => id !== channel.id);
          const newHistory = [channel.id, ...filteredHistory].slice(0, 20);
          return { currentChannel: channel, history: newHistory };
        }),
      toggleFavorite: (channelId) =>
        set((state) => ({
          favorites: state.favorites.includes(channelId)
            ? state.favorites.filter(id => id !== channelId)
            : [...state.favorites, channelId]
        })),
      clearHistory: () => set({ history: [] }),
      logout: () => set({ channels: [], categories: [], currentChannel: null, serverUrl: '', username: '' })
    }),
    {
      name: 'iptv-storage',
      partialize: (state) => ({ 
        favorites: state.favorites, 
        history: state.history,
        serverUrl: state.serverUrl,
        username: state.username
      }), // only persist specific fields
    }
  )
);
