import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useStore } from '../../store/useStore';

export default function VideoPlayer() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const { currentChannel } = useStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  let controlsTimeout = useRef<number | null>(null);

  useEffect(() => {
    if (!currentChannel || !videoRef.current) return;

    const video = videoRef.current;
    let hls: Hls | null = null;
    
    setIsLoading(true);
    setError(null);
    setIsPlaying(false);

    const playVideo = async () => {
      try {
        await video.play();
        setIsPlaying(true);
      } catch (err) {
        console.error('Auto-play failed', err);
        setIsPlaying(false);
      }
    };

    if (Hls.isSupported() && currentChannel.url.includes('.m3u8')) {
      hls = new Hls({
        maxMaxBufferLength: 30,
        enableWorker: true,
        xhrSetup: (xhr, url) => {
          xhr.open('GET', `/api/proxy/stream?url=${encodeURIComponent(url)}`, true);
        }
      });
      hls.loadSource(currentChannel.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false);
        playVideo();
      });
      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls?.startLoad(); // try to recover
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls?.recoverMediaError();
              break;
            default:
              hls?.destroy();
              setError('Stream error occurred');
              setIsLoading(false);
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      // Native Apple HLS
      video.src = `/api/proxy/stream?url=${encodeURIComponent(currentChannel.url)}`;
      video.addEventListener('loadedmetadata', () => {
        setIsLoading(false);
        playVideo();
      });
      video.addEventListener('error', () => {
        setError('Stream error occurred');
        setIsLoading(false);
      });
    } else {
      // Standard video format (mp4, webm) or proxy required for dash
      video.src = `/api/proxy/stream?url=${encodeURIComponent(currentChannel.url)}`;
      video.addEventListener('loadedmetadata', () => {
        setIsLoading(false);
        playVideo();
      });
    }

    return () => {
      if (hls) {
        hls.destroy();
      } else {
        video.src = '';
      }
    };
  }, [currentChannel]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
        video.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => setIsMuted(!isMuted);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = window.setTimeout(() => {
      setShowControls(false);
    }, 3000);
  };

  if (!currentChannel) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#08080a] text-gray-500">
        <MonitorPlay className="w-16 h-16 mb-4 opacity-50 text-gray-600" />
        <p className="text-sm font-medium">Select a channel to start watching</p>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full bg-black group overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setShowControls(false)}
    >
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/70 text-blue-500 backdrop-blur-sm">
            <Loader2 className="w-12 h-12 animate-spin mb-4" />
            <p className="font-bold tracking-widest text-xs uppercase text-white">Buffering Stream</p>
        </div>
      )}
      
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-black/80 text-red-500 backdrop-blur-sm">
            <p className="font-bold text-lg">{error}</p>
        </div>
      )}

      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        onClick={togglePlay}
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => setIsLoading(false)}
      />

      {/* Controls Overlay */}
      <div 
        className={cn(
          "absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black via-black/80 to-transparent pt-32 pb-8 px-8 transition-opacity duration-300",
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      >
        <div className="flex flex-col gap-4 max-w-6xl mx-auto">
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.6)]"></div>
              <span className="text-xs font-bold uppercase tracking-widest text-white/90">LIVE </span>
              <span className="text-xs font-bold text-gray-400 uppercase">• {currentChannel.group}</span>
            </div>
            
            <h2 className="text-white font-bold text-3xl drop-shadow-lg truncate tracking-tight">
                {currentChannel.name}
            </h2>
            
            <div className="flex items-center justify-between mt-4">
                <div className="flex items-center gap-6">
                    <button onClick={togglePlay} className="w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-all backdrop-blur-md border border-white/10">
                        {isPlaying ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current ml-1" />}
                    </button>
                    
                    <div className="flex items-center gap-3 group/vol">
                        <button onClick={toggleMute} className="text-gray-300 hover:text-white transition-colors">
                            {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
                        </button>
                        <input 
                            type="range" 
                            min="0" max="1" step="0.05"
                            value={isMuted ? 0 : volume}
                            onChange={(e) => {
                                setVolume(parseFloat(e.target.value));
                                setIsMuted(false);
                            }}
                            className="w-0 opacity-0 group-hover/vol:w-24 group-hover/vol:opacity-100 transition-all duration-300 accent-blue-500 h-1.5 bg-white/20 rounded-full appearance-none cursor-pointer"
                        />
                    </div>
                </div>

                <div className="flex gap-4 items-center">
                  <div className="px-3 py-1 bg-white/10 rounded font-bold text-[10px] uppercase tracking-wider text-gray-300 border border-white/5">
                    HLS stream
                  </div>
                  <button onClick={toggleFullscreen} className="text-gray-300 hover:text-white transition-colors p-2 bg-white/5 rounded-lg border border-white/5 hover:bg-white/10">
                      <Maximize size={20} />
                  </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}

// Icon helper
function MonitorPlay(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m10 7 5 3-5 3Z" />
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <path d="M12 17v4" />
      <path d="M8 21h8" />
    </svg>
  )
}
