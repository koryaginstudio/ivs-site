import { mediaSpec, type UploadKind } from "@/lib/admin/media-policy";

export async function uploadAdminFile(file: File, folder: string, kind: UploadKind) {
  mediaSpec(file.name, file.size, kind);
  const response = await fetch("/api/admin/uploads", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ folder, kind, name: file.name, size: file.size }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.uploadUrl || !data?.publicUrl) throw new Error(data?.error || "Не удалось получить ссылку для загрузки");
  const uploaded = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": data.contentType },
    body: file,
  });
  if (!uploaded.ok) throw new Error(`Хранилище отклонило файл ${file.name} (HTTP ${uploaded.status}). Проверьте лимит размера и типы файлов в хранилище.`);
  return data.publicUrl as string;
}
