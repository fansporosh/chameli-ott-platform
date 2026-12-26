import { useState, useRef, useEffect, useCallback } from 'react';
import type Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, RotateCcw, RotateCw, Settings, PictureInPicture } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { useWatchReport } from '../hooks/useWatchReport';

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

type PlayerError = 'load' | 'unsupported' | 'channel' | 'devices';

const ERROR_TEXT: Record<PlayerError, { bn: string; en: string }> = {
  load: { bn: 'ভিডিওটি চালানো যাচ্ছে না', en: 'This video could not be played' },
  unsupported: { bn: 'এই ব্রাউজারে লাইভ চ্যানেল চলে না', en: 'This browser cannot play live streams' },
  channel: { bn: 'চ্যানেলটি এখন পাওয়া যাচ্ছে না', en: 'This channel is not available right now' },
  devices: {
    bn: 'এই অ্যাকাউন্টে এখন অন্য ডিভাইসে ভিডিও চলছে। সেখানে বন্ধ করে আবার চেষ্টা করুন।',
    en: 'This account is already playing on other devices. Stop one of them and try again.',
  },
};

const CONTROL = 'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/15 transition-colors';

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
    return <DrivePlayer src={src} title={title} onStart={onStart} />;
  }
  return <NativePlayer {...props} src={src} />;
}

