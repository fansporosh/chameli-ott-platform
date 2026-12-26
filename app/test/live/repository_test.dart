// Runs every query against a real Supabase, such as `supabase start`:
//   flutter test test/live --dart-define-from-file=env.json --dart-define=LIVE_TEST=true
// It creates a throwaway account, so never point it at the production project.
import 'dart:math';

import 'package:chameli/app_state.dart';
import 'package:chameli/config.dart';
import 'package:chameli/data/models.dart';
import 'package:chameli/data/repository.dart';
import 'package:chameli/data/sections.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

const enabled = bool.fromEnvironment('LIVE_TEST');

void main() {
  group('live', skip: enabled ? false : 'needs LIVE_TEST and a local Supabase', () {
    late final repo = SupabaseRepository(
      SupabaseClient(
        Config.supabaseUrl,
        Config.supabaseAnonKey,
        authOptions: const AuthClientOptions(authFlowType: AuthFlowType.implicit),
      ),
    );

    test('visitors can read the catalogue', () async {
      final trending = await repo.trending();
      expect(trending, isNotEmpty);
      expect(await repo.featured(), isNotEmpty);
      expect(await repo.recent(), isNotEmpty);
      expect(await repo.comingSoon(), isNotEmpty);
      expect(await repo.plans(), isNotEmpty);
      expect((await repo.liveTv()).channels, isNotEmpty);
      expect((await repo.legalPage('privacy'))?.body, isNotEmpty);
      for (final s in Section.values) {
        final items = await repo.section(s);
        expect(items.every((c) => s.types.contains(c.type)), isTrue, reason: s.en);
      }
      final categories = await repo.categories();
      expect(categories, hasLength(12));
      for (final c in categories) {
        for (final sort in ListSort.values) {
          await repo.category(c, sort: sort);
        }
      }
      expect(await repo.search(trending.first.title), isNotEmpty);
      expect(await repo.search('a,b)("%_\\'), isEmpty);
      final series = (await repo.section(Section.series)).first;
      expect((await repo.details(series)).seasons, isNotEmpty);
      final credited = [for (final c in await repo.recent()) ...(await repo.details(c)).people]
          .where((p) => p.person.id != null)
          .firstOrNull;
      if (credited != null) expect(await repo.works(credited.person.id!), isNotEmpty);
      await repo.countView(series.id);
      final locked = trending.firstWhere((c) => c.isPremium);
      expect(await repo.source(locked, null), isA<PlayLocked>());
    });

    test('an account keeps its list and progress', () async {
      final email = 'app-${Random().nextInt(1 << 32)}@example.com';
      expect(await repo.signUp(email, 'secret-123', 'App Test', '01700000000'), isTrue);
      final profile = await repo.profile();
      expect(profile?.fullName, 'App Test');
      expect(profile?.phone, '01700000000');
      expect(profile?.isSubscribed(), isFalse);
      await repo.updateProfile('New Name', '');
      expect((await repo.profile())?.fullName, 'New Name');

      final item = (await repo.trending()).first;
      await repo.setWatchlisted(item.id, true);
      await repo.setWatchlisted(item.id, true);
      expect((await repo.watchlist()).map((c) => c.id), [item.id]);
      await repo.setWatchlisted(item.id, false);
      expect(await repo.watchlist(), isEmpty);

      await repo.saveProgress(item.id, null, const Duration(seconds: 30));
      await repo.saveProgress(item.id, null, const Duration(seconds: 60), completed: true);
      final history = await repo.history();
      expect(history, hasLength(1));
      expect(history.single.progress.inSeconds, 60);
      expect(history.single.completed, isTrue);

      final locked = (await repo.trending()).firstWhere((c) => c.isPremium);
      expect(await repo.source(locked, null), isA<PlayLocked>());

      // Migrations 014, 016 and 017
      expect(await repo.walletBalance(), 0);
      expect(await repo.isAdmin(), isFalse);
      expect(await repo.settings(), isNotNull);
      final device = newUuid();
      expect(await repo.reportDevice(device, 'Test'), DeviceAnswer.ok);
      expect(await repo.reportDevice(device, 'Test', watching: true), DeviceAnswer.ok);
      expect(await repo.reportDevice(device, 'Test', watching: false), DeviceAnswer.ok);

      await expectLater(repo.deleteAccount('wrong password'), throwsA(isA<AuthException>()));
      expect(repo.user, isNotNull);
      await repo.deleteAccount('secret-123');
      expect(repo.user, isNull);
      await expectLater(repo.signIn(email, 'secret-123'), throwsA(isA<AuthException>()));
    });

    // An account with an active subscription, made beforehand in the database.
    const subscriber = String.fromEnvironment('SUBSCRIBER_EMAIL');
    test('a subscriber gets the premium address', skip: subscriber.isEmpty, () async {
      await repo.signIn(subscriber, const String.fromEnvironment('SUBSCRIBER_PASSWORD'));
      final slug = const String.fromEnvironment('PREMIUM_TITLE');
      final title = (await repo.search(slug)).first;
      expect(title.isPremium, isTrue);
      expect(await repo.source(title, null), isA<PlayReady>());
      await repo.signOut();
    });
  });
}
