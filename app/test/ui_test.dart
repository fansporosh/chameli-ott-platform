import 'package:chameli/app_state.dart';
import 'package:chameli/data/models.dart';
import 'package:chameli/main.dart';
import 'package:chameli/ui/cards.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

import 'fake_repository.dart';

Future<AppState> open(WidgetTester tester, {required bool tv, FakeRepository? repo}) async {
  tester.view.devicePixelRatio = 1;
  tester.view.physicalSize = tv ? const Size(960, 540) : const Size(390, 844);
  addTearDown(tester.view.reset);
  final app = AppState(repo: repo ?? FakeRepository(), isTv: tv);
  await tester.pumpWidget(ChameliApp(state: app));
  await tester.pumpAndSettle();
  return app;
}

Future<void> scrollTo(WidgetTester tester, Finder target) async {
  final page = find
      .byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down)
      .first;
  for (var i = 0; i < 40 && target.evaluate().isEmpty; i++) {
    await tester.drag(page, const Offset(0, -200));
    await tester.pump();
  }
  await tester.ensureVisible(target.first);
  await tester.pumpAndSettle();
}

/// The title of the card or button that has focus.
String? focusedLabel() {
  final context = FocusManager.instance.primaryFocus?.context;
  final card = context?.findAncestorWidgetOfExactType<ContentCard>();
  if (card != null) return card.content.title;
  String? label;
  context?.visitAncestorElements((e) {
    if (e.widget case Semantics(:final properties) when properties.label != null) {
      label = properties.label;
      return false;
    }
    return true;
  });
  return label;
}

