import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../data/models.dart';
import '../data/sections.dart';
import 'cards.dart';
import 'common.dart';
import 'home_data.dart';
import 'screens/browse_screens.dart';
import 'theme.dart';

/// The rows of the home page, in the website's order. Empty rows are left out.
List<Widget> homeRows(
  BuildContext context,
  HomeData data, {
  required VoidCallback onLive,
  ValueChanged<Content>? onFocused,
}) {
  final app = context.app;
  final tv = app.isTv;
  final align = tv ? .35 : .5;
  final rows = <Widget>[];

  void add(
    String title,
    List<Content> items, {
    Color accent = C.brand,
    bool ranked = false,
    Section? section,
    List<HistoryItem>? resumeItems,
  }) {
    if (items.isEmpty) return;
    final wide = tv || resumeItems != null;
    rows.add(
      CardRow(
        key: ValueKey(title),
        title: title,
        count: items.length,
        accent: accent,
        itemWidth: tv ? 196 : (wide ? 208 : 122),
        itemHeight: tv ? 110 : (wide ? 117 : 178),
        verticalAlignment: align,
        onViewAll: section == null ? null : () => push(context, SectionScreen(section)),
        itemBuilder: (i, node, align) => ContentCard(
          content: items[i],
          wide: wide,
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
        accent: C.live,
        count: data.channels.length,
        itemWidth: tv ? 138 : 122,
        itemHeight: tv ? 110 : 98,
        verticalAlignment: align,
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
    add(app.t(s.bn, s.en), data.sections[s]!, accent: s.color, section: s);
  }
  add(app.t('সম্প্রতি যোগ করা', 'Recently added'), data.recent, accent: Colors.teal);
  return rows;
}
