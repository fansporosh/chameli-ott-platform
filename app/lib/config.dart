/// Build-time settings, passed with `--dart-define-from-file=env.json`.
abstract final class Config {
  static const _supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const _siteUrl = String.fromEnvironment('SITE_URL');
  static const supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

  /// An address typed in the app, in builds for a server on the local network.
  static String? server;

  static String get supabaseUrl => server ?? _supabaseUrl;

  /// Address of the website. Channel logos are stored as paths on it ("/ntv.jpg").
  static String get siteUrl => server ?? _siteUrl;

  /// Whether this build is for a computer on the same wifi, whose address can change.
  static final isLocal = _supabaseUrl.startsWith('http://');

  /// Forces the TV layout on any device, for development.
  static const forceTv = bool.fromEnvironment('FORCE_TV');

  static bool get isComplete => supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;

  /// Turns a stored image address into one the app can load, or null.
  static String? resolveUrl(String? url, {String? site}) {
    final base = site ?? siteUrl;
    final value = url?.trim() ?? '';
    if (value.isEmpty) return null;
    if (!value.startsWith('/')) return reachable(value, site: base);
    if (base.isEmpty) return null;
    return '${base.replaceFirst(RegExp(r'/+$'), '')}$value';
  }

  /// Media added while the site ran on someone's computer is stored under
  /// "localhost", which on a phone means the phone. Points it at that computer.
  static String reachable(String url, {String? site, String? api}) {
    final uri = Uri.tryParse(url);
    if (uri == null || !const {'localhost', '127.0.0.1'}.contains(uri.host)) return url;
    final stored = uri.path.startsWith('/storage/v1/');
    final base = Uri.tryParse(stored ? api ?? supabaseUrl : site ?? siteUrl);
    if (base == null || base.host.isEmpty) return url;
    return uri.replace(scheme: base.scheme, host: base.host, port: base.port).toString();
  }

  /// Turns "192.168.0.5:5180" into a full address. Null when it is not one.
  static String? parseServer(String text) {
    var value = text.trim().replaceFirst(RegExp(r'/+$'), '');
    if (!value.contains('://')) value = 'http://$value';
    final uri = Uri.tryParse(value);
    final valid = uri != null && uri.host.isNotEmpty && uri.path.isEmpty && !value.contains(' ');
    return valid && const {'http', 'https'}.contains(uri.scheme) ? value : null;
  }
}
