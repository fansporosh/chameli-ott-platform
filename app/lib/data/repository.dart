import 'package:supabase_flutter/supabase_flutter.dart';

import 'models.dart';
import 'sections.dart';

class AppUser {
  const AppUser(this.id, this.email);
  final String id;
  final String email;
}

enum ListSort { newest, rating, title }

/// Everything the app reads and writes. The interface exists so tests can run
/// without a server.
abstract class Repository {
  Stream<AppUser?> get userChanges;
  AppUser? get user;
  Future<void> signIn(String email, String password);

  /// Returns false when the address must be confirmed by email first.
  Future<bool> signUp(String email, String password, String name, String phone);
  Future<void> signOut();
  Future<Profile?> profile();
  Future<void> updateProfile(String name, String phone);

  /// Null when the server has no wallets.
  Future<double?> walletBalance();
  Future<bool> isAdmin();

  /// Checks [password] first, then removes the account and everything in it.
  Future<void> deleteAccount(String password);

  /// Tells the server this device is in use. [watching] is true while a video
  /// plays, false when it stops and null when the app is only open.
  Future<DeviceAnswer> reportDevice(String id, String label, {bool? watching});
  Future<SiteSettings> settings();

  Future<List<Content>> featured();
  Future<List<Content>> trending();
  Future<List<Content>> recent();
  Future<List<Content>> comingSoon();
  Future<List<Content>> section(Section section, {String? genreId, int limit = 50});
  Future<List<Content>> category(Category category, {ListSort sort = ListSort.newest});
  Future<List<Content>> search(String query);
  Future<List<Person>> searchPeople(String query);
  Future<List<Genre>> genres();
  Future<List<Category>> categories();
  Future<LiveTv> liveTv();
  Future<ContentDetails> details(Content content);
  Future<List<Work>> works(String personId);
  Future<List<Plan>> plans();
  Future<LegalPage?> legalPage(String type);

  Future<List<Content>> watchlist();
  Future<void> setWatchlisted(String contentId, bool value);
  Future<List<HistoryItem>> history();
  Future<void> saveProgress(String contentId, String? episodeId, Duration at, {bool completed});

  Future<PlaySource> source(Content content, Episode? episode);
  Future<void> countView(String contentId);
}

class SupabaseRepository implements Repository {
  SupabaseRepository(this._db);
  final SupabaseClient _db;

  static const _fields = '*, genres(*)';

  static AppUser? _toUser(User? u) => u == null ? null : AppUser(u.id, u.email ?? '');
  static List<Content> _contents(List<Json> data) => [for (final r in data) Content.fromJson(r)];

  String get _uid => _db.auth.currentUser!.id;

  // Account ------------------------------------------------------------------

  @override
  Stream<AppUser?> get userChanges =>
      _db.auth.onAuthStateChange.map((e) => _toUser(e.session?.user));

  @override
  AppUser? get user => _toUser(_db.auth.currentUser);

  @override
  Future<void> signIn(String email, String password) =>
      _db.auth.signInWithPassword(email: email, password: password);

  @override
  Future<bool> signUp(String email, String password, String name, String phone) async {
    final result = await _db.auth.signUp(
      email: email,
      password: password,
      data: {'full_name': name, 'phone': phone},
    );
    if (result.session == null) return false;
    await profile();
    return true;
  }

  @override
  Future<void> signOut() => _db.auth.signOut();

  @override
  Future<Profile?> profile() async {
    final user = _db.auth.currentUser;
    if (user == null) return null;
    final row = await _db.from('profiles').select().eq('user_id', user.id).maybeSingle();
    if (row != null) return Profile.fromJson(row);

    // Someone who confirms their email has no profile yet, because the row can
    // only be written once they are signed in.
    final name = user.userMetadata?['full_name'] as String?;
    final phone = user.userMetadata?['phone'] as String?;
    await _db
        .from('profiles')
        .upsert(
          {
            'user_id': user.id,
            'full_name': name,
            'phone': (phone ?? '').isEmpty ? null : phone,
            'subscription_status': 'inactive',
          },
          onConflict: 'user_id',
          ignoreDuplicates: true,
        );
    return Profile(fullName: name, phone: phone, status: 'inactive');
  }

  @override
  Future<void> updateProfile(String name, String phone) => _db
      .from('profiles')
      .update({'full_name': name, 'phone': phone.isEmpty ? null : phone})
      .eq('user_id', _uid);

  @override
  Future<double?> walletBalance() async {
    try {
      final row = await _db.from('wallets').select('balance').eq('user_id', _uid).maybeSingle();
      // No row means the wallet never held money.
      return double.parse('${row?['balance'] ?? 0}');
    } on PostgrestException catch (e) {
      if (_missing(e)) return null;
      rethrow;
    }
  }

  @override
  Future<bool> isAdmin() async {
    if (_db.auth.currentUser == null) return false;
    return await _db.rpc<Object?>('is_admin') == true;
  }

