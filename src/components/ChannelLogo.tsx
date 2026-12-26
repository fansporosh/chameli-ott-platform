import { useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';

interface ChannelLogoProps {
  channel: { name: string; name_bn?: string | null; logo_url?: string | null };
  /** Size and ring; the circle itself comes from here. */
  className: string;
}

/** Round channel logo. Without a working logo file, the channel's name is set as its mark. */
export default function ChannelLogo({ channel, className }: ChannelLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { language } = useLanguage();

  const showImage = !!channel.logo_url && channel.logo_url !== failedUrl;
  const words = ((language === 'bn' && channel.name_bn) || channel.name).trim().split(/\s+/).slice(0, 3);
  // Sized from the longest word and the number of lines, in percent of the circle's width
  const longest = Math.max(...words.map((word) => word.replace(/\p{M}/gu, '').length));
  const isLatin = /^[\x20-\x7e]+$/.test(words.join(' '));
  const fontSize = Math.min(26, (isLatin ? 170 : 125) / longest, 62 / words.length);

  return (
    <span className={`flex flex-shrink-0 items-center justify-center overflow-hidden rounded-full [container-type:inline-size] ${showImage ? 'bg-surface-900' : 'bg-surface-800'} ${className}`}>
      {showImage ? (
        <img
          src={channel.logo_url!}
          alt=""
          loading="lazy"
          className="h-full w-full object-contain p-[20%]"
          onError={() => setFailedUrl(channel.logo_url!)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="text-center font-extrabold leading-[1.05] text-surface-50"
          style={{ fontSize: `${fontSize}cqw`, fontStretch: '75%' }}
        >
          {words.map((word, i) => <span key={i} className="block whitespace-nowrap">{word}</span>)}
        </span>
      )}
    </span>
  );
}
