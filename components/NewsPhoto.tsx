"use client";

import { useCallback, useState, type CSSProperties } from "react";
import { ResponsivePhoto } from "@/components/ResponsivePhoto";

type Props = {
  src: string;
  alt: string;
  size?: "card" | "half" | "full" | "thumbnail";
  loading?: "eager" | "lazy";
  className?: string;
  hidden?: boolean;
};

// Рамка повторяет пропорции файла: широкая открытка, квадрат и обычное фото видны целиком.
export function NewsPhoto({ src, alt, size = "card", loading = "lazy", className, hidden }: Props) {
  const [ratio, setRatio] = useState<string>();

  const sync = useCallback((img: HTMLImageElement | null) => {
    if (!img?.naturalWidth || !img.naturalHeight) return;
    setRatio(`${img.naturalWidth} / ${img.naturalHeight}`);
  }, []);

  return (
    <span
      className={className}
      style={ratio ? ({
        "--news-photo-ratio": ratio,
        "--news-photo-w": ratio.split(" / ")[0],
        "--news-photo-h": ratio.split(" / ")[1],
      } as CSSProperties) : undefined}
      data-ready={ratio ? "true" : undefined}
      aria-hidden={hidden || undefined}
    >
      <ResponsivePhoto
        src={src}
        alt={alt}
        size={size}
        loading={loading}
        fit="contain"
        imageRef={sync}
        onLoad={(event) => sync(event.currentTarget)}
      />
    </span>
  );
}
