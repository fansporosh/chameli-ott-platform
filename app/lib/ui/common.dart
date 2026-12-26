import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../app_state.dart';
import '../config.dart';
import '../data/labels.dart';
import '../data/models.dart';
import 'theme.dart';

/// Something that reacts to touch, mouse, and the select button of a remote.
class Pressable extends StatefulWidget {
  const Pressable({
    super.key,
    required this.onTap,
    required this.builder,
    this.label,
    this.focusNode,
    this.autofocus = false,
    this.onFocused,
    this.scale = 1.06,
    this.verticalAlignment = .5,
  });

  final VoidCallback? onTap;
  final Widget Function(BuildContext context, bool focused) builder;
  final String? label;
  final FocusNode? focusNode;
  final bool autofocus;
  final VoidCallback? onFocused;
  final double scale;

  /// Where the focused widget lands in the page when it scrolls into view.
  final double verticalAlignment;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _focused = false;

  void _onFocus(bool focused) {
    if (focused) widget.onFocused?.call();
    // Touch leaves focus behind too, and must not make the page jump.
    if (!focused || FocusManager.instance.highlightMode != FocusHighlightMode.traditional) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      // Each scrollable brings its own child into view: the row the card, the
      // page the row.
      var target = context;
      for (var s = Scrollable.maybeOf(target); s != null; s = Scrollable.maybeOf(target)) {
        s.position.ensureVisible(
          target.findRenderObject()!,
          alignment: s.position.axis == Axis.vertical ? widget.verticalAlignment : .5,
          duration: const Duration(milliseconds: 180),
          curve: Curves.easeOut,
        );
        target = s.context;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: widget.label,
      child: FocusableActionDetector(
        enabled: widget.onTap != null,
        focusNode: widget.focusNode,
        autofocus: widget.autofocus,
        mouseCursor: SystemMouseCursors.click,
        onShowFocusHighlight: (v) => setState(() => _focused = v),
        onFocusChange: _onFocus,
        actions: {
          ActivateIntent: CallbackAction<ActivateIntent>(onInvoke: (_) => widget.onTap?.call()),
          ButtonActivateIntent: CallbackAction<ButtonActivateIntent>(
            onInvoke: (_) => widget.onTap?.call(),
          ),
        },
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: widget.onTap,
          child: AnimatedScale(
            scale: _focused ? widget.scale : 1,
            duration: const Duration(milliseconds: 140),
            child: widget.builder(context, _focused),
          ),
        ),
      ),
    );
  }
}

/// Ring drawn over a focused card.
BoxDecoration focusRing(bool focused, double radius, {Color color = C.white}) => BoxDecoration(
  borderRadius: BorderRadius.circular(radius),
  border: Border.all(
    color: focused ? color : Colors.transparent,
    width: focused ? 3 : 0,
    strokeAlign: focused ? BorderSide.strokeAlignOutside : BorderSide.strokeAlignInside,
  ),
);

enum BtnStyle { primary, light, plain }

class Btn extends StatelessWidget {
  const Btn({
    super.key,
    required this.label,
    required this.onTap,
    this.icon,
    this.style = BtnStyle.plain,
    this.autofocus = false,
    this.expand = false,
    this.focusNode,
  });

  final String label;
  final VoidCallback? onTap;
  final IconData? icon;
  final BtnStyle style;
  final bool autofocus, expand;
  final FocusNode? focusNode;

