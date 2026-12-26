import { useLanguage } from '../hooks/useLanguage';
import { genreName } from '../lib/content';
import type { Genre } from '../types/database';

/** Genre name in the visitor's language. */
export default function GenreName({ genre }: { genre: Pick<Genre, 'name' | 'slug'> }) {
  const { language } = useLanguage();
  return <>{genreName(genre, language === 'bn')}</>;
}
