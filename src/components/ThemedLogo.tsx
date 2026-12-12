'use client';
import { useState } from 'react';

/**
 * Logo jo dark mode me white/transparent version dikhaata hai.
 * Light theme: normal (colored) logo — jaise abhi hai.
 * Dark theme : /logos/<slug>-dark.png (white-text, transparent) — taaki dark bg par
 *              logo ke black hisse gायब na ho aur safed box na dikhe.
 * Agar dark file abhi upload nahi hui (404) toh apne aap light logo par wapas —
 * yaani kuch toote-image jaisa nahi dikhega, bas pehle jaisa light logo rahega.
 */
export default function ThemedLogo({
  slug,
  src,
  alt,
  className,
  style,
  onLoad,
  onLightError,
}: {
  slug: string;
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  onLoad?: () => void;
  onLightError?: () => void;
}) {
  const [darkOk, setDarkOk] = useState(true);
  const darkSrc = `/logos/${slug}-dark.png`;
  const cls = (extra: string) => `${className ? className + ' ' : ''}${extra}`;
  return (
    <span className={`tl-wrap${darkOk ? ' tl-has-dark' : ''}`}>
      <img
        src={src}
        alt={alt}
        className={cls('tl-logo-light')}
        style={style}
        onLoad={onLoad}
        onError={onLightError}
      />
      {darkOk && (
        <img
          src={darkSrc}
          alt={alt}
          aria-hidden="true"
          className={cls('tl-logo-dark')}
          style={style}
          onLoad={onLoad}
          onError={() => setDarkOk(false)}
        />
      )}
    </span>
  );
}
