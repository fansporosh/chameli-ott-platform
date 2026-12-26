import 'package:material_ui/material_ui.dart';

/// Colours shared with the website: red buttons, the orange and jasmine
/// white of the logo, on dark leaf green.
abstract final class C {
  static const bg = Color(0xFF08110E);
  static const surface = Color(0xFF111D19);
  static const raised = Color(0xFF1B2A25);
  static const line = Color(0xFF2D3F38);
  static const muted = Color(0xFF9DB0A7);
  static const soft = Color(0xFFDBE3DD);
  static const white = Color(0xFFFBFAF5);
  static const brand = Color(0xFFE3241D);

  /// The brand red for small text and icons, which need more contrast.
  static const brandLight = Color(0xFFFF6F5C);

  /// The orange of the logo, also used for icons. Icons on red or white
  /// buttons and player controls keep the colour of their text.
  static const logo = Color(0xFFFF7421);
  static const gold = Color(0xFFFCD34D);
  static const live = brand;
}

const _font = 'AnekBangla';

/// Narrow, heavy lettering for the names of titles.
TextStyle display(double size) => TextStyle(
  fontSize: size,
  height: 1.12,
  color: C.white,
  fontWeight: FontWeight.w800,
  fontVariations: const [FontVariation('wdth', 75), FontVariation('wght', 800)],
);

ThemeData chameliTheme() {
  final scheme = ColorScheme.fromSeed(seedColor: C.brand, brightness: Brightness.dark).copyWith(
    primary: C.brand,
    onPrimary: Colors.white,
    surface: C.bg,
    onSurface: C.white,
    onSurfaceVariant: C.muted,
  );
  final radius = BorderRadius.circular(10);
  TextStyle navLabel(Set<WidgetState> s) => TextStyle(
    fontFamily: _font,
    fontSize: 12.5,
    fontWeight: FontWeight.w600,
    color: s.contains(WidgetState.selected) ? C.white : C.muted,
  );
  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: C.bg,
    fontFamily: _font,
    appBarTheme: const AppBarTheme(
      iconTheme: IconThemeData(color: C.logo),
      backgroundColor: C.bg,
      surfaceTintColor: Colors.transparent,
      titleTextStyle: TextStyle(
        fontFamily: _font,
        fontSize: 23,
        fontWeight: FontWeight.w700,
        color: C.white,
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: C.bg,
      surfaceTintColor: Colors.transparent,
      indicatorColor: Colors.transparent,
      height: 64,
      iconTheme: const WidgetStatePropertyAll(IconThemeData(color: C.logo, size: 24)),
      labelTextStyle: WidgetStateProperty.resolveWith(navLabel),
    ),
    navigationRailTheme: NavigationRailThemeData(
      backgroundColor: C.bg,
      indicatorColor: Colors.transparent,
      unselectedIconTheme: const IconThemeData(color: C.logo, size: 26),
      unselectedLabelTextStyle: navLabel(const {}),
      selectedLabelTextStyle: navLabel(const {WidgetState.selected}),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: C.soft,
        textStyle: const TextStyle(fontFamily: _font, fontSize: 15, fontWeight: FontWeight.w600),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: C.raised,
      prefixIconColor: C.logo,
      hintStyle: const TextStyle(color: C.muted),
      border: UnderlineInputBorder(borderRadius: radius, borderSide: BorderSide.none),
      focusedBorder: UnderlineInputBorder(
        borderRadius: radius,
        borderSide: const BorderSide(color: C.white, width: 2),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: C.raised,
      contentTextStyle: TextStyle(fontFamily: _font, color: C.white, fontSize: 15),
    ),
  );
}

/// The five-petal jasmine from the logo. Marks the current page in the menus.
class Jasmine extends StatelessWidget {
  const Jasmine({super.key, this.size = 24});
  final double size;

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: size,
    child: const CustomPaint(painter: _JasminePainter()),
  );
}

class _JasminePainter extends CustomPainter {
  const _JasminePainter();

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 24);
    canvas.translate(12, 12);
    final petal = Paint()..color = C.white;
    for (var i = 0; i < 5; i++) {
      canvas.drawOval(Rect.fromCenter(center: const Offset(0, -6), width: 7.4, height: 10), petal);
      canvas.rotate(2 * 3.141592653589793 / 5);
    }
    canvas.drawCircle(Offset.zero, 2.4, Paint()..color = C.logo);
  }

  @override
  bool shouldRepaint(_JasminePainter old) => false;
}
