import { getImageProps } from "next/image";

const widths = {
  card: "(max-width: 640px) 92vw, (max-width: 1100px) 46vw, (max-width: 1440px) 31vw, 480px",
  half: "(max-width: 940px) 92vw, (max-width: 1440px) 46vw, 720px",
  full: "(max-width: 1440px) 94vw, 1440px",
  thumbnail: "112px",
};

type Props = { src: string; alt: string; size?: keyof typeof widths; loading?: "eager" | "lazy" };

// Сохраняем геометрию родительской карточки. Внешние ссылки остаются прямыми.
export function ResponsivePhoto({ src, alt, size = "card", loading = "lazy" }: Props) {
  if (!/^\/(?!\/).+\.(jpe?g|png|webp|avif)(\?.*)?$/i.test(src)) {
    return <img src={src} alt={alt} loading={loading} decoding="async" />;
  }
  const { props } = getImageProps({ src, alt, sizes: widths[size], width: 1440, height: 960, loading });
  return <img alt={alt} loading={loading} decoding="async" sizes={props.sizes} srcSet={props.srcSet} src={props.src} />;
}
