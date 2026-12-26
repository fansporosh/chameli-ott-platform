import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../../app_state.dart';
import '../../data/models.dart';
import '../../data/repository.dart';
import '../../data/sections.dart';
import '../cards.dart';
import '../common.dart';
import '../theme.dart';

/// Titles of one section, with a genre filter.
class SectionView extends StatefulWidget {
  const SectionView({super.key, required this.section});
  final Section section;

  @override
  State<SectionView> createState() => _SectionViewState();
}

class _SectionViewState extends State<SectionView> {
  String? _genre;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    // Genres come from the titles in the section, so no filter leads nowhere.
    return Loader<List<Content>>(
      load: () => app.repo.section(widget.section),
      builder: (context, all, _) {
        final genres = {for (final c in all) ?c.genre?.id: c.genre!}.values.toList()
          ..sort((a, b) => a.name.compareTo(b.name));
        final items = _genre == null ? all : all.where((c) => c.genre?.id == _genre).toList();
        return ContentGrid(
          items: items,
          header: genres.length < 2
              ? null
              : PillBar(
                  padding: gutter(context),
                  pills: [
                    Pill(
                      label: app.t('সব', 'All'),
                      selected: _genre == null,
                      onTap: () => setState(() => _genre = null),
                    ),
                    for (final g in genres)
                      Pill(
                        label: g.name,
                        selected: _genre == g.id,
                        onTap: () => setState(() => _genre = g.id),
                      ),
                  ],
                ),
        );
      },
    );
  }
}

class SectionScreen extends StatelessWidget {
  const SectionScreen(this.section, {super.key});
  final Section section;

  @override
  Widget build(BuildContext context) => PageFrame(
    title: context.app.t(section.bn, section.en),
    child: SectionView(section: section),
  );
}

class CategoryScreen extends StatefulWidget {
  const CategoryScreen(this.category, {super.key});
  final Category category;

  @override
  State<CategoryScreen> createState() => _CategoryScreenState();
}

class _CategoryScreenState extends State<CategoryScreen> {
  ListSort _sort = ListSort.newest;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final labels = {
      ListSort.newest: app.t('নতুন', 'Newest'),
      ListSort.rating: app.t('সেরা রেটিং', 'Top rated'),
      ListSort.title: app.t('নাম অনুযায়ী', 'By name'),
    };
    return PageFrame(
      title: categoryName(app, widget.category),
      child: Column(
        children: [
          PillBar(
            padding: gutter(context),
            pills: [
              for (final s in ListSort.values)
                Pill(
                  label: labels[s]!,
                  selected: s == _sort,
                  onTap: () => setState(() => _sort = s),
                ),
            ],
          ),
          Expanded(
            child: Loader<List<Content>>(
              key: ValueKey(_sort),
              load: () => app.repo.category(widget.category, sort: _sort),
              builder: (_, items, _) => ContentGrid(items: items),
            ),
          ),
        ],
      ),
    );
  }
}

/// The database calls this category "Chorki Originals"; the website shows the
/// platform's own name for it.
String categoryName(AppState app, Category c) => c.slug == 'originals'
    ? app.t('চামেলি অরিজিনালস', 'Chameli Originals')
    : app.t(c.nameBn, c.name);

class ComingSoonScreen extends StatelessWidget {
  const ComingSoonScreen({super.key});

  @override
  Widget build(BuildContext context) =>
      PageFrame(title: context.app.t('শীঘ্রই আসছে', 'Coming Soon'), child: const ComingSoonView());
}

class ComingSoonView extends StatelessWidget {
  const ComingSoonView({super.key});

  @override
  Widget build(BuildContext context) => Loader<List<Content>>(
    load: context.app.repo.comingSoon,
    builder: (_, items, _) => ContentGrid(items: items),
  );
}

/// Every section and category on one page.
class CategoriesView extends StatelessWidget {
  const CategoriesView({super.key, this.showSections = true});
  final bool showSections;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final pad = gutter(context);
    Widget heading(String text) => SliverPadding(
      padding: EdgeInsets.fromLTRB(pad, 14, pad, 10),
      sliver: SliverToBoxAdapter(
        child: Text(text, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
      ),
    );
    Widget grid(List<Widget> tiles) => SliverPadding(
      padding: EdgeInsets.symmetric(horizontal: pad),
      sliver: SliverGrid.extent(
        maxCrossAxisExtent: 210,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        childAspectRatio: 2.3,
        children: tiles,
      ),
    );
    return Loader<List<Category>>(
      load: app.repo.categories,
      builder: (context, categories, _) => CustomScrollView(
        slivers: [
          if (showSections) ...[
            heading(app.t('বিভাগ', 'Sections')),
            grid([
              for (final s in Section.values)
                _Tile(
                  label: app.t(s.bn, s.en),
                  icon: s.icon,
                  color: s.color,
                  onTap: () => push(context, SectionScreen(s)),
                ),
              _Tile(
                label: app.t('শীঘ্রই আসছে', 'Coming Soon'),
                icon: Icons.schedule,
                color: C.brand,
                onTap: () => push(context, const ComingSoonScreen()),
              ),
            ]),
          ],
          heading(app.t('ক্যাটাগরি', 'Categories')),
          grid([
            for (final (i, c) in categories.indexed)
              _Tile(
                label: categoryName(app, c),
                icon: categoryIcon(c.slug),
                color: HSLColor.fromAHSL(1, (i * 47) % 360, .6, .5).toColor(),
                onTap: () => push(context, CategoryScreen(c)),
              ),
          ]),
          const SliverPadding(padding: EdgeInsets.only(bottom: 32)),
        ],
      ),
    );
  }
}

