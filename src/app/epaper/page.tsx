'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Footer from '@/components/Footer';
import { AdInline, AdLayout } from '@/components/SiteAds';
import { daysShort, epaperPlans } from '@/lib/pricing';
import { usePricing } from '@/lib/usePricing';
import { fallbackFor, logoFor } from '@/lib/siteTheme';
import { epaperSite, epaperSubId, hasEpaper, isActiveForSite } from '@/lib/epaperSub';
import { confirmPayment } from '@/lib/payments';
import { authFetch, legacyFallback } from '@/lib/phoneAuth';

interface EPaperEdition {
  id: string;
  cityName: string;
  editionName: string;
  date: string;
  thumbnailUrl: string;
  pdfUrl: string;
  hasPdf: boolean; // PDF hai (link server deta hai)
  pages: string[];
  totalPages: number;
}

const FALLBACK_COVER = 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=700';

// Admin YYYY-MM-DD save karta hai, portal par DD-MM-YYYY dikhao
const formatEditionDate = (d: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : d;
};

// Sorting ke liye DD-MM-YYYY ko bhi YYYY-MM-DD me badlo
const sortableDate = (d: string) => {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(d);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : d;
};

// Plans lib/plans me — server bhi isi rakam se payment jaanchta hai

const RAZORPAY_KEY = 'rzp_test_TZSA6UoKATong0';

/* ------------------------------------------------------------------ */
/*  Styles (sirf design — koi logic nahi)                              */
/* ------------------------------------------------------------------ */
const EP_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600;700;800&family=Noto+Serif+Devanagari:wght@600;700;800&display=swap');

.ep-root{
  --brand:#ea580c; --ink:#14110f; --paper:#faf7f2; --line:#e7e1d8; --muted:#6b645c;
  min-height:100vh; background:var(--paper); color:var(--ink);
  font-family:'Mukta',system-ui,-apple-system,sans-serif; -webkit-font-smoothing:antialiased;
}
.ep-root *{box-sizing:border-box}
.ep-serif{font-family:'Noto Serif Devanagari',Georgia,serif}

/* Buttons */
.ep-btn{border:0;cursor:pointer;font-family:inherit;font-weight:700;transition:transform .15s ease,box-shadow .2s ease,background .2s ease,opacity .2s ease}
.ep-btn:active:not(:disabled){transform:scale(.97)}
.ep-btn:focus-visible,.ep-chip:focus-visible,.ep-plan:focus-visible,.ep-cover:focus-visible{outline:3px solid var(--brand);outline-offset:2px}

