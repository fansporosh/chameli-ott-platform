import { supabase } from './supabase';

/**
 * Records that a user started watching a title (or one episode of it), keeping
 * one row per title/episode. An existing row is updated rather than deleted and
 * re-inserted: watch_history has no DELETE policy, so deletes silently do nothing.
 */
export async function recordWatch(userId: string, contentId: string, episodeId: string | null = null) {
  const lastWatched = new Date().toISOString();

  const update = supabase
    .from('watch_history')
    .update({ last_watched: lastWatched })
    .eq('user_id', userId)
    .eq('content_id', contentId);

  const { data: updated, error: updateError } = await (episodeId
    ? update.eq('episode_id', episodeId)
    : update.is('episode_id', null)
  ).select('id');

  if (updateError) {
    console.error('Failed to update watch history:', updateError);
    return;
  }
  if (updated.length > 0) return;

  const { error: insertError } = await supabase.from('watch_history').insert({
    user_id: userId,
    content_id: contentId,
    episode_id: episodeId,
    last_watched: lastWatched,
  });
  if (insertError) console.error('Failed to save watch history:', insertError);
}
