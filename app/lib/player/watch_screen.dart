import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../data/models.dart';
import '../ui/cards.dart';
import '../ui/common.dart';
import '../ui/screens/auth_screen.dart';
import '../ui/screens/plans_screen.dart';
import '../ui/theme.dart';
import 'video_stage.dart';

/// Plays a title. A series opens at [episodeId], else at the episode the viewer
/// was on, else at the first one.
class WatchScreen extends StatefulWidget {
  const WatchScreen({super.key, required this.content, this.seasons, this.episodeId});
  final Content content;
  final List<Season>? seasons;
  final String? episodeId;

  @override
  State<WatchScreen> createState() => _WatchScreenState();
}

class _WatchScreenState extends State<WatchScreen> {
  List<(Season, Episode)> _episodes = const [];
  int _at = 0;
  PlaySource? _source;
  Object? _error;
  late AppState _app;

  @override
  void initState() {
    super.initState();
    _app = AppScope.read(context);
    _start();
  }

  Episode? get _episode => _episodes.isEmpty ? null : _episodes[_at].$2;

  Future<void> _start() async {
    setState(() {
      _error = null;
      _source = null;
    });
    try {
      if (widget.content.isSeries && _episodes.isEmpty) {
        final seasons = widget.seasons ?? (await _app.repo.details(widget.content)).seasons;
        _episodes = [
          for (final s in seasons)
            for (final e in s.episodes) (s, e),
        ];
        final wanted = widget.episodeId ?? _app.historyOf(widget.content.id)?.episodeId;
        final found = _episodes.indexWhere((e) => e.$2.id == wanted);
        if (found > 0) _at = found;
      }
      final source = await _app.repo.source(widget.content, _episode);
      if (mounted) setState(() => _source = source);
    } catch (e) {
      if (mounted) setState(() => _error = e);
    }
  }

  void _next() {
    _at++;
    _start();
  }

  void _onProgress(Content content, Episode? episode, Duration at, Duration total) {
    final done = total > Duration.zero && at.inMilliseconds >= total.inMilliseconds * .95;
    // The player also reports while it is being removed, when nothing may rebuild.
    Future.microtask(() => _app.saveProgress(content, episode, at, completed: done));
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final content = widget.content;
    final episode = _episode;
    final hasNext = _at + 1 < _episodes.length;
    final source = _source;

    if (source case PlayReady(:final url)) {
      final last = app.historyOf(content.id, episode?.id);
      final season = _episodes.isEmpty ? null : _episodes[_at].$1;
      return PlayerFrame(
        child: VideoStage(
          key: ValueKey(episode?.id ?? content.id),
          url: url,
          title: app.title(content),
          subtitle: episode == null
              ? null
              : app.t(
                  'সিজন ${app.n(season!.number)}, পর্ব ${app.n(episode.number)}: ${app.episodeTitle(episode)}',
                  'Season ${season.number}, episode ${episode.number}: ${app.episodeTitle(episode)}',
                ),
          startAt: last == null || last.completed ? Duration.zero : last.progress,
          onProgress: (at, total) => _onProgress(content, episode, at, total),
          onEnded: hasNext ? _next : null,
          onNext: hasNext ? _next : null,
          onDown: hasNext ? _next : null,
          nextLabel: app.t('পরের পর্ব', 'Next episode'),
          remoteHint: hasNext
              ? app.t('▼ চেপে পরের পর্ব দেখুন', 'Press ▼ for the next episode')
              : null,
        ),
      );
    }

    return Scaffold(
      appBar: app.isTv ? null : AppBar(title: Text(app.title(content))),
      body: _error != null
          ? LoadError(error: _error!, retry: _start)
          : switch (source) {
              PlayLocked() => Message(
                icon: Icons.workspace_premium,
                title: app.t('এটি প্রিমিয়াম কন্টেন্ট', 'This is a premium title'),
                body: app.t(
                  'দেখতে হলে একটি সক্রিয় প্রিমিয়াম সাবস্ক্রিপশন প্রয়োজন।',
                  'You need an active premium subscription to watch it.',
                ),
                action: Wrap(
                  spacing: 12,
                  runSpacing: 12,
                  alignment: WrapAlignment.center,
                  children: [
                    Btn(
                      label: app.t('প্ল্যান দেখুন', 'See plans'),
                      style: BtnStyle.primary,
                      autofocus: true,
                      onTap: () => push(context, const PlansScreen()),
                    ),
                    if (app.user == null)
                      Btn(
                        label: app.t('সাইন ইন', 'Sign in'),
                        onTap: () async {
                          await openAuth(context);
                          if (mounted) _start();
                        },
                      ),
                  ],
                ),
              ),
              PlayMissing() => Message(
                icon: Icons.videocam_off_outlined,
                title: app.t(
                  'এই ভিডিওটি এখনো আপলোড করা হয়নি',
                  'This video has not been uploaded yet',
                ),
                action: Btn(
                  label: app.t('ফিরে যান', 'Go back'),
                  autofocus: true,
                  onTap: () => Navigator.of(context).pop(),
                ),
              ),
              _ => const Center(child: CircularProgressIndicator(color: C.brand)),
            },
    );
  }
}
