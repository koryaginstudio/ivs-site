// Исходный снимок лицензий и СОУТ со страницы ivs-corp.ru/company/licenses/ (перенос 09.12.2026).
// Сайт читает лицензии из базы. Этот список нужен только для первого заполнения пустого раздела.
// image = null: скана на старом сайте нет, на странице показывается пустой лист.
export type License = { id: string; title: string; group: "licenses" | "sout"; image: string | null; thumb: string | null };
export const licenses: License[] = [
  {
    "id": "license-01",
    "title": "Свидетельство о допуске к проектным работам, которые оказывают влияние на безопасность объектов капитального строительства",
    "group": "licenses",
    "image": "/licenses/license-01.jpg",
    "thumb": "/licenses/license-01-thumb.jpg"
  },
  {
    "id": "license-02",
    "title": "Лицензия на деятельность по технической защите конфиденциальной информации ФСТЭК",
    "group": "licenses",
    "image": null,
    "thumb": null
  },
  {
    "id": "license-03",
    "title": "Лицензия на оказание услуг связи по передаче данных",
    "group": "licenses",
    "image": "/licenses/license-03.jpg",
    "thumb": "/licenses/license-03-thumb.jpg"
  },
  {
    "id": "license-04",
    "title": "Лицензия на осуществление деятельности по монтажу, техническому обслуживанию и ремонту средств обеспечения пожарной безопасности зданий и сооружений",
    "group": "licenses",
    "image": "/licenses/license-04.jpg",
    "thumb": "/licenses/license-04-thumb.jpg"
  },
  {
    "id": "license-05",
    "title": "Свидетельство о допуске к определенному виду работ, которые оказывают влияние на безопасность объектов капитального строительства",
    "group": "licenses",
    "image": "/licenses/license-05.jpg",
    "thumb": "/licenses/license-05-thumb.jpg"
  },
  {
    "id": "license-06",
    "title": "Сертификат партнёра ООО «Группа Индустриальных Технологий»",
    "group": "licenses",
    "image": "/licenses/license-06.jpg",
    "thumb": "/licenses/license-06-thumb.jpg"
  },
  {
    "id": "license-07",
    "title": "Лицензия на осуществление разработки, производства, распространения шифровальных (криптографических) средств, информационных систем и телекоммуникационных систем УФСБ РФ по Пермскому краю №0004709 от 05.03.2013 г.",
    "group": "licenses",
    "image": null,
    "thumb": null
  },
  {
    "id": "license-08",
    "title": "Лицензия на проведение работ, связанных с использованием сведений, составляющих государственную тайну УФСБ РФ по Пермскому краю",
    "group": "licenses",
    "image": null,
    "thumb": null
  },
  {
    "id": "license-09",
    "title": "Лицензия на проведение работ, связанных с созданием средств защиты информации ФСТЭК",
    "group": "licenses",
    "image": null,
    "thumb": null
  },
  {
    "id": "license-10",
    "title": "ЕАЭС KG417039.RU.02.06242 RUS приложение",
    "group": "licenses",
    "image": "/licenses/license-10.jpg",
    "thumb": "/licenses/license-10-thumb.jpg"
  },
  {
    "id": "license-11",
    "title": "ЕАЭС KG417039.RU.02.06242 RUS",
    "group": "licenses",
    "image": "/licenses/license-11.jpg",
    "thumb": "/licenses/license-11-thumb.jpg"
  },
  {
    "id": "license-12",
    "title": "Сводная ведомость результатов проведения специальной оценки условий труда 08 апреля 2024. Лист 1",
    "group": "sout",
    "image": "/licenses/license-12.jpg",
    "thumb": "/licenses/license-12-thumb.jpg"
  },
  {
    "id": "license-13",
    "title": "Сводная ведомость результатов проведения специальной оценки условий труда 08 апреля 2024. Лист 2",
    "group": "sout",
    "image": "/licenses/license-13.jpg",
    "thumb": "/licenses/license-13-thumb.jpg"
  },
  {
    "id": "license-14",
    "title": "Сводная ведомость результатов проведения специальной оценки условий труда 08 апреля 2024. Лист 3",
    "group": "sout",
    "image": "/licenses/license-14.jpg",
    "thumb": "/licenses/license-14-thumb.jpg"
  },
  {
    "id": "license-15",
    "title": "Сводная ведомость результатов проведения специальной оценки условий труда 08 апреля 2024. Лист 4",
    "group": "sout",
    "image": "/licenses/license-15.jpg",
    "thumb": "/licenses/license-15-thumb.jpg"
  },
  {
    "id": "license-16",
    "title": "Сводная ведомость результатов проведения специальной оценки условий труда 08 апреля 2024. Лист 5",
    "group": "sout",
    "image": "/licenses/license-16.jpg",
    "thumb": "/licenses/license-16-thumb.jpg"
  }
];
export const soutPdf = "/licenses/sout-2024.pdf";
