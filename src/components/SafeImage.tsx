import {useState} from 'react';
import {ImageOff} from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  objectPosition?: string;
  scale?: number;
  loading?: 'eager' | 'lazy';
}

export function SafeImage({
  src,
  alt,
  className = '',
  objectPosition,
  scale,
  loading = 'lazy',
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[#ECECE7] px-4 text-center text-[#7A7A73] ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="h-5 w-5 opacity-70" strokeWidth={1.5} />
        <span className="max-w-[160px] truncate text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`}
      style={
        objectPosition || scale
          ? {
              objectPosition: objectPosition ?? '50% 50%',
              transform: scale ? `scale(${scale})` : undefined,
              transformOrigin: objectPosition ?? '50% 50%',
            }
          : undefined
      }
    />
  );
}
