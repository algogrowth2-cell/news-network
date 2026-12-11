'use client';

import { Fragment, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { collection, query, onSnapshot, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { normalizeSiteId } from '@/lib/portals';
import Link from 'next/link';
import Footer from '@/components/Footer';
import { AdInline, AdLayout, AdMedia } from '@/components/SiteAds';
import EmptyState from '@/components/EmptyState';
import PortalLogo from '@/components/PortalLogo';
import { fallbackFor, logoFor } from '@/lib/siteTheme';
import { adNotExpired } from '@/lib/plans';
import { useClassifiedCategories } from '@/lib/useClassifiedCategories';

interface ClassifiedItem {
  id: string;
  title: string;
  category?: string;
  city?: string;
  state?: string;
  price?: string;
  description?: string;
  contactNumber?: string;
  email?: string;
  imageUrl?: string;
  videoUrl?: string;
  siteId?: string;
  createdAt?: string;
  status?: string;
}

/* ===== DARK MODE (overrides only — light stays byte-identical; this page uses inline
   styles, so dark rules use !important to flip structural containers) ===== */
const CL_DARK = `
html.dark .cl-root{background:#0d0f12 !important;color:#e8eaed !important}
html.dark .cl-head{background:#15171c !important;border-bottom-color:#2a2d34 !important}
html.dark .cl-card{background:#15171c !important;border-color:#2a2d34 !important}
html.dark .cl-panel{background:#1a1d22 !important;border-color:#2a2d34 !important}
html.dark .cl-input{background:#1e2127 !important;border-color:#2a2d34 !important;color:#e8eaed !important}
html.dark .cl-input::placeholder{color:#9aa0a6 !important}
html.dark .cl-soft{background:#1e2127 !important;border-color:#2a2d34 !important}
html.dark .cl-ph{background:#22262c !important}
html.dark .cl-chip-off{background:#1e2127 !important;color:#9aa0a6 !important;border-color:#2a2d34 !important}
html.dark .cl-ink{color:#e8eaed !important}
html.dark .cl-muted{color:#9aa0a6 !important}
html.dark .cl-divline{border-top-color:#2a2d34 !important}
`;

function ClassifiedsContent() {
  const searchParams = useSearchParams();
  const categories = ['सभी', ...useClassifiedCategories()];
  const [siteSlug, setSiteSlug] = useState('the-local-leader');
  const [siteConfig, setSiteConfig] = useState<any>(null);
  const [classifieds, setClassifieds] = useState<ClassifiedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('सभी');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAd, setSelectedAd] = useState<ClassifiedItem | null>(null);

  // 1. Identify Site Slug from query
  useEffect(() => {
    const qSite = normalizeSiteId(searchParams.get('site') || 'the-local-leader');
    setSiteSlug(qSite.toLowerCase());
  }, [searchParams]);

  // 2. Fetch Live Site Config
  useEffect(() => {
    if (!siteSlug) return;
    const unsub = onSnapshot(doc(db, 'sites', siteSlug), (snap) => {
      if (snap.exists()) {
        setSiteConfig({ slug: siteSlug, ...snap.data() });
      } else {
        setSiteConfig({
          slug: siteSlug,
          name: 'द लोकल लीडर',
          primaryColor: '#ea580c',
          logoUrl: fallbackFor(siteSlug).logoUrl,
          description: '— जनता की आवाज़, सच्चाई के साथ —'
        });
      }
    });
    return () => unsub();
  }, [siteSlug]);

  // 3. Fetch Live Classifieds from BOTH collections ('classifieds' AND 'ads')
  useEffect(() => {
    setLoading(true);

    let directClassifieds: ClassifiedItem[] = [];
    let adsClassifieds: ClassifiedItem[] = [];

    const updateCombinedList = () => {
      const combined = [...directClassifieds, ...adsClassifieds];
      // Deduplicate by ID
      const uniqueMap = new Map();
      combined.forEach(item => uniqueMap.set(item.id, item));
      setClassifieds(Array.from(uniqueMap.values()));
      setLoading(false);
    };

    // A. Query 'classifieds' collection
    const unsubCls = onSnapshot(
      collection(db, 'classifieds'),
      (snap) => {
        directClassifieds = [];
        snap.forEach((d) => {
          const data = d.data();
          const st = String(data.status || 'active').toLowerCase();
          if ((st === 'active' || st === 'approved') && adNotExpired(data)) {
            const itemSite = normalizeSiteId(data.siteId || 'all');
            if (!data.siteId || itemSite === siteSlug || itemSite === 'all') {
              directClassifieds.push({
                id: d.id,
                title: data.title || data.name || 'वर्गीकृत विज्ञापन',
                category: data.category || 'अन्य',
                city: data.city || '',
                price: data.price ? String(data.price) : '',
                description: data.description || '',
                contactNumber: data.contactNumber || data.phone || '',
                email: data.email || '',
                imageUrl: data.imageUrl || '',
                videoUrl: data.videoUrl || '',
                siteId: itemSite,
                createdAt: data.createdAt || 'आज',
                status: 'active'
              });
            }
          }
        });
        updateCombinedList();
      },
      (err) => {
        console.error('Error fetching classifieds:', err);
        setLoading(false);
      }
    );

    // B. Query 'ads' collection for classified format ads
    const unsubAds = onSnapshot(
      collection(db, 'ads'),
      (snap) => {
        adsClassifieds = [];
        snap.forEach((d) => {
          const data = d.data();
          const st = String(data.status || '').toLowerCase();
          const fmt = String(data.format || '').toLowerCase();
          const zn = String(data.zone || '').toLowerCase();
          const typ = String(data.type || '').toLowerCase();

          // If ad is marked as classified
          if (
            (st === 'active' || st === 'approved') &&
            adNotExpired(data) &&
            (fmt === 'classified' || zn.includes('classified') || typ === 'classified')
          ) {
            const itemSite = normalizeSiteId(data.siteId || 'all');
            if (!data.siteId || itemSite === siteSlug || itemSite === 'all') {
              adsClassifieds.push({
                id: d.id,
                title: data.name || data.title || 'वर्गीकृत विज्ञापन',
                category: data.category || 'अन्य',
                city: data.city || '',
                price: data.price ? String(data.price) : data.budget ? String(data.budget) : '',
                description: data.description || '',
                contactNumber: data.contactNumber || data.phone || '',
                email: data.advertiserEmail || '',
                imageUrl: data.imageUrl || '',
                videoUrl: data.videoUrl || '',
                siteId: itemSite,
                createdAt: 'आज',
                status: 'active'
              });
            }
          }
        });
        updateCombinedList();
      },
      (err) => {
        console.error('Error fetching ads for classifieds:', err);
      }
    );

    return () => {
      unsubCls();
      unsubAds();
    };
  }, [siteSlug]);

  const primary = siteConfig?.primaryColor || '#ea580c';
  const siteName = siteConfig?.name || 'द लोकल लीडर';
  const siteLogo = logoFor(siteSlug, siteConfig?.logoUrl);
  const siteTagline = siteConfig?.description || '— जनता की आवाज़, सच्चाई के साथ —';

  const filteredAds = classifieds.filter((item) => {
    const matchesCat =
      selectedCategory === 'सभी' ||
      (item.category && item.category.toLowerCase().includes(selectedCategory.toLowerCase())) ||
      (selectedCategory.includes('प्रॉपर्टी') && (item.category?.includes('Property') || item.category?.includes('ज़मीन') || item.category?.includes('जमीन'))) ||
      (selectedCategory.includes('वाहन') && (item.category?.includes('Vehicle') || item.category?.includes('गाड़ी') || item.category?.includes('गाड़ियां'))) ||
      (selectedCategory.includes('नौकरी') && (item.category?.includes('Job') || item.category?.includes('रोजगार')));

    const cleanSearch = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !cleanSearch ||
      item.title?.toLowerCase().includes(cleanSearch) ||
      item.city?.toLowerCase().includes(cleanSearch) ||
      item.description?.toLowerCase().includes(cleanSearch);

    return matchesCat && matchesSearch;
  });

  return (
    <div className="cl-root" style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: '"Mukta", system-ui, sans-serif', display: 'flex', flexDirection: 'column' }}>
      <style dangerouslySetInnerHTML={{ __html: CL_DARK }} />

      {/* ── TOP HEADER BAR ── */}
      <header className="cl-head" style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 100, boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
        <div style={{ maxWidth: '1380px', margin: '0 auto', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <PortalLogo />
            <Link href={`/?site=${siteSlug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: primary, textDecoration: 'none', fontWeight: 700, fontSize: '14px' }}>
              <span style={{ fontSize: '18px' }}>←</span>
              <span>{siteName}</span>
            </Link>
            <span style={{ color: '#cbd5e1' }}>|</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '16px' }}>📋</span>
              <h1 className="cl-ink" style={{ fontSize: '16px', fontWeight: 800, color: '#0f172a', margin: 0 }}>वर्गीकृत विज्ञापन (Classifieds)</h1>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Link
              href="/advertiser/login"
              style={{
                backgroundColor: primary,
                color: '#ffffff',
                textDecoration: 'none',
                padding: '7px 16px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <span>📢</span>
              <span>विज्ञापन दें (Advertiser Portal)</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT CONTAINER ── */}
      <AdLayout color={primary}>
      <main style={{ width: '100%', padding: '20px 0 48px' }}>
        
        {/* Banner Card */}
        <div className="cl-card" style={{ backgroundColor: '#ffffff', borderRadius: '16px', border: '1px solid #e2e8f0', padding: '24px 20px', marginBottom: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
          <div style={{ maxWidth: '700px' }}>
            <span style={{ backgroundColor: `${primary}15`, color: primary, fontSize: '11px', fontWeight: 800, padding: '4px 10px', borderRadius: '4px', textTransform: 'uppercase' }}>
              लोकल मार्केट एवं वर्गीकृत सेवाएं
            </span>
            <h2 className="cl-ink" style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', margin: '10px 0 6px' }}>
              अपने शहर और क्षेत्र के ताज़ा क्लासिफाइड विज्ञापन
            </h2>
            <p className="cl-muted" style={{ fontSize: '13.5px', color: '#64748b', margin: '0 0 16px' }}>
              प्रॉपर्टी, वाहन, नौकरी, व्यवसाय और अन्य सेवाओं के लिए सीधे संपर्क करें।
            </p>
          </div>

          {/* Search Input */}
          <div style={{ display: 'flex', gap: '10px', maxWidth: '560px' }}>
            <input
              type="text"
              className="cl-input"
              placeholder="शहर, प्रॉपर्टी या विज्ञापन का विषय खोजें..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1.5px solid #cbd5e1',
                fontSize: '13.5px',
                outline: 'none',
                backgroundColor: '#f8fafc'
              }}
            />
            {searchTerm && (
              <button
                type="button"
                className="cl-soft"
                onClick={() => setSearchTerm('')}
                style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '0 12px', cursor: 'pointer', fontSize: '12px' }}
              >
                हटाएं
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="hide-scrollbar" style={{ display: 'flex', gap: '8px', overflowX: 'auto', whiteSpace: 'nowrap', marginBottom: '24px', paddingBottom: '4px' }}>
          {categories.map((cat: string) => {
            const isAct = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                className={isAct ? undefined : 'cl-chip-off'}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  backgroundColor: isAct ? primary : '#ffffff',
                  color: isAct ? '#ffffff' : '#334155',
                  border: `1px solid ${isAct ? primary : '#e2e8f0'}`,
                  borderRadius: '20px',
                  padding: '7px 16px',
                  fontSize: '13px',
                  fontWeight: isAct ? 700 : 500,
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Ads Cards Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#94a3b8' }}>
            <div style={{ width: '32px', height: '32px', border: '3px solid #e2e8f0', borderTopColor: primary, borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto 12px' }} />
            <style jsx global>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            <span>क्लासिफाइड लोड हो रहे हैं…</span>
          </div>
        ) : filteredAds.length === 0 ? (
          selectedCategory !== 'सभी' || searchTerm.trim() ? (
            // Category / search khaali — filter hata kar saare classifieds
            <EmptyState
              primaryColor={primary}
              icon={<span style={{ fontSize: '28px' }}>📢</span>}
              title={searchTerm.trim() ? `"${searchTerm.trim()}" के लिए कोई विज्ञापन नहीं मिला` : 'इस श्रेणी में अभी कोई विज्ञापन उपलब्ध नहीं है'}
              message="हम जल्द ही इस श्रेणी में नए विज्ञापन अपडेट करेंगे। कृपया अन्य श्रेणियां देखें या सभी विज्ञापन देखें।"
              actionLabel="सभी विज्ञापन देखें"
              onAction={() => {
                setSelectedCategory('सभी');
                setSearchTerm('');
              }}
            />
          ) : (
            <EmptyState
              primaryColor={primary}
              icon={<span style={{ fontSize: '28px' }}>📢</span>}
              title="अभी कोई सक्रिय विज्ञापन नहीं है"
              message="अपना विज्ञापन नेटवर्क के हजारों पाठकों तक पहुंचाने के लिए विज्ञापनदाता पोर्टल पर जाएं।"
              actionLabel="+ नया विज्ञापन दर्ज करें"
              actionHref="/advertiser/login"
            />
          )
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
            {filteredAds.map((ad, ai) => (
              <Fragment key={ad.id}>
              <div
                className="cl-card"
                onClick={() => setSelectedAd(ad)}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '14px',
                  border: '1px solid #e2e8f0',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.06)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.02)';
                }}
              >
                {/* Classified photo ka fix size 400×300 (4:3) — har card ek jaisa */}
                <div className="cl-ph" style={{ width: '100%', aspectRatio: '4 / 3', backgroundColor: '#f1f5f9', position: 'relative', overflow: 'hidden' }}>
                  {ad.imageUrl || ad.videoUrl ? (
                    <AdMedia ad={ad} alt={ad.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', fontSize: '38px', opacity: 0.5 }}>
                      🏷️
                    </div>
                  )}
                  {ad.city && (
                    <span style={{ position: 'absolute', bottom: '8px', left: '8px', backgroundColor: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: '10.5px', fontWeight: 600, padding: '3px 8px', borderRadius: '4px' }}>
                      📍 {ad.city}
                    </span>
                  )}
                </div>

                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 800, color: primary, textTransform: 'uppercase' }}>
                      {ad.category || 'वर्गीकृत'}
                    </span>
                    {ad.price && (
                      <span style={{ fontSize: '15px', fontWeight: 800, color: '#059669' }}>
                        ₹{ad.price}
                      </span>
                    )}
                  </div>

                  <h3 className="cl-ink" style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: '0 0 6px 0', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {ad.title}
                  </h3>

                  {ad.description && (
                    <p className="cl-muted" style={{ fontSize: '12.5px', color: '#64748b', margin: '0 0 14px 0', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {ad.description}
                    </p>
                  )}

                  <div className="cl-divline" style={{ marginTop: 'auto', paddingTop: '10px', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>{ad.createdAt || 'आज'}</span>
                    <button
                      type="button"
                      className="cl-soft"
                      style={{
                        backgroundColor: '#f1f5f9',
                        color: primary,
                        border: 'none',
                        borderRadius: '6px',
                        padding: '5px 10px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      संपर्क देखें →
                    </button>
                  </div>
                </div>
              </div>
              {/* Har 3 ke baad ek banner vigyapan (homepage jaisa) */}
              {(ai + 1) % 3 === 0 && ai < filteredAds.length - 1 && <AdInline index={(ai + 1) / 3 - 1} />}
              </Fragment>
            ))}
          </div>
        )}

      </main>
      </AdLayout>

      {/* ── DETAIL MODAL ── */}
      {selectedAd && (
        <div
          onClick={() => setSelectedAd(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(3px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
          <div
            className="cl-card"
            onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: '#ffffff', borderRadius: '16px', maxWidth: '520px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '24px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <span style={{ fontSize: '12px', fontWeight: 800, color: primary, textTransform: 'uppercase' }}>
                {selectedAd.category} {selectedAd.city ? `· ${selectedAd.city}` : ''}
              </span>
              <button
                type="button"
                className="cl-soft"
                onClick={() => setSelectedAd(null)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '50%', width: '28px', height: '28px', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>

            {(selectedAd.imageUrl || selectedAd.videoUrl) && (
              <div className="cl-ph" style={{ width: '100%', aspectRatio: '4 / 3', borderRadius: '10px', overflow: 'hidden', marginBottom: '16px', backgroundColor: '#f1f5f9' }}>
                <AdMedia ad={selectedAd} alt={selectedAd.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
            )}

            <h3 className="cl-ink" style={{ fontSize: '19px', fontWeight: 800, color: '#0f172a', margin: '0 0 8px 0', lineHeight: 1.35 }}>
              {selectedAd.title}
            </h3>

            {selectedAd.price && (
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#059669', marginBottom: '12px' }}>
                कीमत: ₹{selectedAd.price}
              </div>
            )}

            <p className="cl-ink" style={{ fontSize: '14px', color: '#334155', lineHeight: 1.6, marginBottom: '20px', whiteSpace: 'pre-line' }}>
              {selectedAd.description || 'विवरण उपलब्ध नहीं है।'}
            </p>

            <div className="cl-panel" style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <b className="cl-ink" style={{ fontSize: '13px', color: '#0f172a' }}>विज्ञापनदाता संपर्क विवरण:</b>
              {selectedAd.contactNumber ? (
                <a
                  href={`tel:${selectedAd.contactNumber}`}
                  style={{ color: '#ffffff', backgroundColor: '#25D366', textDecoration: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, textAlign: 'center', display: 'block' }}
                >
                  📞 कॉल करें: {selectedAd.contactNumber}
                </a>
              ) : (
                <span className="cl-muted" style={{ fontSize: '12.5px', color: '#64748b' }}>फोन नंबर उपलब्ध नहीं है</span>
              )}
              {selectedAd.email && (
                <span className="cl-muted" style={{ fontSize: '12.5px', color: '#64748b' }}>ईमेल: {selectedAd.email}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── FOOTER ── */}
      <Footer siteName={siteName} primaryColor={primary} logoUrl={siteLogo} tagline={siteTagline} />
    </div>
  );
}

// Wrap with Suspense to resolve prerender build error
export default function ClassifiedsPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', color: '#64748b' }}>
        लोड हो रहा है…
      </div>
    }>
      <ClassifiedsContent />
    </Suspense>
  );
}