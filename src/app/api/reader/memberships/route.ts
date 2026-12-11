import { NextResponse } from 'next/server';
import { getAdmin, phoneFromRequest } from '@/lib/firebaseAdmin';
import { epaperSubId, epaperSite } from '@/lib/epaperSub';
import { adExpiryMs } from '@/lib/plans';
import { EPAPER_PORTALS } from '@/lib/epaperSub';
import { fallbackFor } from '@/lib/siteTheme';

/*
 * Logged-in pathak (reader) ki SAARI sadasyata ek jagah — profile menu me dikhane ke liye.
 * Bearer token zaroori. E-paper (har portal), विवाह (matrimony), विज्ञापन (ads/classifieds).
 * Sabse upar e-paper. Har item me kitne din baaki + renew link.
 */

const DAY = 864e5;
const toMs = (v: any) => (v?.toDate ? v.toDate().getTime() : v?.seconds ? v.seconds * 1000 : v ? new Date(v).getTime() || 0 : 0);
const daysLeft = (ms: number) => (ms === Infinity ? null : Math.ceil((ms - Date.now()) / DAY));

export async function GET(req: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: 'not-configured' }, { status: 503 });
  const phone = await phoneFromRequest(req);
  if (!phone) return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
  const { db } = admin;

  const items: any[] = [];

  try {
    const user = (await db.collection('users').doc(`u_${phone}`).get()).data();
    const emails = [user?.email, `${phone}@news.local`, `${phone}@newsapp.in`].filter(Boolean) as string[];

    // ── E-PAPER (har portal) ──
    const epaperDocs = new Map<string, any>();
    // by userPhone
    const byPhone = await db.collection('epaper_subscriptions').where('userPhone', '==', phone).limit(30).get();
    byPhone.docs.forEach((d) => epaperDocs.set(d.id, d.data()));
    // by email ({email}__{portal} aur purana {email})
    for (const e of emails) {
      for (const portal of EPAPER_PORTALS) {
        const id = epaperSubId(e, portal);
        if (!epaperDocs.has(id)) {
          const s = await db.collection('epaper_subscriptions').doc(id).get();
          if (s.exists) epaperDocs.set(id, s.data());
        }
      }
      if (!epaperDocs.has(e)) {
        const s = await db.collection('epaper_subscriptions').doc(e).get();
        if (s.exists) epaperDocs.set(e, s.data());
      }
    }
    for (const [, d] of epaperDocs) {
      const expMs = d?.status === 'active' ? toMs(d.expiresAt) : toMs(d?.expiresAt);
      if (!expMs) continue;
      const portal = epaperSite(d?.siteId || 'the-local-leader');
      items.push({
        type: 'epaper',
        label: 'ई-पेपर',
        sub: fallbackFor(portal).name,
        portal,
        expiresAt: new Date(expMs).toISOString(),
        daysLeft: daysLeft(expMs),
        renewHref: `/epaper?site=${portal}`,
      });
    }

    // ── विवाह (matrimony) ──
    const mem = (await db.collection('matrimony_members').doc(phone).get()).data();
    const memMs = toMs(mem?.expiresAt);
    if (memMs) {
      items.push({
        type: 'matrimony',
        label: 'विवाह सदस्यता',
        sub: mem?.planId || '',
        expiresAt: new Date(memMs).toISOString(),
        daysLeft: daysLeft(memMs),
        renewHref: '/matrimony',
      });
    }

    // ── विज्ञापन (ads + classifieds) — ek summary: kitne chalu, aur sabse jaldi khatam hone wale ke din ──
    let adCount = 0;
    let nextExpiryMs = Infinity;
    for (const col of ['ads', 'classifieds']) {
      const snap = await db.collection(col).where('advertiserPhone', '==', phone).limit(100).get();
      snap.docs.forEach((d) => {
        const expMs = adExpiryMs(d.data());
        if (expMs <= Date.now()) return; // expire ho chuka
        adCount++;
        if (expMs < nextExpiryMs) nextExpiryMs = expMs;
      });
    }
    if (adCount > 0) {
      items.push({
        type: 'ad',
        label: 'विज्ञापन',
        count: adCount,
        expiresAt: nextExpiryMs === Infinity ? null : new Date(nextExpiryMs).toISOString(),
        daysLeft: nextExpiryMs === Infinity ? null : daysLeft(nextExpiryMs),
        renewHref: '/advertiser/dashboard',
      });
    }
  } catch (e) {
    return NextResponse.json({ memberships: [], error: 'lookup-failed' });
  }

  // E-paper sabse upar, phir baaki
  const order: Record<string, number> = { epaper: 0, matrimony: 1, ad: 2 };
  items.sort((a, b) => (order[a.type] ?? 9) - (order[b.type] ?? 9) || (a.daysLeft ?? 1e9) - (b.daysLeft ?? 1e9));

  return NextResponse.json({ memberships: items });
}
