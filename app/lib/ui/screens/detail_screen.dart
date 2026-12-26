import 'package:material_ui/material_ui.dart';

import '../../app_state.dart';
import '../../data/models.dart';
import '../../player/watch_screen.dart';
import '../cards.dart';
import '../common.dart';
import '../theme.dart';
import 'auth_screen.dart';

class DetailScreen extends StatefulWidget {
  const DetailScreen({super.key, required this.content});
  final Content content;

  @override
  State<DetailScreen> createState() => _DetailScreenState();
}

class _DetailScreenState extends State<DetailScreen> {
  late Future<ContentDetails> _details;
  int _season = 0;
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    final repo = context.app.repo;
    _details = repo.details(widget.content);
    repo.countView(widget.content.id).catchError((Object e) => debugPrint('View not counted: $e'));
  }

  Future<void> _toggleList() async {
    final app = AppScope.read(context);
    if (app.user == null) {
      await openAuth(context);
      if (!mounted || app.user == null) return;
    }
    try {
      await app.toggleWatchlist(widget.content);
    } catch (_) {
      if (mounted) {
        toast(context, app.t('সেভ করা যায়নি, আবার চেষ্টা করুন।', 'Not saved. Please try again.'));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Scaffold(
      body: FutureBuilder<ContentDetails>(
        future: _details,
        builder: (context, snap) {
          final details = snap.data ?? ContentDetails(content: widget.content);
          return ListView(
            padding: EdgeInsets.zero,
            children: [
              app.isTv ? _tvHeader(app, details) : _phoneHeader(app, details),
              if (snap.connectionState != ConnectionState.done)
                const Padding(
                  padding: EdgeInsets.all(28),
                  child: Center(child: CircularProgressIndicator(color: C.brand)),
                )
              else if (snap.hasError)
                LoadError(
                  error: snap.error!,
                  retry: () => setState(() => _details = app.repo.details(widget.content)),
                )
              else
                ..._more(app, details),
              const SizedBox(height: 36),
            ],
          );
        },
      ),
    );
  }

  Widget _buttons(AppState app, ContentDetails details) {
    final c = widget.content;
    final last = app.historyOf(c.id);
    final resuming = last != null && !last.completed && last.progress.inSeconds >= 10;
    final saved = app.inWatchlist(c.id);
    return Wrap(
      spacing: 12,
      runSpacing: 10,
      children: [
        Btn(
          label: resuming ? app.t('দেখা চালিয়ে যান', 'Resume') : app.t('এখনই দেখুন', 'Watch now'),
          icon: Icons.play_arrow,
          style: BtnStyle.primary,
          autofocus: app.isTv,
          onTap: () => push(
            context,
            WatchScreen(content: c, seasons: details.seasons.isEmpty ? null : details.seasons),
          ),
        ),
        Btn(
          label: saved ? app.t('তালিকায় আছে', 'In my list') : app.t('আমার তালিকা', 'My list'),
          icon: saved ? Icons.check : Icons.add,
          onTap: _toggleList,
        ),
      ],
    );
  }

  Widget _phoneHeader(AppState app, ContentDetails details) {
    final c = widget.content;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: (MediaQuery.sizeOf(context).width * .72).clamp(240, 420),
          child: Stack(
            fit: StackFit.expand,
            children: [
              Art(url: c.posterUrl ?? c.thumbnailUrl, title: c.title, showTitle: false),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [Color(0x73000000), Colors.transparent, C.bg],
                    stops: [0, .35, 1],
                  ),
                ),
              ),
              Align(
                alignment: Alignment.topLeft,
                child: SafeArea(
                  child: IconButton(
                    tooltip: app.t('ফিরে যান', 'Back'),
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.arrow_back),
                  ),
                ),
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                c.title,
                style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700, height: 1.2),
              ),
              const SizedBox(height: 10),
              MetaLine(c),
              const SizedBox(height: 16),
              _buttons(app, details),
              if (c.description != null) ...[
                const SizedBox(height: 16),
                Text(
                  c.description!,
                  style: const TextStyle(color: C.soft, fontSize: 15, height: 1.5),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _tvHeader(AppState app, ContentDetails details) {
    final c = widget.content;
    return SizedBox(
      height: MediaQuery.sizeOf(context).height * .8,
      child: Stack(
        fit: StackFit.expand,
        children: [
          TvBackdrop(c),
          Padding(
            padding: const EdgeInsets.fromLTRB(40, 26, 40, 20),
            child: Align(
              alignment: Alignment.bottomLeft,
              child: SizedBox(
                width: 460,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 12,
                  children: [
                    Text(
                      c.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 40,
                        fontWeight: FontWeight.w700,
                        height: 1.1,
                      ),
                    ),
                    MetaLine(c),
                    if (c.description != null)
                      Text(
                        c.description!,
                        maxLines: 4,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: C.soft, fontSize: 15, height: 1.45),
                      ),
                    _buttons(app, details),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _more(AppState app, ContentDetails d) {
    final pad = gutter(context);
    Widget title(String text) => Padding(
      padding: EdgeInsets.fromLTRB(pad, 22, pad, 8),
      child: Text(text, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
    );
    final season = d.seasons.isEmpty ? null : d.seasons[_season.clamp(0, d.seasons.length - 1)];
    return [
      if (season != null) ...[
        title(app.t('পর্ব', 'Episodes')),
        if (d.seasons.length > 1)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: PillBar(
              padding: pad,
              pills: [
                for (final (i, s) in d.seasons.indexed)
                  Pill(
                    label: app.t('সিজন ${app.n(s.number)}', 'Season ${s.number}'),
                    selected: s == season,
                    onTap: () => setState(() => _season = i),
                  ),
              ],
            ),
          ),
        for (final e in season.episodes)
          Padding(
            padding: EdgeInsets.symmetric(horizontal: pad, vertical: 5),
            child: _EpisodeTile(
              content: d.content,
              episode: e,
              onTap: () => push(
                context,
                WatchScreen(content: d.content, seasons: d.seasons, episodeId: e.id),
              ),
            ),
          ),
      ],
      if (d.directors.isNotEmpty || d.cast.isNotEmpty) ...[
        title(app.t('শিল্পী ও নির্মাতা', 'Cast and crew')),
        Padding(
          padding: EdgeInsets.symmetric(horizontal: pad),
          child: Wrap(
            spacing: 22,
            runSpacing: 12,
            children: [
              for (final p in d.directors) _PersonChip(p, app.t('পরিচালক', 'Director')),
              for (final p in d.cast) _PersonChip(p, p.character),
            ],
          ),
        ),
      ],
      if (d.similar.isNotEmpty) ...[
        const SizedBox(height: 10),
        CardRow(
          title: app.t('আরও দেখতে পারেন', 'You might also like'),
          count: d.similar.length,
          itemWidth: app.isTv ? 196 : 122,
          itemHeight: app.isTv ? 110 : 178,
          itemBuilder: (i, node, align) => ContentCard(
            content: d.similar[i],
            wide: app.isTv,
            focusNode: node,
            verticalAlignment: align,
          ),
        ),
      ],
    ];
  }
}

/// Artwork behind a TV page, faded into the page on the left and at the bottom.
class TvBackdrop extends StatelessWidget {
  const TvBackdrop(this.content, {super.key});
  final Content content;

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      Align(
        alignment: Alignment.centerRight,
        child: FractionallySizedBox(
          widthFactor: .72,
          heightFactor: 1,
          child: Art(
            url: content.posterUrl ?? content.thumbnailUrl,
            title: content.title,
            showTitle: false,
          ),
        ),
      ),
      const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [C.bg, C.bg, Color(0x990C0C10), Color(0x1A0C0C10)],
            stops: [0, .28, .6, 1],
          ),
        ),
      ),
      const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Colors.transparent, C.bg],
            stops: [.45, 1],
          ),
        ),
      ),
    ],
  );
}

