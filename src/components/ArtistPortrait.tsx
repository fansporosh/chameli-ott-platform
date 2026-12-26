import { useState } from 'react';

/** Fills its container. Artists without a photo get their first letter. */
export default function ArtistPortrait({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!imageUrl || failedUrl === imageUrl) {
    // The first letter with its vowel sign, so নী and not ন
    const letter = name.trim().match(/^\P{M}\p{M}*/u)?.[0];
    return (
      <span aria-hidden="true" className="flex h-full w-full items-center justify-center bg-surface-800 [container-type:size]">
        <span className="font-bold leading-none text-surface-300 [font-size:40cqmin]">{letter}</span>
      </span>
    );
  }
  return (
    <img
      src={imageUrl}
      alt=""
      loading="lazy"
      className="h-full w-full object-cover"
      onError={() => setFailedUrl(imageUrl)}
    />
  );
}
