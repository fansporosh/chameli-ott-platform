import {
  Award, Baby, BookOpen, Clapperboard, Drama, Film, Flame, Ghost, Globe, GraduationCap, Heart, Languages,
  Laugh, Mic, Moon, Music, Newspaper, Radio, Rocket, Sparkles, Star, Sword, Theater, Trophy, Tv, Video,
  type LucideIcon,
} from 'lucide-react';

/** Icons an admin can give a category or genre. The key is what the icon column stores. */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'clapperboard': Clapperboard, 'star': Star, 'tv': Tv, 'film': Film, 'theater': Theater, 'drama': Drama,
  'music': Music, 'mic': Mic, 'book-open': BookOpen, 'video': Video, 'award': Award, 'languages': Languages,
  'sparkles': Sparkles, 'baby': Baby, 'trophy': Trophy, 'radio': Radio, 'newspaper': Newspaper, 'globe': Globe,
  'heart': Heart, 'laugh': Laugh, 'ghost': Ghost, 'flame': Flame, 'moon': Moon, 'graduation-cap': GraduationCap,
  'sword': Sword, 'rocket': Rocket,
};

export const categoryIcon = (icon: string | null): LucideIcon => CATEGORY_ICONS[icon ?? ''] ?? Clapperboard;
