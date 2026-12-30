import type { ReactEventHandler, Ref } from "react";
import { getImageProps } from "next/image";

const widths = {
  card: "(max-width: 640px) 92vw, (max-width: 1100px) 46vw, (max-width: 1440px) 31vw, 480px",
  half: "(max-width: 940px) 92vw, (max-width: 1440px) 46vw, 720px",
  full: "(max-width: 1440px) 94vw, 1440px",
  thumbnail: "112px",
};

type Props = {
  src: string;
  alt: string;
  size?: keyof typeof widths;
  loading?: "eager" | "lazy";
  fit?: "cover" | "contain";
  onLoad?: ReactEventHandler<HTMLImageElement>;
  imageRef?: Ref<HTMLImageElement>;
};

// Сохраняем геометрию родительской карточки. Внешние ссылки остаются прямыми.
export function ResponsivePhoto({ src, alt, size = "card", loading = "lazy", fit, onLoad, imageRef }: Props) {
  const fitStyle = fit ? { objectFit: fit } as const : undefined;
  if (!/^\/(?!\/).+\.(jpe?g|png|webp|avif)(\?.*)?$/i.test(src)) {
    return <img ref={imageRef} src={src} alt={alt} loading={loading} decoding="async" style={fitStyle} data-fit={fit} onLoad={onLoad} />;
  }
  const { props } = getImageProps({ src, alt, sizes: widths[size], width: 1440, height: 960, loading });
  return <img ref={imageRef} alt={alt} loading={loading} decoding="async" sizes={props.sizes} srcSet={props.srcSet} src={props.src} style={fitStyle} data-fit={fit} onLoad={onLoad} />;
}
