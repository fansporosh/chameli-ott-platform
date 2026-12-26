typedef Json = Map<String, dynamic>;

int? _int(Object? v) => v is num ? v.toInt() : int.tryParse('$v');
double? _double(Object? v) => v is num ? v.toDouble() : double.tryParse('$v');
String? _text(Object? v) {
  final s = v?.toString().trim() ?? '';
  return s.isEmpty ? null : s;
}

List<Json> rows(Object? v) => [for (final r in (v as List? ?? const [])) r as Json];

class Genre {
  const Genre({required this.id, required this.name, required this.slug});
  Genre.fromJson(Json j) : this(id: j['id'], name: j['name'], slug: j['slug']);
  final String id, name, slug;
}

class Content {
  const Content({
    required this.id,
    required this.title,
    required this.slug,
    required this.type,
    this.description,
    this.thumbnailUrl,
    this.posterUrl,
    this.videoUrl,
    this.durationMinutes,
    this.releaseYear,
    this.rating,
    this.imdbRating,
    this.isPremium = false,
    this.genre,
    this.titleEn,
    this.descriptionEn,
  });

  Content.fromJson(Json j)
    : this(
        id: j['id'],
        title: j['title'],
        slug: j['slug'],
        type: j['content_type'],
        description: _text(j['description']),
        thumbnailUrl: _text(j['thumbnail_url']),
        posterUrl: _text(j['poster_url']),
        videoUrl: _text(j['video_url']),
        durationMinutes: _int(j['duration_minutes']),
        releaseYear: _int(j['release_year']),
        rating: _text(j['rating']),
        imdbRating: _double(j['imdb_rating']),
        isPremium: j['is_premium'] == true,
        genre: j['genres'] is Map ? Genre.fromJson(j['genres'] as Json) : null,
        // Missing on servers without migration 011.
        titleEn: _text(j['title_en']),
        descriptionEn: _text(j['description_en']),
      );

  final String id, title, slug, type;
  final String? description, thumbnailUrl, posterUrl, videoUrl, rating;
  final String? titleEn, descriptionEn;
  final int? durationMinutes, releaseYear;
  final double? imdbRating;
  final bool isPremium;
  final Genre? genre;

  bool get isSeries => type == 'series';
}

class Episode {
  const Episode({
    required this.id,
    required this.number,
    required this.title,
    this.description,
    this.thumbnailUrl,
    this.videoUrl,
    this.durationMinutes,
    this.titleEn,
    this.descriptionEn,
  });
  Episode.fromJson(Json j)
    : this(
        id: j['id'],
        number: _int(j['episode_number']) ?? 0,
        title: j['title'],
        description: _text(j['description']),
        thumbnailUrl: _text(j['thumbnail_url']),
        videoUrl: _text(j['video_url']),
        durationMinutes: _int(j['duration_minutes']),
        titleEn: _text(j['title_en']),
        descriptionEn: _text(j['description_en']),
      );
  final String id, title;
  final String? titleEn, descriptionEn;
  final int number;
  final String? description, thumbnailUrl, videoUrl;
  final int? durationMinutes;
}

class Season {
  const Season({required this.id, required this.number, required this.episodes});
  Season.fromJson(Json j)
    : this(
        id: j['id'],
        number: _int(j['season_number']) ?? 1,
        episodes: [for (final e in rows(j['episodes'])) Episode.fromJson(e)]
          ..sort((a, b) => a.number.compareTo(b.number)),
      );
  final String id;
  final int number;
  final List<Episode> episodes;
}

/// One thing someone did on a title.
class Credit {
  const Credit({this.job = 'actor', this.character, this.characterEn});

  /// `job` is missing on servers without migration 013, where every row is an actor.
  Credit.fromJson(Json j)
    : this(
        job: _text(j['job']) ?? 'actor',
        character: _text(j['character_name']),
        characterEn: _text(j['character_name_en']),
      );
  final String job;
  final String? character, characterEn;
}

class Person {
  const Person({this.id, required this.name, this.nameEn, this.imageUrl, this.bio, this.bioEn});
  Person.fromJson(Json j)
    : this(
        id: j['id'],
        name: j['name'],
        nameEn: _text(j['name_en']),
        imageUrl: _text(j['image_url']),
        bio: _text(j['bio']),
        bioEn: _text(j['bio_en']),
      );

  /// Null for a director from the old table, who has no page.
  final String? id;
  final String name;
  final String? nameEn, imageUrl, bio, bioEn;
}

typedef CreditedPerson = ({Person person, List<Credit> credits});
typedef Work = ({Content content, List<Credit> credits});

/// Everyone on a title in the admin's order, one entry per person. [directors]
/// are the rows of the old table; those already credited are skipped.
List<CreditedPerson> creditedPeople(List<Json> cast, List<Json> directors) {
  final people = <String, CreditedPerson>{};
  int order(Json r) => _int(r['sort_order']) ?? 0;
  for (final r in [...cast]..sort((a, b) => order(a).compareTo(order(b)))) {
    if (r['cast_members'] case final Json p) {
      people
          .putIfAbsent(p['id'], () => (person: Person.fromJson(p), credits: []))
          .credits
          .add(Credit.fromJson(r));
    }
  }
  final names = {for (final p in people.values) p.person.name};
  return [
    ...people.values,
    for (final r in directors)
      if (r['directors'] case final Json p when names.add(p['name']))
        (
          person: Person(name: p['name'], imageUrl: _text(p['image_url'])),
          credits: const [Credit(job: 'director')],
        ),
  ];
}

