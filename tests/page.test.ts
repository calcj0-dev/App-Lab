// T-02〜T-06, T-09 (設計書 9.2) and the header.
import { describe, expect, it } from 'vitest';
import { loadData, type App, type PortalData } from '../src/data.ts';
import { renderCard } from '../src/render/card.ts';
import type { RenderContext } from '../src/render/context.ts';
import { escapeHtml } from '../src/render/html.ts';
import { t } from '../src/render/i18n.ts';
import { addDays, groupApps, latestNews, newUntil } from '../src/render/order.ts';
import { renderPage } from '../src/render/page.ts';
import { renderProfile } from '../src/render/profile.ts';
import { withUtm } from '../src/render/utm.ts';

const build = { version: '0.3.0', year: 2026, siteUrl: 'https://app-lab-rust.vercel.app/', today: '2026-12-21' };

function data(): PortalData {
  return structuredClone(loadData());
}

function ctx(d: PortalData): RenderContext {
  return { lang: 'ja', site: d.site, messages: d.messages };
}

const find = (d: PortalData, id: string): App => {
  const app = d.apps.find((a) => a.id === id);
  if (!app) throw new Error(`no app ${id}`);
  return app;
};

describe('header', () => {
  it('shows the site name and version', () => {
    const { body } = renderPage(data(), build);
    expect(body).toContain('<h1 class="site-name">Ted App Lab</h1>');
    expect(body).toContain('<span class="site-version">v0.3.0</span>');
  });
});

describe('T-02 withUtm', () => {
  const utm = { source: 'portal', medium: 'referral', campaign: 'ted_app_lab' };
  const q = 'utm_source=portal&utm_medium=referral&utm_campaign=ted_app_lab';

  it('adds UTM to a URL with no query', () => {
    expect(withUtm('https://tameru-lovat.vercel.app', utm, 'featured')).toBe(
      `https://tameru-lovat.vercel.app/?${q}&utm_content=featured`,
    );
  });

  it('keeps an existing query', () => {
    expect(withUtm('https://example.com/play?lang=en', utm, 'card')).toBe(
      `https://example.com/play?lang=en&${q}&utm_content=card`,
    );
  });

  it('keeps the hash after the query', () => {
    expect(withUtm('https://example.com/#top', utm, 'card')).toBe(`https://example.com/?${q}&utm_content=card#top`);
  });

  it('is applied to app links in the page, with featured/card', () => {
    const { body } = renderPage(data(), build);
    expect(body).toContain(escapeHtml(`https://tameru-lovat.vercel.app/?${q}&utm_content=featured`));
    expect(body).toContain(escapeHtml(`https://building-chase.vercel.app/?${q}&utm_content=card`));
  });

  it('is not applied to X and note links', () => {
    const { body } = renderPage(data(), build);
    expect(body).not.toMatch(/x\.com\/shooojp19\?/);
    expect(body).not.toMatch(/note\.com\/teddd19\?/);
  });
});

describe('T-03 ordering', () => {
  it('groups by category, then public before coming, then by order', () => {
    const d = data();
    const groups = groupApps(d.apps, d.site.categories);
    expect(groups.map((g) => g.category.id)).toEqual(['tool', 'money-game', 'board-game', 'game']);
    expect(groups[0].apps.map((a) => a.id)).toEqual(['tameru', 'kabukura-nengajo', 'true-hourly-wage']);
    expect(groups[1].apps.map((a) => a.id)).toEqual([
      'trader-vs-autopilot',
      'takarakuji-gacha',
      'portfolio-pals',
      'tiny-gold-bar',
      'dont-switch',
      'clink-to-rich',
      'life-wealth',
      'stock-price-maker',
      'pension-office',
    ]);
    expect(groups[2].apps.map((a) => a.id)).toEqual([
      'fortune-cat-lineup',
      'octopus-brothers',
      'no-copycat-chess',
      'foothold-chess',
      'penguin-stop',
      'greedy-caravan',
    ]);
    expect(groups[3].apps.map((a) => a.id)).toEqual(['city-chase', 'nagatacho-politics', 'sketch-japan-47']);
    expect(d.apps.every((a) => a.categories.length === 1)).toBe(true);
  });

  it('moves a coming app up when it becomes public', () => {
    const d = data();
    Object.assign(find(d, 'stock-price-maker'), { status: 'public', url: 'https://example.com' });
    const money = groupApps(d.apps, d.site.categories)[1].apps.map((a) => a.id);
    expect(money.slice(5, 8)).toEqual(['stock-price-maker', 'clink-to-rich', 'life-wealth']);
  });

  it('renders sections in that order', () => {
    const { body } = renderPage(data(), build);
    const positions = ['id="category-tool"', 'id="category-money-game"', 'id="category-board-game"', 'id="category-game"', 'id="news-heading"'].map((s) => body.indexOf(s));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });
});

