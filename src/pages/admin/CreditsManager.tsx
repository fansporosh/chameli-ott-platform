import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { JOB_KEYS, JOBS } from '../../lib/artists';
import AdminModal, { BTN_MAIN, BTN_PLAIN, ErrorNote, INPUT } from './AdminModal';
import { IconButton } from './AdminUI';
import type { Artist, ArtistJob, Content, Credit } from '../../types/database';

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
    <AdminModal wide title="শিল্পী ও কলাকুশলী" subtitle={content.title} onClose={onClose} footer={<>
      <button type="button" onClick={onClose} className={BTN_PLAIN}>বাতিল</button>
      <button type="button" onClick={handleSave} disabled={saving || !loaded} className={BTN_MAIN}>{saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}</button>
    </>}>
      <div className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        <div>
          {!loaded ? (
            !error && <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-12 skeleton" />)}</div>
          ) : (
            <>
              <p className="mb-4 text-surface-300">
                এই ক্রমেই সাইটে দেখাবে। তালিকায় কারও নাম না থাকলে আগে{' '}
                <Link to="/admin/artists" className="text-surface-50 underline underline-offset-4">শিল্পী পেজে</Link> যোগ করুন।
              </p>
              {rows.length === 0 && <p className="py-8 text-center text-surface-400">এই টাইটেলে এখনো কোনো শিল্পী নেই</p>}
              <ul className="space-y-3">
                {rows.map((row, i) => (
                  <li key={row.key} className="flex flex-col gap-2 rounded-lg bg-surface-800/60 p-3 sm:flex-row sm:items-start">
                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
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
                    <div className="flex flex-shrink-0 justify-end">
                      <IconButton label="ওপরে নিন" icon={ArrowUp} disabled={i === 0} onClick={() => move(i, -1)} />
                      <IconButton label="নিচে নিন" icon={ArrowDown} disabled={i === rows.length - 1} onClick={() => move(i, 1)} />
                      <IconButton label="বাদ দিন" icon={Trash2} danger onClick={() => setRows((all) => all.filter((other) => other.key !== row.key))} />
                    </div>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={add} className={`${BTN_PLAIN} mt-4`}>
                <Plus className="h-4 w-4 text-logo" />শিল্পী যোগ করুন
              </button>
            </>
          )}
        </div>
      </div>
    </AdminModal>
  );
}

function hasCharacter(job: ArtistJob) {
  return job === 'actor' || job === 'voice';
}