  @override
  Widget build(BuildContext context) {
    return Pressable(
      onTap: onTap,
      label: label,
      autofocus: autofocus,
      focusNode: focusNode,
      scale: 1.04,
      builder: (context, focused) {
        final (bg, fg) = switch (style) {
          BtnStyle.primary => (C.brand, Colors.white),
          BtnStyle.light => (C.white, C.bg),
          BtnStyle.plain => (C.white.withValues(alpha: .14), Colors.white),
        };
        return ExcludeSemantics(
          child: Opacity(
            opacity: onTap == null ? .5 : 1,
            child: Container(
              constraints: const BoxConstraints(minHeight: 48),
              padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 9),
              decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(12)),
              foregroundDecoration: focused ? focusRing(true, 12) : null,
              child: Row(
                mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.center,
                spacing: 8,
                children: [
                  if (icon != null)
                    Icon(icon, color: style == BtnStyle.plain ? C.logo : fg, size: 22),
                  Flexible(
                    child: Text(
                      label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: fg, fontWeight: FontWeight.w600, fontSize: 16),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class Pill extends StatelessWidget {
  const Pill({super.key, required this.label, required this.selected, required this.onTap});
  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Pressable(
    onTap: onTap,
    label: label,
    scale: 1.04,
    builder: (context, focused) => ExcludeSemantics(
      child: Container(
        alignment: Alignment.center,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(
          color: selected ? C.white : C.raised,
          borderRadius: BorderRadius.circular(22),
        ),
        foregroundDecoration: focused
            ? focusRing(true, 22, color: selected ? C.brandLight : C.white)
            : null,
        child: Text(
          label,
          style: TextStyle(
            fontSize: 15,
            fontWeight: FontWeight.w600,
            color: selected ? C.bg : C.soft,
          ),
        ),
      ),
    ),
  );
}

class PillBar extends StatelessWidget {
  const PillBar({super.key, required this.pills, required this.padding});
  final List<Pill> pills;
  final double padding;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 40,
    child: ListView.separated(
      scrollDirection: Axis.horizontal,
      clipBehavior: Clip.none,
      padding: EdgeInsets.symmetric(horizontal: padding),
      itemCount: pills.length,
      separatorBuilder: (_, _) => const SizedBox(width: 8),
      itemBuilder: (_, i) => pills[i],
    ),
  );
}

/// Artwork of a title. Without a picture it shows the title on a colour of its own.
class Art extends StatelessWidget {
  const Art({super.key, required this.url, required this.title, this.showTitle = true});
  final String? url;
  final String title;
  final bool showTitle;

  @override
  Widget build(BuildContext context) {
    final resolved = Config.resolveUrl(url);
    final hue = title.runes.fold(0, (a, b) => (a * 31 + b) % 360).toDouble();
    Widget placeholder(bool withTitle) => DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            Color.lerp(C.raised, HSLColor.fromAHSL(1, hue, .4, .3).toColor(), .6)!,
            C.surface,
          ],
        ),
      ),
      child: withTitle && showTitle
          ? Center(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Text(
                  title,
                  textAlign: TextAlign.center,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                  style: display(22),
                ),
              ),
            )
          : const SizedBox.expand(),
    );
    if (resolved == null) return placeholder(true);
    return CachedNetworkImage(
      imageUrl: resolved,
      fit: BoxFit.cover,
      fadeInDuration: const Duration(milliseconds: 200),
      placeholder: (_, _) => placeholder(false),
      errorWidget: (_, _, _) => placeholder(true),
    );
  }
}

/// Darkens a picture towards the page, so text on it stays readable.
class PictureFade extends StatelessWidget {
  const PictureFade({super.key, this.sideways = false});

  /// Also from the left, for text beside the subject of a landscape picture.
  final bool sideways;

  static const _mid = Color(0x8C08110E), _clear = Color(0x0008110E);

  @override
  Widget build(BuildContext context) => Stack(
    fit: StackFit.expand,
    children: [
      if (sideways)
        const DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: [Color(0xE608110E), _mid, _clear], stops: [0, .4, .8]),
          ),
        ),
      const DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [_clear, _clear, _mid, C.bg],
            stops: [0, .35, .65, .99],
          ),
        ),
      ),
    ],
  );
}

class ChannelLogo extends StatelessWidget {
  const ChannelLogo(this.channel, {super.key});
  final Channel channel;

  @override
  Widget build(BuildContext context) {
    final url = Config.resolveUrl(channel.logoUrl);
    final fallback = Center(
      child: Text(
        context.app.t(channel.nameBn, channel.name),
        textAlign: TextAlign.center,
        maxLines: 2,
        overflow: TextOverflow.ellipsis,
        style: display(20),
      ),
    );
    if (url == null) return fallback;
    return CachedNetworkImage(
      imageUrl: url,
      fit: BoxFit.contain,
      placeholder: (_, _) => const SizedBox(),
      errorWidget: (_, _, _) => fallback,
    );
  }
}

class Tag extends StatelessWidget {
  const Tag(this.text, {super.key, this.color = C.brand, this.textColor = Colors.white});
  final String text;
  final Color color, textColor;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
    decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(5)),
    child: Text(
      text,
      style: TextStyle(fontSize: 12, height: 1.3, fontWeight: FontWeight.w700, color: textColor),
    ),
  );
}

/// The premium mark used on cards and next to titles.
class PremiumMark extends StatelessWidget {
  const PremiumMark({super.key});

  @override
  Widget build(BuildContext context) => Row(
    mainAxisSize: MainAxisSize.min,
    spacing: 4,
    children: [
      const Icon(Icons.workspace_premium, size: 16, color: C.gold),
      Text(
        context.app.t('প্রিমিয়াম', 'Premium'),
        style: const TextStyle(
          color: C.gold,
          fontSize: 14,
          height: 1.3,
          fontWeight: FontWeight.w600,
        ),
      ),
    ],
  );
}

