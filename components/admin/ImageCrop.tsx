"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import a from "@/app/admin/admin.module.css";

type CropRect = { x: number; y: number; w: number; h: number };
type Aspect = "free" | "16:9" | "4:3" | "1:1" | "3:4";

const aspects: { id: Aspect; label: string; value: number | null }[] = [
  { id: "free", label: "Свободно", value: null },
  { id: "16:9", label: "16:9", value: 16 / 9 },
  { id: "4:3", label: "4:3", value: 4 / 3 },
  { id: "1:1", label: "1:1", value: 1 },
  { id: "3:4", label: "3:4", value: 3 / 4 },
];

export function canCropFile(file: File) {
  return /^(image\/(jpeg|png|webp|bmp)|)$/.test(file.type) || /\.(jpe?g|png|webp|bmp|jfif)$/i.test(file.name);
}

function fitCrop(width: number, height: number, aspect: number | null): CropRect {
  if (!aspect) return { x: 0, y: 0, w: width, h: height };
  if (width / height > aspect) {
    const w = height * aspect;
    return { x: (width - w) / 2, y: 0, w, h: height };
  }
  const h = width / aspect;
  return { x: 0, y: (height - h) / 2, w: width, h };
}

function clampCrop(rect: CropRect, width: number, height: number, aspect: number | null): CropRect {
  let { x, y, w, h } = rect;
  w = Math.max(24, Math.min(w, width));
  h = Math.max(24, Math.min(h, height));
  if (aspect) {
    if (w / h > aspect) w = h * aspect;
    else h = w / aspect;
    if (w > width) { w = width; h = w / aspect; }
    if (h > height) { h = height; w = h * aspect; }
  }
  x = Math.min(Math.max(0, x), width - w);
  y = Math.min(Math.max(0, y), height - h);
  return { x, y, w, h };
}

async function loadBitmap(file: File) {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      return await createImageBitmap(file);
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Не удалось открыть фото"));
      img.src = url;
    });
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function exportCrop(file: File, source: CanvasImageSource, crop: CropRect) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(crop.w));
  canvas.height = Math.max(1, Math.round(crop.h));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Не удалось обрезать фото");
  ctx.drawImage(source, crop.x, crop.y, crop.w, crop.h, 0, 0, canvas.width, canvas.height);
  const type = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));
  if (!blob) throw new Error("Не удалось сохранить обрезанное фото");
  const ext = type === "image/png" ? ".png" : type === "image/webp" ? ".webp" : ".jpg";
  const name = file.name.replace(/\.[^.]+$/, "") + ext;
  return new File([blob], name, { type });
}

