// Coming-soon apps as a short list under each category's cards (設計書 3.3).
// Smaller than a card: image, name and one line. No link to the app; one X button for the list.
import type { App } from '../data.ts';
import type { RenderContext } from './context.ts';
import { escapeHtml, NEW_TAB, publicPath } from './html.ts';
import { loc, t } from './i18n.ts';
import { isMainCategory } from './order.ts';

function renderItem(app: App, ctx: RenderContext, categoryId: string): string {
  const name = escapeHtml(loc(app.name, ctx.lang));
  const media = app.image
    ? `<img class="coming-image" src="${escapeHtml(publicPath(app.image))}" width="800" height="420" alt="${escapeHtml(loc(app.imageAlt, ctx.lang))}" loading="lazy" decoding="async">`
    : `<div class="coming-image placeholder" role="img" aria-label="${escapeHtml(loc(app.imageAlt, ctx.lang))}"><span class="placeholder-name">${name}</span></div>`;
  return [
    `<li class="coming-item"${isMainCategory(app, categoryId) ? ` id="app-${escapeHtml(app.id)}"` : ''}>`,
    media,
    '<div class="coming-text">',
    `<p class="coming-name">${name}</p>`,
    `<p class="coming-tagline">${escapeHtml(loc(app.tagline, ctx.lang))}</p>`,
    '</div>',
    '</li>',
  ].join('');
}

export function renderComing(apps: App[], ctx: RenderContext, categoryId: string): string {
  if (apps.length === 0) return '';
  const headingId = `coming-${escapeHtml(categoryId)}`;
  return [
    `<div class="coming" role="group" aria-labelledby="${headingId}">`,
    `<h3 class="coming-heading" id="${headingId}">${escapeHtml(t(ctx.messages.coming.heading, { count: apps.length }))}</h3>`,
    `<ul class="coming-list">${apps.map((app) => renderItem(app, ctx, categoryId)).join('')}</ul>`,
    `<a class="btn btn--coming" href="${escapeHtml(ctx.site.author.xUrl)}"${NEW_TAB}>${escapeHtml(ctx.messages.card.comingAction)}</a>`,
    '</div>',
  ].join('');
}
