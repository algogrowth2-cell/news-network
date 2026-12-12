'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getActivePortal, isEnglishSlug } from '@/lib/siteTheme';
import ThemedLogo from './ThemedLogo';
import { hasEpaper } from '@/lib/epaperSub';
import { useSiteContact } from '@/lib/useSiteContact';
import { useSiteSocial } from '@/lib/useSiteSocial';

// English portals (NEWS INFO 24, National Defence Network) par footer English me
const TEXT = {
  hi: {
    news: 'खबरें',
    cats: ['टॉप न्यूज़', 'राजनीति', 'देश', 'विदेश', 'व्यापार', 'खेल'],
    services: 'सेवाएं',
    epaper: 'ई-पेपर',
    shok: 'शोक संदेश',
    classifieds: 'क्लासिफाइड',
    matrimony: 'विवाह (Matrimony)',
    rashifal: 'राशिफल',
    contact: 'संपर्क',
    hours: 'सोम–शनि · सुबह 10 से शाम 6',
    sendNews: 'हमें खबर भेजें',
    whatsapp: 'WhatsApp पर चैट करें',
    whatsappChannel: 'WhatsApp चैनल जॉइन करें',
    telegram: 'Telegram चैनल जॉइन करें',
    gmail: 'Gmail पर मेल करें',
    network: 'नेटवर्क',
    rights: 'न्यूज़ मीडिया · सर्वाधिकार सुरक्षित',
    privacy: 'गोपनीयता नीति',
    terms: 'उपयोग की शर्तें',
    editorial: 'संपादकीय दिशानिर्देश',
    grievance: 'शिकायत निवारण',
    deleteAccount: 'खाता हटाएं',
    top: 'ऊपर जाएँ',
    home: 'होम'
  },
  en: {
    news: 'News',
    cats: ['Defence', 'Strategic', 'Army & Airforce', 'Naval Operations', 'National Security', 'Special Reports'],
    services: 'Services',
    epaper: 'E-Paper',
    shok: 'Condolence Messages',
    classifieds: 'Classifieds',
    matrimony: 'Matrimony',
    rashifal: 'Horoscope',
    contact: 'Contact',
    hours: 'Mon–Sat · 10 AM to 6 PM',
    sendNews: 'Send Us News',
    whatsapp: 'Chat on WhatsApp',
    whatsappChannel: 'Join WhatsApp Channel',
    telegram: 'Join Telegram Channel',
    gmail: 'Email on Gmail',
    network: 'Network',
    rights: 'News Media · All rights reserved',
    privacy: 'Privacy Policy',
    terms: 'Terms of Use',
    editorial: 'Editorial Guidelines',
    grievance: 'Grievance Redressal',
    deleteAccount: 'Delete Account',
    top: 'Back to top',
    home: 'Home'
  }
};

interface FooterProps {
  siteName?: string;
  primaryColor?: string;
  logoUrl?: string;
  tagline?: string;
  currentSlug?: string;
  /** Purana prop (vigyapan ab har page ke sidebar me — AdLayout) */
  showAds?: boolean;
}

const NETWORK_PORTALS = [
  { name: 'द लोकल लीडर', nameEn: 'The Local Leader', slug: 'the-local-leader', color: '#f26522' },
  { name: 'बाज़ार कारोबार', nameEn: 'Bazar Karobar', slug: 'bazar-karobar', color: '#e8541f' },
  { name: 'गोल्डन पर्ल क्रॉनिकल्स', nameEn: 'Golden Pearl Chronicles', slug: 'golden-pearl-chronicles', color: '#b08b1e' },
  { name: 'द प्रोव्यू टाइम्स', nameEn: 'The Provue Times', slug: 'the-provue-times', color: '#8a3b8f' },
  { name: 'देश की आवाज़', nameEn: 'Desh Ki Aawaz', slug: 'desh-ki-aawaz', color: '#c0392b' },
  { name: 'जन भारत न्यूज़', nameEn: 'Jan Bharat News', slug: 'jan-bharat-news', color: '#1d6fa5' },
  { name: 'NEWS INFO 24', slug: 'news-info-24', color: '#d12b2b' },
  { name: 'National Defence Network', slug: 'ndn-defence', color: '#4a6741' }
];

