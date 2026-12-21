"use client";

import { useCallback, useState } from "react";
import { ResponsivePhoto } from "@/components/ResponsivePhoto";

type Props = {
  src: string;
  alt: string;
  size?: "card" | "half" | "full" | "thumbnail";
  loading?: "eager" | "lazy";
};

const isSvg = (src: string) => /\.svg(\?|$)/i.test(src);

// Квадратный плакат и SVG-иконка в рамке 4:3 иначе обрезаются или растягиваются.
function fitFor(src: string, img: HTMLImageElement | null): "cover" | "contain" {
  if (isSvg(src)) return "contain";
  if (!img?.naturalWidth || !img.naturalHeight) return "cover";
  const ratio = img.naturalWidth / img.naturalHeight;
  return ratio >= 0.95 && ratio <= 1.05 ? "contain" : "cover";
}

export function CoverPhoto({ src, alt, size = "card", loading = "lazy" }: Props) {
  const [fit, setFit] = useState<"cover" | "contain">(() => (isSvg(src) ? "contain" : "cover"));

  const sync = useCallback((img: HTMLImageElement | null) => {
    if (!img) return;
    setFit(fitFor(src, img));
  }, [src]);

  return (
    <ResponsivePhoto
      src={src}
      alt={alt}
      size={size}
      loading={loading}
      fit={fit}
      imageRef={sync}
      onLoad={(event) => sync(event.currentTarget)}
    />
  );
}