/// Rating, kind, genre, year and length of a title in one line.
class MetaLine extends StatelessWidget {
  const MetaLine(this.content, {super.key});
  final Content content;

  @override
  Widget build(BuildContext context) {
    final app = context.app;
    final c = content;
    const style = TextStyle(color: C.soft, fontSize: 15, height: 1.3);
    return Wrap(
      spacing: 14,
      runSpacing: 6,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: [
        if (c.isPremium) const PremiumMark(),
        if (c.imdbRating != null)
          Text(
            '★ ${app.n(c.imdbRating!)}',
            style: style.copyWith(color: C.white, fontWeight: FontWeight.w600),
          ),
        Text(app.typeName(c.type), style: style),
        if (c.genre != null && c.genre!.slug != c.type) Text(app.genreName(c.genre!), style: style),
        if (c.releaseYear != null) Text(app.n(c.releaseYear!), style: style),
        if (c.durationMinutes != null) Text(app.minutes(c.durationMinutes!), style: style),
        if (c.rating != null)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            decoration: BoxDecoration(
              border: Border.all(color: C.muted),
              borderRadius: BorderRadius.circular(4),
            ),
            child: Text(c.rating!, style: style.copyWith(fontSize: 13)),
          ),
      ],
    );
  }
}

/// Loads data and covers the waiting and failed states. On TV the first thing
/// that can take focus gets it once the data is there, so the remote always works.
class Loader<T> extends StatefulWidget {
  const Loader({super.key, required this.load, required this.builder});
  final Future<T> Function() load;
  final Widget Function(BuildContext context, T data, Future<void> Function() reload) builder;

  @override
  State<Loader<T>> createState() => _LoaderState<T>();
}

class _LoaderState<T> extends State<Loader<T>> {
  late Future<T> _future = _load();

  /// An address nobody answers at would otherwise keep the spinner for minutes.
  Future<T> _load() => widget.load().timeout(const Duration(seconds: 25));

  @override
  void initState() {
    super.initState();
    _focusWhenDone(_future);
  }

  Future<void> _focusWhenDone(Future<T> future) async {
    try {
      await future;
    } catch (_) {
      return; // The retry button takes focus itself.
    }
    if (!mounted || !AppScope.read(context).isTv) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final scope = FocusScope.of(context);
      if (scope.hasPrimaryFocus) scope.nextFocus();
    });
  }

  Future<void> _reload() async {
    final next = _load();
    setState(() => _future = next);
    _focusWhenDone(next);
    try {
      await next;
    } catch (_) {
      // The builder below shows the error.
    }
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<T>(
    future: _future,
    builder: (context, snap) {
      if (snap.connectionState != ConnectionState.done && !snap.hasData) {
        return const Center(child: CircularProgressIndicator(color: C.brand));
      }
      if (snap.hasError) return LoadError(error: snap.error!, retry: _reload);
      return widget.builder(context, snap.data as T, _reload);
    },
  );
}

class LoadError extends StatelessWidget {
  const LoadError({super.key, required this.error, required this.retry});
  final Object error;
  final VoidCallback retry;

  @override
  Widget build(BuildContext context) {
    debugPrint('Load failed: $error');
    final app = context.app;
    return Message(
      icon: Icons.cloud_off_outlined,
      title: app.t('লোড করা যায়নি', 'Could not load this'),
      body: Config.isLocal
          ? app.t(
              'কম্পিউটার চালু আছে আর একই ওয়াইফাইয়ে আছে কি না দেখুন। কম্পিউটারের ঠিকানা বদলে গেলে অ্যাকাউন্টের “সার্ভারের ঠিকানা” থেকে নতুনটি লিখুন।',
              'Check that the computer is on and on the same wifi. If its address has changed, enter the new one under Account, “Server address”.',
            )
          : app.t(
              'ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।',
              'Check your internet connection and try again.',
            ),
      action: Btn(
        label: app.t('আবার চেষ্টা করুন', 'Try again'),
        icon: Icons.refresh,
        style: BtnStyle.primary,
        autofocus: true,
        onTap: retry,
      ),
    );
  }
}

class Message extends StatelessWidget {
  const Message({super.key, required this.icon, required this.title, this.body, this.action});
  final IconData icon;
  final String title;
  final String? body;
  final Widget? action;

