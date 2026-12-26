import 'dart:async';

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
    }
    user = next;
    notifyListeners();
    if (next != null) await refreshAccount();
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
    final (p, w, h) = await (
      attempt(repo.profile()),
      attempt(repo.watchlist()),
      attempt(repo.history()),
    ).wait;
    if (user?.id != id) return;
    profile = p ?? profile;
    watchlist = w ?? watchlist;
    history = h ?? history;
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
