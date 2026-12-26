import 'package:chameli/app_state.dart';
import 'package:chameli/config.dart';
import 'package:chameli/data/models.dart';
import 'package:chameli/data/repository.dart';
import 'package:chameli/data/sections.dart';
import 'package:chameli/player/video_stage.dart';
import 'package:flutter_test/flutter_test.dart';

import 'fake_repository.dart';

void main() {
  test('stored paths resolve against the website', () {
    expect(Config.resolveUrl('/a.png', site: 'https://x.com/'), 'https://x.com/a.png');
    expect(Config.resolveUrl('https://y.com/a.png', site: ''), 'https://y.com/a.png');
    expect(Config.resolveUrl('/a.png', site: ''), isNull);
    expect(Config.resolveUrl('  '), isNull);
    const lan = 'http://192.168.0.5:5173';
    expect(Config.resolveUrl('http://localhost:5173/a.webp', site: lan), '$lan/a.webp');
    expect(
      Config.reachable(
        'http://127.0.0.1:54321/storage/v1/v.mp4?t=1',
        site: lan,
        api: 'http://192.168.0.5:54321',
      ),
      'http://192.168.0.5:54321/storage/v1/v.mp4?t=1',
    );
    expect(Config.reachable('https://y.com/v.mp4', site: lan), 'https://y.com/v.mp4');
    expect(Config.parseServer(' 192.168.0.5:5180/ '), 'http://192.168.0.5:5180');
    expect(Config.parseServer('https://x.com'), 'https://x.com');
    expect(Config.parseServer(''), isNull);
    expect(Config.parseServer('my computer'), isNull);
  });

  test('English texts fall back to the Bangla ones', () {
    final app = AppState(repo: FakeRepository(), isTv: false, bangla: false);
    addTearDown(app.dispose);
    Content row(Map<String, dynamic> more) => Content.fromJson({
      'id': '1',
      'title': 'শেষ খেয়া',
      'slug': 's',
      'content_type': 'movie',
      'description': 'নদী',
      ...more,
    });
    final translated = row({'title_en': 'The Last Ferry', 'description_en': ' '});
    expect(app.title(translated), 'The Last Ferry');
    expect(app.description(translated), 'নদী', reason: 'blank counts as missing');
    expect(app.title(row({})), 'শেষ খেয়া', reason: 'older servers have no English columns');
    app.bangla = true;
    expect(app.title(translated), 'শেষ খেয়া');
    expect(app.minutes(124), '২ ঘ. ৪ মি.');
  });

  test('credits are grouped by person, with old directors only when missing', () {
    final nila = {'id': 'n', 'name': 'Nila'};
    final people = creditedPeople(
      [
        {'cast_members': nila, 'job': 'director', 'sort_order': 3},
        {
          'cast_members': {'id': 'r', 'name': 'Raju'},
          'character_name': 'Majhi',
          'sort_order': 1,
        },
        {'cast_members': nila, 'job': 'writer', 'sort_order': 4},
      ],
      [
        {
          'directors': {'name': 'Nila'},
        },
        {
          'directors': {'name': 'Old director'},
        },
      ],
    );
    expect(people.map((p) => p.person.name), ['Raju', 'Nila', 'Old director']);
    expect(people[0].credits.single.job, 'actor', reason: 'older servers have no job');
    expect(people[1].credits.map((c) => c.job), ['director', 'writer']);
    expect(people[2].person.id, isNull);
  });

  test('device ids are UUIDs', () {
    final pattern = RegExp(
      r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
    );
    expect(newUuid(), matches(pattern));
    expect(newUuid(), isNot(newUuid()));
  });

  test('search text is quoted for the filter', () {
    expect(searchPattern(' a,b(c) '), '"%a,b(c)%"');
    expect(searchPattern('50%'), r'"%50\\%%"');
    expect(searchPattern('say "hi"'), r'"%say \"hi\"%"');
  });

  test('category filter mirrors the website', () {
    const genres = [Genre(id: 'g1', name: 'Drama', slug: 'drama')];
    expect(
      CategoryRule.filter('drama', genres),
      'content_category_mapping.not.is.null,content_type.in.(natok),genre_id.eq.g1',
    );
    expect(CategoryRule.filter('kids', genres), 'content_category_mapping.not.is.null');
  });

  test('a section lists its own type before borrowed ones', () {
    const natok = Content(id: '9', title: 'N', slug: 'n', type: 'natok');
    const short = Content(id: '8', title: 'S', slug: 's', type: 'short');
    expect(Section.natok.arrange([short, natok]).map((c) => c.id), ['9', '8']);
  });

  test('subscription needs status, paid plan and a future end date', () {
    final now = DateTime(2026);
    final later = DateTime(2027);
    bool check(String? s, String? p, DateTime? e) =>
        Profile(status: s, plan: p, end: e).isSubscribed(now);
    expect(check('active', 'premium', later), isTrue);
    expect(check('active', 'basic', later), isFalse);
    expect(check('active', 'premium', null), isFalse);
    expect(check('active', 'premium', DateTime(2025)), isFalse);
    expect(check('inactive', 'premium', later), isFalse);
  });

  test('clock', () {
    expect(clock(const Duration(seconds: 65)), '01:05');
    expect(clock(const Duration(hours: 1, seconds: 5)), '1:00:05');
  });

  group('AppState', () {
    test('continue watching keeps one unfinished entry per title', () async {
      final repo = FakeRepository()
        ..watched = [
          const HistoryItem(content: free, episodeId: 'b', progress: Duration(minutes: 5)),
          const HistoryItem(content: free, episodeId: 'a', progress: Duration(minutes: 9)),
          const HistoryItem(content: premium, progress: Duration(minutes: 9), completed: true),
        ]
        ..login();
      final app = AppState(repo: repo, isTv: false);
      await pumpEventQueue();
      expect(app.continueWatching.map((h) => h.episodeId), ['b']);
    });

    test('a failed watchlist change is undone', () async {
      final repo = FakeRepository()
        ..failWatchlist = true
        ..login();
      final app = AppState(repo: repo, isTv: false);
      await pumpEventQueue();
      await expectLater(app.toggleWatchlist(free), throwsException);
      expect(app.inWatchlist(free.id), isFalse);
    });

    test('signing out clears personal data', () async {
      final repo = FakeRepository()
        ..list = [free]
        ..login();
      final app = AppState(repo: repo, isTv: false);
      await pumpEventQueue();
      expect(app.watchlist, hasLength(1));
      await repo.signOut();
      await pumpEventQueue();
      expect(app.user, isNull);
      expect(app.watchlist, isEmpty);
    });

    test('numbers follow the language', () {
      final app = AppState(repo: FakeRepository(), isTv: false);
      expect(app.n(2026), '২০২৬');
      app.bangla = false;
      expect(app.n(2026), '2026');
    });
  });
}
