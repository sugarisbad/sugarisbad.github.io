import { CBR_RATE_URL, FALLBACK_USD_RATE, PRICING, type PriceItem } from './pricing';
import { t, type Locale } from '../i18n';

async function loadRate() {
  try {
    const res = await fetch(CBR_RATE_URL, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rate = data.Valute?.USD?.Value / data.Valute?.USD?.Nominal;
    if (!(Number.isFinite(rate) && rate > 0 && /^\d{4}-\d{2}-\d{2}T/.test(data.Date))) throw new Error('Invalid rate');
    return { rate, date: data.Date.slice(0, 10) as string };
  } catch {
    console.warn('Using the reference USD rate for English prices.');
    return { rate: FALLBACK_USD_RATE, date: '' };
  }
}

let snapshot: ReturnType<typeof loadRate> | undefined;
export function rateFor(locale: Locale) {
  return locale === 'en' ? (snapshot ??= loadRate()) : { rate: FALLBACK_USD_RATE, date: '' };
}

export const itemBySlug = new Map(PRICING.flatMap(group => group.items.map(item => [item.slug, item] as const)));
export const usd = (rub: number, rate: number) => Math.max(5, Math.ceil(rub / rate / 5) * 5);

export function priceLabel(item: PriceItem, locale: Locale, rate: number) {
  const calc = t(locale).servicesPage.calc;
  const amount = locale === 'ru' ? `${item.rub.toLocaleString('ru-RU')} ₽` : `$${usd(item.rub, rate).toLocaleString('en-US')}`;
  const unit = item.monthly ? calc.monthlySuffix : item.hourly ? calc.hourlySuffix : '';
  return `${item.from ? calc.fromPrefix : ''}${amount}${unit}`;
}

export function offerFor(item: PriceItem, locale: Locale, rate: number) {
  const amount = locale === 'ru' ? item.rub : usd(item.rub, rate);
  return {
    '@type': 'Offer',
    itemOffered: { '@type': 'Service', name: locale === 'ru' ? item.name_ru : item.name_en },
    priceSpecification: {
      '@type': 'UnitPriceSpecification',
      priceCurrency: locale === 'ru' ? 'RUB' : 'USD',
      [item.from ? 'minPrice' : 'price']: amount,
      unitCode: item.monthly ? 'MON' : item.hourly ? 'HUR' : undefined,
    },
  };
}