function DrivePlayer({ src, title, onStart }: { src: string; title: string; onStart?: () => void }) {
  // The embed does not say whether it is playing, so an open player counts as watching
  const [blocked, setBlocked] = useState(false);
  useWatchReport(!blocked, () => setBlocked(true));
  if (blocked) {
    return (
      <div className="relative w-full aspect-video bg-black overflow-hidden">
        <PlayerNotice error="devices" onRetry={() => setBlocked(false)} />
      </div>
    );
  }
  return (
    <div className="relative w-full aspect-video bg-black overflow-hidden">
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

function PlayerNotice({ error, onRetry }: { error: PlayerError; onRetry: () => void }) {
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  return (
    <div role="alert" className="absolute inset-0 z-10 flex items-center justify-center bg-black/85 px-4 text-center">
      <div>
        <p className="mb-4 text-lg font-medium text-white">{ERROR_TEXT[error][isBangla ? 'bn' : 'en']}</p>
        <button type="button" onClick={onRetry} className="btn-primary !px-5 !py-2.5">
          {isBangla ? 'আবার চেষ্টা করুন' : 'Try again'}
        </button>
      </div>
    </div>
  );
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
  const { language } = useLanguage();
  const isBangla = language === 'bn';
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const touchRef = useRef(false);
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
  const [error, setError] = useState<PlayerError | null>(null);
  useWatchReport(playing, () => {
    videoRef.current?.pause();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    setError('devices');
  });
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

    const fail = (reason: PlayerError = 'load') => {
      if (cancelled) return;
      setError(reason);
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
          fail('unsupported');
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
        fail(live ? 'channel' : 'load');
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

  const revealControls = () => {
    setShowControls(true);
    hideControlsTimeout();
  };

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
    setError('load');
    setLoading(false);
  };

  const handleEnded = () => {
    setPlaying(false);
    if (onComplete) onComplete();
  };

  const seekTo = (time: number) => {
    if (!videoRef.current) return;
    const target = Math.max(0, Math.min(time, duration));
    videoRef.current.currentTime = target;
    setCurrentTime(target);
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

  // Keyboard: space or K plays and pauses, arrows skip, M mutes, F goes fullscreen
  const handleKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable]')) return;
    if (e.key === ' ' && target.closest('button, a')) return;

    const actions: Record<string, () => void> = { ' ': togglePlay, k: togglePlay, m: toggleMute, f: toggleFullscreen };
    if (!isLive && isFinite(duration)) {
      actions.ArrowLeft = () => skip(-10);
      actions.ArrowRight = () => skip(10);
    }
    const action = actions[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!action) return;
    e.preventDefault();
    action();
    revealControls();
  };
  const handleKeyRef = useRef(handleKey);
  useEffect(() => { handleKeyRef.current = handleKey; });
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => handleKeyRef.current(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const localDigits = (text: string) => (isBangla ? text.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]) : text);

  const formatTime = (seconds: number) => {
    if (!isFinite(seconds) || isNaN(seconds)) return localDigits('0:00');
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hrs > 0) {
      return localDigits(`${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
    }
    return localDigits(`${mins}:${secs.toString().padStart(2, '0')}`);
  };

  const hasTimeline = duration > 0 && isFinite(duration);
  const controlsVisible = showControls || !playing;
  const progress = hasTimeline ? (currentTime / duration) * 100 : 0;
  const bufferedPercent = hasTimeline ? (buffered / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black overflow-hidden"
      onMouseMove={revealControls}
      onMouseLeave={() => playing && setShowControls(false)}
      onFocus={revealControls}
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
        onPointerDown={(e) => { touchRef.current = e.pointerType === 'touch'; }}
        onClick={() => (touchRef.current ? revealControls() : togglePlay())}
        playsInline
      />

      {/* Dims the picture behind the controls; clicks pass through to the video */}
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-20 w-20 animate-spin rounded-full border-4 border-white/20 border-t-white sm:h-24 sm:w-24" />
        </div>
      )}

      {!playing && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isBangla ? 'চালান' : 'Play'}
            className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-500 transition-colors hover:bg-brand-600 sm:h-[4.5rem] sm:w-[4.5rem]"
          >
            <Play className="ml-1 h-7 w-7 fill-white text-white sm:h-9 sm:w-9" />
          </button>
        </div>
      )}

      {error && (
        <PlayerNotice
          error={error}
          // Nothing is wrong with the video itself here, so keep its position
          onRetry={() => {
            if (error !== 'devices') return setReloadKey((k) => k + 1);
            setError(null);
            videoRef.current?.play().catch(() => {});
          }}
        />
      )}

      {/* Controls */}
      <div
        className={`absolute inset-x-0 bottom-0 px-2 pb-1 transition-opacity duration-300 sm:px-4 sm:pb-3 ${
          controlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {!isLive && (
          <div className="group/progress relative mx-2 flex h-5 items-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
            <div className="relative h-1 w-full rounded-full bg-white/25 transition-[height] group-hover/progress:h-1.5">
              <div className="absolute inset-y-0 left-0 rounded-full bg-white/30" style={{ width: `${bufferedPercent}%` }} />
              <div className="absolute inset-y-0 left-0 rounded-full bg-brand-500" style={{ width: `${progress}%` }} />
              <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500" style={{ left: `${progress}%` }} />
            </div>
            {/* The real control, laid over the drawn bar */}
            <input
              type="range"
              min={0}
              max={hasTimeline ? duration : 0}
              step={1}
              value={currentTime}
              disabled={!hasTimeline}
              onChange={(e) => seekTo(Number(e.target.value))}
              aria-label={isBangla ? 'ভিডিওর সময়' : 'Seek'}
              aria-valuetext={formatTime(currentTime)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex min-w-0 items-center sm:gap-1">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? (isBangla ? 'থামান' : 'Pause') : (isBangla ? 'চালান' : 'Play')}
              className={CONTROL}
            >
              {playing ? <Pause className="h-6 w-6 fill-current" /> : <Play className="h-6 w-6 fill-current" />}
            </button>

            {!isLive && (
              <>
                <button type="button" onClick={() => skip(-10)} aria-label={isBangla ? '১০ সেকেন্ড পেছনে' : 'Back 10 seconds'} className={`${CONTROL} relative`}>
                  <RotateCcw className="h-7 w-7" strokeWidth={1.5} />
                  <span className="absolute text-[0.625rem] font-bold">{localDigits('10')}</span>
                </button>
                <button type="button" onClick={() => skip(10)} aria-label={isBangla ? '১০ সেকেন্ড সামনে' : 'Forward 10 seconds'} className={`${CONTROL} relative`}>
                  <RotateCw className="h-7 w-7" strokeWidth={1.5} />
                  <span className="absolute text-[0.625rem] font-bold">{localDigits('10')}</span>
                </button>
              </>
            )}

            <div
              className="flex items-center"
              onMouseEnter={() => setShowVolumeSlider(true)}
              onMouseLeave={() => setShowVolumeSlider(false)}
            >
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? (isBangla ? 'শব্দ চালু করুন' : 'Unmute') : (isBangla ? 'শব্দ বন্ধ করুন' : 'Mute')}
                className={CONTROL}
              >
                {muted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <div className={`hidden overflow-hidden transition-all duration-300 sm:block ${showVolumeSlider ? 'w-24 px-1 opacity-100' : 'w-0 opacity-0'}`}>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={muted ? 0 : volume}
                  onChange={handleVolumeChange}
                  onFocus={() => setShowVolumeSlider(true)}
                  onBlur={() => setShowVolumeSlider(false)}
                  aria-label={isBangla ? 'শব্দের মাত্রা' : 'Volume'}
                  className="h-1 w-full cursor-pointer accent-white"
                />
              </div>
            </div>

            {isLive ? (
              <span className="flex items-center gap-2 px-2 text-sm font-semibold text-white">
                <span className="h-2 w-2 rounded-full bg-brand-500" />
                {isBangla ? 'লাইভ' : 'Live'}
              </span>
            ) : (
              <span className="whitespace-nowrap px-1 text-sm tabular-nums text-white sm:px-2">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            )}
          </div>

          <div className="flex flex-shrink-0 items-center sm:gap-1">
            {fullscreen && <span className="mr-2 hidden max-w-sm truncate text-sm text-white sm:block">{title}</span>}

            {/* Playback speed, not meaningful for live */}
            {!isLive && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSettings(!showSettings)}
                  aria-label={isBangla ? 'চালানোর গতি' : 'Playback speed'}
                  aria-expanded={showSettings}
                  className={CONTROL}
                >
                  <Settings className="h-5 w-5" />
                </button>

                {showSettings && (
                  <div className="absolute bottom-full right-0 mb-2 max-h-[36vw] w-44 overflow-y-auto rounded-lg border border-surface-700 bg-surface-900 py-1 shadow-xl sm:max-h-none">
                    <p className="px-4 py-2 text-sm text-surface-400">{isBangla ? 'চালানোর গতি' : 'Playback speed'}</p>
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        aria-pressed={playbackRate === rate}
                        onClick={() => changePlaybackRate(rate)}
                        className={`w-full px-4 py-2 text-left text-sm hover:bg-surface-800 ${
                          playbackRate === rate ? 'font-semibold text-brand-400' : 'text-surface-50'
                        }`}
                      >
                        {rate === 1 ? (isBangla ? 'স্বাভাবিক' : 'Normal') : `${localDigits(String(rate))}x`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {document.pictureInPictureEnabled && (
              <button
                type="button"
                onClick={togglePiP}
                aria-label={isBangla ? 'ছোট জানালায় দেখুন' : 'Picture in picture'}
                className={`${CONTROL} max-sm:hidden`}
              >
                <PictureInPicture className="h-5 w-5" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? (isBangla ? 'পুরো পর্দা থেকে বের হোন' : 'Exit full screen') : (isBangla ? 'পুরো পর্দায় দেখুন' : 'Full screen')}
              className={CONTROL}
            >
              {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
