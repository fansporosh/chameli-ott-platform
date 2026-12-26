import 'dart:async';

import 'package:chameli/data/models.dart';
import 'package:chameli/data/repository.dart';
import 'package:chameli/data/sections.dart';

const free = Content(id: '1', title: 'Free film', slug: 'free', type: 'movie', durationMinutes: 90);
const premium = Content(
  id: '2',
  title: 'Premium film',
  slug: 'premium',
  type: 'movie',
  isPremium: true,
);

class FakeRepository implements Repository {
  final _users = StreamController<AppUser?>.broadcast();

  @override
  AppUser? user;
  Profile? currentProfile;
  List<Content> list = [];
  List<HistoryItem> watched = [];
  bool failWatchlist = false;
  final saved = <(String, String?, Duration, bool)>[];

  void login() {
    user = const AppUser('u', 'u@example.com');
    _users.add(user);
  }

  @override
  Stream<AppUser?> get userChanges => _users.stream;
  @override
  Future<void> signIn(String email, String password) async => login();
  @override
  Future<bool> signUp(String email, String password, String name, String phone) async => false;
  @override
  Future<void> signOut() async => _users.add(user = null);
  @override
  Future<Profile?> profile() async => currentProfile;
  @override
  Future<void> updateProfile(String name, String phone) async {}

  double? money;
  bool admin = false;
  SiteSettings site = const SiteSettings();
  DeviceAnswer answer = DeviceAnswer.ok;
  final reports = <bool?>[];
  String? deletedWith;

  @override
  Future<double?> walletBalance() async => money;
  @override
  Future<bool> isAdmin() async => admin;
  @override
  Future<void> deleteAccount(String password) async {
    deletedWith = password;
    await signOut();
  }

  @override
  Future<DeviceAnswer> reportDevice(String id, String label, {bool? watching}) async {
    reports.add(watching);
    return answer;
  }

  @override
  Future<SiteSettings> settings() async => site;

  @override
  Future<List<Content>> featured() async => [free];
  @override
  Future<List<Content>> trending() async => [free, premium];
  @override
  Future<List<Content>> recent() async => [premium, free];
  @override
  Future<List<Content>> comingSoon() async => [free];
  @override
  Future<List<Content>> section(Section section, {String? genreId, int limit = 50}) async =>
      section == Section.movies ? [free, premium] : [];
  @override
  Future<List<Content>> category(Category category, {ListSort sort = ListSort.newest}) async => [];
  @override
  Future<List<Content>> search(String query) async => [free];
  @override
  Future<List<Person>> searchPeople(String query) async => const [Person(id: 'p', name: 'Artist')];
  @override
  Future<List<Genre>> genres() async => [];
  @override
  Future<List<Category>> categories() async => const [
    Category(id: 'c', name: 'Chorki Originals', nameBn: 'চর্কি অরিজিনালস', slug: 'originals'),
  ];
  @override
  Future<LiveTv> liveTv() async => const LiveTv(
    [Category(id: 'n', name: 'News', nameBn: 'নিউজ', slug: 'news')],
    [Channel(id: 'ch', name: 'Channel', nameBn: 'চ্যানেল', categoryId: 'n')],
  );
  @override
  Future<ContentDetails> details(Content content) async => ContentDetails(
    content: content,
    people: const [
      (person: Person(id: 'p', name: 'Artist'), credits: [Credit(job: 'director')]),
    ],
  );
  @override
  Future<List<Work>> works(String personId) async => [
    (content: free, credits: const [Credit(character: 'Nila')]),
  ];
  @override
  Future<List<Plan>> plans() async => [];
  @override
  Future<LegalPage?> legalPage(String type) async => null;

  @override
  Future<List<Content>> watchlist() async => list;
  @override
  Future<void> setWatchlisted(String contentId, bool value) async {
    if (failWatchlist) throw Exception('offline');
  }

  @override
  Future<List<HistoryItem>> history() async => watched;
  @override
  Future<void> saveProgress(
    String contentId,
    String? episodeId,
    Duration at, {
    bool completed = false,
  }) async => saved.add((contentId, episodeId, at, completed));

  @override
  Future<PlaySource> source(Content content, Episode? episode) async =>
      content.isPremium ? const PlayLocked() : const PlayMissing();
  @override
  Future<void> countView(String contentId) async {}
}