  @override
  Future<void> deleteAccount(String password) async {
    await signIn(user!.email, password);
    await _db.rpc<void>('delete_own_account');
    // The server no longer knows this session, so only forget it here.
    await _db.auth.signOut(scope: SignOutScope.local);
  }

  @override
  Future<DeviceAnswer> reportDevice(String id, String label, {bool? watching}) async {
    final answer = await _db.rpc<Object?>(
      'touch_device',
      params: {'p_device_id': id, 'p_label': label, 'p_watching': watching},
    );
    return switch (answer) {
      // Before migration 016 the answer was false for a suspended account.
      'suspended' || false => DeviceAnswer.suspended,
      'device_limit' => DeviceAnswer.deviceLimit,
      _ => DeviceAnswer.ok,
    };
  }

  @override
  Future<SiteSettings> settings() async {
    final row = await _db.from('site_settings').select().maybeSingle();
    return row == null ? const SiteSettings() : SiteSettings.fromJson(row);
  }

  // Catalogue ----------------------------------------------------------------

  @override
  Future<List<Content>> featured() async => _contents(
    await _db
        .from('content')
        .select(_fields)
        .eq('is_featured', true)
        .order('created_at', ascending: false)
        .limit(6),
  );

  @override
  Future<List<Content>> trending() async => _contents(
    await _db
        .from('content')
        .select(_fields)
        .eq('is_trending', true)
        .order('view_count', ascending: false)
        .limit(10),
  );

  @override
  Future<List<Content>> recent() async => _contents(
    await _db.from('content').select(_fields).order('created_at', ascending: false).limit(12),
  );

  @override
  Future<List<Content>> comingSoon() async => _contents(
    await _db
        .from('content')
        .select(_fields)
        .eq('is_featured', true)
        .order('release_year', ascending: false)
        .limit(12),
  );

  @override
  Future<List<Content>> section(Section section, {String? genreId, int limit = 50}) async {
    var q = _db.from('content').select(_fields).inFilter('content_type', section.types);
    if (genreId != null) q = q.eq('genre_id', genreId);
    return section.arrange(_contents(await q.order('created_at', ascending: false).limit(limit)));
  }

  @override
  Future<List<Content>> category(Category category, {ListSort sort = ListSort.newest}) async {
    final q = _db
        .from('content')
        .select('$_fields, content_category_mapping(category_id)')
        .eq('content_category_mapping.category_id', category.id)
        .or(CategoryRule.filter(category.slug, await genres()));
    final (column, ascending) = switch (sort) {
      ListSort.newest => ('release_year', false),
      ListSort.rating => ('imdb_rating', false),
      ListSort.title => ('title', true),
    };
    return _contents(await q.order(column, ascending: ascending).limit(50));
  }

  @override
  Future<List<Content>> search(String query) async {
    final p = searchPattern(query);
    const columns = ['title', 'description'];
    Future<List<Json>> find(List<String> columns) => _db
        .from('content')
        .select(_fields)
        .or([for (final c in columns) '$c.ilike.$p'].join(','))
        .limit(30);
    try {
      return _contents(await find([...columns, 'title_en', 'description_en']));
    } on PostgrestException catch (e) {
      // Undefined column: the server does not have the English texts yet.
      if (e.code != '42703') rethrow;
      return _contents(await find(columns));
    }
  }

  @override
  Future<List<Person>> searchPeople(String query) async {
    final p = searchPattern(query);
    try {
      final data = await _db
          .from('cast_members')
          .select('*, content_cast!inner(content_id)')
          .or('name.ilike.$p,name_en.ilike.$p')
          .order('name', ascending: true)
          .limit(12);
      return [for (final r in data) Person.fromJson(r)];
    } on PostgrestException catch (e) {
      // Undefined column: the server has no artist pages yet.
      if (e.code == '42703') return const [];
      rethrow;
    }
  }

  List<Genre>? _genres;

  @override
  Future<List<Genre>> genres() async => _genres ??= [
    for (final r in await _db.from('genres').select().order('name', ascending: true))
      Genre.fromJson(r),
  ];

  @override
  Future<List<Category>> categories() async => [
    for (final r
        in await _db.from('content_categories').select().order('sort_order', ascending: true))
      Category.fromJson(r),
  ];

  @override
  Future<LiveTv> liveTv() async {
    final (cats, channels) = await (
      _db.from('tv_channel_categories').select().order('sort_order', ascending: true),
      _db.from('tv_channels').select().order('sort_order', ascending: true),
    ).wait;
    return LiveTv(
      [for (final r in cats) Category.fromJson(r)],
      [for (final r in channels) Channel.fromJson(r)],
    );
  }

  @override
  Future<ContentDetails> details(Content content) async {
    final id = content.id;
    final genreId = content.genre?.id;
    final (cast, directors, seasons, similar) = await (
      _db.from('content_cast').select('*, cast_members(*)').eq('content_id', id),
      _db.from('content_directors').select('directors(*)').eq('content_id', id),
      _db
          .from('seasons')
          .select('*, episodes(*)')
          .eq('content_id', id)
          .order('season_number', ascending: true),
      genreId == null
          ? Future.value(<Json>[])
          : _db.from('content').select(_fields).eq('genre_id', genreId).neq('id', id).limit(12),
    ).wait;
    return ContentDetails(
      content: content,
      people: creditedPeople(cast, directors),
      seasons: [for (final r in seasons) Season.fromJson(r)]
          .where((s) => s.episodes.isNotEmpty)
          .toList(),
      similar: _contents(similar),
    );
  }

