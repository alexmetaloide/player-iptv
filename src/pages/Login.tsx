import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { fetchM3uPlaylist, fetchXtream } from '../services/api';
import { Loader2, Tv, FileText, Server } from 'lucide-react';

export default function Login() {
  const [method, setMethod] = useState<'m3u' | 'xtream'>('m3u');
  const [url, setUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { setPlaylist, setLoginData } = useStore();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (method === 'm3u') {
        if (!url) throw new Error('Playlist URL is required');
        const data = await fetchM3uPlaylist(url);
        setPlaylist(data.channels, data.categories);
      } else {
        if (!url || !username || !password) throw new Error('All fields are required');
        setLoginData(url, username);
        const data = await fetchXtream(url, username, password);
        setPlaylist(data.channels, data.categories);
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Failed to load playlist. Check your credentials or URL.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08080a] flex items-center justify-center p-4 font-sans text-gray-100">
      <div className="w-full max-w-md bg-[#0e0e12] border border-white/5 rounded-2xl shadow-2xl overflow-hidden p-8">
        
        <div className="flex flex-col items-center justify-center gap-4 mb-10">
          <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Tv className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">NovaStream</h1>
        </div>

        <div className="flex bg-white/5 p-1 rounded-xl mb-8 border border-white/10">
          <button
            type="button"
            onClick={() => setMethod('m3u')}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all ${method === 'm3u' ? 'bg-[#1a1a22] text-blue-400 border border-blue-500/50 shadow-md' : 'text-gray-500 hover:text-white'}`}
          >
            <FileText size={16} /> M3U
          </button>
          <button
            type="button"
            onClick={() => setMethod('xtream')}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all ${method === 'xtream' ? 'bg-[#1a1a22] text-blue-400 border border-blue-500/50 shadow-md' : 'text-gray-500 hover:text-white'}`}
          >
            <Server size={16} /> Xtream
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
              {method === 'm3u' ? 'Playlist URL' : 'Server URL'}
            </label>
            <input
              type="text"
              placeholder={method === 'm3u' ? "http://example.com/playlist.m3u" : "http://server.com:port"}
              className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-all placeholder:text-gray-600"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          {method === 'xtream' && (
            <>
              <div>
                <label className="block text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">Username</label>
                <input
                  type="text"
                  placeholder="Enter username"
                  className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-all placeholder:text-gray-600"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">Password</label>
                <input
                  type="password"
                  placeholder="Enter password"
                  className="w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-all placeholder:text-gray-600"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3.5 rounded-xl flex items-center justify-center transition-all disabled:opacity-50 mt-8 shadow-lg shadow-blue-600/30"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Connect to Server'}
          </button>
        </form>
      </div>
    </div>
  );
}
