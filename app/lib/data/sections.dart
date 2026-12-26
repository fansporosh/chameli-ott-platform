import 'package:material_ui/material_ui.dart';

import 'models.dart';

/// The browsing sections of the website, in the website's order.
///
/// [types] starts with the content type an admin picks for the section. The
/// types after it are the ones the website already shows there.
enum Section {
  movies('মুভি', 'Movies', Icons.movie_outlined, Color(0xFF3B82F6), ['movie']),
  reels('রিলস', 'Reels', Icons.play_circle_outline, Color(0xFFEC4899), ['reels', 'short']),
  natok('নাটক', 'Natok', Icons.theater_comedy_outlined, Color(0xFFF59E0B), [
    'natok',
    'short',
    'documentary',
  ]),
  telefilm('টেলিফিল্ম', 'Telefilm', Icons.local_movies_outlined, Color(0xFF6366F1), [
    'telefilm',
    'movie',
  ]),
  series('সিরিজ', 'Series', Icons.video_library_outlined, Color(0xFF8B5CF6), ['series']),
  shortFilms('শর্ট ফিল্ম', 'Short Films', Icons.content_cut, Color(0xFF10B981), ['short']),
  music('গান', 'Music', Icons.music_note_outlined, Color(0xFFD946EF), ['music']),
  sports('স্পোর্টস', 'Sports', Icons.emoji_events_outlined, Color(0xFFF97316), ['sports']);

  const Section(this.bn, this.en, this.icon, this.color, this.types);
  final String bn, en;
  final IconData icon;
  final Color color;
  final List<String> types;

  /// Titles made for this section come before the borrowed ones.
  List<Content> arrange(List<Content> items) => [
    ...items.where((c) => c.type == types.first),
    ...items.where((c) => c.type != types.first),
  ];
}

/// How a content category finds its titles besides content_category_mapping.
/// Mirrors src/lib/categories.ts on the website.
class CategoryRule {
  const CategoryRule({this.types = const [], this.genre});
  final List<String> types;
  final String? genre;

  static const _rules = {
    'web-series': CategoryRule(types: ['series']),
    'movies': CategoryRule(types: ['movie']),
    'drama': CategoryRule(types: ['natok'], genre: 'drama'),
    'music-videos': CategoryRule(types: ['music']),
    'documentary': CategoryRule(types: ['documentary'], genre: 'documentary'),
    'short-films': CategoryRule(types: ['short']),
    'classic': CategoryRule(genre: 'classic'),
    'sports': CategoryRule(types: ['sports']),
  };

  /// PostgREST `or` filter for a query that embeds content_category_mapping
  /// filtered to the category.
  static String filter(String slug, List<Genre> genres) {
    final rule = _rules[slug] ?? const CategoryRule();
    final genreId = genres.where((g) => g.slug == rule.genre).map((g) => g.id).firstOrNull;
    return [
      'content_category_mapping.not.is.null',
      if (rule.types.isNotEmpty) 'content_type.in.(${rule.types.join(',')})',
      if (genreId != null) 'genre_id.eq.$genreId',
    ].join(',');
  }
}

IconData categoryIcon(String slug) => switch (slug) {
  'originals' => Icons.star_outline,
  'web-series' => Icons.video_library_outlined,
  'movies' => Icons.movie_outlined,
  'drama' => Icons.theater_comedy_outlined,
  'music-videos' => Icons.music_note_outlined,
  'documentary' => Icons.menu_book_outlined,
  'short-films' => Icons.content_cut,
  'classic' => Icons.workspace_premium_outlined,
  'dubbed' => Icons.translate,
  'kids' => Icons.toys_outlined,
  'sports' => Icons.emoji_events_outlined,
  'tv-shows' => Icons.live_tv_outlined,
  _ => Icons.category_outlined,
};
