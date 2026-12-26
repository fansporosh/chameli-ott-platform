import 'dart:async';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'data/models.dart';
import 'data/repository.dart';

const _bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

class AppState extends ChangeNotifier {
  AppState({
    required this.repo,
    required this.isTv,
    bool bangla = true,
    this._prefs,
    this.onServerChanged,
  }) : _bangla = _prefs?.getBool('bangla') ?? bangla {
    _userSub = repo.userChanges.listen((_) => _loadAccount(), onError: (_) {});
    _loadAccount();
    refreshSettings();
  }

  final Repository repo;

  /// Saves another server address and restarts the app on it.
  final Future<void> Function(String address)? onServerChanged;

  /// True on Android TV, where the app is driven by a remote.
  final bool isTv;

  final SharedPreferences? _prefs;
  late final StreamSubscription<void> _userSub;

  bool _bangla;
  bool get bangla => _bangla;
  set bangla(bool value) {
    _bangla = value;
    _prefs?.setBool('bangla', value);
    notifyListeners();
  }

  String t(String bn, String en) => _bangla ? bn : en;

  /// Writes a number with Bangla digits when the app is in Bangla.
  String n(Object value) => _bangla
      ? '$value'.replaceAllMapped(RegExp(r'\d'), (m) => _bnDigits[int.parse(m[0]!)])
      : '$value';

  /// Stored titles are in Bangla, with an optional English version.
  String title(Content c) => _bangla ? c.title : c.titleEn ?? c.title;
  String? description(Content c) => _bangla ? c.description : c.descriptionEn ?? c.description;
  String episodeTitle(Episode e) => _bangla ? e.title : e.titleEn ?? e.title;
  String? episodeDescription(Episode e) =>
      _bangla ? e.description : e.descriptionEn ?? e.description;

  String personName(Person p) => _bangla ? p.name : p.nameEn ?? p.name;
  String? personBio(Person p) => _bangla ? p.bio : p.bioEn ?? p.bio;

  String price(double v) => '৳${n(v.toStringAsFixed(v == v.roundToDouble() ? 0 : 2))}';

  String minutes(int total) {
    final (h, m) = (total ~/ 60, total % 60);
    return [
      if (h > 0) t('${n(h)} ঘ.', '${h}h'),
      if (m > 0 || h == 0) t('${n(m)} মি.', '${m}m'),
    ].join(' ');
  }

  AppUser? user;
  Profile? profile;
  List<Content> watchlist = const [];
  List<HistoryItem> history = const [];

  /// Null until loaded, and on servers without wallets.
  double? balance;

  /// True after an admin suspended the account while it was signed in here.
  bool suspended = false;
  SiteSettings settings = const SiteSettings();
  bool _isAdmin = false;

  /// Admins keep access during maintenance, as on the website.
  bool get closed => settings.maintenance && !_isAdmin;

  bool get isSubscribed => profile?.isSubscribed() ?? false;
  bool inWatchlist(String id) => watchlist.any((c) => c.id == id);

  /// Started but unfinished titles, newest first, one entry per title.
  List<HistoryItem> get continueWatching {
    final seen = <String>{};
    return [
      for (final h in history)
        if (seen.add(h.content.id) && !h.completed && h.progress.inSeconds >= 10) h,
    ];
  }

  HistoryItem? historyOf(String contentId, [String? episodeId]) => history
      .where((h) => h.content.id == contentId && (episodeId == null || h.episodeId == episodeId))
      .firstOrNull;

  Future<void> _loadAccount() async {
    final next = repo.user;
    if (next?.id != user?.id) {
      profile = null;
      watchlist = const [];
      history = const [];
      balance = null;
      _isAdmin = false;
    }
    if (next != null) suspended = false;
    user = next;
    notifyListeners();
    if (next == null) return;
    await (refreshAccount(), reportDevice(), _loadAdmin()).wait;
  }

  Future<void> _loadAdmin() async {
    if (!settings.maintenance || user == null) return;
    try {
      _isAdmin = await repo.isAdmin();
      notifyListeners();
    } catch (e) {
      debugPrint('Admin check failed: $e');
    }
  }

