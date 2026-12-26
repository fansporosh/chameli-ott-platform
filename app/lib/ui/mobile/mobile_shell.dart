import 'dart:async';

import 'package:material_ui/material_ui.dart';

import '../../app_state.dart';
import '../../data/models.dart';
import '../../data/sections.dart';
import '../../player/watch_screen.dart';
import '../cards.dart';
import '../common.dart';
import '../home_data.dart';
import '../home_rows.dart';
import '../screens/account_screen.dart';
import '../screens/browse_screens.dart';
import '../theme.dart';
import 'reels_view.dart';

/// Touch layout: five tabs at the bottom on phones, at the side on tablets.
class MobileShell extends StatefulWidget {
  const MobileShell({super.key});

  @override
  State<MobileShell> createState() => _MobileShellState();
}

class _MobileShellState extends State<MobileShell> {
  int _tab = 0;
  final _opened = {0};

  /// How solid the bar over the home page is: clear at the top of the page.
  final _barFill = ValueNotifier<double>(0);

  void _go(int tab) => setState(() {
    _tab = tab;
    _opened.add(tab);
  });

  bool _onHomeScroll(ScrollNotification n) {
    if (n.metrics.axis == Axis.vertical) _barFill.value = (n.metrics.pixels / 240).clamp(0, 1);
    return false;
  }

  @override
  void dispose() {
    _barFill.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final wide = isWide(context);
    final tabs = [
      (Icons.home_outlined, app.t('হোম', 'Home')),
      (Icons.live_tv_outlined, app.t('লাইভ টিভি', 'Live TV')),
      (Icons.play_circle_outline, app.t('রিলস', 'Reels')),
      (Icons.grid_view_outlined, app.t('ক্যাটাগরি', 'Categories')),
      (Icons.person_outline, app.t('অ্যাকাউন্ট', 'Account')),
    ];
    // Home and reels fill the screen, with the bar on top of the picture.
    final overlaid = _tab == 0 || _tab == 2;
    final pages = Scaffold(
      extendBodyBehindAppBar: overlaid,
      appBar: AppBar(
        backgroundColor: overlaid ? Colors.transparent : C.bg,
        titleSpacing: gutter(context),
        flexibleSpace: overlaid
            ? ValueListenableBuilder(
                valueListenable: _barFill,
                builder: (_, fill, _) => DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        const Color(0xB308110E),
                        C.bg.withValues(alpha: _tab == 0 ? fill * .96 : 0),
                      ],
                    ),
                  ),
                  child: const SizedBox.expand(),
                ),
              )
            : null,
        title: overlaid
            ? (wide
                  ? null
                  : Image.asset('assets/images/logo.png', height: 30, semanticLabel: 'Chameli'))
            : Text(tabs[_tab].$2),
        centerTitle: false,
        actions: [
          TextButton(
            onPressed: () => app.bangla = !app.bangla,
            child: Text(app.t('English', 'বাংলা')),
          ),
          IconButton(
            tooltip: app.t('সার্চ', 'Search'),
            onPressed: () => push(context, const SearchScreen()),
            icon: const Icon(Icons.search, color: C.white),
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: IndexedStack(
        index: _tab,
        children: [
          for (final (i, view) in <Widget>[
            NotificationListener(
              onNotification: _onHomeScroll,
              child: MobileHome(onLive: () => _go(1)),
            ),
            const LiveView(),
            ReelsView(active: _tab == 2),
            const CategoriesView(),
            const AccountView(),
          ].indexed)
            _opened.contains(i) ? view : const SizedBox(),
        ],
      ),
      bottomNavigationBar: wide
          ? null
          : DecoratedBox(
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: C.raised)),
              ),
              child: NavigationBar(
                selectedIndex: _tab,
                onDestinationSelected: _go,
                destinations: [
                  for (final (icon, label) in tabs)
                    NavigationDestination(
                      icon: Icon(icon),
                      selectedIcon: const Jasmine(),
                      label: label,
                    ),
                ],
              ),
            ),
    );
    return PopScope(
      canPop: _tab == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _go(0);
      },
      child: !wide
          ? pages
          : Material(
              color: C.bg,
              child: Row(
                children: [
                  SafeArea(
                    right: false,
                    child: NavigationRail(
                      minWidth: 104,
                      labelType: NavigationRailLabelType.all,
                      groupAlignment: -.6,
                      leading: Padding(
                        padding: const EdgeInsets.only(top: 10),
                        child: Image.asset(
                          'assets/images/logo.png',
                          width: 84,
                          semanticLabel: 'Chameli',
                        ),
                      ),
                      selectedIndex: _tab,
                      onDestinationSelected: _go,
                      destinations: [
                        for (final (icon, label) in tabs)
                          NavigationRailDestination(
                            icon: Icon(icon),
                            selectedIcon: const Jasmine(size: 26),
                            label: Text(label),
                            padding: const EdgeInsets.symmetric(vertical: 6),
                          ),
                      ],
                    ),
                  ),
                  Expanded(child: pages),
                ],
              ),
            ),
    );
  }
}

