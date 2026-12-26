import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import '../app_state.dart';
import '../config.dart';
import '../data/models.dart';
import '../ui/common.dart';
import '../ui/theme.dart';

/// Full-screen video with controls for touch and for a remote.
///
/// Remote: select plays and pauses, left and right skip 10 seconds. Up and down
/// call [onUp] and [onDown] when they are set.
class VideoStage extends StatefulWidget {
  const VideoStage({
    super.key,
    required this.url,
    required this.title,
    this.subtitle,
    this.badge,
    this.live = false,
    this.startAt = Duration.zero,
    this.onProgress,
    this.onEnded,
    this.onNext,
    this.nextLabel,
    this.onUp,
    this.onDown,
    this.remoteHint,
    this.footer,
  });

  final String url, title;
  final String? subtitle, nextLabel, remoteHint;
  final Widget? badge;
  final bool live;
  final Duration startAt;

  /// Called on start, every 15 seconds, on pause and on leaving.
  final void Function(Duration at, Duration total)? onProgress;
  final VoidCallback? onEnded, onNext, onUp, onDown;

  /// Extra controls under the seek bar, touch only.
  final Widget? footer;

  @override
  State<VideoStage> createState() => _VideoStageState();
}

class _VideoStageState extends State<VideoStage> with WidgetsBindingObserver {
  static const _skip = Duration(seconds: 10);