// Social profiles — abhi platform ke default links hain; apne official page/channel ka URL yahan daal dein
const SOCIAL_LINKS = [
  {
    id: 'facebook',
    label: 'Facebook',
    href: 'https://www.facebook.com/',
    hoverBg: '#1877F2',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3V2z"/>
      </svg>
    )
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    href: 'https://x.com/',
    hoverBg: '#000000',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    )
  },
  {
    id: 'instagram',
    label: 'Instagram',
    href: 'https://www.instagram.com/',
    hoverBg: '#E4405F',
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
        <circle cx="12" cy="12" r="5"/>
        <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" stroke="none"/>
      </svg>
    )
  },
  {
    id: 'youtube',
    label: 'YouTube',
    href: 'https://www.youtube.com/',
    hoverBg: '#FF0000',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
      </svg>
    )
  }
];

// WhatsApp / Gmail / timing ab admin (settings/contact) se — niche component me waUrl/gmailUrl/hoursText

// Gmail ka "M" logo (rangon wala)
const GmailIcon = () => (
  <svg width="18" height="14" viewBox="52 42 88 66" aria-hidden="true">
    <path fill="#4285f4" d="M58 108h14V74L52 59v43c0 3.32 2.69 6 6 6" />
    <path fill="#34a853" d="M120 108h14c3.32 0 6-2.69 6-6V59l-20 15" />
    <path fill="#fbbc04" d="M120 48v26l20-15v-8c0-7.42-8.47-11.65-14.4-7.2" />
    <path fill="#ea4335" d="M72 74V48l24 18 24-18v26L96 92" />
    <path fill="#c5221f" d="M52 51v8l20 15V48l-5.6-4.2c-5.94-4.45-14.4-.22-14.4 7.2" />
  </svg>
);

const WhatsAppIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zm-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884zm8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const TelegramIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
    <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71l-4.14-3.06-1.99 1.93c-.23.23-.42.42-.83.42z"/>
  </svg>
);

const ContactIcon = {
  location: (color: string) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  email: (color: string) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="M22 4l-10 8L2 4"/>
    </svg>
  ),
  phone: (color: string) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
    </svg>
  ),
  clock: (color: string) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>
  )
};

