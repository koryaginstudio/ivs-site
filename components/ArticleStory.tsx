"use client";

import { useState, type ReactNode } from "react";
import { PhotoOpen } from "@/components/PhotoGallery";
import { ResponsivePhoto } from "@/components/ResponsivePhoto";
import s from "../app/info/news/news.module.css";

export function ArticleStory({
  image,
  alt,
  narrowHint,
  heading,
  children,
}: {
  image: string | null;
  alt: string;
  narrowHint: boolean;
  heading: ReactNode;
  children: ReactNode;
}) {
  const [narrow, setNarrow] = useState(narrowHint);

  const photo = image ? (
    <figure className={narrow ? s.articlePhoto : s.articleHero}>
      <PhotoOpen index={0} className={s.coverOpen} label={`Открыть обложку: ${alt}`}>
        <ResponsivePhoto
          src={image}
          alt={alt}
          size="full"
          loading="eager"
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) setNarrow(img.naturalWidth / img.naturalHeight < 1.45);
          }}
        />
      </PhotoOpen>
    </figure>
  ) : null;

  if (narrow && image) {
    return (
      <div className={s.articleSplit}>
        {photo}
        <div className={s.articleSplitText}>
          {heading}
          {children}
        </div>
      </div>
    );
  }

  return (
    <>
      {heading}
      {photo}
      {children}
    </>
  );
}
