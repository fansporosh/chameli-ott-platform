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

/// Phone and tablet layout: five tabs at the bottom.
class MobileShell extends StatefulWidget {
  const MobileShell({super.key});

  @override
  State<MobileShell> createState() => _MobileShellState();
}

class _MobileShellState extends State<MobileShell> {
  int _tab = 0;
  final _opened = {0};

  void _go(int tab) => setState(() {
    _tab = tab;
    _opened.add(tab);
  });

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final titles = [
      '',
      app.t('লাইভ টিভি', 'Live TV'),
      '',
      app.t('ক্যাটাগরি', 'Categories'),
      app.t('অ্যাকাউন্ট', 'Account'),
    ];
    return PopScope(
      canPop: _tab == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _go(0);
      },
      child: Scaffold(
        extendBodyBehindAppBar: _tab == 2,
        appBar: AppBar(
          backgroundColor: _tab == 2 ? Colors.transparent : C.bg,
          title: _tab == 0 || _tab == 2
              ? Image.asset('assets/images/logo.png', height: 28, semanticLabel: 'Chameli')
              : Text(titles[_tab]),
          centerTitle: false,
          actions: [
            IconButton(
              tooltip: app.t('সার্চ', 'Search'),
              onPressed: () => push(context, const SearchScreen()),
              icon: const Icon(Icons.search),
            ),
            const SizedBox(width: 6),
          ],
        ),
        body: IndexedStack(
          index: _tab,
          children: [
            for (final (i, view) in <Widget>[
              MobileHome(onLive: () => _go(1)),
              const LiveView(),
              ReelsView(active: _tab == 2),
              const CategoriesView(),
              const AccountView(),
            ].indexed)
              _opened.contains(i) ? view : const SizedBox(),
          ],
        ),
        bottomNavigationBar: NavigationBar(
          selectedIndex: _tab,
          onDestinationSelected: _go,
          destinations: [
            NavigationDestination(
              icon: const Icon(Icons.home_outlined),
              selectedIcon: const Icon(Icons.home),
              label: app.t('হোম', 'Home'),
            ),
            NavigationDestination(
              icon: const Icon(Icons.live_tv_outlined),
              selectedIcon: const Icon(Icons.live_tv),
              label: app.t('লাইভ টিভি', 'Live TV'),
            ),
            NavigationDestination(
              icon: const Icon(Icons.play_circle_outline),
              selectedIcon: const Icon(Icons.play_circle),
              label: app.t('রিলস', 'Reels'),
            ),
            NavigationDestination(
              icon: const Icon(Icons.grid_view_outlined),
              selectedIcon: const Icon(Icons.grid_view_rounded),
              label: app.t('ক্যাটাগরি', 'Categories'),
            ),
            NavigationDestination(
              icon: const Icon(Icons.person_outline),
              selectedIcon: const Icon(Icons.person),
              label: app.t('অ্যাকাউন্ট', 'Account'),
            ),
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
        color: C.brand,
        onRefresh: () => (reload(), app.refreshAccount()).wait,
        child: ListView(
          padding: const EdgeInsets.only(bottom: 28),
          children: [
            PillBar(
              padding: 16,
              pills: [
                for (final s in Section.values)
                  Pill(
                    label: app.t(s.bn, s.en),
                    selected: false,
                    onTap: () => push(context, SectionScreen(s)),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            if (data.featured.isNotEmpty) _Hero(data.featured),
            ...homeRows(context, data, onLive: onLive),
          ],
        ),
      ),
    );
  }
}

/// Swipeable featured titles. Moves on by itself until the viewer touches it.
class _Hero extends StatefulWidget {
  const _Hero(this.items);
  final List<Content> items;

  @override
  State<_Hero> createState() => _HeroState();
}

class _HeroState extends State<_Hero> {
  final _pages = PageController(viewportFraction: .92);
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    if (widget.items.length < 2) return;
    _timer = Timer.periodic(const Duration(seconds: 6), (_) {
      if (!mounted || !TickerMode.valuesOf(context).enabled || !_pages.hasClients) return;
      if (MediaQuery.disableAnimationsOf(context)) return;
      _pages.animateToPage(
        (_page + 1) % widget.items.length,
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final size = MediaQuery.sizeOf(context);
    return Column(
      children: [
        SizedBox(
          height: (size.width * 1.08).clamp(320, size.height * .62).toDouble(),
          child: Listener(
            onPointerDown: (_) => _timer?.cancel(),
            child: PageView.builder(
              controller: _pages,
              itemCount: widget.items.length,
              onPageChanged: (i) => setState(() => _page = i),
              itemBuilder: (_, i) {
                final c = widget.items[i];
                return Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 5),
                  child: GestureDetector(
                    onTap: () => openContent(context, c),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(20),
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          Art(url: c.posterUrl ?? c.thumbnailUrl, title: c.title, showTitle: false),
                          const DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment(0, -.2),
                                end: Alignment.bottomCenter,
                                colors: [Colors.transparent, Color(0xF20C0C10)],
                              ),
                            ),
                          ),
                          Padding(
                            padding: const EdgeInsets.all(18),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.end,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  c.title,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 32,
                                    fontWeight: FontWeight.w700,
                                    height: 1.15,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                MetaLine(c),
                                const SizedBox(height: 14),
                                Row(
                                  spacing: 10,
                                  children: [
                                    Expanded(
                                      child: Btn(
                                        label: app.t('এখনই দেখুন', 'Watch now'),
                                        icon: Icons.play_arrow,
                                        style: BtnStyle.light,
                                        expand: true,
                                        onTap: () => push(context, WatchScreen(content: c)),
                                      ),
                                    ),
                                    Expanded(
                                      child: Btn(
                                        label: app.t('বিস্তারিত', 'Details'),
                                        icon: Icons.info_outline,
                                        expand: true,
                                        onTap: () => openContent(context, c),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
        const SizedBox(height: 10),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          spacing: 6,
          children: [
            for (var i = 0; i < widget.items.length; i++)
              AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                width: i == _page ? 20 : 6,
                height: 6,
                decoration: BoxDecoration(
                  color: i == _page ? C.brand : C.line,
                  borderRadius: BorderRadius.circular(3),
                ),
              ),
          ],
        ),
      ],
    );
  }
}
