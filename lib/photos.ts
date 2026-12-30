export function photoSlides(cover?: string | null, photos?: string[] | null) {
  const slides: string[] = [];
  for (const src of [cover, ...(photos ?? [])]) {
    if (src && !slides.includes(src)) slides.push(src);
  }
  return slides;
}
