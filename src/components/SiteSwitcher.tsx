'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { NETWORK_SITES, type SiteItem } from '@/lib/portals';
import { authFetch } from '@/lib/phoneAuth';

export { NETWORK_SITES, type SiteItem };

const getSsoSessionParam = () => {
  try {
    const cached = localStorage.getItem('reader_user');
    if (cached) return `sso_session=${btoa(encodeURIComponent(cached))}`;
  } catch (err) {
    console.error('SSO param generation error:', err);
  }
  return '';
};

// Firebase login ka handoff-token — taaki doosre domain par bhi login rahe (SECURE_AUTH)
const getSsoFbParam = async (): Promise<string> => {
  try {
    const r = await authFetch('/api/auth/sso-token', { method: 'POST' });
    if (r.ok) {
      const j = await r.json();
      if (j.token) return `sso_fb=${encodeURIComponent(j.token)}`;
    }
  } catch {
    /* login na ho toh kuch nahi */
  }
  return '';
};

// Portal par bhejta hai (login handoff ke saath), localhost/vercel par ?site= se
// Dark/light choice ko doosre portal (alag domain) par bhi le jaata hai — localStorage har domain ka alag hota hai
const getThemeParam = (): string => {
  try {
    const th = localStorage.getItem('gpn_theme');
    if (th === 'dark' || th === 'light') return `theme=${th}`;
  } catch {
    /* storage band ho toh default light */
  }
  return '';
};

export const navigateToSite = async (site: SiteItem) => {
  const params = [getSsoSessionParam(), await getSsoFbParam(), getThemeParam()].filter(Boolean).join('&');
  if (typeof window === 'undefined') return;
  const currentHost = window.location.hostname.toLowerCase().replace('www.', '');
  if (currentHost.includes('localhost') || currentHost.includes('vercel.app')) {
    window.location.href = `?site=${site.slug}${params ? `&${params}` : ''}`;
  } else if (site.domain) {
    window.location.href = `https://${site.domain}${params ? `?${params}` : ''}`;
  } else {
    window.location.href = `/?site=${site.slug}${params ? `&${params}` : ''}`;
  }
};

/* Sirf layout: desktop me button ke neeche dropdown, mobile me neeche se sheet */
const SS_STYLES = `
.ss-panel{position:fixed;z-index:100001;width:270px;max-width:90vw;max-height:70vh;overflow-y:auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;box-shadow:0 16px 40px -12px rgba(0,0,0,.25);padding:8px}
html.dark .ss-panel{background:#15171c;border-color:#2a2d34;box-shadow:0 16px 40px -12px rgba(0,0,0,.6)}
@media (max-width:640px){
  .ss-panel{top:auto !important;right:0 !important;left:0;bottom:0;width:100%;max-width:100%;max-height:75vh;border-radius:18px 18px 0 0;border:0;padding:10px 10px calc(14px + env(safe-area-inset-bottom))}
  /* Mobile: logo khud portal ka naam dikhata hai — switcher sirf grid icon, naam/caret hide (jagah bachti hai) */
  .ss-name,.ss-caret{display:none}
  .ss-btn{padding:6px 8px}
}
`;

// Network portal switcher — saare portals free hain, koi login/payment check nahi
export default function SiteSwitcher({
  currentSlug = 'the-local-leader',
  primaryColor = '#ea580c'
}: {
  currentSlug?: string;
  primaryColor?: string;
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [panelPos, setPanelPos] = useState({ top: 0, right: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleDropdown = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!dropdownOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPanelPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) });
    }
    setDropdownOpen(!dropdownOpen);
  };

  const handleSelectSite = (site: SiteItem) => {
    if (site.slug === currentSlug) { setDropdownOpen(false); return; }
    // Login handoff-token lekar jaate hain (thoda ruk kar) — isliye dropdown band nahi karte turant
    navigateToSite(site);
  };

  const currentSiteObj = NETWORK_SITES.find((s) => s.slug === currentSlug) || NETWORK_SITES[0];

  return (
    <div className="notranslate" translate="no" style={{ position: 'relative', flexShrink: 0 }}>
      <style dangerouslySetInnerHTML={{ __html: SS_STYLES }} />
      <button
        ref={buttonRef}
        className="ss-btn"
        aria-label={currentSiteObj.name}
        title={currentSiteObj.name}
        onClick={toggleDropdown}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'var(--surface-3)',
          border: '1.5px solid var(--line)',
          borderRadius: '20px',
          padding: '6px 12px',
          fontSize: '12.5px',
          fontWeight: 700,
          color: 'var(--ink)',
          cursor: 'pointer',
          outline: 'none',
          whiteSpace: 'nowrap'
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center' }} aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <rect x="3" y="3" width="7.5" height="7.5" rx="1.6" />
            <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6" />
            <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6" />
            <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6" />
          </svg>
        </span>
        <span className="ss-name">{currentSiteObj.name}</span>
        <span className="ss-caret" style={{ fontSize: '9px', color: '#64748b' }}>▼</span>
      </button>

      {mounted && dropdownOpen && createPortal(
        <div className="notranslate" translate="no">
          <div
            onClick={() => setDropdownOpen(false)}
            style={{ position: 'fixed', inset: 0, zIndex: 100000, backgroundColor: 'rgba(0,0,0,0.25)' }}
          />

          <div className="ss-panel" style={{ top: panelPos.top, right: panelPos.right }}>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--ink-2)',
                padding: '6px 10px 8px',
                borderBottom: '1px solid var(--line)',
                marginBottom: '4px'
              }}
            >
              नेटवर्क पोर्टल्स चुनें (Switch Portal)
            </div>

            {NETWORK_SITES.map((site) => {
              const isCurrent = site.slug === currentSlug;
              return (
                <button
                  key={site.slug}
                  onClick={() => handleSelectSite(site)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                    padding: '9px 10px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: isCurrent ? `${primaryColor}15` : 'transparent',
                    color: isCurrent ? primaryColor : 'var(--ink)',
                    fontSize: '13px',
                    fontWeight: isCurrent ? 800 : 500,
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background 0.15s'
                  }}
                  onMouseEnter={(e) => {
                    if (!isCurrent) e.currentTarget.style.backgroundColor = 'var(--surface-3)';
                  }}
                  onMouseLeave={(e) => {
                    if (!isCurrent) e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  <span>{site.name}</span>
                  {isCurrent && <span style={{ fontSize: '12px' }}>✓</span>}
                </button>
              );
            })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
