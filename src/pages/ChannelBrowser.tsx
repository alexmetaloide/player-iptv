import { useState, useMemo, useEffect, useRef } from 'react';
import { useStore, Channel } from '../store/useStore';
import VideoPlayer from '../components/video/VideoPlayer';
import { cn } from '../lib/utils';
import { Search, Star, PlaySquare } from 'lucide-react';

interface Props {
  filterGroup?: 'live' | 'movie' | 'series';
  showFavoritesOnly?: boolean;
  showHistoryOnly?: boolean;
}

export default function ChannelBrowser({ filterGroup = 'live', showFavoritesOnly, showHistoryOnly }: Props) {
  const { channels, categories, currentChannel, setCurrentChannel, favorites, history, toggleFavorite } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  
  // Ref for keyboard navigation
  const listRef = useRef<HTMLDivElement>(null);
  const [focusedIndex, setFocusedIndex] = useState(0);

  // Filter categories based on group
  const groupCategories = useMemo(() => {
    return categories.filter(c => c.group === filterGroup);
  }, [categories, filterGroup]);

  // Filter channels
  const filteredChannels = useMemo(() => {
    let result = channels;

    if (showFavoritesOnly) {
      result = result.filter(c => favorites.includes(c.id));
    } else if (showHistoryOnly) {
      result = history.map(id => channels.find(c => c.id === id)).filter((c): c is Channel => !!c);
    } else {
      result = result.filter(c => c.group === filterGroup);
      if (activeCategory !== 'all') {
        result = result.filter(c => c.category === activeCategory);
      }
    }

    if (searchTerm) {
      result = result.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }

    return result;
  }, [channels, filterGroup, activeCategory, searchTerm, showFavoritesOnly, showHistoryOnly, favorites, history]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex(prev => Math.min(prev + 1, filteredChannels.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex(prev => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredChannels[focusedIndex]) {
          setCurrentChannel(filteredChannels[focusedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredChannels, focusedIndex, setCurrentChannel]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
        const activeElement = listRef.current.children[focusedIndex] as HTMLElement;
        if (activeElement) {
            activeElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }
  }, [focusedIndex]);

  return (
    <div className="h-full flex flex-col md:flex-row relative">
      {/* Background Player Layer */}
      <div className="absolute inset-0 z-0">
          <VideoPlayer />
      </div>

      {/* Floating UI Overlay */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col md:flex-row bg-transparent">
          {/* Main content area spacer */}
          <div className="flex-1 pointer-events-none" />

          {/* Sidebar / List - Right side */}
          <div className="w-full md:w-96 h-full bg-[#0e0e12]/95 backdrop-blur-xl border-l border-white/5 flex flex-col pointer-events-auto shadow-2xl transition-transform duration-300 transform md:translate-x-0">
            
            {/* Header / Search */}
            <div className="p-6 border-b border-white/5 space-y-6 shrink-0">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                    <input 
                        type="text" 
                        placeholder="Search channels..." 
                        className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-gray-100 placeholder:text-gray-500 focus:outline-none focus:border-blue-500 transition-all font-sans"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onFocus={() => setFocusedIndex(-1)} // Disable arrow selection when typing
                    />
                </div>
                
                {/* Categories */}
                {!showFavoritesOnly && !showHistoryOnly && groupCategories.length > 0 && (
                    <div className="flex overflow-x-auto gap-4 pb-2 border-b border-white/5 scrollbar-none">
                        <button 
                            onClick={() => setActiveCategory('all')}
                            className={cn(
                                "pb-4 border-b-2 text-sm font-medium whitespace-nowrap transition-colors",
                                activeCategory === 'all' ? "border-blue-500 text-white" : "border-transparent text-gray-500 hover:text-white"
                            )}
                        >
                            All
                        </button>
                        {groupCategories.map(cat => (
                            <button 
                                key={cat.id}
                                onClick={() => setActiveCategory(cat.id)}
                                className={cn(
                                    "pb-4 border-b-2 text-sm font-medium whitespace-nowrap transition-colors",
                                    activeCategory === cat.id ? "border-blue-500 text-white" : "border-transparent text-gray-500 hover:text-white"
                                )}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar" ref={listRef}>
                {filteredChannels.length === 0 ? (
                    <div className="text-center text-gray-500 py-10">No channels found</div>
                ) : (
                    filteredChannels.map((channel, idx) => (
                        <div 
                            key={`${channel.id}-${idx}`}
                            className={cn(
                                "group flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all duration-200 border",
                                currentChannel?.id === channel.id 
                                    ? "bg-[#1a1a22] border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)] shadow-blue-500/20"
                                    : focusedIndex === idx 
                                        ? "bg-white/10 border-white/20"
                                        : "bg-white/[0.03] border-white/10 hover:bg-white/5"
                            )}
                            onClick={() => {
                                setFocusedIndex(idx);
                                setCurrentChannel(channel);
                            }}
                        >
                            <div className="flex items-center space-x-4 min-w-0">
                                {/* Logo */}
                                <div className="w-12 h-12 bg-white/5 rounded-lg flex items-center justify-center border border-white/10 shrink-0 overflow-hidden">
                                    {channel.logo ? (
                                        <img src={channel.logo} alt={channel.name} className="w-8 h-8 object-contain opacity-90" onError={(e) => { e.currentTarget.src = ''; }} />
                                    ) : (
                                        <span className="text-xs font-bold text-gray-400">TV</span>
                                    )}
                                </div>

                                {/* Info */}
                                <div className="min-w-0 flex flex-col">
                                    <h4 className={cn(
                                        "font-bold text-sm truncate",
                                        currentChannel?.id === channel.id ? "text-white" : "text-gray-300"
                                    )}>
                                        {channel.name}
                                    </h4>
                                    <div className="text-gray-500 text-[10px] uppercase font-bold truncate">
                                        {categories.find(c => c.id === channel.category)?.name || 'Uncategorized'}
                                    </div>
                                </div>
                            </div>

                            {/* Favorite Button */}
                            <button 
                                onClick={(e) => { e.stopPropagation(); toggleFavorite(channel.id); }}
                                className="p-2 opacity-0 group-hover:opacity-100 transition focus:opacity-100 shrink-0"
                            >
                                <Star 
                                    className={cn("w-5 h-5", favorites.includes(channel.id) ? "fill-yellow-500 text-yellow-500" : "text-gray-500 hover:text-white")} 
                                />
                            </button>
                        </div>
                    ))
                )}
            </div>
          </div>
      </div>

    </div>
  );
}