/// Everything someone worked on, newest first, one entry per title.
List<Work> worksOf(List<Json> credits) {
  final works = <String, Work>{};
  for (final r in credits) {
    if (r['content'] case final Json c) {
      works
          .putIfAbsent(c['id'], () => (content: Content.fromJson(c), credits: []))
          .credits
          .add(Credit.fromJson(r));
    }
  }
  return works.values.toList()
    ..sort((a, b) => (b.content.releaseYear ?? 0).compareTo(a.content.releaseYear ?? 0));
}

class ContentDetails {
  const ContentDetails({
    required this.content,
    this.seasons = const [],
    this.people = const [],
    this.similar = const [],
  });
  final Content content;
  final List<Season> seasons;
  final List<CreditedPerson> people;
  final List<Content> similar;
}

class Category {
  const Category({required this.id, required this.name, required this.nameBn, required this.slug});
  Category.fromJson(Json j)
    : this(id: j['id'], name: j['name'], nameBn: _text(j['name_bn']) ?? j['name'], slug: j['slug']);
  final String id, name, nameBn, slug;
}

class Channel {
  const Channel({
    required this.id,
    required this.name,
    required this.nameBn,
    required this.categoryId,
    this.logoUrl,
    this.streamUrl,
    this.isPremium = false,
    this.isFeatured = false,
  });
  Channel.fromJson(Json j)
    : this(
        id: j['id'],
        name: j['name'],
        nameBn: _text(j['name_bn']) ?? j['name'],
        categoryId: j['category_id'],
        logoUrl: _text(j['logo_url']),
        streamUrl: _text(j['stream_url']),
        isPremium: j['is_premium'] == true,
        isFeatured: j['is_featured'] == true,
      );
  final String id, name, nameBn;
  final String? categoryId, logoUrl, streamUrl;
  final bool isPremium, isFeatured;
}

class LiveTv {
  const LiveTv(this.categories, this.channels);
  final List<Category> categories;
  final List<Channel> channels;
}

class Plan {
  Plan.fromJson(Json j)
    : name = j['name'],
      slug = j['slug'],
      description = _text(j['description']),
      monthly = _double(j['price_monthly']) ?? 0,
      yearly = _double(j['price_yearly']),
      features = [for (final f in (j['features'] as List? ?? const [])) '$f'],
      isPopular = j['is_popular'] == true;
  final String name, slug;
  final String? description;
  final double monthly;
  final double? yearly;
  final List<String> features;
  final bool isPopular;
}

class Profile {
  const Profile({this.fullName, this.phone, this.status, this.plan, this.end});
  Profile.fromJson(Json j)
    : this(
        fullName: _text(j['full_name']),
        phone: _text(j['phone']),
        status: _text(j['subscription_status']),
        plan: _text(j['subscription_plan']),
        end: DateTime.tryParse('${j['subscription_end']}'),
      );
  final String? fullName, phone, status, plan;
  final DateTime? end;

  /// Same rule as the website: active, on a paid plan, and not past its end date.
  bool isSubscribed([DateTime? now]) =>
      status == 'active' && plan != 'basic' && end != null && end!.isAfter(now ?? DateTime.now());
}

/// Set by admins in the website's admin panel.
class SiteSettings {
  const SiteSettings({
    this.supportEmail,
    this.supportPhone,
    this.maintenance = false,
    this.allowSignUp = true,
  });
  SiteSettings.fromJson(Json j)
    : this(
        supportEmail: _text(j['support_email']),
        supportPhone: _text(j['support_phone']),
        maintenance: j['maintenance_mode'] == true,
        allowSignUp: j['allow_signup'] != false,
      );
  final String? supportEmail, supportPhone;
  final bool maintenance, allowSignUp;

  /// Phone and email on one line each.
  String get contact => [?supportPhone, ?supportEmail].join('\n');
}

/// The server's answer when a device reports itself.
enum DeviceAnswer { ok, suspended, deviceLimit }

class HistoryItem {
  const HistoryItem({
    required this.content,
    this.episodeId,
    this.progress = Duration.zero,
    this.completed = false,
  });
  final Content content;
  final String? episodeId;
  final Duration progress;
  final bool completed;
}

class LegalPage {
  const LegalPage(this.title, this.body);
  final String title, body;
}

/// What the player should do with a title.
sealed class PlaySource {
  const PlaySource();
}

class PlayReady extends PlaySource {
  const PlayReady(this.url);
  final String url;
}

/// Needs a subscription.
class PlayLocked extends PlaySource {
  const PlayLocked();
}

/// No video has been uploaded.
class PlayMissing extends PlaySource {
  const PlayMissing();
}
