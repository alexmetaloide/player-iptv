import { Outlet, Navigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';
import Sidebar from './Sidebar';

export default function Layout() {
  const { channels } = useStore();

  if (channels.length === 0) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex bg-[#08080a] text-gray-100 h-screen font-sans overflow-hidden">
      <Sidebar />
      <main className="flex-1 relative overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
