import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

interface StudioImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  fallbackLabel?: string;
}

export function StudioImage({ src, alt, className = "", style, fallbackLabel }: StudioImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1C2026] to-[#2C333F] text-white/70 ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="h-6 w-6 opacity-60 mb-1.5" strokeWidth={1.6} />
        {fallbackLabel && (
          <span className="text-xs font-medium px-2 text-center truncate max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      style={style}
    />
  );
}
