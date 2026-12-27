export const $ = i => document.getElementById(i);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (v, c = 1) => v === null || v === undefined ? '–' : v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
export const inteiro = v => v === null || v === undefined ? '–' : Math.round(v).toLocaleString('pt-BR');
export const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
export function dia(iso, hora = false) { if (!iso) return ''; const d = new Date(iso); return Number.isNaN(+d) ? '' : d.toLocaleString('pt-BR', hora ? { dateStyle: 'short', timeStyle: 'short' } : { dateStyle: 'short' }); }

export const noEscuro = () => { const d = document.documentElement.dataset, t = d.theme; return d.gaiaTema ? d.gaiaTema === 'escuro' : t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
