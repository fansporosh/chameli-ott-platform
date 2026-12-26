import '../data/models.dart';
import '../data/repository.dart';
import '../data/sections.dart';

/// Everything the home page shows, for both layouts.
class HomeData {
  const HomeData({
    required this.featured,
    required this.trending,
    required this.recent,
    required this.channels,
    required this.sections,
  });

  final List<Content> featured, trending, recent;
  final List<Channel> channels;
  final Map<Section, List<Content>> sections;

  static Future<HomeData> load(Repository repo) async {
    final (featured, trending, recent, live, sections) = await (
      repo.featured(),
      repo.trending(),
      repo.recent(),
      repo.liveTv(),
      Future.wait([for (final s in Section.values) repo.section(s, limit: 12)]),
    ).wait;
    final picked = live.channels.where((c) => c.isFeatured).toList();
    return HomeData(
      featured: featured.isEmpty ? recent.take(5).toList() : featured,
      trending: trending,
      recent: recent,
      channels: picked.isEmpty ? live.channels.take(12).toList() : picked,
      sections: Map.fromIterables(Section.values, sections),
    );
  }
}
