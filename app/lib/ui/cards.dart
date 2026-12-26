import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../data/models.dart';
import '../player/live_screen.dart';
import '../player/watch_screen.dart';
import 'common.dart';
import 'screens/detail_screen.dart';
import 'theme.dart';

void push(BuildContext context, Widget screen) =>
    Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => screen));

void openContent(BuildContext context, Content content) =>
    push(context, DetailScreen(content: content));

class ContentCard extends StatelessWidget {
  const ContentCard({
    super.key,
    required this.content,
    this.onTap,
    this.wide = false,
    this.rank,
    this.progress,
    this.focusNode,
    this.onFocused,
    this.verticalAlignment = .5,
  });

  final Content content;
  final VoidCallback? onTap;

  /// Landscape artwork instead of a poster.
  final bool wide;
  final int? rank;
  final double? progress;
  final FocusNode? focusNode;
  final VoidCallback? onFocused;
  final double verticalAlignment;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Pressable(
      label: content.title,
      onTap: onTap ?? () => openContent(context, content),
      focusNode: focusNode,
      onFocused: onFocused,
      verticalAlignment: verticalAlignment,
      builder: (context, focused) => ExcludeSemantics(
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: focusRing(focused, 12),
          child: Stack(
            fit: StackFit.expand,
            children: [
              Art(
                url: wide
                    ? content.posterUrl ?? content.thumbnailUrl
                    : content.thumbnailUrl ?? content.posterUrl,
                title: content.title,
                showTitle: false,
              ),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.center,
                    end: Alignment.bottomCenter,
                    colors: [Colors.transparent, Color(0xD9000000)],
                  ),
                ),
              ),
              if (rank != null)
                Positioned(
                  left: 8,
                  bottom: 18,
                  child: Text(
                    app.n(rank!),
                    style: const TextStyle(
                      fontSize: 58,
                      height: 1,
                      fontWeight: FontWeight.w700,
                      shadows: [Shadow(blurRadius: 14)],
                    ),
                  ),
                ),
              Positioned(
                left: 10,
                right: 10,
                bottom: progress == null ? 7 : 10,
                child: Text(
                  content.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                ),
              ),
              if (content.isPremium)
                const Positioned(
                  top: 7,
                  right: 7,
                  child: CircleAvatar(
                    radius: 11,
                    backgroundColor: C.gold,
                    child: Icon(Icons.workspace_premium, size: 15, color: Colors.black),
                  ),
                ),
              if (progress != null)
                Align(
                  alignment: Alignment.bottomCenter,
                  child: LinearProgressIndicator(
                    value: progress,
                    minHeight: 4,
                    color: C.brand,
                    backgroundColor: Colors.white24,
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class ChannelCard extends StatelessWidget {
  const ChannelCard({
    super.key,
    required this.channels,
    required this.index,
    this.focusNode,
    this.onFocused,
    this.verticalAlignment = .5,
  });
  final List<Channel> channels;
  final int index;
  final FocusNode? focusNode;
  final VoidCallback? onFocused;
  final double verticalAlignment;

  @override
  Widget build(BuildContext context) {
    final channel = channels[index];
    return Pressable(
      label: context.app.t(channel.nameBn, channel.name),
      onTap: () => push(context, LiveScreen(channels: channels, index: index)),
      focusNode: focusNode,
      onFocused: onFocused,
      verticalAlignment: verticalAlignment,
      builder: (context, focused) => ExcludeSemantics(
        child: Container(
          decoration: BoxDecoration(color: C.raised, borderRadius: BorderRadius.circular(12)),
          foregroundDecoration: focusRing(focused, 12),
          padding: const EdgeInsets.all(12),
          child: Stack(
            children: [
              Positioned.fill(child: ChannelLogo(channel)),
              if (channel.isPremium)
                const Align(
                  alignment: Alignment.topRight,
                  child: Icon(Icons.workspace_premium, size: 16, color: C.gold),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Builds one card of a row with the focus settings the row needs.
typedef CardBuilder = Widget Function(int index, FocusNode node, double verticalAlignment);

/// A titled horizontal row. With a remote, left and right move one card at a
/// time and the ends hold focus, except that left on the first card leaves the row.
class CardRow extends StatefulWidget {
  const CardRow({
    super.key,
    required this.title,
    required this.count,
    required this.itemBuilder,
    this.accent = C.brand,
    this.itemWidth = 122,
    this.itemHeight = 178,
    this.onViewAll,
    this.verticalAlignment = .5,
    this.trailing,
  });

  final String title;
  final int count;
  final CardBuilder itemBuilder;
  final Color accent;
  final double itemWidth, itemHeight;
  final VoidCallback? onViewAll;
  final double verticalAlignment;
  final Widget? trailing;

  @override
  State<CardRow> createState() => _CardRowState();
}

class _CardRowState extends State<CardRow> {
  final _nodes = <FocusNode>[];

  FocusNode _node(int i) {
    while (_nodes.length <= i) {
      _nodes.add(FocusNode());
    }
    return _nodes[i];
  }

  @override
  void dispose() {
    for (final n in _nodes) {
      n.dispose();
    }
    super.dispose();
  }

  KeyEventResult _onKey(FocusNode _, KeyEvent event) {
    if (event is KeyUpEvent) return KeyEventResult.ignored;
    final step = switch (event.logicalKey) {
      LogicalKeyboardKey.arrowRight => 1,
      LogicalKeyboardKey.arrowLeft => -1,
      _ => 0,
    };
    final at = _nodes.indexWhere((n) => n.hasFocus);
    if (step == 0 || at < 0) return KeyEventResult.ignored;
    final next = at + step;
    if (next < 0) return KeyEventResult.ignored;
    if (next < widget.count && _node(next).context != null) _node(next).requestFocus();
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final pad = gutter(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: EdgeInsets.fromLTRB(pad, 14, app.isTv ? pad : 6, app.isTv ? 6 : 4),
          child: Row(
            children: [
              Container(
                width: 4,
                height: 20,
                decoration: BoxDecoration(
                  color: widget.accent,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(width: 9),
              Expanded(
                child: Row(
                  spacing: 9,
                  children: [
                    Flexible(
                      child: Text(
                        widget.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                      ),
                    ),
                    ?widget.trailing,
                  ],
                ),
              ),
              // On TV every section is one press away in the side menu.
              if (widget.onViewAll != null && !app.isTv)
                TextButton(onPressed: widget.onViewAll, child: Text(app.t('সব দেখুন', 'View all'))),
            ],
          ),
        ),
        SizedBox(
          height: widget.itemHeight,
          child: Focus(
            canRequestFocus: false,
            skipTraversal: true,
            onKeyEvent: _onKey,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              clipBehavior: Clip.none,
              padding: EdgeInsets.symmetric(horizontal: pad),
              itemCount: widget.count,
              separatorBuilder: (_, _) => const SizedBox(width: 12),
              itemBuilder: (_, i) => SizedBox(
                width: widget.itemWidth,
                child: widget.itemBuilder(i, _node(i), widget.verticalAlignment),
              ),
            ),
          ),
        ),
      ],
    );
  }
}

/// Grid of titles that fits its columns to the screen.
class ContentGrid extends StatelessWidget {
  const ContentGrid({super.key, required this.items, this.header, this.empty});
  final List<Content> items;
  final Widget? header;
  final Widget? empty;

  @override
  Widget build(BuildContext context) {
    final tv = context.app.isTv;
    final pad = gutter(context);
    return CustomScrollView(
      slivers: [
        if (header != null) SliverToBoxAdapter(child: header),
        if (items.isEmpty)
          SliverFillRemaining(hasScrollBody: false, child: empty ?? const EmptySection())
        else
          SliverPadding(
            padding: EdgeInsets.fromLTRB(pad, 12, pad, 32),
            sliver: SliverGrid.builder(
              gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
                maxCrossAxisExtent: tv ? 210 : 150,
                mainAxisSpacing: 14,
                crossAxisSpacing: 14,
                childAspectRatio: tv ? 16 / 9 : 2 / 3,
              ),
              itemCount: items.length,
              itemBuilder: (_, i) => ContentCard(content: items[i], wide: tv),
            ),
          ),
      ],
    );
  }
}

class EmptySection extends StatelessWidget {
  const EmptySection({super.key});

  @override
  Widget build(BuildContext context) => Message(
    icon: Icons.hourglass_empty,
    title: context.app.t('শীঘ্রই আসছে', 'Coming soon'),
    body: context.app.t(
      'এই বিভাগে নতুন কন্টেন্ট যোগ হলে এখানে দেখা যাবে।',
      'New titles will show here once they are added.',
    ),
  );
}

/// Opens a title from "continue watching" where the viewer left it.
void resume(BuildContext context, HistoryItem item) =>
    push(context, WatchScreen(content: item.content, episodeId: item.episodeId));

double? watchedFraction(HistoryItem h) {
  final minutes = h.content.durationMinutes;
  if (minutes == null || minutes == 0) return null;
  return (h.progress.inSeconds / (minutes * 60)).clamp(.03, 1).toDouble();
}