class _Tile extends StatelessWidget {
  const _Tile({required this.label, required this.icon, required this.color, required this.onTap});
  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Pressable(
    label: label,
    onTap: onTap,
    builder: (_, focused) => ExcludeSemantics(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14),
          gradient: LinearGradient(
            colors: [color.withValues(alpha: .38), color.withValues(alpha: .1)],
          ),
        ),
        foregroundDecoration: focusRing(focused, 14),
        child: Row(
          spacing: 10,
          children: [
            Icon(icon, size: 26),
            Expanded(
              child: Text(
                label,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 15, height: 1.2),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class LiveView extends StatefulWidget {
  const LiveView({super.key});

  @override
  State<LiveView> createState() => _LiveViewState();
}

class _LiveViewState extends State<LiveView> {
  String? _category;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final pad = gutter(context);
    return Loader<LiveTv>(
      load: app.repo.liveTv,
      builder: (context, tv, reload) {
        final used = {for (final c in tv.channels) c.categoryId};
        final channels = _category == null
            ? tv.channels
            : tv.channels.where((c) => c.categoryId == _category).toList();
        return Column(
          children: [
            PillBar(
              padding: pad,
              pills: [
                Pill(
                  label: app.t('সব চ্যানেল', 'All channels'),
                  selected: _category == null,
                  onTap: () => setState(() => _category = null),
                ),
                for (final c in tv.categories)
                  if (used.contains(c.id))
                    Pill(
                      label: app.t(c.nameBn, c.name),
                      selected: _category == c.id,
                      onTap: () => setState(() => _category = c.id),
                    ),
              ],
            ),
            Expanded(
              child: channels.isEmpty
                  ? const EmptySection()
                  : GridView.builder(
                      padding: EdgeInsets.fromLTRB(pad, 14, pad, 32),
                      gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
                        maxCrossAxisExtent: app.isTv ? 160 : 130,
                        mainAxisSpacing: 12,
                        crossAxisSpacing: 12,
                        childAspectRatio: 1.25,
                      ),
                      itemCount: channels.length,
                      itemBuilder: (_, i) => ChannelCard(channels: channels, index: i),
                    ),
            ),
          ],
        );
      },
    );
  }
}

class SearchView extends StatefulWidget {
  const SearchView({super.key});

  @override
  State<SearchView> createState() => _SearchViewState();
}

class _SearchViewState extends State<SearchView> {
  Timer? _wait;
  String _query = '';
  List<Content>? _results;
  Object? _error;

  void _onChanged(String text) {
    _wait?.cancel();
    _wait = Timer(const Duration(milliseconds: 350), () => _search(text.trim()));
  }

  Future<void> _search(String query) async {
    _query = query;
    if (query.length < 2) {
      setState(() => _results = _error = null);
      return;
    }
    final repo = AppScope.read(context).repo;
    List<Content>? found;
    Object? error;
    try {
      found = await repo.search(query);
    } catch (e) {
      error = e;
    }
    // A slower answer to an older query must not replace a newer one.
    if (!mounted || _query != query) return;
    setState(() {
      _results = found;
      _error = error;
    });
  }

  @override
  void dispose() {
    _wait?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Column(
      children: [
        Padding(
          padding: EdgeInsets.fromLTRB(gutter(context), 6, gutter(context), 8),
          child: RemoteField(
            child: TextField(
              autofocus: !app.isTv,
              textInputAction: TextInputAction.search,
              onChanged: _onChanged,
              decoration: InputDecoration(
                prefixIcon: const Icon(Icons.search),
                hintText: app.t('সিনেমা, নাটক বা সিরিজ খুঁজুন', 'Search films, dramas or series'),
              ),
            ),
          ),
        ),
        Expanded(
          child: _error != null
              ? LoadError(error: _error!, retry: () => _search(_query))
              : _results == null
              ? Message(
                  icon: Icons.search,
                  title: app.t('কী দেখতে চান?', 'What do you want to watch?'),
                )
              : ContentGrid(
                  items: _results!,
                  empty: Message(
                    icon: Icons.search_off,
                    title: app.t('“$_query” পাওয়া যায়নি', 'Nothing found for “$_query”'),
                  ),
                ),
        ),
      ],
    );
  }
}

class SearchScreen extends StatelessWidget {
  const SearchScreen({super.key});

  @override
  Widget build(BuildContext context) =>
      PageFrame(title: context.app.t('সার্চ', 'Search'), child: const SearchView());
}