  @override
  Future<List<Work>> works(String personId) async => worksOf(
    await _db.from('content_cast').select('*, content($_fields)').eq('cast_id', personId),
  );

  @override
  Future<List<Plan>> plans() async => [
    for (final r
        in await _db.from('subscription_plans').select().order('price_monthly', ascending: true))
      Plan.fromJson(r),
  ];

  @override
  Future<LegalPage?> legalPage(String type) async {
    final r = await _db.from('legal_pages').select().eq('page_type', type).maybeSingle();
    return r == null ? null : LegalPage(r['title'], r['content']);
  }

  // My list and history ------------------------------------------------------

  @override
  Future<List<Content>> watchlist() async {
    final data = await _db
        .from('watchlist')
        .select('content($_fields)')
        .eq('user_id', _uid)
        .order('created_at', ascending: false);
    return [
      for (final r in data)
        if (r['content'] case final Json c) Content.fromJson(c),
    ];
  }

  @override
  Future<void> setWatchlisted(String contentId, bool value) async {
    if (value) {
      await _db
          .from('watchlist')
          .upsert(
            {'user_id': _uid, 'content_id': contentId},
            onConflict: 'user_id,content_id',
            ignoreDuplicates: true,
          );
    } else {
      await _db.from('watchlist').delete().eq('user_id', _uid).eq('content_id', contentId);
    }
  }

  @override
  Future<List<HistoryItem>> history() async {
    final data = await _db
        .from('watch_history')
        .select('episode_id, progress_seconds, completed, content($_fields)')
        .eq('user_id', _uid)
        .order('last_watched', ascending: false)
        .limit(40);
    return [
      for (final r in data)
        if (r['content'] case final Json c)
          HistoryItem(
            content: Content.fromJson(c),
            episodeId: r['episode_id'],
            progress: Duration(seconds: r['progress_seconds'] ?? 0),
            completed: r['completed'] == true,
          ),
    ];
  }

  /// One row per title or episode, like the website. The table has no DELETE
  /// policy, so an existing row is updated.
  @override
  Future<void> saveProgress(
    String contentId,
    String? episodeId,
    Duration at, {
    bool completed = false,
  }) async {
    if (_db.auth.currentUser == null) return;
    final values = {
      'progress_seconds': at.inSeconds,
      'completed': completed,
      'last_watched': DateTime.now().toUtc().toIso8601String(),
    };
    final update = _db
        .from('watch_history')
        .update(values)
        .eq('user_id', _uid)
        .eq('content_id', contentId);
    final updated =
        await (episodeId == null
                ? update.isFilter('episode_id', null)
                : update.eq('episode_id', episodeId))
            .select('id');
    if (updated.isNotEmpty) return;
    await _db.from('watch_history').insert({
      'user_id': _uid,
      'content_id': contentId,
      'episode_id': episodeId,
      ...values,
    });
  }

  // Playback -----------------------------------------------------------------

  /// Premium addresses live in premium_sources, which the database shows only to
  /// active subscribers. Until that table exists on the server the address is
  /// still on the title itself, and the profile decides.
  @override
  Future<PlaySource> source(Content content, Episode? episode) async {
    final open = episode?.videoUrl ?? content.videoUrl;
    if (!content.isPremium) return open == null ? const PlayMissing() : PlayReady(open);
    if (user == null) return const PlayLocked();

    try {
      final own = 'content_id.eq.${content.id}';
      final data = await _db
          .from('premium_sources')
          .select('episode_id, video_url')
          .or(episode == null ? own : 'episode_id.eq.${episode.id},$own');
      final row = data.where((r) => r['episode_id'] != null).firstOrNull ?? data.firstOrNull;
      if (row != null) return PlayReady(row['video_url']);
    } on PostgrestException catch (e) {
      if (!_missing(e)) rethrow;
    }

    final subscribed = (await profile())?.isSubscribed() ?? false;
    if (!subscribed) return const PlayLocked();
    return open == null ? const PlayMissing() : PlayReady(open);
  }

  @override
  Future<void> countView(String contentId) =>
      _db.rpc<void>('increment_view_count', params: {'content_id': contentId});
}

/// Whether the table is not on this server yet.
bool _missing(PostgrestException e) => const {'PGRST205', '42P01'}.contains(e.code);

/// Quotes user text for a PostgREST `or` filter, so commas, brackets and
/// wildcards are searched for literally.
String searchPattern(String query) {
  final like = query.trim().replaceAllMapped(RegExp(r'[\\%_]'), (m) => '\\${m[0]}');
  final quoted = like.replaceAllMapped(RegExp(r'[\\"]'), (m) => '\\${m[0]}');
  return '"%$quoted%"';
}
