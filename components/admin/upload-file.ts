import { mediaSpec, type UploadKind } from "@/lib/admin/media-policy";

const networkMessage = "Не удалось загрузить файл. Проверьте соединение и попробуйте ещё раз.";

export function uploadErrorMessage(error: unknown) {
  if (error instanceof TypeError) return networkMessage;
  if (error instanceof Error) {
    if (/failed to fetch|networkerror|load failed|network request failed/i.test(error.message)) return networkMessage;
    return error.message;
  }
  return "Не удалось загрузить файл";
}

async function readJson(response: Response) {
  return response.json().catch(() => null);
}

export async function uploadAdminFile(file: File, folder: string, kind: UploadKind) {
  mediaSpec(file.name, file.size, kind);
  let response: Response;
  try {
    response = await fetch("/api/admin/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder, kind, name: file.name, size: file.size }),
    });
  } catch (error) {
    throw new Error(uploadErrorMessage(error));
  }
  const data = await readJson(response);
  if (!response.ok || !data?.uploadUrl || !data?.publicUrl) throw new Error(data?.error || "Не удалось получить ссылку для загрузки");
  let uploaded: Response;
  try {
    uploaded = await fetch(data.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": data.contentType },
      body: file,
    });
  } catch (error) {
    throw new Error(uploadErrorMessage(error));
  }
  if (!uploaded.ok) {
    const body = await readJson(uploaded);
    throw new Error(body?.error || `Хранилище отклонило файл ${file.name} (HTTP ${uploaded.status}). Проверьте лимит размера и типы файлов.`);
  }
  return data.publicUrl as string;
}
