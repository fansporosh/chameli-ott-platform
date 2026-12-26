import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../data/labels.dart';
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

/// Height of the two text lines under a card's picture.
double cardTextHeight(BuildContext context) =>
    MediaQuery.textScalerOf(context).scale(context.app.isTv ? 44 : 46) + 6;

/// A title: its picture with the name below. Top 10 cards carry their [rank].
class ContentCard extends StatelessWidget {
  const ContentCard({
    super.key,
    required this.content,
    this.onTap,
    this.rank,
    this.progress,
    this.note,
    this.focusNode,
    this.onFocused,
    this.verticalAlignment = .5,
  });

  final Content content;
  final VoidCallback? onTap;
  final int? rank;
  final double? progress;

  /// Replaces the kind and year under the title.
  final String? note;
  final FocusNode? focusNode;
  final VoidCallback? onFocused;
  final double verticalAlignment;

  /// How far a ranked picture moves aside for its number.
  static const rankInset = 34.0;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final title = app.title(content);
    return Pressable(
      label: content.isPremium ? '$title, ${app.t('প্রিমিয়াম', 'Premium')}' : title,
      onTap: onTap ?? () => openContent(context, content),
      focusNode: focusNode,
      onFocused: onFocused,
      verticalAlignment: verticalAlignment,
      builder: (context, focused) => ExcludeSemantics(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: rank == null
                  ? _picture(context, focused)
                  : Stack(
                      clipBehavior: Clip.none,
                      children: [
                        Positioned.fill(left: rankInset, child: _picture(context, focused)),
                        Positioned(left: 0, bottom: -14, child: _Rank(app.n(rank!))),
                      ],
                    ),
            ),
            SizedBox(
              height: cardTextHeight(context),
              child: Padding(
                padding: EdgeInsets.only(top: 8, left: rank == null ? 0 : rankInset),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 16,
                        height: 1.25,
                        fontWeight: FontWeight.w600,
                        color: focused || !app.isTv ? C.white : C.soft,
                      ),
                    ),
                    Text(
                      note ??
                          [
                            app.typeName(content.type),
                            if (content.releaseYear != null) app.n(content.releaseYear!),
                          ].join('   '),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 14, height: 1.3, color: C.muted),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _picture(BuildContext context, bool focused) => Container(
    clipBehavior: Clip.antiAlias,
    decoration: BoxDecoration(borderRadius: BorderRadius.circular(10)),
    foregroundDecoration: focusRing(focused, 10),
    child: Stack(
      fit: StackFit.expand,
      children: [
        Art(url: content.thumbnailUrl ?? content.posterUrl, title: context.app.title(content)),
        if (content.isPremium)
          Align(
            alignment: Alignment.topRight,
            child: Container(
              margin: const EdgeInsets.all(7),
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: C.bg.withValues(alpha: .8),
                borderRadius: BorderRadius.circular(6),
              ),
              child: const Icon(Icons.workspace_premium, size: 17, color: C.gold),
            ),
          ),
        if (progress != null) ...[
          const Center(
            child: CircleAvatar(
              radius: 20,
              backgroundColor: Color(0xB308110E),
              child: Icon(Icons.play_arrow_rounded, color: C.white, size: 28),
            ),
          ),
          Align(
            alignment: Alignment.bottomCenter,
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 4,
              color: C.brand,
              backgroundColor: Colors.white30,
            ),
          ),
        ],
      ],
    ),
  );
}

/// Large number beside a Top 10 picture, cut out from it by a dark outline.
class _Rank extends StatelessWidget {
  const _Rank(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    // The number is part of the picture, so it keeps its size with large text.
    Widget layer(TextStyle style) => Text(text, style: style, textScaler: TextScaler.noScaling);
    final style = display(92).copyWith(height: 1, letterSpacing: -4);
    return Stack(
      children: [
        layer(
          TextStyle(
            fontSize: style.fontSize,
            height: style.height,
            letterSpacing: style.letterSpacing,
            fontWeight: style.fontWeight,
            fontVariations: style.fontVariations,
            foreground: Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = 9
              ..strokeJoin = StrokeJoin.round
              ..color = C.bg,
          ),
        ),
        layer(style),
      ],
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
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [C.raised, C.surface],
            ),
            borderRadius: BorderRadius.circular(10),
          ),
          foregroundDecoration: focusRing(focused, 10),
          padding: const EdgeInsets.all(10),
          child: Stack(
            children: [
              Positioned.fill(child: ChannelLogo(channel)),
              const CircleAvatar(radius: 3.5, backgroundColor: C.live),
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
    required this.itemWidth,
    required this.itemHeight,
    this.onViewAll,
    this.verticalAlignment = .5,
    this.trailing,
  });

  final String title;
  final int count;
  final CardBuilder itemBuilder;
  final double itemWidth, itemHeight;
  final VoidCallback? onViewAll;
  final double verticalAlignment;
  final Widget? trailing;

  /// Space the heading takes above the cards on TV.
  static const tvHeading = 46.0;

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
          padding: EdgeInsets.fromLTRB(
            pad,
            app.isTv ? 14 : 22,
            app.isTv ? pad : 6,
            app.isTv ? 8 : 6,
          ),
          child: Row(
            children: [
              Expanded(
                child: Row(
                  spacing: 9,
                  children: [
                    Flexible(
                      child: Text(
                        widget.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontSize: app.isTv ? 20 : 22,
                          height: 1.3,
                          fontWeight: FontWeight.w700,
                          color: C.white,
                        ),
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
  const ContentGrid({super.key, required this.items, this.header, this.empty, this.noteOf});

  /// Text under a title in place of its kind and year.
  final String Function(Content content)? noteOf;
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
            sliver: SliverLayoutBuilder(
              builder: (context, box) {
                const gap = 14.0;
                final columns = ((box.crossAxisExtent + gap) / (tv ? 214 : 224)).ceil();
                final width = (box.crossAxisExtent - gap * (columns - 1)) / columns;
                return SliverGrid.builder(
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: columns,
                    mainAxisSpacing: 14,
                    crossAxisSpacing: gap,
                    mainAxisExtent: width * 9 / 16 + cardTextHeight(context),
                  ),
                  itemCount: items.length,
                  itemBuilder: (_, i) =>
                      ContentCard(content: items[i], note: noteOf?.call(items[i])),
                );
              },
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
