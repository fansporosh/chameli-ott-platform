import { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Edit2, Film, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Content, Episode, Season } from '../../types/database';
import { bnNumber } from '../../lib/adminUsers';
import ImageInput from '../../components/ImageInput';
import AdminModal, { BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT, LABEL } from './AdminModal';
import { IconButton } from './AdminUI';

type SeasonWithEpisodes = Season & { episodes: Episode[] };

interface EpisodeForm {
  id?: string;
  season_number: string;
  episode_number: string;
  title: string;
  description: string;
  /** Undefined until typed when the English columns (migration 011) are missing */
  title_en?: string;
  description_en?: string;
  video_url: string;
  thumbnail_url: string;
  duration_minutes: string;
}

const isPositiveInt = (v: string) => /^[1-9]\d*$/.test(v.trim());

function nextEpisodeNumber(seasons: SeasonWithEpisodes[], seasonNumber: number) {
  const episodes = seasons.filter((s) => s.season_number === seasonNumber).flatMap((s) => s.episodes);
  return Math.max(0, ...episodes.map((e) => e.episode_number)) + 1;
}

export default function EpisodeManager({ series, onClose }: { series: Content; onClose: () => void }) {
  const [seasons, setSeasons] = useState<SeasonWithEpisodes[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<EpisodeForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchSeasons = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('seasons')
      .select('*, episodes(*)')
      .eq('content_id', series.id)
      .order('season_number');
    if (err) {
      setError(`পর্ব লোড করা যায়নি: ${err.message}`);
    } else {
      setSeasons((data as SeasonWithEpisodes[]).map((s) => ({
        ...s,
        episodes: [...s.episodes].sort((a, b) => a.episode_number - b.episode_number),
      })));
    }
    setLoading(false);
  }, [series.id]);

  useEffect(() => { fetchSeasons(); }, [fetchSeasons]);

  const openAdd = () => {
    const season = seasons.length ? seasons[seasons.length - 1].season_number : 1;
    setError(null);
    setForm({
      season_number: String(season),
      episode_number: String(nextEpisodeNumber(seasons, season)),
      title: '', description: '', video_url: '', thumbnail_url: '', duration_minutes: '',
    });
  };

  const openEdit = async (season: Season, ep: Episode) => {
    setError(null);
    let videoUrl = ep.video_url || '';
    if (series.is_premium && !videoUrl) {
      // Once the subscription lock is applied, premium URLs live in premium_sources.
      // Before that the table does not exist and the lookup simply finds nothing.
      const { data } = await supabase.from('premium_sources').select('video_url').eq('episode_id', ep.id).maybeSingle();
      videoUrl = data?.video_url || '';
    }
    setForm({
      id: ep.id,
      season_number: String(season.season_number),
      episode_number: String(ep.episode_number),
      title: ep.title,
      description: ep.description || '',
      title_en: ep.title_en ?? undefined,
      description_en: ep.description_en ?? undefined,
      video_url: videoUrl,
      thumbnail_url: ep.thumbnail_url || '',
      duration_minutes: ep.duration_minutes ? String(ep.duration_minutes) : '',
    });
  };

  const set = (key: keyof EpisodeForm, val: string) => setForm((f) => f && { ...f, [key]: val });

  const changeSeason = (val: string) => setForm((f) => f && {
    ...f,
    season_number: val,
    // Suggest the next free number when adding; leave it alone when editing.
    episode_number: !f.id && isPositiveInt(val) ? String(nextEpisodeNumber(seasons, +val)) : f.episode_number,
  });

  // Reuse the season if it exists, otherwise create it.
  const getSeasonId = async (seasonNumber: number) => {
    const existing = await supabase.from('seasons').select('id')
      .eq('content_id', series.id).eq('season_number', seasonNumber).limit(1);
    if (existing.error) throw existing.error;
    if (existing.data.length) return existing.data[0].id as string;

    const created = await supabase.from('seasons')
      .insert({ content_id: series.id, season_number: seasonNumber }).select('id').single();
    if (created.error) throw created.error;
    return created.data.id as string;
  };

  const handleSave = async () => {
    if (!form) return;
    if (!form.title.trim()) return setError('পর্বের শিরোনাম দিন।');
    if (!isPositiveInt(form.season_number) || !isPositiveInt(form.episode_number)) {
      return setError('সিজন ও পর্ব নম্বর ১ বা তার বেশি হতে হবে।');
    }
    if (form.duration_minutes && !isPositiveInt(form.duration_minutes)) {
      return setError('সময়কাল পূর্ণ মিনিটে দিন।');
    }
    const seasonNumber = +form.season_number;
    const episodeNumber = +form.episode_number;
    const taken = seasons.some((s) => s.season_number === seasonNumber
      && s.episodes.some((e) => e.episode_number === episodeNumber && e.id !== form.id));
    if (taken) return setError(`সিজন ${seasonNumber}-এ পর্ব ${episodeNumber} আগে থেকেই আছে।`);

    setSaving(true);
    setError(null);
    try {
      const payload = {
        season_id: await getSeasonId(seasonNumber),
        episode_number: episodeNumber,
        title: form.title.trim(),
        description: form.description.trim() || null,
        ...(form.title_en !== undefined && { title_en: form.title_en.trim() || null }),
        ...(form.description_en !== undefined && { description_en: form.description_en.trim() || null }),
        video_url: form.video_url.trim() || null,
        thumbnail_url: form.thumbnail_url.trim() || null,
        duration_minutes: form.duration_minutes ? +form.duration_minutes : null,
      };
      // .select() makes a write that matched no row come back as an error.
      const { error: err } = form.id
        ? await supabase.from('episodes').update(payload).eq('id', form.id).select('id').single()
        : await supabase.from('episodes').insert(payload).select('id').single();
      if (err) throw err;
      setForm(null);
    } catch (err) {
      setError(`সেভ করা যায়নি: ${(err as { message?: string }).message || 'অজানা সমস্যা'}`);
    }
    await fetchSeasons();
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const { error: err } = await supabase.from('episodes').delete().eq('id', id);
    setError(err ? `ডিলিট করা যায়নি: ${err.message}` : null);
    setDeleteId(null);
    fetchSeasons();
  };

  const visibleSeasons = seasons.filter((s) => s.episodes.length > 0);

  return (
    <AdminModal wide title={form ? (form.id ? 'পর্ব সম্পাদনা' : 'নতুন পর্ব যোগ') : 'পর্বসমূহ'} subtitle={series.title} onClose={onClose}
      footer={form ? (
        <>
          <button type="button" onClick={() => { setForm(null); setError(null); }} className={BTN_PLAIN}>
            <ArrowLeft className="h-4 w-4" />বাতিল
          </button>
          <button type="button" onClick={handleSave} disabled={saving} className={BTN_MAIN}>{saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}</button>
        </>
      ) : (
        <button type="button" onClick={openAdd} disabled={loading} className={BTN_MAIN}><Plus className="h-4 w-4" />নতুন পর্ব</button>
      )}>
      <div className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        <div>
          {form ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="ep-season" className={LABEL}>সিজন নম্বর *</label>
                <input id="ep-season" type="number" min={1} className={INPUT} value={form.season_number}
                  onChange={(e) => changeSeason(e.target.value)} />
              </div>
              <div>
                <label htmlFor="ep-number" className={LABEL}>পর্ব নম্বর *</label>
                <input id="ep-number" type="number" min={1} className={INPUT} value={form.episode_number}
                  onChange={(e) => set('episode_number', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label htmlFor="ep-title" className={LABEL}>শিরোনাম *</label>
                <input id="ep-title" className={INPUT} value={form.title} placeholder="পর্বের শিরোনাম"
                  onChange={(e) => set('title', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label htmlFor="ep-title-en" className={LABEL}>ইংরেজি শিরোনাম</label>
                <input id="ep-title-en" className={INPUT} value={form.title_en || ''} placeholder="English title"
                  onChange={(e) => set('title_en', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label htmlFor="ep-video" className={LABEL}>ভিডিও URL</label>
                <input id="ep-video" className={INPUT} value={form.video_url} placeholder="https://..."
                  onChange={(e) => set('video_url', e.target.value)} />
              </div>
              <div>
                <label htmlFor="ep-duration" className={LABEL}>সময়কাল (মিনিট)</label>
                <input id="ep-duration" type="number" min={1} className={INPUT} value={form.duration_minutes}
                  onChange={(e) => set('duration_minutes', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label htmlFor="ep-description" className={LABEL}>বিবরণ</label>
                <textarea id="ep-description" rows={3} className={`${INPUT} resize-none`} value={form.description}
                  onChange={(e) => set('description', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label htmlFor="ep-description-en" className={LABEL}>ইংরেজি বিবরণ</label>
                <textarea id="ep-description-en" rows={3} className={`${INPUT} resize-none`} value={form.description_en || ''}
                  onChange={(e) => set('description_en', e.target.value)} />
              </div>
              <div className="col-span-2">
                <ImageInput label="থাম্বনেইল" value={form.thumbnail_url} onChange={(url) => set('thumbnail_url', url)} />
              </div>
            </div>
          ) : loading ? (
            <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-12 skeleton" />)}</div>
          ) : visibleSeasons.length === 0 ? (
            <div className="py-10 text-center text-surface-300">
              <Film className="mx-auto mb-3 h-10 w-10 text-logo" />
              এই সিরিজে এখনো কোনো পর্ব নেই
            </div>
          ) : (
            <div className="space-y-6">
              {visibleSeasons.map((season) => (
                <section key={season.id}>
                  <h4 className="mb-2 text-lg font-semibold text-surface-50">সিজন {bnNumber(season.season_number)}</h4>
                  <ul className="divide-y divide-surface-700/60 rounded-lg bg-surface-800/60">
                    {season.episodes.map((ep) => (
                      <li key={ep.id} className="flex items-center gap-3 py-2 pl-4 pr-1.5">
                        <span className="w-7 flex-shrink-0 text-lg font-bold text-surface-50">{bnNumber(ep.episode_number)}</span>
                        <div className="flex-1 min-w-0">
                          <p className="truncate font-medium text-surface-50">{ep.title}</p>
                          <p className="flex flex-wrap gap-x-3 text-sm text-surface-400">
                            {ep.duration_minutes && <span>{bnNumber(ep.duration_minutes)} মিনিট</span>}
                            {!ep.video_url && !series.is_premium && <span className="text-brand-300">ভিডিও নেই</span>}
                          </p>
                        </div>
                        {deleteId === ep.id ? (
                          <div className="flex items-center gap-2">
                            <button onClick={() => setDeleteId(null)}
                              className={`${BTN_PLAIN} !px-3 !py-2`}>বাতিল</button>
                            <button onClick={() => handleDelete(ep.id)}
                              className={`${BTN_MAIN} !px-3 !py-2`}>ডিলিট করুন</button>
                          </div>
                        ) : (
                          <div className="flex">
                            <IconButton label="পর্ব সম্পাদনা" icon={Edit2} onClick={() => openEdit(season, ep)} />
                            <IconButton label="পর্ব ডিলিট" icon={Trash2} danger onClick={() => setDeleteId(ep.id)} />
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminModal>
  );
}