  @override
  Widget build(BuildContext context) => Center(
    child: SingleChildScrollView(
      padding: const EdgeInsets.all(28),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 52, color: C.logo),
          const SizedBox(height: 14),
          Text(
            title,
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700),
          ),
          if (body != null) ...[
            const SizedBox(height: 6),
            ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Text(
                body!,
                textAlign: TextAlign.center,
                style: const TextStyle(color: C.muted, fontSize: 15),
              ),
            ),
          ],
          if (action != null) ...[const SizedBox(height: 20), action!],
        ],
      ),
    ),
  );
}

/// Shown when an admin has suspended the account.
String suspendedText(AppState app) => [
  app.t(
    'আপনার অ্যাকাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে। সাহায্যের জন্য সাপোর্টে যোগাযোগ করুন।',
    'Your account has been suspended. Please contact support for help.',
  ),
  app.settings.contact,
].where((s) => s.isNotEmpty).join('\n');

/// A message with one button, for touch and for a remote.
Future<void> showNotice(BuildContext context, String Function(AppState app) text) =>
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: C.raised,
        content: Text(text(context.app), style: const TextStyle(fontSize: 16, height: 1.5)),
        actions: [
          Btn(
            label: context.app.t('ঠিক আছে', 'OK'),
            style: BtnStyle.primary,
            autofocus: true,
            onTap: () => Navigator.of(context).pop(),
          ),
        ],
      ),
    );

void toast(BuildContext context, String text) => ScaffoldMessenger.of(context)
  ..hideCurrentSnackBar()
  ..showSnackBar(SnackBar(content: Text(text)));

/// Page margin: TVs can crop the edges of the picture, so theirs is larger.
double gutter(BuildContext context) => context.app.isTv ? 40 : (isWide(context) ? 28 : 16);

/// A tablet: side menu and landscape pages instead of the phone's.
bool isWide(BuildContext context) => MediaQuery.sizeOf(context).shortestSide >= 600;

/// A page with a title that works for both touch and a remote.
class PageFrame extends StatelessWidget {
  const PageFrame({super.key, required this.title, required this.child, this.actions});
  final String title;
  final Widget child;
  final List<Widget>? actions;

  @override
  Widget build(BuildContext context) {
    if (!context.app.isTv) {
      return Scaffold(
        appBar: AppBar(title: Text(title), actions: actions),
        body: SafeArea(top: false, child: child),
      );
    }
    return Scaffold(
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(40, 26, 40, 10),
            child: Text(title, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
          ),
          Expanded(child: child),
        ],
      ),
    );
  }
}

bool isSelectKey(LogicalKeyboardKey key) =>
    key == LogicalKeyboardKey.select ||
    key == LogicalKeyboardKey.enter ||
    key == LogicalKeyboardKey.numpadEnter ||
    key == LogicalKeyboardKey.space ||
    key == LogicalKeyboardKey.gameButtonA;

/// Arrow keys move focus on TV, on every platform the layout runs on.
const tvShortcuts = <ShortcutActivator, Intent>{
  SingleActivator(LogicalKeyboardKey.arrowUp): DirectionalFocusIntent(TraversalDirection.up),
  SingleActivator(LogicalKeyboardKey.arrowDown): DirectionalFocusIntent(TraversalDirection.down),
  SingleActivator(LogicalKeyboardKey.arrowLeft): DirectionalFocusIntent(TraversalDirection.left),
  SingleActivator(LogicalKeyboardKey.arrowRight): DirectionalFocusIntent(TraversalDirection.right),
  SingleActivator(LogicalKeyboardKey.select): ActivateIntent(),
  SingleActivator(LogicalKeyboardKey.enter): ActivateIntent(),
  SingleActivator(LogicalKeyboardKey.gameButtonA): ActivateIntent(),
};

/// Lets up and down on a remote leave a single-line text field, which would
/// otherwise use them to move its cursor.
class RemoteField extends StatelessWidget {
  const RemoteField({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => Focus(
    canRequestFocus: false,
    skipTraversal: true,
    onKeyEvent: (_, event) {
      if (event is KeyUpEvent || !AppScope.read(context).isTv) return KeyEventResult.ignored;
      final direction = switch (event.logicalKey) {
        LogicalKeyboardKey.arrowUp => TraversalDirection.up,
        LogicalKeyboardKey.arrowDown => TraversalDirection.down,
        _ => null,
      };
      if (direction == null) return KeyEventResult.ignored;
      FocusManager.instance.primaryFocus?.focusInDirection(direction);
      return KeyEventResult.handled;
    },
    child: child,
  );
}
