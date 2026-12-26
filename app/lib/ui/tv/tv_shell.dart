import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../../app_state.dart';
import '../../data/models.dart';
import '../../data/sections.dart';
import '../common.dart';
import '../home_data.dart';
import '../home_rows.dart';
import '../screens/account_screen.dart';
import '../screens/browse_screens.dart';
import '../screens/detail_screen.dart';
import '../theme.dart';

class _Dest {
  const _Dest(this.bn, this.en, this.icon, this.view, {this.titled = true});
  final String bn, en;
  final IconData icon;
  final Widget view;
  final bool titled;
}

/// TV layout: a side menu that opens when it has focus, and a page beside it.
class TvShell extends StatefulWidget {
  const TvShell({super.key});

  @override
  State<TvShell> createState() => _TvShellState();
}

class _TvShellState extends State<TvShell> {
  static const railWidth = 68.0;

  late final _dests = [
    const _Dest('সার্চ', 'Search', Icons.search, SearchView()),
    _Dest('হোম', 'Home', Icons.home_outlined, TvHome(onLive: () => _open(2)), titled: false),
    const _Dest('লাইভ টিভি', 'Live TV', Icons.live_tv_outlined, LiveView()),
    for (final s in Section.values) _Dest(s.bn, s.en, s.icon, SectionView(section: s)),
    const _Dest('শীঘ্রই আসছে', 'Coming Soon', Icons.schedule, ComingSoonView()),
    const _Dest(
      'ক্যাটাগরি',
      'Categories',
      Icons.grid_view_outlined,
      CategoriesView(showSections: false),
    ),
    const _Dest('আমার তালিকা', 'My list', Icons.bookmark_outline, WatchlistView()),
    const _Dest('অ্যাকাউন্ট', 'Account', Icons.person_outline, AccountView()),
  ];
  late final _nodes = [for (final d in _dests) FocusNode(debugLabel: d.en)];
  final _page = FocusScopeNode(debugLabel: 'page');
  int _at = 1;
  bool _menu = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _enterPage());
  }

  @override
  void dispose() {
    for (final n in _nodes) {
      n.dispose();
    }
    _page.dispose();
    super.dispose();
  }

  void _open(int i) {
    if (i == _at) {
      _enterPage();
      return;
    }
    setState(() => _at = i);
    WidgetsBinding.instance.addPostFrameCallback((_) => _enterPage());
  }

  void _enterPage() {
    if (!mounted) return;
    _page.requestFocus();
    if (_page.focusedChild == null) _page.nextFocus();
  }

  KeyEventResult _menuKey(FocusNode _, KeyEvent e) {
    if (e is KeyUpEvent) return KeyEventResult.ignored;
    final at = _nodes.indexWhere((n) => n.hasFocus);
    switch (e.logicalKey) {
      case LogicalKeyboardKey.arrowRight:
        _enterPage();
      case LogicalKeyboardKey.arrowDown:
        if (at + 1 < _nodes.length) _nodes[at + 1].requestFocus();
      case LogicalKeyboardKey.arrowUp:
        if (at > 0) _nodes[at - 1].requestFocus();
      case LogicalKeyboardKey.arrowLeft:
        break;
      default:
        return KeyEventResult.ignored;
    }
    return KeyEventResult.handled;
  }

  /// Left at the page's edge opens the menu on the current page's entry.
  KeyEventResult _pageKey(FocusNode _, KeyEvent e) {
    if (e is KeyUpEvent || e.logicalKey != LogicalKeyboardKey.arrowLeft) {
      return KeyEventResult.ignored;
    }
    final focused = FocusManager.instance.primaryFocus;
    // Text fields need left to move their cursor.
    if (focused?.context?.findAncestorWidgetOfExactType<EditableText>() case final field?
        when field.controller.selection.baseOffset > 0) {
      return KeyEventResult.ignored;
    }
    if (focused == null || !focused.focusInDirection(TraversalDirection.left)) {
      _nodes[_at].requestFocus();
    }
    return KeyEventResult.handled;
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final dest = _dests[_at];
    return PopScope(
      canPop: _menu,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _nodes[_at].requestFocus();
      },
      child: Scaffold(
        body: Stack(
          children: [
            Positioned.fill(
              left: railWidth,
              child: FocusScope(
                node: _page,
                onKeyEvent: _pageKey,
                child: KeyedSubtree(
                  key: ValueKey(_at),
                  child: dest.titled
                      ? Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Padding(
                              padding: const EdgeInsets.fromLTRB(40, 24, 40, 12),
                              child: Text(
                                app.t(dest.bn, dest.en),
                                style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700),
                              ),
                            ),
                            Expanded(child: dest.view),
                          ],
                        )
                      : dest.view,
                ),
              ),
            ),
            IgnorePointer(
              child: AnimatedOpacity(
                opacity: _menu ? 1 : 0,
                duration: const Duration(milliseconds: 160),
                child: const ColoredBox(color: Color(0x99000000), child: SizedBox.expand()),
              ),
            ),
            Focus(
              canRequestFocus: false,
              skipTraversal: true,
              onFocusChange: (v) => setState(() => _menu = v),
              onKeyEvent: _menuKey,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                curve: Curves.easeOut,
                width: _menu ? 236 : railWidth,
                color: _menu ? C.surface : C.bg,
                padding: const EdgeInsets.symmetric(vertical: 14),
                child: ClipRect(
                  child: Column(
                    children: [
                      for (final (i, d) in _dests.indexed)
                        Expanded(
                          child: _MenuItem(
                            label: app.t(d.bn, d.en),
                            icon: d.icon,
                            selected: i == _at,
                            open: _menu,
                            node: _nodes[i],
                            onTap: () => _open(i),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _MenuItem extends StatelessWidget {
  const _MenuItem({
    required this.label,
    required this.icon,
    required this.selected,
    required this.open,
    required this.node,
    required this.onTap,
  });
  final String label;
  final IconData icon;
  final bool selected, open;
  final FocusNode node;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Pressable(
    label: label,
    focusNode: node,
    scale: 1,
    onTap: onTap,
    builder: (_, focused) {
      final color = focused ? C.bg : (selected ? C.white : C.muted);
      return ExcludeSemantics(
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 1),
          decoration: BoxDecoration(
            color: focused ? C.white : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
          ),
          child: Row(
            children: [
              SizedBox(
                width: 44,
                child: selected && !focused
                    ? const Center(child: Jasmine(size: 20))
                    : Icon(icon, size: 21, color: focused ? C.bg : C.logo),
              ),
              if (open)
                Expanded(
                  child: Text(
                    label,
                    maxLines: 1,
                    softWrap: false,
                    overflow: TextOverflow.clip,
                    style: TextStyle(
                      color: color,
                      fontSize: 16,
                      height: 1.2,
                      fontWeight: selected || focused ? FontWeight.w700 : FontWeight.w500,
                    ),
                  ),
                ),
            ],
          ),
        ),
      );
    },
  );
}

/// Rows of titles under a large preview of the focused one.
class TvHome extends StatefulWidget {
  const TvHome({super.key, required this.onLive});
  final VoidCallback onLive;

  @override
  State<TvHome> createState() => _TvHomeState();
}

class _TvHomeState extends State<TvHome> {
  final _shown = ValueNotifier<Content?>(null);

  @override
  void dispose() {
    _shown.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    return Loader<HomeData>(
      load: () => HomeData.load(app.repo),
      builder: (context, data, _) => LayoutBuilder(
        builder: (context, box) => Stack(
          fit: StackFit.expand,
          children: [
            ValueListenableBuilder(
              valueListenable: _shown,
              builder: (_, shown, _) {
                final c = shown ?? data.trending.firstOrNull ?? data.featured.firstOrNull;
                if (c == null) return const SizedBox();
                return AnimatedSwitcher(
                  duration: const Duration(milliseconds: 300),
                  child: _Preview(c, key: ValueKey(c.id), height: box.maxHeight * tvPreviewShare),
                );
              },
            ),
            Positioned.fill(
              top: box.maxHeight * tvPreviewShare,
              child: ClipRect(
                child: ListView(
                  scrollCacheExtent: const ScrollCacheExtent.pixels(600),
                  padding: const EdgeInsets.only(bottom: 60),
                  children: homeRows(
                    context,
                    data,
                    onLive: widget.onLive,
                    onFocused: (c) => _shown.value = c,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Preview extends StatelessWidget {
  const _Preview(this.content, {super.key, required this.height});
  final Content content;
  final double height;

  @override
  Widget build(BuildContext context) => Align(
    alignment: Alignment.topCenter,
    child: SizedBox(
      height: height + 70,
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          TvBackdrop(content),
          Positioned(
            left: 40,
            top: 24,
            width: 450,
            height: height - 24,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              spacing: 9,
              children: [
                Image.asset('assets/images/logo.png', height: 26, semanticLabel: 'Chameli'),
                const SizedBox(height: 4),
                Text(
                  context.app.title(content),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: display(54),
                ),
                MetaLine(content),
                if (context.app.description(content) case final text?)
                  Text(
                    text,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: C.soft, fontSize: 15, height: 1.45),
                  ),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}
