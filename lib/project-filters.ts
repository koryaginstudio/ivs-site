export type ProjectFilterOption = { id: number; label: string };

export const industryFilters: ProjectFilterOption[] = [
  {
    "id": 95,
    "label": "Госсектор"
  },
  {
    "id": 96,
    "label": "Нефть и газ"
  },
  {
    "id": 97,
    "label": "Образование"
  },
  {
    "id": 98,
    "label": "Логистика и транспорт"
  },
  {
    "id": 99,
    "label": "Машиностроение"
  },
  {
    "id": 100,
    "label": "Медицина"
  },
  {
    "id": 102,
    "label": "Энергетика"
  },
  {
    "id": 103,
    "label": "Металлургия"
  },
  {
    "id": 104,
    "label": "Лесная, деревообрабатывающая и целлюлозно-бумажная промышленность"
  },
  {
    "id": 105,
    "label": "Химическая промышленность"
  },
  {
    "id": 101,
    "label": "Коммерческий сектор"
  }
];

export const competencyFilters: ProjectFilterOption[] = [
  {
    "id": 418,
    "label": "Проектирование и внедрение ИТ-инфраструктуры"
  },
  {
    "id": 425,
    "label": "Техническая поддержка и сервис"
  },
  {
    "id": 420,
    "label": "Поставка оборудования и ПО"
  },
  {
    "id": 415,
    "label": "Телекоммуникационные системы и сети"
  },
  {
    "id": 422,
    "label": "Слаботочные инженерные системы зданий и сооружений"
  },
  {
    "id": 421,
    "label": "Комплексные проекты строительства, генподряд"
  },
  {
    "id": 424,
    "label": "Системы пожарной безопасности"
  },
  {
    "id": 416,
    "label": "Проектирование и внедрение систем ИБ"
  }
];

// Группы отраслей для сайта (просьба заказчика 24.11.2026): 5 групп вместо 11 отраслей старого сайта.
// Состав групп можно менять: добавить группу или перенести id отрасли из одной в другую.
// Отрасль проекта (industryId) хранится как раньше - группы только объединяют их при показе.
export type IndustryGroup = { slug: string; label: string; icon: string; industryIds: number[] };

export const industryGroups: IndustryGroup[] = [
  { slug: "gossektor", label: "Госсектор", icon: "government", industryIds: [95] },
  { slug: "obrazovanie", label: "Образование", icon: "education", industryIds: [97] },
  { slug: "meditsina", label: "Медицина", icon: "medicine", industryIds: [100] },
  // нефть и газ, логистика и транспорт, машиностроение, энергетика, металлургия, ЛПК, химия
  { slug: "promyshlennost", label: "Промышленность", icon: "engineering", industryIds: [96, 98, 99, 102, 103, 104, 105] },
  { slug: "kommercheskiy-sektor", label: "Коммерческий сектор", icon: "commercial", industryIds: [101] },
];

export function industryGroupOf(industryId: number | null | undefined): IndustryGroup | undefined {
  if (industryId == null) return undefined;
  return industryGroups.find((group) => group.industryIds.includes(industryId));
}

// Принимает slug группы или старый числовой id отрасли из ссылок ivs-corp.ru (?industries=95).
export function findIndustryGroup(value: string | null | undefined): IndustryGroup | undefined {
  if (!value || value === "all") return undefined;
  return industryGroups.find((group) => group.slug === value) ?? industryGroupOf(Number(value));
}
