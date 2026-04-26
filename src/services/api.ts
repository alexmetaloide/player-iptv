import parser from 'iptv-playlist-parser';
import { Channel, Category } from '../store/useStore';

export interface EpgProgram {
  id: string;
  channelId: string;
  title: string;
  start: string;
  stop: string;
  description: string;
}

export async function fetchEpg(url: string, channelId: string): Promise<EpgProgram[]> {
  try {
    const res = await fetch('/api/proxy/text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    
    if (!res.ok) throw new Error('Failed to fetch EPG');
    
    const text = await res.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(text, "text/xml");
    
    const programmes = Array.from(xmlDoc.getElementsByTagName("programme"));
    
    return programmes
      .filter(p => p.getAttribute("channel") === channelId)
      .map(p => {
        const titleEl = p.getElementsByTagName("title")[0];
        const descEl = p.getElementsByTagName("desc")[0];
        const start = p.getAttribute("start") || "";
        const channel = p.getAttribute("channel") || "";
        
        return {
          id: start + channel,
          channelId: channel,
          title: titleEl?.textContent || 'Unknown Program',
          start: start,
          stop: p.getAttribute("stop") || "",
          description: descEl?.textContent || ''
        };
      });

  } catch (error) {
    console.error('Error fetching EPG', error);
    return [];
  }
}

export async function fetchM3uPlaylist(url: string): Promise<{ channels: Channel[], categories: Category[] }> {
  try {
    const res = await fetch('/api/proxy/text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url })
    });
    
    if (!res.ok) throw new Error('Failed to fetch playlist');
    
    const text = await res.text();
    const result = parser.parse(text);

    const channels: Channel[] = [];
    const categoriesMap: Map<string, Category> = new Map();

    result.items.forEach((item, index) => {
      const groupTitle = item.group.title || 'Uncategorized';
      let group: 'live' | 'movie' | 'series' = 'live';
      
      // Basic heuristic to detect movies/series from group titles
      const groupLower = groupTitle.toLowerCase();
      if (groupLower.includes('movie') || groupLower.includes('vod') || groupLower.includes('film')) {
        group = 'movie';
      } else if (groupLower.includes('series') || groupLower.includes('tv shows')) {
        group = 'series';
      }

      const catId = `${group}-${groupTitle}`;
      if (!categoriesMap.has(catId)) {
        categoriesMap.set(catId, { id: catId, name: groupTitle, group });
      }

      channels.push({
        id: `ch-${index}`,
        name: item.name || 'Unknown Channel',
        logo: item.tvg.logo || '',
        url: item.url,
        category: catId,
        group,
        epgId: item.tvg.id || ''
      });
    });

    return {
      channels,
      categories: Array.from(categoriesMap.values())
    };
  } catch (error) {
    console.error('Error fetching M3U', error);
    throw error;
  }
}

// Dummy Xtream Codes fetcher (Xtream Codes API uses specific endpoints like player_api.php)
export async function fetchXtreamEpg(serverUrl: string, user: string, pass: string, streamId: string): Promise<EpgProgram[]> {
  const baseUrl = serverUrl.replace(/\/$/, "");
  const epgUrl = `${baseUrl}/player_api.php?username=${user}&password=${pass}&action=get_short_epg&stream_id=${streamId}`;

  try {
    const res = await fetch('/api/proxy/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: epgUrl })
    });
    const data = await res.json();
    
    if (!data || !data.epg_listings) return [];

    return data.epg_listings.map((p: any) => ({
      id: p.id,
      channelId: streamId,
      title: atob(p.title),
      start: p.start,
      stop: p.end,
      description: atob(p.description)
    }));

  } catch (err) {
    console.error('Xtream EPG fetch error', err);
    return [];
  }
}

export async function fetchXtream(serverUrl: string, user: string, pass: string): Promise<{ channels: Channel[], categories: Category[] }> {
  // To keep it clean, we'll implement a basic Xtream Codes Live proxy here.
  // Real implementation requires sequence of fetching categories -> channels.
  // This is a simplified version capturing Live Streams for an example.
  
  const baseUrl = serverUrl.replace(/\/$/, "");
  const liveUrl = `${baseUrl}/player_api.php?username=${user}&password=${pass}&action=get_live_streams`;
  const catsUrl = `${baseUrl}/player_api.php?username=${user}&password=${pass}&action=get_live_categories`;

  try {
    const [catsRes, streamsRes] = await Promise.all([
      fetch('/api/proxy/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: catsUrl })
      }).then(r => r.json()),
      fetch('/api/proxy/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: liveUrl })
      }).then(r => r.json())
    ]);

    const categories: Category[] = catsRes.map((c: any) => ({
      id: c.category_id,
      name: c.category_name,
      group: 'live'
    }));

    const channels: Channel[] = streamsRes.map((s: any) => ({
      id: `live-${s.stream_id}`,
      name: s.name,
      logo: s.stream_icon || '',
      // Xtream URL format: server/live/user/pass/stream_id.ts
      url: `${baseUrl}/live/${user}/${pass}/${s.stream_id}.m3u8`,
      category: s.category_id,
      group: 'live',
      epgId: s.epg_channel_id || ''
    }));

    return { channels, categories };
  } catch (err) {
    console.error('Xtream fetch error', err);
    throw err;
  }
}