describe('T-04 coming cards', () => {
  it('has no open button, and links to X instead', () => {
    const d = data();
    const html = renderCard(find(d, 'life-wealth'), ctx(d));
    expect(html).not.toContain(d.messages.card.open + '<');
    expect(html).toContain('準備中');
    expect(html).toContain(`<a class="btn btn--coming" href="https://x.com/shooojp19" target="_blank" rel="noopener">公開したら X でお知らせします</a>`);
  });

  it('a coming card with an image shows it without a link, with the 準備中 badge', () => {
    const d = data();
    const html = renderCard(find(d, 'life-wealth'), ctx(d));
    expect(html).toContain('<div class="card-media"><img class="card-image" src="/images/life-wealth.webp"');
    expect(html).not.toContain('<a class="card-media"');
    expect(html).toContain('badge--coming');
  });

  it('public cards have the open button', () => {
    const d = data();
    const html = renderCard(find(d, 'city-chase'), ctx(d));
    expect(html).toContain('>開く</a>');
    expect(html).not.toContain('btn--coming');
  });

  it('the featured card uses shortName in its button', () => {
    const d = data();
    expect(renderCard(find(d, 'tameru'), ctx(d))).toContain('>TAMERU を使ってみる</a>');
  });

  it('falls back to name when shortName is missing', () => {
    const d = data();
    const app = find(d, 'tameru');
    delete app.shortName;
    expect(renderCard(app, ctx(d))).toContain('>TAMERU（タメル） を使ってみる</a>');
  });
});

describe('T-05 optional parts', () => {
  it('omits notice and note link when empty', () => {
    const d = data();
    const html = renderCard(find(d, 'city-chase'), ctx(d));
    expect(html).not.toContain('card-notice');
    expect(html).not.toContain('card-note');
  });

  it('shows notice and the first note when present', () => {
    const d = data();
    const app = find(d, 'trader-vs-autopilot');
    app.notes = [
      { title: { ja: '一本目' }, url: 'https://note.com/teddd19/n/a' },
      { title: { ja: '二本目' }, url: 'https://note.com/teddd19/n/b' },
    ];
    const html = renderCard(app, ctx(d));
    expect(html).toContain('<p class="card-notice">ゲームであり、投資助言ではありません。相場は架空です。</p>');
    expect(html).toContain('href="https://note.com/teddd19/n/a"');
    expect(html).not.toContain('https://note.com/teddd19/n/b');
  });

  it('uses a CSS placeholder when there is no image, and <img> when there is', () => {
    const d = data();
    const coming = find(d, 'life-wealth');
    coming.image = null;
    expect(renderCard(coming, ctx(d))).toContain('class="card-image placeholder"');
    const html = renderCard(find(d, 'city-chase'), ctx(d));
    expect(html).toContain('<img class="card-image" src="/images/city-chase.webp" width="800" height="420"');
    expect(html).toContain('loading="lazy"');
  });

  it('does not lazy-load the featured image', () => {
    const d = data();
    const app = find(d, 'tameru');
    app.image = 'images/tameru.webp';
    expect(renderCard(app, ctx(d))).not.toContain('loading="lazy"');
  });
});

describe('T-06 news', () => {
  it('shows the newest `show` items, newest first', () => {
    const items = [
      { date: '2026-10-08', appId: null, text: { ja: 'a' } },
      { date: '2026-11-11', appId: null, text: { ja: 'd' } },
      { date: '2026-10-26', appId: null, text: { ja: 'c' } },
      { date: '2026-10-18', appId: null, text: { ja: 'b' } },
    ];
    expect(latestNews(items, 3).map((i) => i.text.ja)).toEqual(['d', 'c', 'b']);
  });

  it('formats the date', () => {
    const d = data();
    d.news.items.unshift({ date: '2099-01-05', appId: null, text: { ja: 'x' } });
    expect(renderPage(d, build).body).toContain('<time datetime="2099-01-05">2099/01/05</time>');
  });
});