/* Header */
.ep-topbar{height:4px;background:var(--brand)}
.ep-header{position:sticky;top:0;z-index:50;background:rgba(250,247,242,.92);backdrop-filter:saturate(1.4) blur(12px);-webkit-backdrop-filter:saturate(1.4) blur(12px);border-bottom:1px solid var(--line)}
.ep-header-in{max-width:1200px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px}
.ep-brand{display:flex;align-items:center;gap:11px;min-width:0;text-decoration:none;color:inherit}
/* Baaki sab pages jaisa logo (PortalLogo): bina dabbe ke, 54px, poora logo dikhe */
.ep-logo{height:54px;width:auto;max-width:140px;object-fit:contain;border-radius:6px;flex-shrink:0;display:block;mix-blend-mode:multiply}
.ep-title{font-weight:800;font-size:19px;line-height:1.3;padding:2px 0;margin:-2px 0}
.ep-sub{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:6px}
.ep-live{width:7px;height:7px;border-radius:50%;background:#16a34a;box-shadow:0 0 0 3px rgba(22,163,74,.18)}
.ep-actions{display:flex;align-items:center;gap:6px;flex-shrink:0}
.ep-cta{background:var(--brand);color:#fff;padding:10px 16px;font-size:13.5px;border-radius:999px;box-shadow:0 8px 20px -10px var(--brand)}
.ep-cta:hover{box-shadow:0 10px 24px -8px var(--brand)}
.ep-vip{display:inline-flex;align-items:center;gap:6px;background:#ecfdf3;color:#067647;border:1px solid #abefc6;padding:7px 13px;border-radius:999px;font-size:12.5px;font-weight:700;white-space:nowrap}
.ep-home{font-size:13.5px;color:var(--muted);text-decoration:none;font-weight:600;padding:9px 10px;border-radius:10px;white-space:nowrap}
.ep-home:hover{color:var(--ink);background:#f0ebe3}

/* Main */
.ep-main{padding:20px 0 56px}

/* Hero */
.ep-hero{position:relative;overflow:hidden;background:var(--ink);color:#fff;border-radius:22px;padding:32px;display:grid;grid-template-columns:1.35fr 1fr;gap:28px;align-items:center;margin-bottom:32px}
.ep-hero::before{content:'';position:absolute;width:420px;height:420px;right:-140px;top:-180px;border-radius:50%;background:radial-gradient(circle,var(--brand) 0%,transparent 65%);opacity:.35;pointer-events:none}
.ep-hero > *{position:relative}
.ep-kicker{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;letter-spacing:.08em;color:#fff;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.15);padding:5px 12px;border-radius:999px;margin-bottom:14px}
.ep-hero h2{font-size:30px;line-height:1.35;margin:0 0 10px;font-weight:800}
.ep-hero p{margin:0 0 22px;color:#d6cfc6;font-size:15.5px;line-height:1.6}
.ep-hero-cta{background:var(--brand);color:#fff;padding:13px 24px;font-size:15px;border-radius:12px}
.ep-hero-cta:hover{filter:brightness(1.08)}
.ep-hero-plans{display:grid;gap:12px}
.ep-mini{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:16px 18px;display:flex;justify-content:space-between;align-items:center;gap:12px}
.ep-mini-name{font-weight:700;font-size:14.5px}
.ep-mini-desc{font-size:12.5px;color:#b8b0a6;margin-top:2px}
.ep-mini-price{font-size:26px;font-weight:800;color:#fff;white-space:nowrap}

/* Section */
.ep-sec{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;border-bottom:2px solid var(--ink);padding-bottom:10px;margin-bottom:14px}
.ep-sec h3{font-size:24px;margin:0;font-weight:800;line-height:1.3}
.ep-count{font-size:13px;color:var(--muted);white-space:nowrap}

/* City chips */
.ep-chips{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 16px;margin:0 -2px 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.ep-chips::-webkit-scrollbar{display:none}
.ep-chip{flex-shrink:0;padding:8px 18px;border-radius:999px;border:1px solid var(--line);background:#fff;color:#4a443e;font-size:14px;font-weight:600;cursor:pointer;font-family:inherit;transition:all .2s ease}
.ep-chip:hover{border-color:#cfc6ba}
.ep-chip.on{background:var(--brand);border-color:var(--brand);color:#fff;box-shadow:0 6px 16px -8px var(--brand)}

/* Grid + Cards */
.ep-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:24px}
.ep-card{display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:18px;padding:12px;transition:transform .25s ease,box-shadow .25s ease}
.ep-card:hover{transform:translateY(-4px);box-shadow:0 22px 44px -24px rgba(20,17,15,.4)}
.ep-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:2px 4px 10px}
.ep-city{font-weight:800;font-size:17px;line-height:1.3}
.ep-edname{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:55%}
.ep-cover{position:relative;aspect-ratio:3/4;border-radius:10px;overflow:hidden;background:#efe9e0;cursor:pointer;border:1px solid var(--line);box-shadow:5px 5px 0 -1px #fff,5px 5px 0 0 var(--line),10px 10px 0 -1px #fff,10px 10px 0 0 var(--line);margin-right:10px;margin-bottom:10px}
.ep-cover img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s ease}
.ep-card:hover .ep-cover img{transform:scale(1.04)}
.ep-lock{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:linear-gradient(180deg,rgba(20,17,15,.1) 0%,rgba(20,17,15,.78) 100%);color:#fff;text-align:center;padding:12px}
.ep-lock-ic{width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.16);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:grid;place-items:center;font-size:20px;border:1px solid rgba(255,255,255,.3)}
.ep-lock-t{font-size:13px;font-weight:700}
.ep-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12.5px;color:var(--muted);padding:6px 4px 0}
.ep-meta b{color:var(--ink);font-weight:600}
.ep-read{margin-top:12px;width:100%;padding:12px;border-radius:12px;font-size:14.5px;color:#fff}
.ep-read.dark{background:var(--ink)}
.ep-read.dark:hover{background:#2a2522}
.ep-read.brand{background:var(--brand)}
.ep-read.brand:hover{filter:brightness(1.07)}

.ep-dl-card{margin-top:8px;width:100%;padding:10px;border-radius:12px;font-size:13.5px;background:#fff;color:var(--ink);border:1.5px solid var(--line)}
.ep-dl-card:hover:not(:disabled){border-color:var(--brand);color:var(--brand)}
.ep-dl-card:disabled{opacity:.5;cursor:not-allowed}

.ep-empty{text-align:center;padding:56px 16px;border:1.5px dashed var(--line);border-radius:18px;color:var(--muted);background:#fff}
.ep-empty-ic{font-size:34px;margin-bottom:8px}

.ep-foot{text-align:center;color:var(--muted);font-size:12.5px;padding:24px 16px 32px;border-top:1px solid var(--line)}

/* Reader */
.ep-reader{position:fixed;inset:0;z-index:1000;background:#0d0b0a;display:flex;flex-direction:column;animation:epFade .2s ease}
.ep-rbar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;padding-top:calc(10px + env(safe-area-inset-top));background:#171412;color:#fff;border-bottom:1px solid #2a2522}
.ep-rtitle{min-width:0}
.ep-rtitle strong{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ep-rtitle small{display:block;color:#a39a90;font-size:12px}
.ep-rbtns{display:flex;gap:8px;flex-shrink:0}
.ep-dl{background:#2a2522;color:#fff;padding:9px 14px;font-size:13.5px;border-radius:10px;border:1px solid #3a332f;white-space:nowrap}
.ep-dl:hover:not(:disabled){background:#3a332f}
.ep-dl:disabled{opacity:.4;cursor:not-allowed}
.ep-close{background:#ef4444;color:#fff;padding:9px 16px;font-size:13.5px;border-radius:10px;flex-shrink:0}
.ep-close:hover{background:#dc2626}
.ep-rstage{flex:1;overflow:auto;display:flex;justify-content:center;align-items:flex-start;padding:18px 12px}
.ep-rstage img{width:100%;max-width:920px;height:auto;background:#fff;border-radius:4px;box-shadow:0 24px 70px rgba(0,0,0,.55)}
.ep-pdf{flex:1;width:100%;border:0;background:#fff}
.ep-rnav{display:flex;align-items:center;justify-content:center;gap:12px;padding:12px 16px;padding-bottom:calc(12px + env(safe-area-inset-bottom));background:#171412;border-top:1px solid #2a2522}
.ep-nav{background:#2a2522;color:#fff;padding:11px 22px;border-radius:12px;font-size:14.5px;min-width:104px}
.ep-nav:hover:not(:disabled){background:#3a332f}
.ep-nav:disabled{opacity:.35;cursor:not-allowed}
.ep-pageno{color:#fff;font-weight:700;font-size:15px;min-width:72px;text-align:center;font-variant-numeric:tabular-nums}
.ep-pageno span{color:#a39a90;font-weight:500}

/* Paywall */
.ep-overlay{position:fixed;inset:0;background:rgba(13,11,10,.62);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;animation:epFade .2s ease}
.ep-sheet{background:#fff;border-radius:22px;max-width:450px;width:100%;padding:26px;max-height:92vh;overflow:auto;animation:epUp .28s cubic-bezier(.2,.8,.2,1);box-shadow:0 30px 80px -20px rgba(0,0,0,.45)}
.ep-grab{display:none;width:44px;height:5px;border-radius:999px;background:#e2dcd3;margin:-6px auto 14px}
.ep-sheet-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.ep-sheet h3{font-size:21px;margin:0;font-weight:800;line-height:1.35}
.ep-x{background:#f3efe9;width:36px;height:36px;border-radius:50%;font-size:14px;color:#4a443e;flex-shrink:0;display:grid;place-items:center}
.ep-x:hover{background:#e9e3da}
.ep-sheet-sub{color:var(--muted);font-size:14px;margin:6px 0 22px;line-height:1.5}
.ep-plans{display:grid;gap:14px}
.ep-plan{position:relative;display:flex;align-items:center;gap:14px;border:2px solid var(--line);border-radius:16px;padding:16px;cursor:pointer;background:#fff;transition:border-color .2s ease,background .2s ease}
.ep-plan:hover{border-color:#d6cdc1}
.ep-plan.on{border-color:var(--brand);background:color-mix(in srgb,var(--brand) 6%,#fff)}
.ep-radio{width:22px;height:22px;border-radius:50%;border:2px solid #cfc8bf;flex-shrink:0;display:grid;place-items:center;transition:border-color .2s}
.ep-plan.on .ep-radio{border-color:var(--brand)}
.ep-plan.on .ep-radio::after{content:'';width:11px;height:11px;border-radius:50%;background:var(--brand)}
.ep-plan-body{min-width:0;flex:1}
.ep-plan-name{font-weight:700;font-size:15px;line-height:1.35}
.ep-plan-desc{font-size:12.5px;color:var(--muted);margin-top:3px;line-height:1.45}
.ep-plan-price{font-weight:800;font-size:24px;color:var(--brand);white-space:nowrap}
.ep-badge{position:absolute;top:-11px;right:16px;background:var(--ink);color:#fff;font-size:11px;font-weight:700;padding:3px 11px;border-radius:999px}
.ep-pay{width:100%;margin-top:22px;background:var(--brand);color:#fff;padding:15px;border-radius:14px;font-size:16px;box-shadow:0 12px 24px -12px var(--brand)}
.ep-pay:hover:not(:disabled){filter:brightness(1.06)}
.ep-pay:disabled{opacity:.7;cursor:not-allowed}
.ep-secure{text-align:center;font-size:12.5px;color:var(--muted);margin-top:12px}

@keyframes epFade{from{opacity:0}to{opacity:1}}
@keyframes epUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}

/* Tablet */
@media (max-width:860px){
  .ep-hero{grid-template-columns:1fr;padding:26px;gap:22px}
  .ep-hero h2{font-size:25px}
}

/* Mobile */
@media (max-width:640px){
  .ep-hide-sm{display:none !important}
  .ep-header-in{padding:9px 12px}
  .ep-logo{height:46px;max-width:110px}
  .ep-title{font-size:16px}
  .ep-sub{font-size:11px}
  .ep-cta{padding:9px 13px;font-size:12.5px}
  .ep-vip{padding:6px 10px;font-size:11.5px}
  .ep-home{padding:8px;font-size:16px}
  .ep-main{padding:14px 0 40px}
  .ep-hero{padding:22px 18px;border-radius:18px;margin-bottom:26px}
  .ep-hero h2{font-size:21px}
  .ep-hero p{font-size:14px;margin-bottom:18px}
  .ep-hero-cta{width:100%;padding:14px}
  .ep-mini{padding:13px 14px}
  .ep-mini-price{font-size:22px}
  .ep-sec h3{font-size:20px}
  .ep-chip{padding:7px 15px;font-size:13.5px}
  .ep-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .ep-card{padding:8px;border-radius:14px}
  .ep-card:hover{transform:none}
  .ep-card-head{padding:2px 2px 8px}
  .ep-city{font-size:14.5px}
  .ep-edname{display:none}
  .ep-cover{box-shadow:3px 3px 0 -1px #fff,3px 3px 0 0 var(--line);margin-right:4px;margin-bottom:4px;border-radius:8px}
  .ep-lock-ic{width:40px;height:40px;font-size:17px}
  .ep-lock-t{font-size:11.5px}
  .ep-meta{font-size:11px;padding:6px 2px 0}
  .ep-read{padding:10px 6px;font-size:13px;border-radius:10px;margin-top:10px}
  .ep-dl-card{padding:9px 6px;font-size:12px;border-radius:10px;margin-top:6px}
  .ep-dl{padding:8px 11px;font-size:13px}
  .ep-close{padding:8px 12px;font-size:13px}
  .ep-rbar{padding:8px 10px;padding-top:calc(8px + env(safe-area-inset-top))}
  .ep-rstage{padding:10px 6px}
  .ep-nav{min-width:0;flex:1;padding:12px 10px}
  .ep-overlay{align-items:flex-end;padding:0}
  .ep-sheet{max-width:100%;border-radius:22px 22px 0 0;padding:18px 18px calc(20px + env(safe-area-inset-bottom))}
  .ep-grab{display:block}
  .ep-sheet h3{font-size:19px}
  .ep-plan{padding:14px;gap:12px}
  .ep-plan-price{font-size:21px}
}

/* ===== DARK MODE (overrides only — light stays byte-identical) ===== */
html.dark .ep-root{--ink:#e8eaed;--paper:#0d0f12;--line:#2a2d34;--muted:#9aa0a6}
html.dark .ep-header{background:rgba(13,15,18,.92)}
html.dark .ep-home:hover{color:#e8eaed;background:#1e2127}
html.dark .ep-hero{background:#15171c}
html.dark .ep-sec{border-bottom-color:#2a2d34}
html.dark .ep-chip{background:#1e2127;color:#9aa0a6}
html.dark .ep-chip.on{background:var(--brand);color:#fff}
html.dark .ep-card{background:#15171c}
html.dark .ep-cover{background:#22262c;box-shadow:5px 5px 0 -1px #15171c,5px 5px 0 0 var(--line),10px 10px 0 -1px #15171c,10px 10px 0 0 var(--line)}
html.dark .ep-read.dark{background:#1e2127}
html.dark .ep-read.dark:hover{background:#2a2d34}
html.dark .ep-dl-card{background:#15171c}
html.dark .ep-empty{background:#15171c}
html.dark .ep-badge{background:#1e2127}
html.dark .ep-sheet{background:#15171c}
html.dark .ep-x{background:#1e2127;color:#e8eaed}
html.dark .ep-x:hover{background:#2a2d34}
html.dark .ep-grab{background:#2a2d34}
html.dark .ep-plan{background:#15171c}
html.dark .ep-plan.on{background:#1a1d22}
html.dark .ep-radio{border-color:#3a3f47}
`;

function EPaperComponent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Dynamic Site Slug from URL
  const siteSlug = (searchParams.get('site') || 'the-local-leader').toLowerCase();
  // Jan Bharat / NDN / Desh Ki Aawaz / NEWS INFO 24 par e-paper nahi — seedha us portal ke homepage par
  const noEpaperHere = !hasEpaper(siteSlug);
  useEffect(() => {
    if (noEpaperHere) router.replace(`/?site=${siteSlug}`);
  }, [noEpaperHere, router, siteSlug]);

  const [editions, setEditions] = useState<EPaperEdition[]>([]);
  const [editionsLoading, setEditionsLoading] = useState(true);
  const [selectedCity, setSelectedCity] = useState('सभी');
  const [themeColor, setThemeColor] = useState(fallbackFor(siteSlug).primaryColor);
  const [siteName, setSiteName] = useState(fallbackFor(siteSlug).name);
  const [siteLogo, setSiteLogo] = useState(fallbackFor(siteSlug).logoUrl);
  const [readingEdition, setReadingEdition] = useState<EPaperEdition | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [currentUser, setCurrentUser] = useState<{ email: string; name?: string } | null>(null);
  const [hasSubscribed, setHasSubscribed] = useState(false);
  // Plan + keemat admin ki tay ki hui (Admin → प्लान व कीमतें)
  const pricing = usePricing();
  const EP_PLANS = epaperPlans(pricing);
  const [selectedPlanId, setSelectedPlanId] = useState('epaper_1_month');
  const selectedPlan = EP_PLANS.find((p) => p.id === selectedPlanId) || EP_PLANS[0];
  const setSelectedPlan = (p: { id: string }) => setSelectedPlanId(p.id);
  const [epMonth, epYear] = EP_PLANS;
  const [showPayModal, setShowPayModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  // 1. Dynamic Site Fetching from Firestore
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'sites', siteSlug), (snap) => {
      // Portal ka apna naam/logo (Firestore doc me na ho toh har portal ka fallback — kabhi doosre portal ka naam nahi)
      const fb = fallbackFor(siteSlug);
      const d = snap.exists() ? snap.data() : {};
      setThemeColor(d.primaryColor || fb.primaryColor);
      setSiteName(d.name || fb.name);
      setSiteLogo(logoFor(siteSlug, d.logoUrl));
    });
    return () => unsub();
  }, [siteSlug]);

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, []);

  useEffect(() => {
    const cached = localStorage.getItem('reader_user');
    if (cached) {
      try {
        const u = JSON.parse(cached);
        setCurrentUser(u);
        // Sirf ISI portal ka subscription ({email}__{portal}); purana {email} record sirf usi portal ka jiska siteId
        const portal = epaperSite(siteSlug);
        Promise.all([
          getDoc(doc(db, 'epaper_subscriptions', epaperSubId(u.email, portal))).catch(() => null),
          getDoc(doc(db, 'epaper_subscriptions', u.email)).catch(() => null)
        ])
          .then(([cur, legacy]) => {
            if (isActiveForSite(cur?.data(), portal) || isActiveForSite(legacy?.data(), portal)) setHasSubscribed(true);
          })
          .catch(console.error);
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'epaper')),
      (snapshot) => {
        const list: EPaperEdition[] = [];
        snapshot.docs.forEach((docSnap) => {
          const d = docSnap.data();
          const targetSite = String(d.siteId || 'the-local-leader').toLowerCase();
          // Admin me Draft rakhe gaye editions portal par nahi dikhte
          if (String(d.status || '').toLowerCase() === 'draft') return;
          if (targetSite === siteSlug || targetSite === 'all') {
            const pages = Array.isArray(d.pages) ? d.pages.filter(Boolean) : [];
            list.push({
              id: docSnap.id,
              cityName: d.cityName || d.city || 'मुख्य',
              editionName: d.editionName || d.title || `${siteName} ई-पेपर`,
              date: String(d.date || ''),
              thumbnailUrl: d.thumbnailUrl || d.coverImage || FALLBACK_COVER,
              pdfUrl: d.pdfUrl || '',
              hasPdf: !!(d.pdfUrl || d.hasPdf || pages.length),
              pages,
              totalPages: Number(d.totalPages || pages.length || 0)
            });
          }
        });
        list.sort((a, b) => sortableDate(b.date).localeCompare(sortableDate(a.date)));
        setEditions(list);
        setEditionsLoading(false);
      },
      (err) => {
        console.error(err);
        setEditionsLoading(false);
      }
    );
    return () => unsub();
  }, [siteSlug, siteName]);

  const cityChips = ['सभी', ...Array.from(new Set(editions.map((ed) => ed.cityName)))];

  const filteredEditions = editions.filter(
    (ed) => selectedCity === 'सभी' || ed.cityName.includes(selectedCity)
  );

  const handleOpenSubscribe = () => {
    if (!currentUser) {
      alert('ई-पेपर सब्सक्रिप्शन लेने के लिए कृपया पहले लॉगिन करें!');
      router.push(`/login?redirect=${encodeURIComponent(`/epaper?site=${siteSlug}`)}`);
      return;
    }
    setShowPayModal(true);
  };

  // PDF ka link server se (subscription jaanch ke baad 10 minute ka signed link); server tayyar na ho toh purana link
  const loadEditionFile = async (ed: EPaperEdition): Promise<{ url: string; pages: string[] } | null> => {
    try {
      const res = await authFetch(`/api/epaper/file?id=${encodeURIComponent(ed.id)}&site=${encodeURIComponent(siteSlug)}`);
      if (legacyFallback(res.status)) {
        // Server abhi tayyar nahi / purana login (rules lagne se pehle) — naye editions ka link epaper_files me hai
        if (ed.pdfUrl || ed.pages.length) return { url: ed.pdfUrl, pages: ed.pages };
        const priv = (await getDoc(doc(db, 'epaper_files', ed.id)).catch(() => null))?.data();
        return { url: priv?.pdfUrl || '', pages: priv?.pages || [] };
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 403) setHasSubscribed(false);
        alert(data.message || 'ई-पेपर खुल नहीं पाया, कृपया दोबारा लॉगिन करें।');
        return null;
      }
      return { url: data.url || '', pages: Array.isArray(data.pages) ? data.pages : [] };
    } catch {
      alert('सर्वर से संपर्क नहीं हो पाया, कृपया पुनः प्रयास करें।');
      return null;
    }
  };

  const handleOpenReader = async (ed: EPaperEdition) => {
    if (!hasSubscribed) {
      handleOpenSubscribe();
      return;
    }
    const file = await loadEditionFile(ed);
    if (!file) return;
    setReadingEdition({ ...ed, pdfUrl: file.url, pages: file.pages.length ? file.pages : ed.pages });
    setCurrentPage(0);
  };

  // PDF Download (sirf subscribers ke liye)
  const handleDownloadPdf = async (ed: EPaperEdition) => {
    if (!hasSubscribed) {
      handleOpenSubscribe();
      return;
    }
    if (!ed.hasPdf) {
      alert('इस संस्करण की PDF अभी उपलब्ध नहीं है।');
      return;
    }

    const fileName = `${siteSlug}-${ed.cityName}-${ed.date}.pdf`;
    setDownloadingId(ed.id);
    const file = await loadEditionFile(ed);
    if (!file?.url) {
      setDownloadingId(null);
      return;
    }
    ed = { ...ed, pdfUrl: file.url };
    try {
      const res = await fetch(ed.pdfUrl);
      if (!res.ok) throw new Error('PDF fetch failed');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    } catch (err) {
      console.error(err);
      // Agar direct download block ho (CORS), toh PDF nayi tab me khul jaayegi
      window.open(ed.pdfUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePayment = () => {
    if (!currentUser?.email) {
      router.push(`/login?redirect=${encodeURIComponent(`/epaper?site=${siteSlug}`)}`);
      return;
    }
    if (!(window as any).Razorpay) {
      alert('Razorpay लोड हो रहा है, कृपया 2 सेकंड बाद पुनः प्रयास करें।');
      return;
    }

    setProcessing(true);
    const rzp = new (window as any).Razorpay({
      key: RAZORPAY_KEY,
      amount: selectedPlan.price * 100,
      currency: 'INR',
      name: `${siteName} ई-पेपर`,
      description: selectedPlan.name,
      image: siteLogo,
      handler: async function (response: any) {
        try {
          // Server Razorpay se payment jaanch kar hi subscription chalu karta hai
          const confirmed = await confirmPayment('epaper', response.razorpay_payment_id, { planId: selectedPlan.id, siteId: siteSlug });
          if (!confirmed.ok && !confirmed.fallback) {
            alert(`⚠️ ${confirmed.message}\nभुगतान ID: ${response.razorpay_payment_id || '—'}`);
            return;
          }
          if (confirmed.ok) {
            alert(`🎉 भुगतान सफल! ${selectedPlan.name} सक्रिय हो गया है।`);
            setHasSubscribed(true);
            setShowPayModal(false);
            return;
          }
          // Server abhi tayyar nahi — purana tareeka
          const expiresAt = new Date(Date.now() + selectedPlan.durationDays * 24 * 60 * 60 * 1000);
          await setDoc(
            doc(db, 'epaper_subscriptions', epaperSubId(currentUser.email, siteSlug)),
            {
              userEmail: currentUser.email,
              userName: currentUser.name || 'Reader',
              planId: selectedPlan.id,
              planName: selectedPlan.name,
              amount: selectedPlan.price,
              paymentId: response.razorpay_payment_id || 'test_id',
              status: 'active',
              startedAt: serverTimestamp(),
              expiresAt,
              siteId: epaperSite(siteSlug)
            },
            { merge: true }
          );

          alert(`🎉 भुगतान सफल! ${selectedPlan.name} सक्रिय हो गया है।`);
          setHasSubscribed(true);
          setShowPayModal(false);
        } catch (err: any) {
          alert('त्रुटि: ' + err.message);
        } finally {
          setProcessing(false);
        }
      },
      prefill: { name: currentUser.name || '', email: currentUser.email || '' },
      theme: { color: themeColor },
      modal: { ondismiss: () => setProcessing(false) }
    });
    rzp.open();
  };

  return (
    <div className="ep-root" style={{ ['--brand' as any]: themeColor }}>
      <style dangerouslySetInnerHTML={{ __html: EP_STYLES }} />

      {/* Header */}
      <div className="ep-topbar" />
      <header className="ep-header">
        <div className="ep-header-in">
          <Link href={`/?site=${siteSlug}`} className="ep-brand" aria-label={`${siteName} होम`}>
            {siteLogo && <img src={siteLogo} alt={siteName} className="ep-logo" />}
            <div style={{ minWidth: 0 }}>
              <h1 className="ep-title ep-serif">{siteName} ई-पेपर</h1>
              <div className="ep-sub">
                <span className="ep-live" />
                दैनिक डिजिटल संस्करण
              </div>
            </div>
          </Link>

          <div className="ep-actions">
            {hasSubscribed ? (
              <span className="ep-vip">✓ VIP एक्टिव</span>
            ) : (
              <button className="ep-btn ep-cta" onClick={handleOpenSubscribe}>
                ⭐ प्लान चुनें<span className="ep-hide-sm"> (₹{Math.min(epMonth.price, epYear.price)} से शुरू)</span>
              </button>
            )}
            <Link href="/" className="ep-home" aria-label="मुख्य वेबसाइट">
              ←<span className="ep-hide-sm"> मुख्य वेबसाइट</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <AdLayout color={themeColor}>
      <main className="ep-main">
        {/* Banner */}
        {!hasSubscribed && (
          <section className="ep-hero">
            <div>
              <span className="ep-kicker">📰 डिजिटल सदस्यता</span>
              <h2 className="ep-serif">दैनिक डिजिटल ई-पेपर संपूर्ण ऐक्सेस</h2>
              <p>₹{epMonth.price} ({daysShort(epMonth.durationDays)}) या ₹{epYear.price} ({daysShort(epYear.durationDays)}) में इस पोर्टल के सभी संस्करण अनलॉक करें।</p>
              <button className="ep-btn ep-hero-cta" onClick={handleOpenSubscribe}>
                सब्सक्रिप्शन लें →
              </button>
              <Link href={`/refer?site=${siteSlug}`} style={{ display: 'block', marginTop: '10px', fontSize: '13px', fontWeight: 700, color: 'var(--brand)', textDecoration: 'none' }}>
                🎁 या दोस्तों को रेफर करें और 3 महीने फ्री पाएं →
              </Link>
            </div>
            <div className="ep-hero-plans">
              {EP_PLANS.map((plan) => (
                <div key={plan.id} className="ep-mini">
                  <div style={{ minWidth: 0 }}>
                    <div className="ep-mini-name">{plan.name}</div>
                    <div className="ep-mini-desc">{plan.desc}</div>
                  </div>
                  <div className="ep-mini-price ep-serif">₹{plan.price}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section heading */}
        <div className="ep-sec">
          <h3 className="ep-serif">आज के संस्करण</h3>
          <span className="ep-count">{filteredEditions.length} संस्करण</span>
        </div>

        {/* City Filter */}
        <div className="ep-chips" role="tablist">
          {cityChips.map((city) => (
            <button
              key={city}
              role="tab"
              aria-selected={selectedCity === city}
              className={`ep-chip${selectedCity === city ? ' on' : ''}`}
              onClick={() => setSelectedCity(city)}
            >
              {city}
            </button>
          ))}
        </div>

        {/* Editions Grid */}
        {editionsLoading ? (
          <div className="ep-empty">ई-पेपर लोड हो रहा है...</div>
        ) : filteredEditions.length === 0 ? (
          <div className="ep-empty">
            <div className="ep-empty-ic">🗞️</div>
            {editions.length === 0 ? 'इस पोर्टल का ई-पेपर अभी उपलब्ध नहीं है।' : 'इस शहर का संस्करण अभी उपलब्ध नहीं है।'}
          </div>
        ) : (
          <div className="ep-grid">
            {filteredEditions.map((edition, ei) => (
              <React.Fragment key={edition.id}>
              <article className="ep-card">
                <div className="ep-card-head">
                  <span className="ep-city ep-serif">{edition.cityName}</span>
                  <span className="ep-edname">{edition.editionName}</span>
                </div>

                <div
                  className="ep-cover"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleOpenReader(edition)}
                  onKeyDown={(e) => e.key === 'Enter' && handleOpenReader(edition)}
                >
                  <img src={edition.thumbnailUrl} alt={edition.editionName} loading="lazy" />
                  {!hasSubscribed && (
                    <div className="ep-lock">
                      <div className="ep-lock-ic">🔒</div>
                      <span className="ep-lock-t">सब्सक्रिप्शन आवश्यक</span>
                    </div>
                  )}
                </div>

                <div className="ep-meta">
                  <b>{formatEditionDate(edition.date)}</b>
                  {edition.totalPages > 0 && <span>{edition.totalPages} पृष्ठ</span>}
                </div>

                <button
                  className={`ep-btn ep-read ${hasSubscribed ? 'brand' : 'dark'}`}
                  onClick={() => handleOpenReader(edition)}
                >
                  {hasSubscribed ? 'ई-पेपर पढ़ें' : '🔒 अनलॉक करें'}
                </button>

                {hasSubscribed && (
                  <button
                    className="ep-btn ep-dl-card"
                    disabled={!edition.hasPdf || downloadingId === edition.id}
                    onClick={() => handleDownloadPdf(edition)}
                  >
                    {downloadingId === edition.id
                      ? 'डाउनलोड हो रहा है...'
                      : edition.hasPdf
                        ? '⬇ PDF डाउनलोड करें'
                        : 'PDF उपलब्ध नहीं'}
                  </button>
                )}
              </article>
              {/* Har 3 sanskaran ke baad ek banner vigyapan */}
              {(ei + 1) % 3 === 0 && ei < filteredEditions.length - 1 && <AdInline index={(ei + 1) / 3 - 1} />}
              </React.Fragment>
            ))}
          </div>
        )}
      </main>
      </AdLayout>

      <Footer
        siteName={siteName || 'द लोकल लीडर'}
        primaryColor={themeColor}
        logoUrl={siteLogo || fallbackFor(siteSlug).logoUrl}
        tagline="— जनता की आवाज़, सच्चाई के साथ —"
        currentSlug={siteSlug}
      />

      {/* Reader Modal */}
      {readingEdition && (
        <div className="ep-reader" role="dialog" aria-modal="true">
          <div className="ep-rbar">
            <div className="ep-rtitle">
              <strong className="ep-serif">
                {siteName} ({readingEdition.cityName})
              </strong>
              <small>{formatEditionDate(readingEdition.date)}</small>
            </div>
            <div className="ep-rbtns">
              {readingEdition.pdfUrl && (
                <a className="ep-btn ep-dl" href={readingEdition.pdfUrl} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                  ↗<span className="ep-hide-sm"> PDF खोलें</span>
                </a>
              )}
              <button
                className="ep-btn ep-dl"
                disabled={!readingEdition.pdfUrl || downloadingId === readingEdition.id}
                onClick={() => handleDownloadPdf(readingEdition)}
                title={readingEdition.pdfUrl ? 'PDF डाउनलोड करें' : 'PDF उपलब्ध नहीं'}
              >
                {downloadingId === readingEdition.id ? (
                  '...'
                ) : (
                  <>
                    ⬇ PDF<span className="ep-hide-sm"> डाउनलोड</span>
                  </>
                )}
              </button>
              <button className="ep-btn ep-close" onClick={() => setReadingEdition(null)}>
                बंद करें
              </button>
            </div>
          </div>

          {readingEdition.pages.length === 0 && readingEdition.pdfUrl ? (
            // Page images nahi hain toh uploaded PDF seedha viewer me
            <iframe className="ep-pdf" src={readingEdition.pdfUrl} title={`${siteName} ${readingEdition.cityName} ई-पेपर`} />
          ) : (
            <div className="ep-rstage">
              <img
                src={readingEdition.pages[currentPage] || readingEdition.thumbnailUrl}
                alt={`पृष्ठ ${currentPage + 1}`}
              />
            </div>
          )}

          {readingEdition.pages.length > 1 && (
            <div className="ep-rnav">
              <button
                className="ep-btn ep-nav"
                disabled={currentPage === 0}
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              >
                ← पिछला
              </button>
              <div className="ep-pageno">
                {currentPage + 1} <span>/ {readingEdition.pages.length}</span>
              </div>
              <button
                className="ep-btn ep-nav"
                disabled={currentPage >= readingEdition.pages.length - 1}
                onClick={() => setCurrentPage((p) => Math.min(readingEdition.pages.length - 1, p + 1))}
              >
                अगला →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Paywall Modal */}
      {showPayModal && (
        <div className="ep-overlay" onClick={() => !processing && setShowPayModal(false)}>
          <div
            className="ep-sheet"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ep-grab" />
            <div className="ep-sheet-head">
              <h3 className="ep-serif">{siteName} ई-पेपर प्लान चुनें</h3>
              <button
                className="ep-btn ep-x"
                aria-label="बंद करें"
                onClick={() => setShowPayModal(false)}
              >
                ✕
              </button>
            </div>
            <p className="ep-sheet-sub">सभी शहरों के संस्करण, हर सुबह आपके फ़ोन पर।</p>

            <div className="ep-plans" role="radiogroup">
              {EP_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  role="radio"
                  tabIndex={0}
                  aria-checked={selectedPlan.id === plan.id}
                  className={`ep-plan${selectedPlan.id === plan.id ? ' on' : ''}`}
                  onClick={() => setSelectedPlan(plan)}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedPlan(plan)}
                >
                  {plan.id === 'epaper_1_year' && <span className="ep-badge">सबसे किफ़ायती</span>}
                  <span className="ep-radio" />
                  <div className="ep-plan-body">
                    <div className="ep-plan-name">{plan.name}</div>
                    <div className="ep-plan-desc">{plan.desc}</div>
                  </div>
                  <div className="ep-plan-price ep-serif">₹{plan.price}</div>
                </div>
              ))}
            </div>

            <button className="ep-btn ep-pay" onClick={handlePayment} disabled={processing}>
              {processing ? 'प्रक्रिया जारी है...' : `₹${selectedPlan.price} का भुगतान करें`}
            </button>
            <div className="ep-secure">🔐 Razorpay द्वारा सुरक्षित भुगतान</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function EPaperPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#faf7f2',
            color: '#6b645c',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '15px'
          }}
        >
          ई-पेपर लोड हो रहा है...
        </div>
      }
    >
      <EPaperComponent />
    </Suspense>
  );
}