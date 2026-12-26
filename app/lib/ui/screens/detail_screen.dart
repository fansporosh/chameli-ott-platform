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
              app.isTv || isWide(context) ? _wideHeader(app, details) : _phoneHeader(app, details),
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

  Widget _buttons(AppState app, ContentDetails details, {bool stretch = false}) {
    final c = widget.content;
    final last = app.historyOf(c.id);
    final resuming = last != null && !last.completed && last.progress.inSeconds >= 10;
    final saved = app.inWatchlist(c.id);
    final buttons = [
      Btn(
        label: resuming ? app.t('দেখা চালিয়ে যান', 'Resume') : app.t('এখনই দেখুন', 'Watch now'),
        icon: Icons.play_arrow_rounded,
        style: BtnStyle.primary,
        autofocus: app.isTv,
        expand: stretch,
        onTap: () => push(
          context,
          WatchScreen(content: c, seasons: details.seasons.isEmpty ? null : details.seasons),
        ),
      ),
      Btn(
        label: saved ? app.t('তালিকায় আছে', 'In my list') : app.t('আমার তালিকা', 'My list'),
        icon: saved ? Icons.check : Icons.add,
        expand: stretch,
        onTap: () => toggleWatchlist(context, c),
      ),
    ];
    return Row(
      spacing: 10,
      children: stretch ? [for (final b in buttons) Expanded(child: b)] : buttons,
    );
  }

  Widget _back(AppState app) => Align(
    alignment: Alignment.topLeft,
    child: SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(6),
        child: IconButton(
          tooltip: app.t('ফিরে যান', 'Back'),
          style: IconButton.styleFrom(backgroundColor: const Color(0x8008110E)),
          onPressed: () => Navigator.of(context).pop(),
          icon: const Icon(Icons.arrow_back, color: C.white),
        ),
      ),
    ),
  );

  Widget _phoneHeader(AppState app, ContentDetails details) {
    final c = widget.content;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: (MediaQuery.sizeOf(context).width * .95).clamp(260, 460).roundToDouble(),
          child: Stack(
            fit: StackFit.expand,
            children: [
              Art(url: c.posterUrl ?? c.thumbnailUrl, title: app.title(c), showTitle: false),
              const PictureFade(),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Align(
                  alignment: Alignment.bottomLeft,
                  child: Text(
                    app.title(c),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: display(46),
                  ),
                ),
              ),
              _back(app),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              MetaLine(c),
              const SizedBox(height: 16),
              _buttons(app, details, stretch: true),
              if (app.description(c) case final text?) ...[
                const SizedBox(height: 16),
                Text(text, style: const TextStyle(color: C.soft, fontSize: 16, height: 1.55)),
              ],
            ],
          ),
        ),
      ],
    );
  }

  /// TVs and tablets: the picture fills the top, with the text on its left.
  Widget _wideHeader(AppState app, ContentDetails details) {
    final c = widget.content;
    final pad = gutter(context);
    return SizedBox(
      height: (MediaQuery.sizeOf(context).height * (app.isTv ? .8 : .6)).roundToDouble(),
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (app.isTv)
            TvBackdrop(c)
          else ...[
            Art(url: c.posterUrl ?? c.thumbnailUrl, title: app.title(c), showTitle: false),
            const PictureFade(sideways: true),
          ],
          Padding(
            padding: EdgeInsets.fromLTRB(pad, 26, pad, 20),
            child: Align(
              alignment: Alignment.bottomLeft,
              child: SizedBox(
                width: 480,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  spacing: 11,
                  children: [
                    Text(
                      app.title(c),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: display(58),
                    ),
                    MetaLine(c),
                    if (app.description(c) case final text?)
                      Text(
                        text,
                        maxLines: 4,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: C.soft, fontSize: 16, height: 1.5),
                      ),
                    const SizedBox(height: 2),
                    _buttons(app, details),
                  ],
                ),
              ),
            ),
          ),
          if (!app.isTv) _back(app),
        ],
      ),
    );
  }

  List<Widget> _more(AppState app, ContentDetails d) {
    final pad = gutter(context);
    final cardWidth = app.isTv ? 196.0 : (isWide(context) ? 220.0 : 172.0);
    Widget title(String text) => Padding(
      padding: EdgeInsets.fromLTRB(pad, 22, pad, 8),
      child: Text(
        text,
        style: TextStyle(fontSize: app.isTv ? 20 : 22, fontWeight: FontWeight.w700),
      ),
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
          itemWidth: cardWidth,
          itemHeight: cardWidth * 9 / 16 + cardTextHeight(context),
          itemBuilder: (i, node, align) =>
              ContentCard(content: d.similar[i], focusNode: node, verticalAlignment: align),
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
          widthFactor: .82,
          heightFactor: 1,
          child: Art(
            url: content.posterUrl ?? content.thumbnailUrl,
            title: context.app.title(content),
            showTitle: false,
          ),
        ),
      ),
      const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [C.bg, C.bg, Color(0xB308110E), Color(0x0008110E)],
            stops: [0, .2, .5, .85],
          ),
        ),
      ),
      const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0x0008110E), C.bg],
            stops: [.5, .99],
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
      label: app.episodeTitle(episode),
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
                        title: app.episodeTitle(episode),
                        showTitle: false,
                      ),
                      const Icon(Icons.play_circle, size: 30, color: C.white),
                    ],
                  ),
                ),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '${app.n(episode.number)}. ${app.episodeTitle(episode)}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15),
                    ),
                    if (minutes != null)
                      Text(
                        app.t('${app.n(minutes)} মিনিট', '$minutes min'),
                        style: const TextStyle(color: C.muted, fontSize: 13),
                      ),
                    if (app.episodeDescription(episode) != null)
                      Text(
                        app.episodeDescription(episode)!,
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
