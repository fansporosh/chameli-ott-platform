import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../data/models.dart';
import '../data/sections.dart';
import 'cards.dart';
import 'common.dart';
import 'home_data.dart';
import 'screens/browse_screens.dart';
import 'theme.dart';

/// Part of the TV home page above the rows, for the focused title.
const tvPreviewShare = .54;

/// The rows of the home page, in the website's order. Empty rows are left out.
List<Widget> homeRows(
  BuildContext context,
  HomeData data, {
  required VoidCallback onLive,
  ValueChanged<Content>? onFocused,
}) {
  final app = context.app;
  final tv = app.isTv;
  final tablet = isWide(context);
  // On TV a focused row scrolls to where its heading is just in view.
  final viewport = MediaQuery.sizeOf(context).height * (1 - tvPreviewShare);
  double align(double height) =>
      tv ? (CardRow.tvHeading / (viewport - height)).clamp(0, 1).toDouble() : .5;
  final rows = <Widget>[];

  void add(
    String title,
    List<Content> items, {
    bool ranked = false,
    Section? section,
    List<HistoryItem>? resumeItems,
  }) {
    if (items.isEmpty) return;
    // On touch screens the Top 10 is a row of tall posters.
    final width = tv ? 196.0 : (tablet ? 220.0 : 172.0);
    final (artWidth, artHeight) = ranked && !tv
        ? (tablet ? (136.0, 196.0) : (116.0, 168.0))
        : (width, width * 9 / 16);
    rows.add(
      CardRow(
        key: ValueKey(title),
        title: title,
        count: items.length,
        itemWidth: artWidth + (ranked ? ContentCard.rankInset : 0),
        itemHeight: artHeight + cardTextHeight(context),
        verticalAlignment: align(artHeight + cardTextHeight(context)),
        onViewAll: section == null ? null : () => push(context, SectionScreen(section)),
        itemBuilder: (i, node, align) => ContentCard(
          content: items[i],
          rank: ranked ? i + 1 : null,
          progress: resumeItems == null ? null : watchedFraction(resumeItems[i]),
          onTap: resumeItems == null ? null : () => resume(context, resumeItems[i]),
          focusNode: node,
          onFocused: onFocused == null ? null : () => onFocused(items[i]),
          verticalAlignment: align,
        ),
      ),
    );
  }

  final resuming = app.continueWatching;
  add(app.t('দেখা চালিয়ে যান', 'Continue watching'), [
    for (final h in resuming) h.content,
  ], resumeItems: resuming);
  add(app.t('চামেলি টপ ১০', 'Chameli Top 10'), data.trending, ranked: true);
  if (data.channels.isNotEmpty) {
    rows.add(
      CardRow(
        key: const ValueKey('live'),
        title: app.t('লাইভ টিভি', 'Live TV'),
        trailing: Tag(app.t('লাইভ', 'LIVE'), color: C.live),
        count: data.channels.length,
        itemWidth: tv ? 150 : (tablet ? 160 : 132),
        itemHeight: tv ? 86 : (tablet ? 96 : 80),
        verticalAlignment: align(86),
        onViewAll: onLive,
        itemBuilder: (i, node, align) => ChannelCard(
          channels: data.channels,
          index: i,
          focusNode: node,
          verticalAlignment: align,
        ),
      ),
    );
  }
  for (final s in Section.values) {
    add(app.t(s.bn, s.en), data.sections[s]!, section: s);
  }
  add(app.t('সম্প্রতি যোগ করা', 'Recently added'), data.recent);
  return rows;
}
