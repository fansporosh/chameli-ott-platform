import 'package:material_ui/material_ui.dart';
import 'package:video_player/video_player.dart';

import '../../app_state.dart';
import '../../data/models.dart';
import '../../data/sections.dart';
import '../cards.dart';
import '../common.dart';
import '../theme.dart';

/// Full-screen short videos, one per swipe. Only the visible one plays.
class ReelsView extends StatefulWidget {
  const ReelsView({super.key, required this.active});

  /// False while another tab is open.
  final bool active;

  @override
  State<ReelsView> createState() => _ReelsViewState();
}

class _ReelsViewState extends State<ReelsView> {
  int _page = 0;

  @override
  Widget build(BuildContext context) => Loader<List<Content>>(
    load: () => context.app.repo.section(Section.reels),
    builder: (_, items, _) => items.isEmpty
        ? const EmptySection()
        : PageView.builder(
            scrollDirection: Axis.vertical,
            itemCount: items.length,
            onPageChanged: (i) => setState(() => _page = i),
            itemBuilder: (_, i) => _Reel(
              key: ValueKey(items[i].id),
              content: items[i],
              playing: widget.active && i == _page,
            ),
          ),
  );
}

class _Reel extends StatefulWidget {
  const _Reel({super.key, required this.content, required this.playing});
  final Content content;
  final bool playing;

  @override
  State<_Reel> createState() => _ReelState();
}

class _ReelState extends State<_Reel> {
  VideoPlayerController? _video;
  bool _asked = false, _paused = false;

  /// False while another page covers this one, so its sound stops.
  bool get _shouldPlay => widget.playing && !_paused && (ModalRoute.isCurrentOf(context) ?? true);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _sync();
  }

  @override
  void didUpdateWidget(_Reel old) {
    super.didUpdateWidget(old);
    if (!widget.playing) _paused = false;
    _sync();
  }

  void _sync() {
    if (_shouldPlay && !_asked) {
      _asked = true;
      _open();
    }
    _shouldPlay ? _video?.play() : _video?.pause();
  }

  Future<void> _open() async {
    VideoPlayerController? video;
    try {
      final source = await AppScope.read(context).repo.source(widget.content, null);
      if (!mounted || source is! PlayReady) return;
      video = VideoPlayerController.networkUrl(Uri.parse(source.url));
      await video.initialize();
      await video.setLooping(true);
      if (!mounted) {
        await video.dispose();
        return;
      }
      setState(() => _video = video);
      _sync();
    } catch (e) {
      // The artwork stays, and the button below opens the full player.
      debugPrint('Reel did not play: $e');
      await video?.dispose();
    }
  }

  @override
  void dispose() {
    _video?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final c = widget.content;
    final video = _video;
    return GestureDetector(
      onTap: () => setState(() {
        _paused = !_paused;
        _sync();
      }),
      child: Stack(
        fit: StackFit.expand,
        children: [
          Art(url: c.thumbnailUrl ?? c.posterUrl, title: c.title, showTitle: false),
          if (video != null)
            FittedBox(
              fit: BoxFit.cover,
              clipBehavior: Clip.hardEdge,
              child: SizedBox(
                width: video.value.size.width,
                height: video.value.size.height,
                child: VideoPlayer(video),
              ),
            ),
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.center,
                end: Alignment.bottomCenter,
                colors: [Colors.transparent, Color(0xCC000000)],
              ),
            ),
          ),
          if (_paused) const Icon(Icons.play_arrow, size: 84, color: Colors.white70),
          Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.end,
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 8,
              children: [
                Text(c.title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
                if (c.description != null)
                  Text(
                    c.description!,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: C.soft),
                  ),
                Btn(
                  label: app.t('বিস্তারিত', 'Details'),
                  icon: Icons.info_outline,
                  onTap: () => openContent(context, c),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
