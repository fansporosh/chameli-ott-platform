/**
 * Titles belong to a category when they are listed in content_category_mapping.
 * Admins do that in the content form. Categories that have a direct equivalent
 * also include titles of the matching content type or genre.
 * Categories missing here rely on the mapping alone.
 */
const CATEGORY_RULES: Record<string, { types?: string[]; genre?: string }> = {
  'web-series': { types: ['series'] },
  'movies': { types: ['movie'] },
  'drama': { types: ['natok'], genre: 'drama' },
  'music-videos': { types: ['music'] },
  'documentary': { types: ['documentary'], genre: 'documentary' },
  'short-films': { types: ['short'] },
  'classic': { genre: 'classic' },
  'sports': { types: ['sports'] },
};

interface CategorizedContent {
  content_type: string;
  genres?: { slug: string } | null;
  content_category_mapping?: { category_id: string }[];
}

/**
 * The categories the site started with. The rules above and the demo content find
 * them by slug, so the admin panel keeps their slugs and does not delete them.
 */
export const BUILT_IN_CATEGORIES = [
  ...Object.keys(CATEGORY_RULES), 'originals', 'dubbed', 'kids', 'tv-shows',
];

/** Fields a content query must select for isInCategory to work. */
export const CATEGORY_FIELDS = 'content_type, genres(slug), content_category_mapping(category_id)';

export function isInCategory(content: CategorizedContent, category: { id: string; slug: string }) {
  if (content.content_category_mapping?.some((m) => m.category_id === category.id)) return true;
  const rule = CATEGORY_RULES[category.slug];
  if (!rule) return false;
  return !!rule.types?.includes(content.content_type)
    || (!!rule.genre && content.genres?.slug === rule.genre);
}

/** The same rule as isInCategory, as a PostgREST `or` filter. Needs content_category_mapping embedded and filtered to the category. */
export function categoryFilter(categorySlug: string, genres: { id: string; slug: string }[]) {
  const rule = CATEGORY_RULES[categorySlug];
  const genreId = rule?.genre && genres.find((g) => g.slug === rule.genre)?.id;
  return [
    'content_category_mapping.not.is.null',
    rule?.types && `content_type.in.(${rule.types.join(',')})`,
    genreId && `genre_id.eq.${genreId}`,
  ].filter(Boolean).join(',');
}
