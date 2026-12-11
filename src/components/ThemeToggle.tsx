'use client';
import { useEffect, useState } from 'react';

/**
 * Reader dark/light toggle. Choice localStorage('gpn_theme') me yaad rehta hai,
 * aur <html> par .dark class lagti/hat'ti hai (CSS variables isi se flip hote hain).
 * No-flash: saved theme layout.tsx ke inline script se paint se pehle lag jaata hai.
 */
export default function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
    setReady(true);
  }, []);

  const toggle = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('gpn_theme', next ? 'dark' : 'light');
    } catch {
      /* storage band ho toh is session me kaam karega */
    }
    setDark(next);
    // Homepage header fit-check / koi listener re-measure kar le
    window.dispatchEvent(new Event('resize'));
  };

  const size = compact ? 34 : 36;
  // SSR aur pehle paint par emoji mismatch na ho — ready hone tak neutral
  const label = !ready ? '🌓' : dark ? '☀️' : '🌙';

  return (
    <button
      onClick={toggle}
      aria-label={dark ? 'Light mode' : 'Dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
      style={{
        background: 'var(--surface-3, #f5f4f1)',
        border: '1px solid var(--line, #e5e3df)',
        borderRadius: '50%',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        flexShrink: 0,
        fontSize: compact ? '15px' : '16px',
        lineHeight: 1,
        padding: 0,
      }}
    >
      <span className="notranslate" translate="no" style={{ display: 'block' }}>
        {label}
      </span>
    </button>
  );
}