void main() {
  Future<void> press(WidgetTester tester, LogicalKeyboardKey key) async {
    await tester.sendKeyEvent(key);
    await tester.pumpAndSettle();
  }

  group('phone', () {
    testWidgets('home shows filled rows and hides empty ones', (tester) async {
      await open(tester, tv: false);
      await scrollTo(tester, find.text('চামেলি টপ ১০'));
      await scrollTo(tester, find.text('সম্প্রতি যোগ করা'));
      expect(find.text('স্পোর্টস'), findsNothing);
    });

    testWidgets('categories keep every section and rename the originals', (tester) async {
      await open(tester, tv: false);
      await tester.tap(find.text('ক্যাটাগরি'));
      await tester.pumpAndSettle();
      for (final name in ['মুভি', 'নাটক', 'টেলিফিল্ম', 'সিরিজ', 'শর্ট ফিল্ম', 'গান', 'স্পোর্টস']) {
        expect(find.text(name), findsWidgets, reason: name);
      }
      expect(find.text('চামেলি অরিজিনালস'), findsOneWidget);
    });

    testWidgets('a premium title offers the plans', (tester) async {
      await open(tester, tv: false);
      final card = find.widgetWithText(ContentCard, 'Premium film');
      await scrollTo(tester, card);
      await tester.tap(card.first);
      await tester.pumpAndSettle();
      await tester.tap(find.text('এখনই দেখুন'));
      await tester.pumpAndSettle();
      expect(find.text('এটি প্রিমিয়াম কন্টেন্ট'), findsOneWidget);
      expect(find.text('প্ল্যান দেখুন'), findsOneWidget);
    });

    testWidgets('the language switch changes the labels', (tester) async {
      final app = await open(tester, tv: false);
      app.bangla = false;
      await tester.pumpAndSettle();
      await scrollTo(tester, find.text('Chameli Top 10'));
    });
  });

  group('account', () {
    testWidgets('a suspended account is signed out and told why', (tester) async {
      final repo = FakeRepository()..answer = DeviceAnswer.suspended;
      final app = await open(tester, tv: false, repo: repo);
      repo.login();
      await tester.pumpAndSettle();
      expect(app.user, isNull);
      expect(find.textContaining('স্থগিত'), findsOneWidget);
      await tester.tap(find.text('ঠিক আছে'));
      await tester.pumpAndSettle();
      expect(find.textContaining('স্থগিত'), findsNothing);
    });

    testWidgets('maintenance closes the app for everyone but admins', (tester) async {
      final repo = FakeRepository()
        ..site = const SiteSettings(maintenance: true, supportPhone: '0123')
        ..admin = true;
      await open(tester, tv: false, repo: repo);
      expect(find.textContaining('0123'), findsOneWidget);
      repo.login();
      await tester.pumpAndSettle();
      expect(find.textContaining('0123'), findsNothing);
    });

    testWidgets('shows the wallet and deletes the account with a password', (tester) async {
      final repo = FakeRepository()..money = 250;
      final app = await open(tester, tv: false, repo: repo);
      repo.login();
      await tester.tap(find.text('অ্যাকাউন্ট'));
      await tester.pumpAndSettle();
      expect(find.text('৳২৫০'), findsOneWidget);
      await scrollTo(tester, find.text('অ্যাকাউন্ট মুছে ফেলুন'));
      await tester.tap(find.text('অ্যাকাউন্ট মুছে ফেলুন'));
      await tester.pumpAndSettle();
      expect(find.textContaining('৳২৫০ হারাবেন'), findsOneWidget);

      await tester.tap(find.text('চিরতরে মুছে ফেলুন'));
      await tester.pumpAndSettle();
      expect(repo.deletedWith, isNull, reason: 'no password was entered');
      await tester.enterText(find.byType(TextField), 'secret');
      await tester.tap(find.text('চিরতরে মুছে ফেলুন'));
      await tester.pumpAndSettle();
      expect(repo.deletedWith, 'secret');
      expect(app.user, isNull);
    });

    testWidgets('sign-up is not offered while it is closed', (tester) async {
      final repo = FakeRepository()..site = const SiteSettings(allowSignUp: false);
      await open(tester, tv: false, repo: repo);
      await tester.tap(find.text('অ্যাকাউন্ট'));
      await tester.pumpAndSettle();
      await tester.tap(find.textContaining('সাইন ইন /'));
      await tester.pumpAndSettle();
      expect(find.text('পাসওয়ার্ড'), findsOneWidget);
      expect(find.textContaining('অ্যাকাউন্ট নেই?'), findsNothing);
    });
  });

  group('tv', () {
    testWidgets('the first card has focus and right moves along the row', (tester) async {
      await open(tester, tv: true);
      expect(focusedLabel(), 'Free film');
      await press(tester, LogicalKeyboardKey.arrowRight);
      expect(focusedLabel(), 'Premium film');
      await press(tester, LogicalKeyboardKey.arrowRight);
      expect(focusedLabel(), 'Premium film', reason: 'the end of a row holds focus');
    });

    testWidgets('left opens the menu, and a section opens from it', (tester) async {
      await open(tester, tv: true);
      await press(tester, LogicalKeyboardKey.arrowLeft);
      expect(focusedLabel(), 'হোম');
      await press(tester, LogicalKeyboardKey.arrowDown);
      await press(tester, LogicalKeyboardKey.arrowDown);
      expect(focusedLabel(), 'মুভি');
      await press(tester, LogicalKeyboardKey.select);
      expect(focusedLabel(), 'Free film');
    });

    testWidgets('select opens a title with focus on play', (tester) async {
      await open(tester, tv: true);
      await press(tester, LogicalKeyboardKey.select);
      expect(focusedLabel(), 'এখনই দেখুন');
    });

    testWidgets('an artist opens from a title and leads to their work', (tester) async {
      await open(tester, tv: true);
      await press(tester, LogicalKeyboardKey.select);
      await press(tester, LogicalKeyboardKey.arrowDown);
      expect(focusedLabel(), 'Artist, পরিচালক');
      await press(tester, LogicalKeyboardKey.select);
      expect(find.text('Nila চরিত্রে'), findsOneWidget);
      expect(focusedLabel(), 'Free film');
    });

    testWidgets('down leaves the search field', (tester) async {
      await open(tester, tv: true);
      await press(tester, LogicalKeyboardKey.arrowLeft);
      await press(tester, LogicalKeyboardKey.arrowUp);
      await press(tester, LogicalKeyboardKey.select);
      await tester.enterText(find.byType(TextField), 'free');
      await tester.pumpAndSettle(const Duration(milliseconds: 400));
      await press(tester, LogicalKeyboardKey.arrowDown);
      expect(focusedLabel(), 'Artist', reason: 'artists are listed before titles');
      await press(tester, LogicalKeyboardKey.arrowDown);
      expect(focusedLabel(), 'Free film');
    });
  });
}
