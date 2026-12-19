export const rub = v => (v == null || isNaN(v) ? '—' : Math.round(v).toLocaleString('ru-RU').replace(/ /g, ' ') + ' ₽');
export const pct = v => (v == null || isNaN(v) ? '—' : (v > 0 ? '+' : '') + Math.round(v * 100) + '%');
export const unitLabel = (u, t) => (u ? (u.per === '100g' ? t('per100g') : t('perPc')) : '');
export const unitPrice = (u, t) => (u ? rub(u.v) + ' / ' + unitLabel(u, t) : '—');
export const sizeText = (s, lang) => {
  if (!s) return '—';
  const g = lang === 'ru' ? 'г' : 'գ', pc = lang === 'ru' ? 'шт' : 'հատ';
  const parts = [];
  if (s.count && s.count > 1) parts.push(s.count + ' ' + pc + (s.unitG ? ' × ' + s.unitG + ' ' + g : ''));
  if (s.totalG) parts.push((s.count > 1 && s.unitG ? '= ' : '') + Math.round(s.totalG) + ' ' + g);
  return parts.join(' ') || (lang === 'ru' ? 'вес не указан' : 'քաշը նշված չէ');
};
export const wbUrl = id => 'https://www.wildberries.ru/catalog/' + encodeURIComponent(id) + '/detail.aspx';
export const VERD = { direct: '✅', disputed: '⚠️', indirect: '🟡', no: '❌' };
