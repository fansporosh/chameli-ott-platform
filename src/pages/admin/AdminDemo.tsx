import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle, Sparkles, Trash2 } from 'lucide-react';
import { addDemoContent, DEMO_TOTAL, fetchDemoRows, removeDemoContent, type DemoRow } from '../../lib/demoContent';
import { addDemoArtists, countTitlesWithoutArtists, DEMO_ARTIST_TOTAL, removeDemoArtists } from '../../lib/demoArtists';
import { contentTypeLabel } from '../../lib/content';

const bn = (n: number) => n.toLocaleString('bn-BD');

export default function AdminDemo() {
  const [rows, setRows] = useState<DemoRow[]>([]);
  const [withoutArtists, setWithoutArtists] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<'add' | 'remove' | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const refresh = useCallback(async () => {
    try {
      setRows(await fetchDemoRows());
      setWithoutArtists(await countTitlesWithoutArtists());
    } catch (err) {
      setMessage({ ok: false, text: `তালিকা আনা যায়নি: ${(err as Error).message}` });
    }
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const run = async (kind: 'add' | 'remove', job: () => Promise<{ ok: boolean; text: string }>) => {
    setConfirming(false);
    setMessage(null);
    setBusy(kind);
    try {
      setMessage(await job());
    } catch (err) {
      setMessage({ ok: false, text: `কাজটি হয়নি: ${(err as Error).message}` });
    }
    await refresh();
    setBusy(null);
  };

  const add = () => run('add', async () => {
    const { added, englishSaved, categoriesLinked } = await addDemoContent();
    const artistsSaved = await addDemoArtists().then(() => true, () => false);
    const problems = [
      !englishSaved && 'ইংরেজি নাম ও বিবরণ যোগ করা যায়নি, ডাটাবেসে 011 মাইগ্রেশন লাগবে।',
      !categoriesLinked && 'অরিজিনালস, ডাব করা কন্টেন্ট, কিডস ও টিভি শো ক্যাটাগরিতে যোগ করা যায়নি, ডাটাবেসে 010 মাইগ্রেশন লাগবে।',
      !artistsSaved && 'শিল্পীদের নাম যোগ করা যায়নি, ডাটাবেসে 013 মাইগ্রেশন লাগবে।',
    ].filter(Boolean);
    const text = added > 0
      ? `${bn(added)}টি ডেমো টাইটেল সাইটে যোগ হয়েছে।`
      : artistsSaved ? 'ডেমো টাইটেলগুলোতে শিল্পী যোগ হয়েছে।' : 'কাজটি পুরো হয়নি।';
    return problems.length === 0
      ? { ok: true, text }
      : { ok: false, text: `${text} তবে ${problems.join(' ')} মাইগ্রেশন বসিয়ে ডেমো মুছে আবার যোগ করুন।` };
  });

  const remove = () => run('remove', async () => {
    const removed = await removeDemoContent();
    await removeDemoArtists();
    return { ok: true, text: `${bn(removed)}টি ডেমো টাইটেল মুছে ফেলা হয়েছে।` };
  });

  const removable = rows.filter((row) => !row.edited).length;
  const edited = rows.length - removable;
  const missing = DEMO_TOTAL - rows.length;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">ডেমো কন্টেন্ট</h2>
        <p className="mt-1 max-w-2xl text-sm text-surface-400">
          আসল কন্টেন্ট আসার আগে সাইট সাজিয়ে দেখার জন্য {bn(DEMO_TOTAL)}টি টাইটেল ও {bn(DEMO_ARTIST_TOTAL)} জন কাল্পনিক শিল্পী। কোনগুলো ডেমো তা শুধু এই পেজেই দেখা যায়, দর্শক দেখেন না। আপনার নিজের যোগ করা কন্টেন্টে কোনো পরিবর্তন হবে না।
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button onClick={add} disabled={loading || busy !== null || (missing <= 0 && withoutArtists === 0)}
          className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-600 disabled:opacity-50">
          <Sparkles className="h-4 w-4" />
          {busy === 'add' ? 'যোগ হচ্ছে...' : missing > 0 ? `${bn(missing)}টি ডেমো যোগ করুন` : withoutArtists > 0 ? 'ডেমো শিল্পী যোগ করুন' : 'সব ডেমো যোগ করা আছে'}
        </button>
        {removable > 0 && (
          <button onClick={() => setConfirming(true)} disabled={busy !== null}
            className="flex items-center gap-2 rounded-xl bg-surface-800 px-4 py-2.5 text-sm font-semibold text-red-400 transition-colors hover:bg-red-500/10 disabled:opacity-50">
            <Trash2 className="h-4 w-4" />
            {busy === 'remove' ? 'মুছে ফেলা হচ্ছে...' : 'সব ডেমো মুছে ফেলুন'}
          </button>
        )}
      </div>

      {message && (
        <p role="status" className={`flex max-w-2xl items-start gap-2 rounded-xl px-4 py-3 text-sm ${message.ok ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-200'}`}>
          {message.ok ? <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />}
          {message.text}
        </p>
      )}

      {edited > 0 && (
        <p className="max-w-2xl text-sm text-surface-400">
          {bn(edited)}টির নাম বা ছবি আপনি বদলেছেন। এগুলো একসঙ্গে মুছবে না, দরকার হলে{' '}
          <Link to="/admin/content" className="text-surface-200 underline underline-offset-4">কন্টেন্ট পেজ</Link> থেকে মুছুন।
        </p>
      )}

      {rows.length > 0 && (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
          {rows.map((row) => (
            <li key={row.id} className="min-w-0">
              <img src={row.thumbnail_url || ''} alt="" loading="lazy" className="aspect-video w-full rounded-lg bg-surface-800 object-cover" />
              <p className="mt-2 truncate text-sm font-medium text-white">{row.title}</p>
              <p className="text-xs text-surface-400">
                {contentTypeLabel(row.content_type, true)}{row.edited && ', বদলানো হয়েছে'}
              </p>
            </li>
          ))}
        </ul>
      )}

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div role="alertdialog" aria-labelledby="demo-confirm" className="w-full max-w-sm rounded-2xl border border-surface-700 bg-surface-900 p-6 shadow-2xl">
            <h3 id="demo-confirm" className="mb-2 text-center font-semibold text-white">{bn(removable)}টি ডেমো টাইটেল মুছবেন?</h3>
            <p className="mb-5 text-center text-sm text-surface-400">এগুলোর পর্ব, আর দর্শকের তালিকা ও ইতিহাস থেকেও মুছে যাবে। চাইলে পরে আবার যোগ করা যাবে।</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirming(false)}
                className="flex-1 rounded-xl bg-surface-800 py-2.5 text-sm font-medium text-white transition-colors hover:bg-surface-700">বাতিল</button>
              <button onClick={remove}
                className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-600">মুছে ফেলুন</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
