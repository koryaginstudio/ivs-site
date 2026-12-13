import type { DirectionIcon } from "./ivs-content";

// Порядок по умолчанию для новых направлений (первые 8 — исходный набор сайта).
export const SERVICE_GROUP_ICONS: DirectionIcon[] = [
  "building", "code", "server", "shield", "network", "bolt", "support", "box",
];

// Полный выбор в админке: линейные иконки в стиле пака ИВС (Lucide-совместимые пути, stroke).
export const ICON_PACK: DirectionIcon[] = [
  "building", "code", "server", "shield", "network", "bolt", "support", "box",
  "clipboard", "users", "radar", "cloud", "database", "wifi", "phone", "printer",
  "camera", "lock", "key", "monitor", "cpu", "cable", "fire", "map-pin",
  "settings", "chart", "wrench", "hard-drive", "globe", "layers", "briefcase", "file",
];

export const ICON_LABELS: Record<DirectionIcon, string> = {
  building: "Стройка",
  code: "Код",
  server: "Сервер",
  shield: "Защита",
  network: "Сеть",
  bolt: "Энергия",
  support: "Поддержка",
  box: "Поставка",
  clipboard: "Буфер",
  users: "Люди",
  radar: "Радар",
  cloud: "Облако",
  database: "База",
  wifi: "Wi‑Fi",
  phone: "Телефон",
  printer: "Печать",
  camera: "Камера",
  lock: "Замок",
  key: "Ключ",
  monitor: "Монитор",
  cpu: "Процессор",
  cable: "Кабель",
  fire: "Пожар",
  "map-pin": "Метка",
  settings: "Настройки",
  chart: "График",
  wrench: "Сервис",
  "hard-drive": "Диск",
  globe: "Глобус",
  layers: "Слои",
  briefcase: "Кейс",
  file: "Файл",
};

// Пути иконок (viewBox 0 0 24 24). Цвет и толщину задаёт обёртка <svg>.
export const DIRECTION_ICONS: Record<DirectionIcon, React.ReactNode> = {
  network: (
    <>
      <circle cx="12" cy="5" r="2.2" />
      <circle cx="5" cy="18" r="2.2" />
      <circle cx="19" cy="18" r="2.2" />
      <path d="M12 7.2v4.3M12 11.5 6.4 16.2M12 11.5l5.6 4.7M7.2 18h9.6" />
    </>
  ),
  code: (
    <>
      <rect x="2.8" y="4" width="18.4" height="16" rx="2.4" />
      <path d="M2.8 8.2h18.4M9.5 11.8 7 14.3l2.5 2.5M14.5 11.8l2.5 2.5-2.5 2.5" />
    </>
  ),
  server: (
    <>
      <rect x="3.5" y="3.5" width="17" height="7" rx="1.8" />
      <rect x="3.5" y="13.5" width="17" height="7" rx="1.8" />
      <path d="M7 7h.01M7 17h.01M11 7h6M11 17h6" />
    </>
  ),
  box: (
    <>
      <path d="M12 2.8 20.2 7v10L12 21.2 3.8 17V7L12 2.8Z" />
      <path d="M3.8 7 12 11.2 20.2 7M12 11.2v10M7.9 4.9l8.2 4.2" />
    </>
  ),
  support: (
    <>
      <path d="M4 13.5v-1.8a8 8 0 0 1 16 0v1.8" />
      <rect x="2.8" y="13" width="4.2" height="6" rx="1.6" />
      <rect x="17" y="13" width="4.2" height="6" rx="1.6" />
      <path d="M19.1 19v.4a2.6 2.6 0 0 1-2.6 2.6H13" />
    </>
  ),
  building: (
    <>
      <path d="M4 21V5.5A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V21M15 10h3.5A1.5 1.5 0 0 1 20 11.5V21M2.5 21h19" />
      <path d="M7.5 8h4M7.5 12h4M7.5 16h4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6L12 3Z" />
      <path d="m8.8 12.2 2.2 2.2 4.2-4.4" />
    </>
  ),
  bolt: (
    <>
      <path d="M13 2.8 5.5 13.2h6L10.8 21.2l7.7-10.6h-6L13 2.8Z" />
    </>
  ),
  clipboard: (
    <>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="M9 12h6M9 16h6" />
    </>
  ),
  users: (
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>
  ),
  radar: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <path d="m4.93 4.93 4.24 4.24M14.83 14.83l4.24 4.24M14.83 9.17l4.24-4.24M4.93 19.07l4.24-4.24" />
    </>
  ),
  cloud: (
    <>
      <path d="M17.5 19H9a7 7 0 1 1 6.64-9.5A5 5 0 1 1 17.5 19Z" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
    </>
  ),
  wifi: (
    <>
      <path d="M5 12.55a11 11 0 0 1 14.08 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01" />
    </>
  ),
  phone: (
    <>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.81.36 1.6.7 2.35a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.75.34 1.54.57 2.35.7A2 2 0 0 1 22 16.92Z" />
    </>
  ),
  printer: (
    <>
      <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </>
  ),
  camera: (
    <>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  lock: (
    <>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  key: (
    <>
      <circle cx="7.5" cy="15.5" r="3.5" />
      <path d="m10.5 13.5 8-8M16 6.5l2.5 2.5M18 8.5l2-2" />
    </>
  ),
  monitor: (
    <>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </>
  ),
  cpu: (
    <>
      <rect x="5" y="5" width="14" height="14" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4" />
    </>
  ),
  cable: (
    <>
      <path d="M4 9h6M14 15h6M10 9v6a2 2 0 0 0 2 2h2M14 15V9a2 2 0 0 0-2-2h-2" />
      <circle cx="4" cy="9" r="1.5" />
      <circle cx="20" cy="15" r="1.5" />
    </>
  ),
  fire: (
    <>
      <path d="M12 22c4-2.5 6-5.5 6-9.5 0-4.5-3-7-6-10-3 3-6 5.5-6 10 0 4 2 7 6 9.5Z" />
      <path d="M12 22c2-1.5 3-3.2 3-5.5 0-2.5-1.5-4-3-5.5-1.5 1.5-3 3-3 5.5 0 2.3 1 4 3 5.5Z" />
    </>
  ),
  "map-pin": (
    <>
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V10M12 20V4M20 20v-7" />
    </>
  ),
  wrench: (
    <>
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.1 3.1Z" />
    </>
  ),
  "hard-drive": (
    <>
      <path d="M22 12H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z" />
      <path d="M6 16h.01M10 16h.01" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
    </>
  ),
  layers: (
    <>
      <path d="m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12.5 12 18l10-5.5M2 17.5 12 23l10-5.5" />
    </>
  ),
  briefcase: (
    <>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20" />
    </>
  ),
  file: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
    </>
  ),
};