describe('footer', () => {
  it('fills year and X handle into the copyright', () => {
    const { body } = renderPage(data(), build);
    expect(body).toContain('© 2026 Ted（@shooojp19）');
    expect(body).toContain('このサイトで紹介しているツール・ゲームは、投資助言ではありません。');
  });

  it('has no GitHub link', () => {
    expect(renderPage(data(), build).body).not.toContain('github.com');
  });
});

describe('T-09 referrer', () => {
  it('no link drops the referrer', () => {
    const { head, body } = renderPage(data(), build);
    expect(head + body).not.toContain('noreferrer');
    expect(head + body).not.toContain('no-referrer');
  });

  it('every link to another site opens in a new tab with rel="noopener" only', () => {
    const { body } = renderPage(data(), build);
    const links = (body.match(/<a [^>]*>/g) ?? []).filter((a) => !a.includes('href="#'));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link).toContain(' target="_blank" rel="noopener"');
  });
});

describe('escaping and placeholders', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
  });

  it('escapes data text in the page', () => {
    const d = data();
    find(d, 'city-chase').tagline.ja = '<script>';
    expect(renderPage(d, build).body).toContain('&lt;script&gt;');
  });

  it('t() leaves unknown placeholders', () => {
    expect(t('{a}-{b}', { a: 1 })).toBe('1-{b}');
  });
});

describe('profile avatar', () => {
  it('shows the X icon when site.json has one', () => {
    const d = data();
    d.site.author.avatar = 'images/avatar.webp';
    expect(renderProfile(ctx(d))).toContain('<img class="avatar" src="/images/avatar.webp" width="56" height="56" alt="">');
  });

  it('falls back to the first letter of the display name', () => {
    const d = data();
    d.site.author.avatar = null;
    expect(renderProfile(ctx(d))).toContain('<span class="avatar avatar--fallback" aria-hidden="true">T</span>');
  });
});

describe('table of contents', () => {
  it('links to each category with its number of public apps, then the news', () => {
    const { body } = renderPage(data(), build);
    const toc = body.slice(body.indexOf('<nav class="toc"'), body.indexOf('</nav>'));
    expect(toc).toContain('aria-label="このページの見出し"');
    expect(toc).toContain('href="#category-tool">ツール<span class="toc-count">2</span>');
    expect(toc).toContain('href="#category-money-game">お金のゲーム<span class="toc-count">6</span>');
    expect(toc).toContain('href="#category-game">いろいろなゲーム<span class="toc-count">3</span>');
    expect(toc).toContain('href="#category-board-game">ボードゲーム<span class="toc-count">1</span>');
    expect(toc).toContain('href="#news-heading">お知らせ</a>');
    expect(toc).not.toContain('target=');
  });

  it('sits between the profile and the first category', () => {
    const { body } = renderPage(data(), build);
    const at = ['class="profile"', 'class="toc"', 'id="category-tool"'].map((s) => body.indexOf(s));
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });
});

describe('coming list', () => {
  it('lists coming apps after the cards, small and without links to the app', () => {
    const { body } = renderPage(data(), build);
    const money = body.slice(body.indexOf('id="category-money-game"'), body.indexOf('id="category-board-game"'));
    const list = money.slice(money.indexOf('<div class="coming"'));
    expect(money.indexOf('<div class="cards">')).toBeLessThan(money.indexOf('<div class="coming"'));
    expect(list).toContain('<h3 class="coming-heading" id="coming-money-game">もうすぐ公開（3）</h3>');
    expect(list).toContain('<li class="coming-item" id="app-life-wealth"><img class="coming-image" src="/images/life-wealth.webp"');
    expect(list).toContain('<p class="coming-name">年金運用課へようこそ</p>');
    expect(list).not.toContain('株クラ年賀状メーカー');
    expect((list.match(/<a /g) ?? []).length).toBe(1);
    expect(list).toContain('href="https://x.com/shooojp19" target="_blank" rel="noopener">公開したら X でお知らせします</a>');
    expect(body).not.toContain('<article class="card card--coming"');
  });

  it('is left out when a category has no coming apps', () => {
    const { body } = renderPage(data(), build);
    const games = body.slice(body.indexOf('id="category-game"'), body.indexOf('id="news-heading"'));
    expect(games).toContain('class="cards"');
    expect(games).not.toContain('class="coming"');
  });

  it('shows only the list when every app in a category is coming', () => {
    const d = data();
    for (const id of ['city-chase', 'nagatacho-politics', 'sketch-japan-47']) Object.assign(find(d, id), { status: 'coming', url: null });
    const { body } = renderPage(d, build);
    const games = body.slice(body.indexOf('id="category-game"'), body.indexOf('id="news-heading"'));
    expect(games).not.toContain('class="cards"');
    expect(games).toContain('もうすぐ公開（3）');
  });
});

