import 'package:material_ui/material_ui.dart';

/// Colours shared with the website's Tailwind theme.
abstract final class C {
  static const bg = Color(0xFF0C0C10);
  static const surface = Color(0xFF17171D);
  static const raised = Color(0xFF22222A);
  static const line = Color(0xFF2E2E38);
  static const muted = Color(0xFF9C9CAA);
  static const soft = Color(0xFFD2D2DA);
  static const brand = Color(0xFFF95B1A);
  static const gold = Color(0xFFFBBF24);
  static const live = Color(0xFFEF4444);
}

ThemeData chameliTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: C.brand,
    brightness: Brightness.dark,
  ).copyWith(primary: C.brand, onPrimary: Colors.white, surface: C.bg, onSurface: Colors.white);
  final radius = BorderRadius.circular(12);
  return ThemeData(
    colorScheme: scheme,
    scaffoldBackgroundColor: C.bg,
    fontFamily: 'HindSiliguri',
    appBarTheme: const AppBarTheme(
      backgroundColor: C.bg,
      surfaceTintColor: Colors.transparent,
      titleTextStyle: TextStyle(
        fontFamily: 'HindSiliguri',
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: Colors.white,
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: C.surface,
      indicatorColor: C.brand.withValues(alpha: .22),
      height: 66,
      iconTheme: WidgetStateProperty.resolveWith(
        (s) => IconThemeData(color: s.contains(WidgetState.selected) ? C.brand : C.muted),
      ),
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          fontFamily: 'HindSiliguri',
          fontSize: 12,
          fontWeight: FontWeight.w600,
          color: s.contains(WidgetState.selected) ? Colors.white : C.muted,
        ),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: C.raised,
      hintStyle: const TextStyle(color: C.muted),
      border: UnderlineInputBorder(borderRadius: radius, borderSide: BorderSide.none),
      focusedBorder: UnderlineInputBorder(
        borderRadius: radius,
        borderSide: const BorderSide(color: C.brand, width: 2),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: C.raised,
      contentTextStyle: TextStyle(fontFamily: 'HindSiliguri', color: Colors.white),
    ),
  );
}