  Future<void> refreshSettings() async {
    try {
      settings = await repo.settings();
      notifyListeners();
      await _loadAdmin();
    } catch (e) {
      // Servers without migration 016 have no settings; the defaults stay.
      debugPrint('Settings failed to load: $e');
    }
  }

  /// The random id of this installation. Clearing the app's data makes it count
  /// as a new device.
  late final String _deviceId = () {
    final stored = _prefs?.getString('device_id');
    if (stored != null) return stored;
    final id = newUuid();
    _prefs?.setString('device_id', id);
    return id;
  }();

  String get _deviceLabel =>
      'Chameli app · ${isTv
          ? 'Android TV'
          : kIsWeb
          ? 'Web'
          : defaultTargetPlatform == TargetPlatform.iOS
          ? 'iOS'
          : 'Android'}';

  /// Reports this device, and signs out if the account has been suspended. A
  /// failed report never stops a viewer.
  Future<DeviceAnswer> reportDevice({bool? watching}) async {
    if (user == null) return DeviceAnswer.ok;
    try {
      final answer = await repo.reportDevice(_deviceId, _deviceLabel, watching: watching);
      if (answer == DeviceAnswer.suspended) {
        suspended = true;
        notifyListeners();
        await repo.signOut();
      }
      return answer;
    } catch (e) {
      debugPrint('Device was not reported: $e');
      return DeviceAnswer.ok;
    }
  }

  Future<void> refreshAccount() async {
    final id = user?.id;
    if (id == null) return;
    // Each part stands alone: a failed profile must not empty the watchlist.
    Future<T?> attempt<T>(Future<T?> f) => f.then<T?>(
      (v) => v,
      onError: (Object e) {
        debugPrint('Account data failed to load: $e');
        return null;
      },
    );
    final (p, w, h, b) = await (
      attempt(repo.profile()),
      attempt(repo.watchlist()),
      attempt(repo.history()),
      attempt(repo.walletBalance()),
    ).wait;
    if (user?.id != id) return;
    profile = p ?? profile;
    watchlist = w ?? watchlist;
    history = h ?? history;
    balance = b ?? balance;
    notifyListeners();
  }

  Future<void> toggleWatchlist(Content content) async {
    final before = watchlist;
    final add = !inWatchlist(content.id);
    watchlist = add ? [content, ...before] : before.where((c) => c.id != content.id).toList();
    notifyListeners();
    try {
      await repo.setWatchlisted(content.id, add);
    } catch (_) {
      watchlist = before;
      notifyListeners();
      rethrow;
    }
  }

  Future<void> saveProgress(
    Content content,
    Episode? episode,
    Duration at, {
    bool completed = false,
  }) async {
    if (user == null) return;
    history = [
      HistoryItem(content: content, episodeId: episode?.id, progress: at, completed: completed),
      ...history.where((h) => h.content.id != content.id || h.episodeId != episode?.id),
    ];
    notifyListeners();
    try {
      await repo.saveProgress(content.id, episode?.id, at, completed: completed);
    } catch (e) {
      debugPrint('Progress was not saved: $e');
    }
  }

  @override
  void dispose() {
    _userSub.cancel();
    super.dispose();
  }
}

/// A random (version 4) UUID.
String newUuid() {
  final random = Random.secure();
  final b = [for (var i = 0; i < 16; i++) random.nextInt(256)];
  b[6] = b[6] & 0x0f | 0x40;
  b[8] = b[8] & 0x3f | 0x80;
  final hex = [for (final x in b) x.toRadixString(16).padLeft(2, '0')].join();
  return [
    hex.substring(0, 8),
    hex.substring(8, 12),
    hex.substring(12, 16),
    hex.substring(16, 20),
    hex.substring(20),
  ].join('-');
}

class AppScope extends InheritedNotifier<AppState> {
  const AppScope({super.key, required AppState state, required super.child})
    : super(notifier: state);

  static AppState of(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<AppScope>()!.notifier!;

  static AppState read(BuildContext context) =>
      context.getInheritedWidgetOfExactType<AppScope>()!.notifier!;
}

extension AppContext on BuildContext {
  AppState get app => AppScope.of(this);
}