describe('several categories', () => {
  const section = (body: string, id: string, next: string) => body.slice(body.indexOf(`id="category-${id}"`), body.indexOf(next));
  // The real data lists each app once (2026-12-31); these build their own overlap.
  const overlap = () => {
    const d = data();
    find(d, 'city-chase').categories.push({ id: 'board-game', order: 9 });
    find(d, 'life-wealth').categories.push({ id: 'board-game', order: 10 });
    return d;
  };

  it('shows an app in each of its categories', () => {
    const { body } = renderPage(overlap(), build);
    const games = section(body, 'game', 'id="news-heading"');
    const board = section(body, 'board-game', 'id="category-game"');
    expect(games).toContain('<h3 class="card-name">シティチェイス（City Chase）</h3>');
    expect(board).toContain('<h3 class="card-name">シティチェイス（City Chase）</h3>');
    expect(board).toContain('<p class="coming-name">LIFE &amp; WEALTH</p>');
    expect(board).toContain('もうすぐ公開（6）');
    expect(body).toContain('ボードゲーム<span class="toc-count">2</span>');
  });

  it('puts the app-<id> anchor only in the main (first) category, so ids stay unique', () => {
    const { body } = renderPage(overlap(), build);
    expect(section(body, 'game', 'id="news-heading"')).toContain('id="app-city-chase"');
    expect(section(body, 'money-game', 'id="category-board-game"')).toContain('id="app-life-wealth"');
    const board = section(body, 'board-game', 'id="category-game"');
    expect(board).not.toContain('id="app-city-chase"');
    expect(board).not.toContain('id="app-life-wealth"');
    expect(board).toContain('id="app-octopus-brothers"');
    const ids = [...body.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBe(new Set(ids).size);
  });

  it('lists an app once in the structured data', () => {
    const { head } = renderPage(overlap(), build);
    expect(head.match(/"name":"シティチェイス（City Chase）"/g)?.length).toBe(1);
  });
});

describe('NEW badge', () => {
  it('adds days across months and years', () => {
    expect(addDays('2026-12-12', 14)).toBe('2026-12-26');
    expect(addDays('2026-12-25', 14)).toBe('2027-01-08');
  });

  it('lasts 14 days from the app\'s newest news item, for public apps only', () => {
    const d = data();
    const clink = find(d, 'clink-to-rich');
    expect(newUntil(clink, d.news.items, '2026-12-12')).toBe('2026-12-26');
    expect(newUntil(clink, d.news.items, '2026-12-26')).toBe('2026-12-26');
    expect(newUntil(clink, d.news.items, '2026-12-27')).toBeNull();
    expect(newUntil(find(d, 'life-wealth'), d.news.items, '2026-12-21')).toBeNull();
    expect(newUntil(find(d, 'nagatacho-politics'), d.news.items, '2026-12-21')).toBeNull();
  });

  it('is shown on new cards with its last day, and not on older ones', () => {
    const d = data();
    d.news.items = [
      { date: '2026-12-12', appId: 'clink-to-rich', text: { ja: 'a' } },
      { date: '2026-11-28', appId: 'dont-switch', text: { ja: 'b' } },
    ];
    const { body } = renderPage(d, build);
    expect(body).toContain('<span class="badge badge--new" data-new-until="2026-12-26">NEW</span>');
    expect((body.match(/badge--new/g) ?? []).length).toBe(1);
    const old = renderPage(d, { ...build, today: '2027-02-01' }).body;
    expect(old).not.toContain('badge--new');
  });
});
