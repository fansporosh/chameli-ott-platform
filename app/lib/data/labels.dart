import '../app_state.dart';
import 'models.dart';

/// Bangla for texts the database only has in English. Anything an admin adds
/// later shows as it was typed.
const _bn = {
  'action-thriller': 'অ্যাকশন ও থ্রিলার',
  'drama': 'ড্রামা',
  'romance': 'রোমান্স',
  'comedy': 'কমেডি',
  'horror': 'হরর',
  'documentary': 'ডকুমেন্টারি',
  'classic': 'ক্লাসিক',
  'sci-fi': 'সায়েন্স ফিকশন',
  'Basic': 'বেসিক',
  'Premium': 'প্রিমিয়াম',
  'Premium Plus': 'প্রিমিয়াম প্লাস',
  'Watch free content': 'ফ্রি কন্টেন্ট দেখা যাবে',
  'Ad-supported': 'বিজ্ঞাপনসহ',
  'SD quality': 'SD মান',
  'Watch on 1 device': '১টি ডিভাইসে দেখা যাবে',
  'Unlimited content access': 'সব কন্টেন্ট দেখা যাবে',
  'Ad-free experience': 'বিজ্ঞাপন ছাড়া',
  'HD quality': 'HD মান',
  '4K Ultra HD quality': '4K আল্ট্রা HD মান',
  'Watch on 2 devices': '২টি ডিভাইসে দেখা যাবে',
  'Watch on 4 devices': '৪টি ডিভাইসে দেখা যাবে',
  'Download for offline': 'অফলাইনের জন্য ডাউনলোড',
  'Early access to originals': 'অরিজিনালস সবার আগে',
};

const _types = {
  'movie': ('মুভি', 'Movie'),
  'series': ('সিরিজ', 'Series'),
  'short': ('শর্ট ফিল্ম', 'Short film'),
  'documentary': ('ডকুমেন্টারি', 'Documentary'),
  'natok': ('নাটক', 'Natok'),
  'telefilm': ('টেলিফিল্ম', 'Telefilm'),
  'music': ('গান', 'Music'),
  'sports': ('স্পোর্টস', 'Sports'),
  'reels': ('রিলস', 'Reels'),
};

const _jobs = {
  'actor': ('অভিনয়শিল্পী', 'Actor'),
  'voice': ('কণ্ঠ অভিনয়', 'Voice actor'),
  'host': ('উপস্থাপক', 'Host'),
  'narrator': ('ধারাভাষ্য', 'Narrator'),
  'singer': ('কণ্ঠশিল্পী', 'Singer'),
  'composer': ('সুরকার', 'Composer'),
  'director': ('পরিচালক', 'Director'),
  'writer': ('চিত্রনাট্যকার', 'Writer'),
  'cinematographer': ('চিত্রগ্রাহক', 'Cinematographer'),
  'producer': ('প্রযোজক', 'Producer'),
};

extension Labels on AppState {
  String genreName(Genre g) => t(_bn[g.slug] ?? g.name, g.name);
  String planText(String text) => t(_bn[text] ?? text, text);

  /// The name of a plan from its address, such as "premium-plus".
  String planName(String? slug) => planText(
    [
      for (final w in (slug ?? 'premium').split('-'))
        if (w.isNotEmpty) w[0].toUpperCase() + w.substring(1),
    ].join(' '),
  );

  String typeName(String type) {
    final label = _types[type];
    return label == null ? type : t(label.$1, label.$2);
  }

  String jobName(String job) {
    final label = _jobs[job];
    return label == null ? job : t(label.$1, label.$2);
  }

  /// What someone did on one title, such as "Director, as Nila".
  String creditText(List<Credit> credits) => [
    for (final c in credits)
      if (c.character case final character?)
        t('$character চরিত্রে', 'as ${c.characterEn ?? character}')
      else
        jobName(c.job),
  ].join(', ');
}