  VideoPlayerController? _video;
  Object? _error;
  DeviceAnswer _answer = DeviceAnswer.ok;
  bool _controls = true, _cover = false, _ended = false, _watching = false;
  double? _dragging;
  Timer? _hide, _save, _presence;
  late final AppState _app = AppScope.read(context);
  final _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _app;
    _open();
  }

  Future<void> _open() async {
    final video = VideoPlayerController.networkUrl(
      Uri.parse(Config.reachable(widget.url)),
      formatHint: widget.url.contains('.m3u8') ? VideoFormat.hls : null,
    );
    _video = video;
    try {
      await video.initialize();
      if (!mounted || _video != video) return;
      if (widget.startAt > Duration.zero && widget.startAt < video.value.duration - _skip) {
        await video.seekTo(widget.startAt);
      }
      if (!mounted || _video != video) return;
      video.addListener(_onTick);
      await video.play();
      if (!mounted || _video != video) return;
      WakelockPlus.enable();
      _report();
      _save = Timer.periodic(const Duration(seconds: 15), (_) {
        if (video.value.isPlaying) _report();
      });
      setState(() {});
      _showControls();
    } catch (e) {
      debugPrint('Playback failed: $e');
      if (mounted && _video == video) setState(() => _error = e);
    }
  }

  /// Reports every minute while playing, and once more on stopping, which frees
  /// the place for another device straight away.
  void _setWatching(bool playing) {
    if (playing == _watching) return;
    _watching = playing;
    _presence?.cancel();
    if (playing) {
      _presence = Timer.periodic(const Duration(minutes: 1), (_) => _reportWatching());
      _reportWatching();
    } else {
      _app.reportDevice(watching: false);
    }
  }

  Future<void> _reportWatching() async {
    final answer = await _app.reportDevice(watching: true);
    if (answer == DeviceAnswer.ok || !mounted) return;
    _report();
    _close();
    setState(() => _answer = answer);
  }

  void _onTick() {
    final v = _video!.value;
    _setWatching(v.isPlaying);
    if (v.hasError && _error == null) {
      debugPrint('Playback failed: ${v.errorDescription}');
      setState(() => _error = v.errorDescription ?? 'error');
    }
    if (v.isCompleted && !_ended && !widget.live) {
      _ended = true;
      _report();
      setState(() => _controls = true);
      widget.onEnded?.call();
    } else if (!v.isCompleted) {
      _ended = false;
    }
  }

  void _report() {
    final v = _video?.value;
    if (v == null || !v.isInitialized || widget.live) return;
    widget.onProgress?.call(v.position, v.duration);
  }

  void _retry() {
    _close();
    setState(() {
      _error = null;
      _answer = DeviceAnswer.ok;
    });
    _open();
  }

  void _close() {
    _save?.cancel();
    _setWatching(false);
    _video?.removeListener(_onTick);
    _video?.dispose();
    _video = null;
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) {
      _video?.pause();
      _report();
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _report();
    _hide?.cancel();
    _close();
    _focus.dispose();
    WakelockPlus.disable();
    super.dispose();
  }

  void _showControls() {
    if (!_controls) setState(() => _controls = true);
    _hide?.cancel();
    _hide = Timer(const Duration(seconds: 4), () {
      if (mounted && (_video?.value.isPlaying ?? false)) setState(() => _controls = false);
    });
  }

  void _toggle() {
    final video = _video;
    if (video == null || !video.value.isInitialized) return;
    if (video.value.isPlaying) {
      video.pause();
      WakelockPlus.disable();
      _report();
    } else {
      video.play();
      WakelockPlus.enable();
    }
    _showControls();
  }

  void _seekBy(Duration by) {
    final v = _video?.value;
    if (v == null || !v.isInitialized || widget.live) return;
    final to = v.position + by;
    _video!.seekTo(to < Duration.zero ? Duration.zero : (to > v.duration ? v.duration : to));
    _showControls();
  }

  KeyEventResult _onKey(FocusNode _, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final key = event.logicalKey;
    // After a failure only changing channel or episode still makes sense; the
    // rest goes to the retry button.
    if ((_error != null || _answer != DeviceAnswer.ok) &&
        !(key == LogicalKeyboardKey.arrowUp && widget.onUp != null) &&
        !(key == LogicalKeyboardKey.arrowDown && widget.onDown != null)) {
      return KeyEventResult.ignored;
    }
    if (isSelectKey(key) || key == LogicalKeyboardKey.mediaPlayPause) {
      if (event is KeyDownEvent) _toggle();
    } else if (key == LogicalKeyboardKey.mediaPlay || key == LogicalKeyboardKey.mediaPause) {
      if ((_video?.value.isPlaying ?? false) != (key == LogicalKeyboardKey.mediaPlay)) _toggle();
    } else if (key == LogicalKeyboardKey.arrowRight || key == LogicalKeyboardKey.mediaFastForward) {
      _seekBy(_skip);
    } else if (key == LogicalKeyboardKey.arrowLeft || key == LogicalKeyboardKey.mediaRewind) {
      _seekBy(-_skip);
    } else if (key == LogicalKeyboardKey.arrowUp || key == LogicalKeyboardKey.channelUp) {
      event is KeyDownEvent && widget.onUp != null ? widget.onUp!() : _showControls();
    } else if (key == LogicalKeyboardKey.arrowDown || key == LogicalKeyboardKey.channelDown) {
      event is KeyDownEvent && widget.onDown != null ? widget.onDown!() : _showControls();
    } else if (key == LogicalKeyboardKey.mediaTrackNext && widget.onNext != null) {
      widget.onNext!();
    } else {
      return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final video = _video;
    final ready = video != null && video.value.isInitialized && _error == null;
    return Focus(
      focusNode: _focus,
      autofocus: true,
      onKeyEvent: _onKey,
      child: ColoredBox(
        color: Colors.black,
        child: Stack(
          fit: StackFit.expand,
          children: [
            if (ready)
              FittedBox(
                fit: _cover ? BoxFit.cover : BoxFit.contain,
                clipBehavior: Clip.hardEdge,
                child: SizedBox(
                  width: video.value.size.width,
                  height: video.value.size.height,
                  child: VideoPlayer(video),
                ),
              ),
            if (!app.isTv && ready)
              Row(
                children: [
                  for (final by in [-_skip, _skip])
                    Expanded(
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () =>
                            _controls ? setState(() => _controls = false) : _showControls(),
                        onDoubleTap: () => _seekBy(by),
                      ),
                    ),
                ],
              ),
            if (_answer != DeviceAnswer.ok)
              Message(
                icon: Icons.devices_outlined,
                title: _answer == DeviceAnswer.suspended
                    ? app.t('অ্যাকাউন্ট স্থগিত', 'Account suspended')
                    : app.t('অন্য ডিভাইসে দেখা হচ্ছে', 'Your account is playing on other devices'),
                body: _answer == DeviceAnswer.suspended
                    ? suspendedText(app)
                    : app.t(
                        'একসাথে যত ডিভাইসে দেখা যায়, তত ডিভাইসে এখন চলছে। একটিতে বন্ধ করে আবার চেষ্টা করুন।',
                        'It is already playing on as many devices as allowed. Stop one of them, then try again.',
                      ),
                action: Btn(
                  label: _answer == DeviceAnswer.suspended
                      ? app.t('ফিরে যান', 'Go back')
                      : app.t('আবার চেষ্টা করুন', 'Try again'),
                  style: BtnStyle.primary,
                  autofocus: true,
                  onTap: _answer == DeviceAnswer.suspended
                      ? () => Navigator.of(context).maybePop()
                      : _retry,
                ),
              )
            else if (_error != null)
              Message(
                icon: Icons.error_outline,
                title: app.t('ভিডিওটি চালানো যায়নি', 'The video could not be played'),
                action: Btn(
                  label: app.t('আবার চেষ্টা করুন', 'Try again'),
                  icon: Icons.refresh,
                  style: BtnStyle.primary,
                  autofocus: true,
                  onTap: _retry,
                ),
              )
            else if (!ready)
              const Center(child: CircularProgressIndicator(color: C.brand))
            else
              ValueListenableBuilder(
                valueListenable: video,
                builder: (context, v, _) => Stack(
                  fit: StackFit.expand,
                  children: [
                    if (v.isBuffering && !v.isCompleted)
                      const Center(child: CircularProgressIndicator(color: C.brand)),
                    if (_controls) _buildControls(app, v),
                  ],
                ),
              ),
            if (_controls || !ready) _buildTopBar(app),
          ],
        ),
      ),
    );
  }

  Widget _buildTopBar(AppState app) => Align(
    alignment: Alignment.topCenter,
    child: Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xCC000000), Colors.transparent],
        ),
      ),
      padding: EdgeInsets.symmetric(horizontal: app.isTv ? 40 : 6, vertical: app.isTv ? 24 : 6),
      child: SafeArea(
        bottom: false,
        child: Row(
          children: [
            if (!app.isTv)
              IconButton(
                tooltip: app.t('ফিরে যান', 'Back'),
                onPressed: () => Navigator.of(context).maybePop(),
                icon: const Icon(Icons.arrow_back),
              ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    widget.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(fontSize: app.isTv ? 24 : 17, fontWeight: FontWeight.w700),
                  ),
                  if (widget.subtitle != null)
                    Text(
                      widget.subtitle!,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: C.soft, fontSize: 14),
                    ),
                ],
              ),
            ),
            if (widget.badge != null)
              Padding(padding: const EdgeInsets.only(left: 12), child: widget.badge),
            if (!app.isTv)
              IconButton(
                tooltip: app.t('পর্দা ভরে দেখুন', 'Fill the screen'),
                onPressed: () => setState(() => _cover = !_cover),
                icon: Icon(_cover ? Icons.fit_screen : Icons.crop_free),
              ),
          ],
        ),
      ),
    ),
  );

  Widget _buildControls(AppState app, VideoPlayerValue v) {
    final total = v.duration.inMilliseconds.toDouble();
    final at = (_dragging ?? v.position.inMilliseconds.toDouble()).clamp(0, total).toDouble();
    final playIcon = v.isCompleted ? Icons.replay : (v.isPlaying ? Icons.pause : Icons.play_arrow);
    return Stack(
      fit: StackFit.expand,
      children: [
        Center(
          child: app.isTv
              ? (v.isPlaying
                    ? null
                    : CircleAvatar(
                        radius: 34,
                        backgroundColor: Colors.black54,
                        child: Icon(playIcon, size: 42, color: Colors.white),
                      ))
              : Row(
                  mainAxisSize: MainAxisSize.min,
                  spacing: 30,
                  children: [
                    if (!widget.live)
                      IconButton(
                        tooltip: app.t('১০ সেকেন্ড পেছনে', 'Back 10 seconds'),
                        iconSize: 36,
                        onPressed: () => _seekBy(-_skip),
                        icon: const Icon(Icons.replay_10),
                      ),
                    IconButton.filled(
                      tooltip: v.isPlaying ? app.t('থামান', 'Pause') : app.t('চালান', 'Play'),
                      iconSize: 46,
                      onPressed: _toggle,
                      icon: Icon(playIcon),
                    ),
                    if (!widget.live)
                      IconButton(
                        tooltip: app.t('১০ সেকেন্ড সামনে', 'Forward 10 seconds'),
                        iconSize: 36,
                        onPressed: () => _seekBy(_skip),
                        icon: const Icon(Icons.forward_10),
                      ),
                  ],
                ),
        ),
        Align(
          alignment: Alignment.bottomCenter,
          child: Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.bottomCenter,
                end: Alignment.topCenter,
                colors: [Color(0xE6000000), Colors.transparent],
              ),
            ),
            padding: EdgeInsets.fromLTRB(
              app.isTv ? 40 : 16,
              24,
              app.isTv ? 40 : 16,
              app.isTv ? 26 : 8,
            ),
            child: SafeArea(
              top: false,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (!widget.live && total > 0)
                    Row(
                      spacing: 10,
                      children: [
                        Text(app.n(clock(Duration(milliseconds: at.toInt())))),
                        Expanded(
                          child: app.isTv
                              ? LinearProgressIndicator(
                                  value: at / total,
                                  minHeight: 6,
                                  borderRadius: BorderRadius.circular(3),
                                  color: C.brand,
                                  backgroundColor: Colors.white24,
                                )
                              : Slider(
                                  value: at,
                                  max: total,
                                  onChangeStart: (_) => _hide?.cancel(),
                                  onChanged: (x) => setState(() => _dragging = x),
                                  onChangeEnd: (x) {
                                    _video?.seekTo(Duration(milliseconds: x.toInt()));
                                    setState(() => _dragging = null);
                                    _showControls();
                                  },
                                ),
                        ),
                        Text(app.n(clock(v.duration))),
                      ],
                    ),
                  if (app.isTv && widget.remoteHint != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text(widget.remoteHint!, style: const TextStyle(color: C.soft)),
                    ),
                  if (!app.isTv && widget.onNext != null)
                    Align(
                      alignment: Alignment.centerRight,
                      child: TextButton.icon(
                        onPressed: widget.onNext,
                        icon: const Icon(Icons.skip_next),
                        label: Text(widget.nextLabel ?? ''),
                      ),
                    ),
                  if (!app.isTv && widget.footer != null) widget.footer!,
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

String clock(Duration d) {
  String two(int n) => n.toString().padLeft(2, '0');
  final ms = '${two(d.inMinutes % 60)}:${two(d.inSeconds % 60)}';
  return d.inHours > 0 ? '${d.inHours}:$ms' : ms;
}

/// Turns phones to landscape and hides the system bars while a player is open.
class PlayerFrame extends StatefulWidget {
  const PlayerFrame({super.key, required this.child});
  final Widget child;

  @override
  State<PlayerFrame> createState() => _PlayerFrameState();
}

class _PlayerFrameState extends State<PlayerFrame> {
  @override
  void initState() {
    super.initState();
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.immersiveSticky);
    // Browsers refuse to turn the screen for a page.
    if (kIsWeb) return;
    SystemChrome.setPreferredOrientations([
      DeviceOrientation.landscapeLeft,
      DeviceOrientation.landscapeRight,
    ]);
  }

  @override
  void dispose() {
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
    if (!kIsWeb) SystemChrome.setPreferredOrientations([]);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(backgroundColor: Colors.black, body: widget.child);
}
