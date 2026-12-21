// Data -> HTML strings for the whole page. Runs only at build time (called from the Vite plugin).
import { DEFAULT_LANG, type PortalData } from '../data.ts';
import { renderCard } from './card.ts';
import { renderComing } from './coming.ts';
import type { RenderContext } from './context.ts';
import { renderFooter } from './footer.ts';
import { renderHead } from './head.ts';
import { escapeHtml } from './html.ts';
import { t } from './i18n.ts';
import { renderNews } from './news.ts';
import { groupApps, isMainCategory, newUntil, type CategoryGroup } from './order.ts';
import { renderProfile } from './profile.ts';

export interface BuildInfo {
  version: string;
  year: number;
  /** Absolute site URL ending with "/" (VITE_SITE_URL). */
  siteUrl: string;
  /** Google Search Console HTML-tag value; omitted when empty. */
  gscVerification?: string;
  /** Build date (`YYYY-MM-DD`), for the NEW badge. */
  today: string;
}

export interface RenderedPage {
  head: string;
  body: string;
}

export function renderHeader(ctx: RenderContext, version: string): string {
  const { site } = ctx.messages;
  return [
    '<header class="site-header">',
    `<h1 class="site-name">${escapeHtml(site.name)}</h1>`,
    `<span class="site-version">${escapeHtml(t(site.version, { version }))}</span>`,
    '</header>',
  ].join('');
}

/** Links to each category and the news, with the number of public apps (設計書 3.2). */
export function renderToc(groups: CategoryGroup[], ctx: RenderContext): string {
  const headings = ctx.messages.categories as Record<string, string>;
  const items = groups.map(({ category, apps }) => {
    const count = apps.filter((a) => a.status === 'public').length;
    const id = escapeHtml(category.id);
    return `<li><a class="toc-link" href="#category-${id}">${escapeHtml(headings[category.id] ?? category.id)}<span class="toc-count">${count}</span></a></li>`;
  });
  items.push(`<li><a class="toc-link" href="#news-heading">${escapeHtml(ctx.messages.news.heading)}</a></li>`);
  return `<nav class="toc" aria-label="${escapeHtml(ctx.messages.toc.label)}"><ul class="toc-list">${items.join('')}</ul></nav>`;
}

export function renderPage(data: PortalData, build: BuildInfo): RenderedPage {
  const ctx: RenderContext = { lang: DEFAULT_LANG, site: data.site, messages: data.messages };
  const headings = data.messages.categories as Record<string, string>;
  const groups = groupApps(data.apps, data.site.categories);

  const sections = groups
    .map(({ category, apps }) => {
      const open = apps.filter((a) => a.status === 'public');
      const coming = apps.filter((a) => a.status !== 'public');
      const cards = open
        .map((app) => renderCard(app, ctx, {
          newUntil: newUntil(app, data.news.items, build.today),
          anchor: isMainCategory(app, category.id),
        }))
        .join('');
      return [
        `<section class="section category category--${escapeHtml(category.id)}" aria-labelledby="category-${escapeHtml(category.id)}">`,
        `<h2 class="section-heading" id="category-${escapeHtml(category.id)}">${escapeHtml(headings[category.id] ?? category.id)}</h2>`,
        cards ? `<div class="cards">${cards}</div>` : '',
        renderComing(coming, ctx, category.id),
        '</section>',
      ].join('');
    })
    .join('');

  const body = [
    renderHeader(ctx, build.version),
    '<main class="page">',
    renderProfile(ctx),
    renderToc(groups, ctx),
    sections,
    renderNews(data.news, ctx),
    '</main>',
    renderFooter(ctx, build.year),
  ].join('');

  return {
    head: renderHead(data, { siteUrl: build.siteUrl, gscVerification: build.gscVerification }),
    body,
  };
}