class MobileHome extends StatelessWidget {
  const MobileHome({super.key, required this.onLive});
  final VoidCallback onLive;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Loader<HomeData>(
      load: () => HomeData.load(app.repo),
      builder: (context, data, reload) => RefreshIndicator(
        color: C.white,
        backgroundColor: C.raised,
        edgeOffset: MediaQuery.paddingOf(context).top,
        onRefresh: () => (reload(), app.refreshAccount()).wait,
        child: ListView(
          padding: const EdgeInsets.only(bottom: 32),
          children: [
            if (data.featured.isEmpty)
              SizedBox(height: MediaQuery.paddingOf(context).top)
            else
              _Hero(data.featured),
            const SizedBox(height: 20),
            _Shortcuts(onLive: onLive),
            ...homeRows(context, data, onLive: onLive),
          ],
        ),
      ),
    );
  }
}

/// The nine browsing sections, as on the website's home page.
class _Shortcuts extends StatelessWidget {
  const _Shortcuts({required this.onLive});
  final VoidCallback onLive;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final items = [
      (Icons.sensors, app.t('লাইভ টিভি', 'Live TV'), onLive),
      for (final s in Section.values)
        (s.icon, app.t(s.bn, s.en), () => push(context, SectionScreen(s))),
    ];
    return LayoutBuilder(
      builder: (context, box) {
        const gap = 8.0;
        final columns = box.maxWidth >= 840 ? 9 : 3;
        final pad = gutter(context);
        final width = (box.maxWidth - pad * 2 - gap * (columns - 1)) / columns;
        return Padding(
          padding: EdgeInsets.symmetric(horizontal: pad),
          child: Wrap(
            spacing: gap,
            runSpacing: gap,
            children: [
              for (final (i, (icon, label, onTap)) in items.indexed)
                SizedBox(
                  width: width,
                  child: Pressable(
                    label: label,
                    onTap: onTap,
                    scale: 1.03,
                    builder: (_, focused) => ExcludeSemantics(
                      child: Container(
                        padding: const EdgeInsets.fromLTRB(4, 14, 4, 11),
                        decoration: BoxDecoration(
                          color: C.surface,
                          borderRadius: BorderRadius.circular(10),
                        ),
                        foregroundDecoration: focusRing(focused, 10),
                        child: Column(
                          spacing: 6,
                          children: [
                            Icon(icon, size: 25, color: i == 0 ? C.brandLight : C.muted),
                            Text(
                              label,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontSize: 15,
                                height: 1.25,
                                fontWeight: FontWeight.w500,
                                color: C.soft,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

/// Swipeable featured titles that fill the top of the home page. Moves on by
/// itself until the viewer touches it.
class _Hero extends StatefulWidget {
  const _Hero(this.items);
  final List<Content> items;

  @override
  State<_Hero> createState() => _HeroState();
}

class _HeroState extends State<_Hero> {
  final _pages = PageController();
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    if (widget.items.length < 2) return;
    _timer = Timer.periodic(const Duration(seconds: 7), (_) {
      if (!mounted || !TickerMode.valuesOf(context).enabled || !_pages.hasClients) return;
      if (MediaQuery.disableAnimationsOf(context)) return;
      _show((_page + 1) % widget.items.length);
    });
  }

  void _show(int page) => _pages.animateToPage(
    page,
    duration: const Duration(milliseconds: 500),
    curve: Curves.easeInOut,
  );

  @override
  void dispose() {
    _timer?.cancel();
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final wide = isWide(context);
    final height = MediaQuery.sizeOf(context).height;
    final many = widget.items.length > 1;
    // Room for the other titles' pictures beside the text.
    final strip = many && MediaQuery.sizeOf(context).width >= 1000;
    return Listener(
      onPointerDown: (_) => _timer?.cancel(),
      child: SizedBox(
        height: (height * (wide ? .62 : .72)).clamp(430, 760).roundToDouble(),
        child: Stack(
          children: [
            PageView.builder(
              controller: _pages,
              itemCount: widget.items.length,
              onPageChanged: (i) => setState(() => _page = i),
              itemBuilder: (_, i) => _HeroPage(widget.items[i], bottom: many && !strip ? 34 : 8),
            ),
            if (many && !strip)
              Positioned(
                left: gutter(context),
                right: gutter(context),
                bottom: 8,
                child: Row(
                  spacing: 5,
                  children: [
                    for (var i = 0; i < widget.items.length; i++)
                      Expanded(
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          height: 4,
                          decoration: BoxDecoration(
                            color: i == _page ? C.white : C.white.withValues(alpha: .25),
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            if (strip)
              Positioned(
                right: gutter(context),
                bottom: 8,
                child: Row(
                  spacing: 8,
                  children: [
                    for (final (i, c) in widget.items.indexed)
                      Semantics(
                        button: true,
                        selected: i == _page,
                        label: context.app.title(c),
                        child: GestureDetector(
                          onTap: () => _show(i),
                          child: AnimatedOpacity(
                            opacity: i == _page ? 1 : .6,
                            duration: const Duration(milliseconds: 200),
                            child: Container(
                              width: 58,
                              height: 86,
                              clipBehavior: Clip.antiAlias,
                              decoration: BoxDecoration(borderRadius: BorderRadius.circular(7)),
                              foregroundDecoration: focusRing(i == _page, 7),
                              child: Art(
                                url: c.thumbnailUrl ?? c.posterUrl,
                                title: context.app.title(c),
                                showTitle: false,
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _HeroPage extends StatelessWidget {
  const _HeroPage(this.content, {required this.bottom});
  final Content content;
  final double bottom;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final wide = isWide(context);
    final c = content;
    final buttons = [
      Btn(
        label: app.t('এখনই দেখুন', 'Watch now'),
        icon: Icons.play_arrow_rounded,
        style: BtnStyle.primary,
        expand: !wide,
        onTap: () => push(context, WatchScreen(content: c)),
      ),
      Btn(
        label: app.t('বিস্তারিত', 'Details'),
        icon: Icons.info_outline,
        expand: !wide,
        onTap: () => openContent(context, c),
      ),
    ];
    return GestureDetector(
      onTap: () => openContent(context, c),
      child: Stack(
        fit: StackFit.expand,
        children: [
          Art(url: c.posterUrl ?? c.thumbnailUrl, title: app.title(c), showTitle: false),
          PictureFade(sideways: wide),
          Padding(
            padding: EdgeInsets.fromLTRB(gutter(context), 0, gutter(context), bottom),
            child: Align(
              alignment: Alignment.bottomLeft,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxWidth: wide ? 440 : double.infinity),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      app.title(c),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: display(wide ? 60 : 50),
                    ),
                    const SizedBox(height: 8),
                    MetaLine(c),
                    if (app.description(c) case final text?) ...[
                      const SizedBox(height: 8),
                      Text(
                        text,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: C.soft, fontSize: 16, height: 1.45),
                      ),
                    ],
                    const SizedBox(height: 16),
                    Row(
                      spacing: 10,
                      children: wide ? buttons : [for (final b in buttons) Expanded(child: b)],
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
