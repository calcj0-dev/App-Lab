import type { App, Category, NewsItem } from '../data.ts';

export interface CategoryGroup {
  category: Category;
  apps: App[];
}

/**
 * Groups apps by category (site.json order), then within a category:
 * public before coming, each by `order` (設計書 5.1).
 * Categories with no apps are left out.
 */
export function groupApps(apps: App[], categories: Category[]): CategoryGroup[] {
  const statusRank = (a: App) => (a.status === 'public' ? 0 : 1);
  return [...categories]
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      category,
      apps: apps
        .filter((a) => a.category === category.id)
        .sort((a, b) => statusRank(a) - statusRank(b) || a.order - b.order),
    }))
    .filter((g) => g.apps.length > 0);
}

/** Newest first, at most `show` items (設計書 3.4). */
export function latestNews(items: NewsItem[], show: number): NewsItem[] {
  return [...items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, show);
}

/** How long a public app shows NEW after its latest news item (days, 設計書 3.3). */
export const NEW_DAYS = 14;

/** `YYYY-MM-DD` plus `days`, as `YYYY-MM-DD` (calendar dates, no time zone). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * The last day an app shows NEW, or null when it should not show it on `today`.
 * Uses the app's newest news item; only public apps get the badge.
 */
export function newUntil(app: App, items: NewsItem[], today: string): string | null {
  if (app.status !== 'public') return null;
  const dates = items.filter((i) => i.appId === app.id).map((i) => i.date);
  if (dates.length === 0) return null;
  const until = addDays(dates.sort().at(-1) as string, NEW_DAYS);
  return today <= until ? until : null;
}
