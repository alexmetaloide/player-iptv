/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './components/layout/Layout';
import ChannelBrowser from './pages/ChannelBrowser';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route path="/" element={<Layout />}>
          <Route index element={<ChannelBrowser filterGroup="live" />} />
          <Route path="movies" element={<ChannelBrowser filterGroup="movie" />} />
          <Route path="series" element={<ChannelBrowser filterGroup="series" />} />
          <Route path="favorites" element={<ChannelBrowser showFavoritesOnly />} />
          <Route path="history" element={<ChannelBrowser showHistoryOnly />} />
          <Route path="search" element={<ChannelBrowser />} />
        </Route>
        
        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
