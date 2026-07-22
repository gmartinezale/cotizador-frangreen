const formatters = new Map<string, Intl.NumberFormat>();

export default function formatCurrency(
  value: number,
  locale = "es-CL",
  currency = "CLP",
) {
  const key = `${locale}-${currency}`;
  let formatter = formatters.get(key);

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
    formatters.set(key, formatter);
  }

  return formatter.format(value);
}
