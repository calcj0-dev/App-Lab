// The only script on the page: Vercel Analytics (page views, referrers; no cookies),
// and hiding NEW badges whose last day has passed since the page was built (設計書 3.3).
import { inject } from '@vercel/analytics';
import './style.css';

inject();

const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
for (const badge of document.querySelectorAll<HTMLElement>('[data-new-until]')) {
  if (today > (badge.dataset.newUntil ?? '')) badge.remove();
}
