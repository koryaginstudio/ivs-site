import { currentAdmin } from "@/lib/admin/guard";
import { listEventRegistrations } from "@/lib/admin/submissions";
import { buildXlsx } from "@/lib/admin/xlsx";

const formatWhen = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

export async function GET(request: Request) {
  if (!(await currentAdmin())) return new Response("Нужна авторизация", { status: 401 });
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  if (!slug) return new Response("Не указано мероприятие", { status: 400 });
  const rows = await listEventRegistrations(slug);
  const sheet = [
    ["Дата и время", "Мероприятие", "Фамилия", "Имя", "Отчество", "Телефон", "E-mail", "Компания", "Должность", "Комментарий"],
    ...rows.map((item) => [
      formatWhen(item.createdAt),
      item.eventTitle,
      item.lastName || item.name,
      item.firstName || "",
      item.middleName || "",
      item.phone,
      item.email,
      item.company,
      item.position,
      item.comment,
    ]),
  ];
  const file = buildXlsx("Регистрации", sheet);
  const filename = `registracii-${slug}.xlsx`;
  return new Response(file, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