export default function Footer({
  siteName = 'द लोकल लीडर',
  primaryColor = '#ea580c',
  logoUrl = '/logos/the-local-leader.jpeg',
  tagline = '— जनता की आवाज़, सच्चाई के साथ —',
  currentSlug
}: FooterProps) {
  const [logoErr, setLogoErr] = useState(false);
  // Logo par click → isi portal ka homepage (slug na diya ho toh URL / domain / pichhla portal se)
  const [homeSlug, setHomeSlug] = useState(currentSlug || 'the-local-leader');
  useEffect(() => {
    if (currentSlug) setHomeSlug(currentSlug);
    else setHomeSlug(getActivePortal(new URLSearchParams(window.location.search).get('site')));
  }, [currentSlug]);
  const t = isEnglishSlug(homeSlug) ? TEXT.en : TEXT.hi;
  const isTightLogo = homeSlug === 'jan-bharat-news' || logoUrl.includes('jan-bharat-news');
  // In logos footer me text ke neeche/paas chadh rahe the — portal ke hisaab se chhota
  const isProvue = homeSlug === 'the-provue-times' || logoUrl.includes('the-provue-times');
  const isBazar = homeSlug === 'bazar-karobar' || logoUrl.includes('bazar-karobar');
  const footerLogoHeight = isTightLogo ? '116px' : isProvue ? '112px' : isBazar ? '164px' : '208px';
  // Sampark — admin (settings/contact) se; na ho toh default
  const contact = useSiteContact();
  const social = useSiteSocial(homeSlug);
  const waUrl = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent('नमस्ते, मुझे विज्ञापन/समाचार के संबंध में जानकारी चाहिए।')}`;
  const gmailUrl = `mailto:${contact.email}?subject=${encodeURIComponent('विज्ञापन / समाचार के संबंध में')}`;
  const hoursText = isEnglishSlug(homeSlug) ? contact.hoursEn : contact.hoursHi;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
    <footer style={{ background: 'var(--surface)', color: 'var(--ink)', marginTop: 'auto', fontFamily: '"Mukta", system-ui, sans-serif', width: '100%', boxSizing: 'border-box', position: 'relative' }}>

      {/* Dynamic hover styles */}
      <style>{`
        .gp-ft-cat-link {
          color: #5a574f; font-size: 15.5px; text-decoration: none; display: flex;
          align-items: center; gap: 0; transition: all 0.2s ease; padding: 4px 0;
        }
        .gp-ft-cat-link::before {
          content: ''; display: inline-block; width: 0; height: 1.5px;
          background: ${primaryColor}; transition: width 0.25s ease; margin-right: 0;
        }
        .gp-ft-cat-link:hover {
          color: ${primaryColor};
        }
        .gp-ft-cat-link:hover::before {
          width: 12px; margin-right: 8px;
        }

        .gp-ft-social {
          width: 36px; height: 36px; border-radius: 50%;
          border: 1.5px solid #e3e0da; background: #f9f8f6;
          display: grid; place-items: center; color: #6b6860;
          cursor: pointer; transition: all 0.25s ease;
        }
        .gp-ft-social:hover {
          border-color: transparent; color: #ffffff; transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .gp-ft-social-facebook:hover { background: #1877F2; }
        .gp-ft-social-x:hover { background: #000000; }
        .gp-ft-social-instagram:hover { background: #E4405F; }
        .gp-ft-social-youtube:hover { background: #FF0000; }
        /* Icons ek row me, WhatsApp button uske neeche left-aligned */
        .gp-ft-social-block {
          display: flex; flex-direction: column; align-items: flex-start; margin-bottom: 20px;
        }
        .gp-ft-social-row {
          display: flex; flex-direction: row; align-items: center; gap: 12px; flex-wrap: wrap;
        }
        .gp-ft-social { text-decoration: none; }
        .gp-ft-wa-chat {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          margin-top: 14px; padding: 10px 16px; border-radius: 8px;
          background: #25D366; color: #ffffff; font-size: 14px; font-weight: 500; line-height: 1.25;
          text-decoration: none; white-space: nowrap; transition: background 0.2s ease, box-shadow 0.2s ease;
          box-shadow: 0 1px 3px rgba(37,211,102,0.35);
        }
        .gp-ft-wa-chat:hover { background: #1ebe5b; box-shadow: 0 4px 12px rgba(37,211,102,0.35); }
        .gp-ft-wa-chat:focus-visible { outline: 2px solid #128C7E; outline-offset: 2px; }
        /* WhatsApp ke saath Gmail button (ek row, jagah kam ho toh neeche) */
        .gp-ft-contact-btns { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
        .gp-ft-contact-btns .gp-ft-wa-chat { margin-top: 0; }
        .gp-ft-wa-channel {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 10px 16px; border-radius: 8px; background: #128C7E; color: #ffffff;
          font-size: 14px; font-weight: 500; line-height: 1.25; text-decoration: none; white-space: nowrap;
          transition: background 0.2s ease, box-shadow 0.2s ease; box-shadow: 0 1px 3px rgba(18,140,126,0.35);
        }
        .gp-ft-wa-channel:hover { background: #0e7268; box-shadow: 0 4px 12px rgba(18,140,126,0.35); }
        .gp-ft-tg {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 10px 16px; border-radius: 8px; background: #229ED9; color: #ffffff;
          font-size: 14px; font-weight: 500; line-height: 1.25; text-decoration: none; white-space: nowrap;
          transition: background 0.2s ease, box-shadow 0.2s ease; box-shadow: 0 1px 3px rgba(34,158,217,0.35);
        }
        .gp-ft-tg:hover { background: #1b87bb; box-shadow: 0 4px 12px rgba(34,158,217,0.35); }
        .gp-ft-gmail {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 10px 16px; border-radius: 8px; background: #ffffff; color: #1f1f1f;
          border: 1.5px solid #e3e0da; font-size: 14px; font-weight: 500; line-height: 1.25;
          text-decoration: none; white-space: nowrap; transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .gp-ft-gmail:hover { border-color: #EA4335; box-shadow: 0 4px 12px rgba(234,67,53,0.18); }
        .gp-ft-gmail:focus-visible { outline: 2px solid #EA4335; outline-offset: 2px; }

        .gp-ft-app-badge {
          border: 1.5px solid #e3e0da; border-radius: 10px; padding: 8px 14px;
          background: #f9f8f6; text-decoration: none; color: #16150f;
          display: flex; align-items: center; gap: 10px;
          transition: all 0.2s ease; cursor: pointer;
        }
        .gp-ft-app-badge:hover {
          border-color: #c4c0b8; background: #f0efec;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06); transform: translateY(-1px);
        }

        .gp-ft-portal-chip {
          display: inline-flex; align-items: center; gap: 8px;
          border: 1.5px solid #e3e0da; border-radius: 22px;
          padding: 6px 14px; font-size: 13.5px; background: #ffffff;
          color: #5a574f; text-decoration: none; cursor: pointer;
          flex-shrink: 0; transition: all 0.2s ease;
        }
        .gp-ft-portal-chip:hover {
          border-color: ${primaryColor}; background: #fef7f3;
          color: #16150f; transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }

        .gp-ft-policy-link {
          color: #8d897f; text-decoration: none; transition: color 0.2s ease;
          position: relative;
        }
        .gp-ft-policy-link:hover { color: #16150f; }

        .gp-ft-scroll-top {
          width: 40px; height: 40px; border-radius: 50%;
          border: 1.5px solid #e3e0da; background: #ffffff;
          display: grid; place-items: center; cursor: pointer;
          color: #5a574f; transition: all 0.25s ease;
          box-shadow: 0 2px 8px rgba(0,0,0,0.04);
        }
        .gp-ft-scroll-top:hover {
          background: ${primaryColor}; border-color: ${primaryColor};
          color: #ffffff; transform: translateY(-2px);
          box-shadow: 0 4px 14px rgba(0,0,0,0.12);
        }

        .gp-ft-cta-btn {
          display: flex; align-items: center; justify-content: center;
          gap: 10px; border: 1.5px solid transparent; border-radius: 10px;
          padding: 11px 16px; font-size: 14px; font-weight: 600;
          text-decoration: none; text-align: center; width: 100%;
          box-sizing: border-box; transition: all 0.25s ease; cursor: pointer;
          background: ${primaryColor}; color: #ffffff;
        }
        .gp-ft-cta-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 16px ${primaryColor}44;
          filter: brightness(1.08);
        }

        .gp-ft-section-title {
          display: block; font-family: "Tiro Devanagari Hindi", Georgia, serif;
          font-size: 18.5px; font-weight: 600; margin-bottom: 14px;
          color: #16150f; position: relative; padding-bottom: 8px;
        }
        .gp-ft-section-title::after {
          content: ''; position: absolute; bottom: 0; left: 0;
          width: 28px; height: 2.5px; background: ${primaryColor};
          border-radius: 2px;
        }

        .gp-ft-hide-scrollbar::-webkit-scrollbar { display: none; }
        .gp-ft-hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

        .gp-ft-contact-row {
          display: flex; gap: 10px; align-items: flex-start;
          padding: 6px 0; transition: all 0.15s ease;
        }
        .gp-ft-contact-row:hover { padding-left: 4px; }

        .gp-ft-accent-bar {
          height: 3px; width: 100%;
          background: linear-gradient(90deg, ${primaryColor} 0%, ${primaryColor}cc 40%, ${primaryColor}33 100%);
        }

        /* ===== DARK MODE (reader toggle -> html.dark) ===== */
        html.dark .gp-ft-section-title { color: #e8eaed; }
        html.dark .gp-ft-cat-link { color: #b8bcc2; }
        html.dark .gp-ft-social { border-color: #2a2d34; background: #1e2127; color: #9aa0a6; }
        html.dark .gp-ft-gmail { background: #1e2127; color: #e8eaed; border-color: #2a2d34; }
        html.dark .gp-ft-app-badge { background: #1e2127; color: #e8eaed; border-color: #2a2d34; }
        html.dark .gp-ft-app-badge:hover { background: #262a31; border-color: #3a3d44; }
        html.dark .gp-ft-portal-chip { background: #1e2127; color: #b8bcc2; border-color: #2a2d34; }
        html.dark .gp-ft-portal-chip:hover { background: #262a31; color: #e8eaed; }
        html.dark .gp-ft-policy-link:hover { color: #e8eaed; }
        html.dark .gp-ft-scroll-top { background: #1e2127; border-color: #2a2d34; color: #cfd3d8; }
      `}</style>

      {/* TOP ACCENT BAR */}
      <div className="gp-ft-accent-bar" />

      <div style={{ maxWidth: '1560px', margin: '0 auto', padding: '0 20px', boxSizing: 'border-box', width: '100%' }}>

        {/* ── 1. MAIN FOUR COLUMN SECTION ── */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '36px',
          paddingTop: '42px',
          paddingBottom: '38px',
          borderBottom: '1px solid var(--line)'
        }}>

          {/* Column 1 — Brand, Social, App Badges */}
          <div>
            <Link href={`/?site=${homeSlug}`} aria-label={`${siteName} ${t.home}`} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', textDecoration: 'none', width: 'fit-content' }}>
              {logoUrl && !logoErr ? (
                <ThemedLogo
                  slug={homeSlug}
                  src={logoUrl}
                  alt={siteName}
                  onLightError={() => setLogoErr(true)}
                  // Jan Bharat ka PNG kaata hua (bina khaali jagah) hai — isliye chhota; max-width vw-capped taaki chhote phone par na bahe
                  style={{ height: footerLogoHeight, width: 'auto', maxWidth: 'min(420px, 86vw)', objectFit: 'contain', display: 'block' }}
                />
              ) : (
                <span style={{ fontFamily: '"Tiro Devanagari Hindi", Georgia, serif', fontSize: '23px', fontWeight: 600, color: '#16150f' }}>
                  <span className="notranslate" translate="no">{siteName}</span>
                </span>
              )}
            </Link>

            {/* Logo image me hi naam + tagline hai — isliye neeche alag tagline text nahi (duplicate) */}

            {/* Social Icons (ek row) + uske neeche official WhatsApp chat button */}
            <div className="gp-ft-social-block">
              <div className="gp-ft-social-row">
                {SOCIAL_LINKS.map((s) => {
                  const hrefMap: Record<string, string> = { facebook: social.facebook, x: social.twitter, instagram: social.instagram, youtube: social.youtube };
                  return (
                    <a
                      key={s.id}
                      href={hrefMap[s.id] || s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      title={s.label}
                      className={`gp-ft-social gp-ft-social-${s.id}`}
                    >
                      {s.icon}
                    </a>
                  );
                })}
              </div>
              <div className="gp-ft-contact-btns">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gp-ft-wa-chat"
                  aria-label={`${t.whatsapp} (+91 8103333381)`}
                >
                  <WhatsAppIcon />
                  <span>{t.whatsapp}</span>
                </a>
                {/* WhatsApp broadcast/channel — hamesha dikhega; URL set ho to uspe redirect */}
                <a
                  href={social.whatsappChannel || '#'}
                  target={social.whatsappChannel ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="gp-ft-wa-channel"
                  aria-label={t.whatsappChannel}
                  onClick={(e) => { if (!social.whatsappChannel) e.preventDefault(); }}
                >
                  <WhatsAppIcon />
                  <span>{t.whatsappChannel}</span>
                </a>
                {/* Telegram channel — hamesha dikhega; URL set ho to uspe redirect */}
                <a
                  href={social.telegram || '#'}
                  target={social.telegram ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="gp-ft-tg"
                  aria-label={t.telegram}
                  onClick={(e) => { if (!social.telegram) e.preventDefault(); }}
                >
                  <TelegramIcon />
                  <span>{t.telegram}</span>
                </a>
                {/* Footer wali email (goldenpearlnews@gmail.com) par seedha mail */}
                <a href={gmailUrl} className="gp-ft-gmail" aria-label={` ()`} title={contact.email}>
                  <GmailIcon />
                  <span>{t.gmail}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Column 2 — खबरें */}
          <div>
            <span className="gp-ft-section-title">{t.news}</span>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {t.cats.map(cat => (
                <li key={cat}>
                  <Link href={`/?site=${homeSlug}&category=${encodeURIComponent(cat)}`} className="gp-ft-cat-link">
                    {cat}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3 — सेवाएं */}
          <div>
            <span className="gp-ft-section-title">{t.services}</span>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {/* E-paper sirf jin portals par hai */}
              {hasEpaper(homeSlug) && (
                <li>
                  <Link href={`/epaper?site=${homeSlug}`} className="gp-ft-cat-link">
                    {t.epaper}
                  </Link>
                </li>
              )}
              <li>
                <Link href={`/shok-sandesh?site=${homeSlug}`} className="gp-ft-cat-link">
                  {t.shok}
                </Link>
              </li>
              <li>
                <Link href={`/classifieds?site=${homeSlug}`} className="gp-ft-cat-link">
                  {t.classifieds}
                </Link>
              </li>
              <li>
                <Link href={`/matrimony?site=${homeSlug}`} className="gp-ft-cat-link">
                  {t.matrimony}
                </Link>
              </li>
              <li>
                <Link href={`/?site=${homeSlug}#rashifal`} className="gp-ft-cat-link">
                  {t.rashifal}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4 — संपर्क */}
          <div>
            <span className="gp-ft-section-title">{t.contact}</span>

            <div style={{ fontSize: '14.5px', color: 'var(--ink-2)', lineHeight: 1.7, display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '18px' }}>
              <div className="gp-ft-contact-row">
                <span style={{ flexShrink: 0, marginTop: '2px' }}>{ContactIcon.location(primaryColor)}</span>
                <span>{t === TEXT.en
                  ? '1st Floor, Shreenath Complex, Old A.B. Road, Kishanganj, Dr. Ambedkar Nagar (Mhow), District: Indore (Madhya Pradesh), Pin Code - 453441'
                  : 'प्रथम तल, श्रीनाथ कॉम्प्लेक्स, ओल्ड ए.बी. रोड, किशनगंज, डॉ. अम्बेडकर नगर (महू), ज़िला: इंदौर (मध्य प्रदेश), पिन कोड - 453441'}</span>
              </div>
              <div className="gp-ft-contact-row">
                <span style={{ flexShrink: 0, marginTop: '2px' }}>{ContactIcon.email(primaryColor)}</span>
                <a href={gmailUrl} className="notranslate" translate="no" style={{ wordBreak: 'break-all', color: 'inherit', textDecoration: 'none' }}>{contact.email}</a>
              </div>
              <div className="gp-ft-contact-row">
                <span style={{ flexShrink: 0, marginTop: '2px' }}>{ContactIcon.phone(primaryColor)}</span>
                <span className="notranslate" translate="no">+91 8103333381</span>
              </div>
              <div className="gp-ft-contact-row">
                <span style={{ flexShrink: 0, marginTop: '2px' }}>{ContactIcon.clock(primaryColor)}</span>
                <span>{hoursText}</span>
              </div>
            </div>

            <Link href="/patrakar/login" className="gp-ft-cta-btn">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
              <span>{t.sendNews}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ── 2. NETWORK PORTAL STRIP ── */}
      <div style={{ background: 'var(--surface-3)', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', padding: '14px 0', width: '100%' }}>
        <div style={{ maxWidth: '1560px', margin: '0 auto', padding: '0 20px', display: 'flex', alignItems: 'center', gap: '18px', boxSizing: 'border-box', width: '100%' }}>
          <span style={{ fontSize: '12px', letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--ink-2)', fontWeight: 700, flexShrink: 0, whiteSpace: 'nowrap' }}>
            {t.network}
          </span>
          <div className="gp-ft-hide-scrollbar" style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', whiteSpace: 'nowrap', flex: 1, paddingTop: '6px', paddingBottom: '6px', WebkitOverflowScrolling: 'touch' as any }}>
            {NETWORK_PORTALS.filter(p => p.slug !== homeSlug && p.name !== siteName).map(portal => (
              <Link key={portal.slug} href={`/?site=${portal.slug}`} className="gp-ft-portal-chip">
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: portal.color, flexShrink: 0, boxShadow: `0 0 0 2px ${portal.color}33` }} />
                {/* Portal ka naam brand hai — Google Translate iska anuvaad na kare (Bazar Karobar ≠ "Market Business") */}
                <span className="notranslate" translate="no">{t === TEXT.en ? portal.nameEn || portal.name : portal.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ── 3. BOTTOM POLICY BAR ── */}
      <div style={{ maxWidth: '1560px', margin: '0 auto', padding: '0 20px', boxSizing: 'border-box', width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px', padding: '18px 0 22px', fontSize: '13px', color: 'var(--ink-2)' }}>

          <div style={{ fontWeight: 500 }}>
            © 2026 <span className="notranslate" translate="no">{siteName}</span> {t.rights}
          </div>

          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
            <Link href="/privacy-policy" className="gp-ft-policy-link">{t.privacy}</Link>
            <span style={{ color: 'var(--line)' }}>·</span>
            <Link href="/terms" className="gp-ft-policy-link">{t.terms}</Link>
            <span style={{ color: 'var(--line)' }}>·</span>
            <Link href="/editorial-guidelines" className="gp-ft-policy-link">{t.editorial}</Link>
            <span style={{ color: 'var(--line)' }}>·</span>
            <Link href="/grievance" className="gp-ft-policy-link">{t.grievance}</Link>
            <span style={{ color: 'var(--line)' }}>·</span>
            <Link href="/delete-account" className="gp-ft-policy-link">{t.deleteAccount}</Link>
          </div>

          <button onClick={scrollToTop} className="gp-ft-scroll-top" aria-label={t.top} title={t.top}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5"/>
              <path d="M5 12l7-7 7 7"/>
            </svg>
          </button>
        </div>
      </div>

    </footer>
    </>
  );
}