import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { JOB_KEYS, JOBS } from '../../lib/artists';
import type { Artist, ArtistJob, Content, Credit } from '../../types/database';

const INPUT = 'w-full min-w-0 px-3 py-2 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm';
const ICON_BUTTON = 'p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-700 disabled:opacity-30 transition-colors';

interface Row {
  key: number;
  cast_id: string;
  job: ArtistJob;
  character_name: string;
  character_name_en: string;
}

let lastKey = 0;

export default function CreditsManager({ content, onClose }: { content: Content; onClose: () => void }) {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    Promise.all([
      supabase.from('cast_members').select('*').order('name'),
      supabase.from('content_cast').select('*').eq('content_id', content.id).order('sort_order'),
    ]).then(([people, credits]) => {
      if (!current) return;
      const failed = people.error || credits.error;
      if (failed) {
        setError(`শিল্পীদের তালিকা আনা যায়নি: ${failed.message}`);
        return;
      }
      setArtists(people.data as Artist[]);
      setRows((credits.data as Credit[]).map((credit) => ({
        key: ++lastKey,
        cast_id: credit.cast_id,
        job: credit.job ?? 'actor',
        character_name: credit.character_name || '',
        character_name_en: credit.character_name_en || '',
      })));
      setLoaded(true);
    });
    return () => { current = false; };
  }, [content.id]);

  const update = (key: number, change: Partial<Row>) =>
    setRows((all) => all.map((row) => (row.key === key ? { ...row, ...change } : row)));

  const move = (index: number, by: number) => setRows((all) => {
    const next = [...all];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    return next;
  });

  const add = () => setRows((all) => [
    ...all, { key: ++lastKey, cast_id: '', job: 'actor', character_name: '', character_name_en: '' },
  ]);

  const handleSave = async () => {
    if (rows.some((row) => !row.cast_id)) return setError('প্রতিটি সারিতে একজন শিল্পী বেছে নিন, অথবা খালি সারি মুছে দিন।');
    if (new Set(rows.map((row) => `${row.cast_id} ${row.job}`)).size < rows.length) {
      return setError('একই শিল্পী একই ভূমিকায় দুবার আছেন। একটি সারি মুছে দিন।');
    }
    setSaving(true);
    setError(null);
    const { error: err } = await supabase.rpc('set_content_credits', {
      p_content_id: content.id,
      p_credits: rows.map((row) => ({
        cast_id: row.cast_id,
        job: row.job,
        // Hidden for other jobs, so don't keep what was typed before the job changed
        character_name: hasCharacter(row.job) ? row.character_name : '',
        character_name_en: hasCharacter(row.job) ? row.character_name_en : '',
      })),
    });
    setSaving(false);
    if (err) setError(`সেভ করা যায়নি: ${err.message}`);
    else onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div role="dialog" aria-label="শিল্পী ও কলাকুশলী"
        className="bg-surface-900 rounded-2xl border border-surface-700 w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-surface-800">
          <div className="min-w-0">
            <h3 className="font-semibold text-white">শিল্পী ও কলাকুশলী</h3>
            <p className="text-xs text-surface-400 truncate">{content.title}</p>
          </div>
          <button onClick={onClose} aria-label="বন্ধ করুন" className="text-surface-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <p role="alert" className="mx-6 mt-4 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</p>
        )}

        <div className="overflow-y-auto flex-1 px-6 py-5">
          {!loaded ? (
            !error && <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-12 skeleton rounded-xl" />)}</div>
          ) : (
            <>
              <p className="mb-4 text-sm text-surface-400">
                এই ক্রমেই সাইটে দেখাবে। তালিকায় কারও নাম না থাকলে আগে{' '}
                <Link to="/admin/artists" className="text-surface-200 underline underline-offset-4">শিল্পী পেজে</Link> যোগ করুন।
              </p>
              {rows.length === 0 && <p className="py-8 text-center text-surface-500">এই টাইটেলে এখনো কোনো শিল্পী নেই</p>}
              <ul className="space-y-3">
                {rows.map((row, i) => (
                  <li key={row.key} className="flex items-start gap-2 rounded-xl border border-surface-800 p-3">
                    <div className="grid flex-1 min-w-0 gap-2 sm:grid-cols-2">
                      <select aria-label="শিল্পী" className={INPUT} value={row.cast_id}
                        onChange={(e) => update(row.key, { cast_id: e.target.value })}>
                        <option value="">শিল্পী বেছে নিন</option>
                        {artists.map((artist) => <option key={artist.id} value={artist.id}>{artist.name}</option>)}
                      </select>
                      <select aria-label="ভূমিকা" className={INPUT} value={row.job}
                        onChange={(e) => update(row.key, { job: e.target.value as ArtistJob })}>
                        {JOB_KEYS.map((job) => <option key={job} value={job}>{JOBS[job].bn}</option>)}
                      </select>
                      {hasCharacter(row.job) && (
                        <>
                          <input aria-label="চরিত্রের নাম" className={INPUT} value={row.character_name} placeholder="চরিত্রের নাম"
                            onChange={(e) => update(row.key, { character_name: e.target.value })} />
                          <input aria-label="ইংরেজিতে চরিত্রের নাম" className={INPUT} value={row.character_name_en} placeholder="Character name"
                            onChange={(e) => update(row.key, { character_name_en: e.target.value })} />
                        </>
                      )}
                    </div>
                    <div className="flex flex-shrink-0 pt-1">
                      <button onClick={() => move(i, -1)} disabled={i === 0} title="ওপরে নিন" className={ICON_BUTTON}><ArrowUp className="w-4 h-4" /></button>
                      <button onClick={() => move(i, 1)} disabled={i === rows.length - 1} title="নিচে নিন" className={ICON_BUTTON}><ArrowDown className="w-4 h-4" /></button>
                      <button onClick={() => setRows((all) => all.filter((other) => other.key !== row.key))} title="বাদ দিন"
                        className={`${ICON_BUTTON} hover:text-red-400`}><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </li>
                ))}
              </ul>
              <button onClick={add}
                className="mt-4 flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-800 hover:bg-surface-700 text-white text-sm font-medium transition-colors">
                <Plus className="w-4 h-4" />শিল্পী যোগ করুন
              </button>
            </>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-surface-800">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-surface-400 hover:text-white rounded-xl hover:bg-surface-800 transition-colors">বাতিল</button>
          <button onClick={handleSave} disabled={saving || !loaded}
            className="flex items-center gap-2 px-5 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition-colors">
            <Save className="w-4 h-4" />{saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}

function hasCharacter(job: ArtistJob) {
  return job === 'actor' || job === 'voice';
}
