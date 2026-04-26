import { NavLink, useNavigate } from 'react-router-dom';
import { Tv, PlaySquare, Film, Star, Clock, Settings, LogOut, Search } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';
import { useState } from 'react';

export default function Sidebar() {
  const { logout } = useStore();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { icon: <Tv size={24} />, label: 'Live TV', path: '/' },
    { icon: <Film size={24} />, label: 'Movies', path: '/movies' },
    { icon: <PlaySquare size={24} />, label: 'Series', path: '/series' },
    { icon: <Star size={24} />, label: 'Favorites', path: '/favorites' },
    { icon: <Clock size={24} />, label: 'History', path: '/history' },
    { icon: <Search size={24} />, label: 'Search', path: '/search' },
  ];

  return (
    <div 
      className={cn(
        "h-screen bg-[#0e0e12] border-r border-white/5 flex flex-col transition-all duration-300 relative z-20 group",
        collapsed ? "w-24 hover:w-64" : "w-64"
      )}
      onMouseEnter={() => setCollapsed(false)}
      onMouseLeave={() => setCollapsed(true)}
    >
      <div className="p-6 flex items-center justify-center gap-4 text-blue-500 overflow-hidden shrink-0">
        <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center shrink-0">
          <Tv size={24} className="text-white" />
        </div>
        <span className={cn("font-bold text-xl text-white whitespace-nowrap transition-opacity", collapsed ? "opacity-0 hidden" : "opacity-100")}>
          NovaStream
        </span>
      </div>

      <nav className="flex-1 flex flex-col items-center group-hover:items-stretch px-3 py-4 space-y-4 overflow-hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => cn(
              "flex items-center gap-4 px-3 py-3 rounded-xl transition-all whitespace-nowrap",
              isActive 
                ? "bg-white/10 text-blue-400 border border-blue-500/50" 
                : "text-gray-500 hover:bg-white/5 hover:text-white border border-transparent"
            )}
          >
            <div className="shrink-0">{item.icon}</div>
            <span className={cn("font-medium transition-opacity", collapsed ? "opacity-0 hidden" : "opacity-100")}>
              {item.label}
            </span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 space-y-2 overflow-hidden shrink-0 flex flex-col items-center group-hover:items-stretch">
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center group-hover:justify-start gap-4 px-3 py-3 rounded-xl text-gray-500 hover:bg-red-500/10 hover:text-red-500 transition-colors whitespace-nowrap border border-transparent"
        >
          <LogOut size={24} className="shrink-0" />
          <span className={cn("font-medium transition-opacity", collapsed ? "opacity-0 hidden" : "opacity-100")}>
            Logout
          </span>
        </button>
      </div>
    </div>
  );
}
