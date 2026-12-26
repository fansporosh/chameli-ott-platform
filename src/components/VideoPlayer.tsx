import { useState, useRef, useEffect, useCallback } from 'react';
import type Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, SkipBack, SkipForward, Settings, PictureInPicture } from 'lucide-react';

interface VideoPlayerProps {
  src?: string;
  poster?: string;
  title: string;
  /** Called once, when playback first starts. Drive embeds report no playback, so there it is called when the embed loads. */
  onStart?: () => void;
  onComplete?: () => void;
  onProgress?: (progress: number, currentTime: number) => void;
  autoPlay?: boolean;
  showControls?: boolean;
  /** Live channel: treat the address as HLS unless it is clearly a video file, and show live controls. */
  live?: boolean;
}

const DEFAULT_SRC = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

// iPhone Safari can only put the <video> element itself into fullscreen.
type IOSVideoElement = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

function isHlsUrl(url: string, live: boolean) {
  const path = url.split(/[?#]/)[0].toLowerCase();
  if (path.endsWith('.m3u8')) return true;
  return live && !/\.(mp4|m4v|webm|ogv|ogg|mov)$/.test(path);
}

function isGoogleDriveUrl(url: string) {
  return url.includes('drive.google.com') || url.includes('docs.google.com/videos');
}

function toGoogleDriveEmbed(url: string) {
  const match = url.match(/(?:\/d\/|id=)([a-zA-Z0-9_-]{20,})/);
  if (match) return `https://drive.google.com/file/d/${match[1]}/preview`;
  return url;
}

export default function VideoPlayer(props: VideoPlayerProps) {
  const { src = DEFAULT_SRC, title, onStart } = props;
  if (isGoogleDriveUrl(src)) {
    return (
      <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden">
        <iframe
          src={toGoogleDriveEmbed(src)}
          className="w-full h-full"
          allow="autoplay; fullscreen"
          allowFullScreen
          frameBorder="0"
          title={title}
          onLoad={onStart}
        />
      </div>
    );
  }
  return <NativePlayer {...props} src={src} />;
}

function NativePlayer({
  src,
  poster,
  title,
  onStart,
  onComplete,
  onProgress,
  autoPlay = false,
  showControls: initialShowControls = true,
  live = false,
}: VideoPlayerProps & { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [showControls, setShowControls] = useState(initialShowControls);
  const [fullscreen, setFullscreen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Live streams report an infinite duration, so there is no timeline to seek on.
  const isLive = live || duration === Infinity;

  // Attach the source. hls.js is tried first because it works in Chrome, Edge,
  // Firefox and desktop Safari; browsers without it (iPhone) play HLS natively.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let hls: Hls | null = null;

    setError(null);
    setLoading(true);
    setPlaying(false);

    const fail = (message = 'Video failed to load') => {
      if (cancelled) return;
      setError(message);
      setLoading(false);
    };

    const attach = async () => {
      if (!isHlsUrl(src, live)) {
        video.src = src;
        return;
      }

      const { default: HlsPlayer } = await import('hls.js');
      if (cancelled) return;

      if (!HlsPlayer.isSupported()) {
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = src;
        } else {
          fail('This browser cannot play live streams');
        }
        return;
      }

      const player = new HlsPlayer({ liveDurationInfinity: true });
      hls = player;
      let lastRecovery = 0;
      player.on(HlsPlayer.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        // Decoder hiccups can usually be recovered; give up if they repeat quickly.
        if (data.type === HlsPlayer.ErrorTypes.MEDIA_ERROR && Date.now() - lastRecovery > 5000) {
          lastRecovery = Date.now();
          player.recoverMediaError();
          return;
        }
        console.error('Stream error:', data.type, data.details);
        player.destroy();
        fail(live ? 'This channel is not available right now' : undefined);
      });
      player.loadSource(src);
      player.attachMedia(video);
    };

    attach().catch((err) => {
      console.error('Player error:', err);
      fail();
    });

    return () => {
      cancelled = true;
      hls?.destroy();
      video.removeAttribute('src');
      video.load();
    };
  }, [src, live, reloadKey]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const hideControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (playing && !showSettings) {
        setShowControls(false);
      }
    }, 3000);
  }, [playing, showSettings]);

  useEffect(() => {
    if (playing) {
      hideControlsTimeout();
    }
    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [playing, hideControlsTimeout]);

  const togglePlay = () => {
    if (!videoRef.current) return;

    if (playing) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch((e) => {
        console.error('Play error:', e);
      });
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !muted;
    setMuted(!muted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    if (!videoRef.current) return;
    videoRef.current.volume = vol;
    setVolume(vol);
    setMuted(vol === 0);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);

    // Get buffered amount
    if (videoRef.current.buffered.length > 0) {
      setBuffered(videoRef.current.buffered.end(videoRef.current.buffered.length - 1));
    }

    if (onProgress && duration > 0 && isFinite(duration)) {
      onProgress((videoRef.current.currentTime / duration) * 100, videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
    setLoading(false);
    if (autoPlay) startPlayback(videoRef.current);
  };

  // Browsers may refuse to autoplay with sound, so fall back to muted playback.
  const startPlayback = async (video: HTMLVideoElement) => {
    try {
      await video.play();
    } catch (err) {
      if ((err as DOMException).name !== 'NotAllowedError') return;
      video.muted = true;
      setMuted(true);
      video.play().catch(() => {});
    }
  };

  const handlePlaying = () => {
    setLoading(false);
    if (startedRef.current) return;
    startedRef.current = true;
    onStart?.();
  };

  const handleWaiting = () => setLoading(true);
  const handleCanPlay = () => setLoading(false);

  const handleError = () => {
    // While hls.js is attached (blob: source) it reports and recovers errors itself.
    if (!videoRef.current?.getAttribute('src') || videoRef.current.src.startsWith('blob:')) return;
    setError('Video failed to load');
    setLoading(false);
  };

  const handleEnded = () => {
    setPlaying(false);
    if (onComplete) onComplete();
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!progressRef.current || !videoRef.current || !isFinite(duration)) return;
    const rect = progressRef.current.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    videoRef.current.currentTime = percent * duration;
    setCurrentTime(percent * duration);
  };

  const seekTo = (time: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(time, duration));
  };

  const skip = (seconds: number) => {
    if (!videoRef.current) return;
    seekTo(videoRef.current.currentTime + seconds);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;

    if (!containerRef.current.requestFullscreen) {
      (videoRef.current as IOSVideoElement | null)?.webkitEnterFullscreen?.();
      return;
    }

    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
    }
  };

  const togglePiP = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (err) {
      console.error('PiP error:', err);
    }
  };

  const changePlaybackRate = (rate: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = rate;
    setPlaybackRate(rate);
    setShowSettings(false);
  };

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds)) return '0:00';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const hasTimeline = duration > 0 && isFinite(duration);
  const progress = hasTimeline ? (currentTime / duration) * 100 : 0;
  const bufferedPercent = hasTimeline ? (buffered / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-xl overflow-hidden group"
      onMouseMove={() => {
        setShowControls(true);
        hideControlsTimeout();
      }}
      onMouseLeave={() => playing && setShowControls(false)}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        poster={poster}
        className="w-full h-full object-contain"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onPlaying={handlePlaying}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onEnded={handleEnded}
        onWaiting={handleWaiting}
        onCanPlay={handleCanPlay}
        onError={handleError}
        onClick={togglePlay}
        playsInline
      />

      {/* Loading Spinner */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="w-16 h-16 border-4 border-surface-700 border-t-brand-500 rounded-full animate-spin" />
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80">
          <div className="text-center">
            <p className="text-white text-lg mb-2">{error}</p>
            <button
              onClick={() => setReloadKey((k) => k + 1)}
              className="btn-primary text-sm px-4 py-2"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Center Play Button (when paused) */}
      <div
        className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${
          playing ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <button
          onClick={togglePlay}
          className="w-24 h-24 rounded-full bg-brand-500/90 hover:bg-brand-500 backdrop-blur-sm flex items-center justify-center shadow-2xl shadow-brand-500/30 hover:scale-110 transition-all"
        >
          <Play className="w-12 h-12 text-white fill-white ml-2" />
        </button>
      </div>

      {/* Gradient Overlay */}
      <div
        className={`absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Controls */}
      <div
        className={`absolute bottom-0 left-0 right-0 p-4 transition-all duration-300 ${
          showControls ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        {/* Progress Bar */}
        {!isLive && (
          <div
            ref={progressRef}
            onClick={seek}
            className="relative h-1.5 bg-surface-700/50 rounded-full mb-4 cursor-pointer group/progress hover:h-2.5 transition-all"
          >
            {/* Buffered */}
            <div
              className="absolute left-0 top-0 h-full bg-surface-500/50 rounded-full"
              style={{ width: `${bufferedPercent}%` }}
            />
            {/* Progress */}
            <div
              className="absolute left-0 top-0 h-full bg-brand-500 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
            {/* Thumb */}
            <div
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-brand-500 rounded-full opacity-0 group-hover/progress:opacity-100 shadow-lg transition-all"
              style={{ left: `calc(${progress}% - 8px)` }}
            />
            {/* Preview Tooltip */}
            <div
              className="absolute bottom-full mb-2 -translate-x-1/2 bg-surface-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover/progress:opacity-100 transition-opacity pointer-events-none"
              style={{ left: `${progress}%` }}
            >
              {formatTime(currentTime)}
            </div>
          </div>
        )}

        {/* Controls Row */}
        <div className="flex items-center justify-between">
          {/* Left Controls */}
          <div className="flex items-center gap-2">
            {/* Play/Pause */}
            <button
              onClick={togglePlay}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              {playing ? (
                <Pause className="w-6 h-6 text-white" />
              ) : (
                <Play className="w-6 h-6 text-white" />
              )}
            </button>

            {!isLive && (
              <>
                {/* Skip Back */}
                <button
                  onClick={() => skip(-10)}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors group"
                >
                  <div className="relative">
                    <SkipBack className="w-5 h-5 text-white" />
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] text-white font-bold">
                      10
                    </span>
                  </div>
                </button>

                {/* Skip Forward */}
                <button
                  onClick={() => skip(10)}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors group"
                >
                  <div className="relative">
                    <SkipForward className="w-5 h-5 text-white" />
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] text-white font-bold">
                      10
                    </span>
                  </div>
                </button>
              </>
            )}

            {/* Volume Control */}
            <div
              className="flex items-center group/volume"
              onMouseEnter={() => setShowVolumeSlider(true)}
              onMouseLeave={() => setShowVolumeSlider(false)}
            >
              <button
                onClick={toggleMute}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-5 h-5 text-white" />
                ) : (
                  <Volume2 className="w-5 h-5 text-white" />
                )}
              </button>
              <div
                className={`overflow-hidden transition-all duration-300 ${
                  showVolumeSlider ? 'w-24 opacity-100' : 'w-0 opacity-0'
                }`}
              >
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-full h-1 bg-surface-600 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                />
              </div>
            </div>

            {/* Time */}
            {isLive ? (
              <div className="flex items-center gap-1.5 text-white text-xs font-bold px-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                LIVE
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-white text-sm px-2">
                <span className="font-medium">{formatTime(currentTime)}</span>
                <span className="text-surface-500">/</span>
                <span className="text-surface-400">{formatTime(duration)}</span>
              </div>
            )}
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {/* Title */}
            <div className="hidden sm:block max-w-xs truncate text-white text-sm mr-2">
              {title}
            </div>

            {/* Settings (playback speed, not meaningful for live) */}
            {!isLive && (
              <div className="relative">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <Settings className="w-5 h-5 text-white" />
                </button>

                {/* Settings Menu */}
                {showSettings && (
                  <div className="absolute bottom-full right-0 mb-2 w-48 bg-surface-900/95 backdrop-blur-xl rounded-xl shadow-xl border border-surface-700 overflow-hidden animate-scale-in">
                    <div className="p-2">
                      <p className="text-xs text-surface-400 px-3 py-2">Playback Speed</p>
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          onClick={() => changePlaybackRate(rate)}
                          className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors ${
                            playbackRate === rate
                              ? 'bg-brand-500/20 text-brand-400'
                              : 'text-surface-300 hover:bg-surface-800'
                          }`}
                        >
                          {rate === 1 ? 'Normal' : `${rate}x`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Picture-in-Picture */}
            {document.pictureInPictureEnabled && (
              <button
                onClick={togglePiP}
                className="p-2 rounded-lg hover:bg-white/10 transition-colors hidden sm:block"
              >
                <PictureInPicture className="w-5 h-5 text-white" />
              </button>
            )}

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors"
            >
              {fullscreen ? (
                <Minimize className="w-5 h-5 text-white" />
              ) : (
                <Maximize className="w-5 h-5 text-white" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Keyboard Shortcuts Hint */}
      <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <div className="text-xs text-surface-400 bg-surface-900/80 px-3 py-1.5 rounded-lg">
          {playing ? 'Space to pause' : 'Space to play'} {isLive ? '' : '• ← → Seek '}• ↑ ↓ Volume
        </div>
      </div>
    </div>
  );
}
