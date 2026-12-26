/// Build-time settings, passed with `--dart-define-from-file=env.json`.
abstract final class Config {
  static const supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

  /// Address of the website. Channel logos are stored as paths on it ("/ntv.jpg").
  static const siteUrl = String.fromEnvironment('SITE_URL');

  /// Forces the TV layout on any device, for development.
  static const forceTv = bool.fromEnvironment('FORCE_TV');

  static bool get isComplete => supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;

  /// Turns a stored image address into one the app can load, or null.
  static String? resolveUrl(String? url, {String site = siteUrl}) {
    final value = url?.trim() ?? '';
    if (value.isEmpty) return null;
    if (!value.startsWith('/')) return value;
    if (site.isEmpty) return null;
    return '${site.replaceFirst(RegExp(r'/+$'), '')}$value';
  }
}
