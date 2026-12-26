import { useState, useRef } from 'react';
import { Upload, Link, X, ImageIcon, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Props {
  value: string;
  onChange: (url: string) => void;
  label: string;
  bucket?: string;
}

export default function ImageInput({ value, onChange, label, bucket = 'thumbnails' }: Props) {
  const [tab, setTab] = useState<'url' | 'upload'>('url');
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadStatus('idle');
    setErrorMsg('');

    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      upsert: true,
      contentType: file.type,
    });

    if (!error) {
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      onChange(data.publicUrl);
      setUploadStatus('success');
    } else {
      // Fallback to object URL for local preview
      const objectUrl = URL.createObjectURL(file);
      onChange(objectUrl);
      setUploadStatus('error');
      setErrorMsg('স্টোরেজ আপলোড ব্যর্থ — লোকাল প্রিভিউ ব্যবহার হচ্ছে');
    }

    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div>
      <label className="block text-xs font-semibold text-surface-400 uppercase tracking-wide mb-2">
        {label}
      </label>

      {/* Tab switcher */}
      <div className="flex rounded-xl bg-surface-800/60 p-0.5 mb-3 w-fit gap-0.5">
        <button type="button" onClick={() => setTab('url')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            tab === 'url' ? 'bg-surface-700 text-white shadow' : 'text-surface-400 hover:text-white'
          }`}>
          <Link className="w-3 h-3" />
          URL লিঙ্ক
        </button>
        <button type="button" onClick={() => setTab('upload')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            tab === 'upload' ? 'bg-surface-700 text-white shadow' : 'text-surface-400 hover:text-white'
          }`}>
          <Upload className="w-3 h-3" />
          আপলোড
        </button>
      </div>

      {tab === 'url' ? (
        <div className="flex gap-2">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://example.com/image.jpg"
            className="flex-1 px-3.5 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-white placeholder:text-surface-500 focus:outline-none focus:border-brand-500 text-sm"
          />
          {value && (
            <button type="button" onClick={() => onChange('')}
              className="p-2.5 text-surface-400 hover:text-white bg-surface-800 rounded-xl border border-surface-700 hover:border-surface-600 transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
              className="flex items-center gap-2 px-4 py-2.5 bg-surface-800 border border-surface-700 rounded-xl text-sm text-white hover:bg-surface-700 hover:border-surface-600 transition-colors disabled:opacity-50">
              {uploading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Upload className="w-4 h-4" />}
              {uploading ? 'আপলোড হচ্ছে...' : 'ফাইল বেছে নিন'}
            </button>
            {uploadStatus === 'success' && (
              <span className="flex items-center gap-1 text-xs text-green-400">
                <CheckCircle className="w-3.5 h-3.5" />
                সফল
              </span>
            )}
          </div>
          {uploadStatus === 'error' && errorMsg && (
            <p className="flex items-center gap-1.5 text-xs text-yellow-400">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {errorMsg}
            </p>
          )}
        </div>
      )}

      {/* Preview — shows image at natural size, contained */}
      {value && (
        <div className="mt-3 rounded-xl overflow-hidden bg-surface-800 border border-surface-700 flex items-center justify-center p-2"
          style={{ minHeight: '80px', maxHeight: '200px' }}>
          <img
            src={value}
            alt=""
            className="max-w-full max-h-[180px] w-auto h-auto object-contain rounded-lg"
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.style.display = 'none';
              img.nextElementSibling?.classList.remove('hidden');
            }}
          />
          <div className="hidden flex-col items-center gap-2 text-surface-500">
            <ImageIcon className="w-8 h-8" />
            <span className="text-xs">ছবি লোড হয়নি</span>
          </div>
        </div>
      )}
    </div>
  );
}
