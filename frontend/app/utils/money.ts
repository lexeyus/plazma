const RUBLE_FORMAT = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  currencyDisplay: "symbol",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/** Format integer kopecks as a Russian ruble amount, e.g. 13178600 → «131 786 ₽». */
export function formatKopecks(kopecks: number | null | undefined): string {
  if (kopecks === null || kopecks === undefined) return "—";
  return RUBLE_FORMAT.format(kopecks / 100).replace(/\u00A0/g, " ");
}

export function pluralizeRu(count: number, forms: [string, string, string]): string {
  const absolute = Math.abs(count) % 100;
  const last = absolute % 10;
  if (absolute > 10 && absolute < 20) return forms[2];
  if (last === 1) return forms[0];
  if (last >= 2 && last <= 4) return forms[1];
  return forms[2];
}

export function positionWord(count: number): string {
  return `${count} ${pluralizeRu(count, ["позиция", "позиции", "позиций"])}`;
}

export function formatDocRevision(revision: number): string {
  return revision === 0 ? "исходная редакция" : `редакция ${revision}`;
}
