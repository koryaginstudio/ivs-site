"use client";

// Превью PDF в админке: рисуем все страницы текущего файла, без заглушки «PDF».
import { useEffect, useState } from "react";
import a from "@/app/admin/admin.module.css";

type PageImage = { src: string; width: number; height: number };

export function PdfPages({ src }: { src: string }) {
  const [pages, setPages] = useState<PageImage[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let loading: { destroy: () => Promise<void> } | null = null;
    setPages([]);
    setError("");

    (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      const task = pdfjs.getDocument({ url: src, withCredentials: true });
      loading = task;
      const doc = await task.promise;
      const next: PageImage[] = [];
      for (let number = 1; number <= doc.numPages; number++) {
        const page = await doc.getPage(number);
        const viewport = page.getViewport({ scale: 1.35 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("canvas");
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        next.push({ src: canvas.toDataURL("image/jpeg", 0.86), width: canvas.width, height: canvas.height });
      }
      await doc.cleanup();
      if (!cancelled) setPages(next);
    })().catch(() => {
      if (!cancelled) setError("Не удалось показать страницы PDF.");
    });

    return () => {
      cancelled = true;
      void loading?.destroy();
    };
  }, [src]);

  if (error) return <p className={a.uploadPdfError}>{error}</p>;
  if (!pages.length) return <p className={a.uploadPdfStatus}>Загружаем страницы PDF…</p>;

  return (
    <div className={a.uploadPdfPages}>
      {pages.map((page, index) => (
        <img key={`${src}-${index}`} src={page.src} alt={`Страница ${index + 1} из ${pages.length}`} width={page.width} height={page.height} />
      ))}
    </div>
  );
}