class _EpisodeTile extends StatelessWidget {
  const _EpisodeTile({required this.content, required this.episode, required this.onTap});
  final Content content;
  final Episode episode;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final minutes = episode.durationMinutes;
    return Pressable(
      label: episode.title,
      scale: 1.01,
      onTap: onTap,
      builder: (_, focused) => ExcludeSemantics(
        child: Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(color: C.surface, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: focusRing(focused, 12),
          child: Row(
            spacing: 12,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: SizedBox(
                  width: 124,
                  height: 70,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      Art(
                        url: episode.thumbnailUrl ?? content.thumbnailUrl,
                        title: episode.title,
                        showTitle: false,
                      ),
                      const Icon(Icons.play_circle, size: 30, color: Colors.white),
                    ],
                  ),
                ),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${app.n(episode.number)}. ${episode.title}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                    ),
                    if (minutes != null)
                      Text(
                        app.t('${app.n(minutes)} মিনিট', '$minutes min'),
                        style: const TextStyle(color: C.muted, fontSize: 13),
                      ),
                    if (episode.description != null)
                      Text(
                        episode.description!,
                        maxLines: app.isTv ? 1 : 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: C.muted, fontSize: 13, height: 1.3),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PersonChip extends StatelessWidget {
  const _PersonChip(this.person, this.role);
  final Person person;
  final String? role;

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    spacing: 10,
    children: [
      ClipOval(
        child: SizedBox.square(
          dimension: 42,
          child: Art(url: person.imageUrl, title: person.name, showTitle: false),
        ),
      ),
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(person.name, style: const TextStyle(fontWeight: FontWeight.w600)),
          if (role != null) Text(role!, style: const TextStyle(color: C.muted, fontSize: 13)),
        ],
      ),
    ],
  );
}