export function ImageCrop({
  file,
  title,
  onDone,
}: {
  file: File;
  title?: string;
  onDone: (file: File | null) => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: "move" | "resize"; startX: number; startY: number; rect: CropRect } | null>(null);
  const [source, setSource] = useState<CanvasImageSource | null>(null);
  const [natural, setNatural] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ w: 0, h: 0 });
  const [aspect, setAspect] = useState<Aspect>("free");
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, w: 0, h: 0 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = useRef<string>("");

  useEffect(() => {
    let alive = true;
    const url = URL.createObjectURL(file);
    preview.current = url;
    loadBitmap(file).then((bitmap) => {
      if (!alive) return;
      const w = "width" in bitmap ? Number(bitmap.width) : 0;
      const h = "height" in bitmap ? Number(bitmap.height) : 0;
      setSource(bitmap);
      setNatural({ w, h });
      setCrop(fitCrop(w, h, null));
    }).catch((err) => {
      if (alive) setError(err instanceof Error ? err.message : "Не удалось открыть фото");
    });
    return () => {
      alive = false;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    const node = stage.current;
    if (!node || !natural.w) return;
    const sync = () => {
      const box = node.getBoundingClientRect();
      const scale = Math.min(box.width / natural.w, box.height / natural.h);
      setView({ w: natural.w * scale, h: natural.h * scale });
    };
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    sync();
    return () => observer.disconnect();
  }, [natural]);

  const ratio = aspects.find((item) => item.id === aspect)?.value ?? null;
  const scale = natural.w && view.w ? view.w / natural.w : 1;

  const applyAspect = (next: Aspect) => {
    setAspect(next);
    const value = aspects.find((item) => item.id === next)?.value ?? null;
    setCrop(fitCrop(natural.w, natural.h, value));
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>, mode: "move" | "resize") => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { mode, startX: event.clientX, startY: event.clientY, rect: crop };
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (!current || !scale) return;
    const dx = (event.clientX - current.startX) / scale;
    const dy = (event.clientY - current.startY) / scale;
    if (current.mode === "move") {
      setCrop(clampCrop({ ...current.rect, x: current.rect.x + dx, y: current.rect.y + dy }, natural.w, natural.h, ratio));
      return;
    }
    setCrop(clampCrop({ ...current.rect, w: current.rect.w + dx, h: current.rect.h + dy }, natural.w, natural.h, ratio));
  };

  const finish = async (mode: "crop" | "original" | "cancel") => {
    if (busy) return;
    if (mode === "cancel") {
      onDone(null);
      return;
    }
    if (mode === "original" || !source) {
      onDone(file);
      return;
    }
    setBusy(true);
    try {
      onDone(await exportCrop(file, source, crop));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось обрезать фото");
      setBusy(false);
    }
  };

  return createPortal(
    <div className={a.cropOverlay} role="dialog" aria-modal="true" aria-label="Обрезка фото">
      <div className={a.cropCard}>
        <div className={a.cropHead}>
          <strong>{title || "Обрезать фото"}</strong>
          <span>{file.name}</span>
        </div>
        <div className={a.cropAspects}>
          {aspects.map((item) => (
            <button key={item.id} type="button" data-on={aspect === item.id || undefined} onClick={() => applyAspect(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
        <div ref={stage} className={a.cropStage}>
          {preview.current && view.w ? (
            <div className={a.cropView} style={{ width: view.w, height: view.h }}>
              <img src={preview.current} alt="" />
              <div
                className={a.cropBox}
                style={{ left: crop.x * scale, top: crop.y * scale, width: crop.w * scale, height: crop.h * scale }}
                onPointerDown={(event) => onPointerDown(event, "move")}
                onPointerMove={onPointerMove}
                onPointerUp={() => { drag.current = null; }}
              >
                <span
                  className={a.cropHandle}
                  onPointerDown={(event) => { event.stopPropagation(); onPointerDown(event, "resize"); }}
                  onPointerMove={onPointerMove}
                  onPointerUp={() => { drag.current = null; }}
                />
              </div>
            </div>
          ) : <p>Открываем фото…</p>}
        </div>
        {error ? <p className={a.cropError} role="alert">{error}</p> : null}
        <div className={a.cropActions}>
          <button type="button" className={`${a.btn} ${a.btnGhost}`} disabled={busy} onClick={() => finish("cancel")}>Отмена</button>
          <button type="button" className={`${a.btn} ${a.btnGhost}`} disabled={busy} onClick={() => finish("original")}>Без обрезки</button>
          <button type="button" className={`${a.btn} ${a.btnPrimary}`} disabled={busy || !source} onClick={() => finish("crop")}>Обрезать и загрузить</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function useImageCrop() {
  const [job, setJob] = useState<{ file: File; title?: string; resolve: (file: File | null) => void } | null>(null);
  const ask = (file: File, title?: string) => new Promise<File | null>((resolve) => setJob({ file, title, resolve }));
  const view = job ? (
    <ImageCrop
      file={job.file}
      title={job.title}
      onDone={(file) => {
        job.resolve(file);
        setJob(null);
      }}
    />
  ) : null;
  return { ask, view };
}
