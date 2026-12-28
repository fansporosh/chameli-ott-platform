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
      setErrorMsg('স্টোরেজ আপলোড ব্যর্থ, লোকাল প্রিভিউ ব্যবহার হচ্ছে');
    }

    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-surface-200">
        {label}
      </span>

      {/* Tab switcher */}
      <div className="mb-2 flex w-fit gap-0.5 rounded-lg bg-surface-800 p-0.5">
        <button type="button" onClick={() => setTab('url')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === 'url' ? 'bg-surface-700 text-white shadow' : 'text-surface-300 hover:text-surface-50'
          }`}>
          <Link className="h-3.5 w-3.5 text-logo" />
          লিংক
        </button>
        <button type="button" onClick={() => setTab('upload')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === 'upload' ? 'bg-surface-700 text-white shadow' : 'text-surface-300 hover:text-surface-50'
          }`}>
          <Upload className="h-3.5 w-3.5 text-logo" />
          আপলোড
        </button>
      </div>

      {tab === 'url' ? (
        <div className="flex gap-2">
          <input
            type="text"
            aria-label={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://example.com/image.jpg"
            className="min-w-0 flex-1 rounded-lg border border-surface-700 bg-surface-950/60 px-3.5 py-2.5 text-base text-surface-50 placeholder:text-surface-500 focus:border-surface-300 focus:outline-none sm:text-sm"
          />
          {value && (
            <button type="button" onClick={() => onChange('')} aria-label="ছবি সরান"
              className="rounded-lg bg-surface-800 p-2.5 text-surface-200 transition-colors hover:bg-surface-700">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
              className="flex items-center gap-2 rounded-lg bg-surface-800 px-4 py-2.5 text-sm font-medium text-surface-50 hover:bg-surface-700 transition-colors disabled:opacity-50">
              {uploading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Upload className="h-4 w-4 text-logo" />}
              {uploading ? 'আপলোড হচ্ছে...' : 'ফাইল বেছে নিন'}
            </button>
            {uploadStatus === 'success' && (
              <span className="flex items-center gap-1 text-sm text-emerald-300">
                <CheckCircle className="w-3.5 h-3.5" />
                সফল
              </span>
            )}
          </div>
          {uploadStatus === 'error' && errorMsg && (
            <p className="flex items-center gap-1.5 text-sm text-amber-300">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              {errorMsg}
            </p>
          )}
        </div>
      )}

      {/* Preview — shows image at natural size, contained */}
      {value && (
        <div className="mt-3 flex items-center justify-center overflow-hidden rounded-lg bg-surface-950/60 p-2"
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
