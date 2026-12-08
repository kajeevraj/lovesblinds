import { useCallback, useEffect, useState } from 'react';
import ColorsSection from './colors/ColorsSection.jsx';
import ProductsSection from './products/ProductsSection.jsx';
import PricingSection from './pricing/PricingSection.jsx';
import OrdersSection from './orders/OrdersSection.jsx';
import SettingsSection from './settings/SettingsSection.jsx';
import DashboardSection from './dashboard/DashboardSection.jsx';
import FinancialsSection from './financials/FinancialsSection.jsx';
import PromosSection from './promos/PromosSection.jsx';
import CustomersSection from './customers/CustomersSection.jsx';
import SuppliersSection from './suppliers/SuppliersSection.jsx';
import ActivitySection from './activity/ActivitySection.jsx';

// The admin frame: a grouped sidebar, and the section on screen kept in the address (/admin?s=orders&id=...), so a refresh or the
// browser's back button keeps your place and an order can be linked to.
const GROUPS = [
  { label: null, items: [{ id: 'dashboard', label: 'Dashboard', icon: 'dashboard' }] },
  { label: 'Sales', items: [
    { id: 'orders', label: 'Orders', icon: 'orders' },
    { id: 'financials', label: 'Financials', icon: 'financials' },
    { id: 'promos', label: 'Promo codes', icon: 'promos' },
    { id: 'customers', label: 'Customers', icon: 'customers' },
  ] },
  { label: 'Catalog', items: [
    { id: 'colors', label: 'Colors', icon: 'colors' },
    { id: 'products', label: 'Products', icon: 'products' },
    { id: 'pricing', label: 'Pricing', icon: 'pricing' },
  ] },
  { label: 'Setup', items: [
    { id: 'suppliers', label: 'Suppliers', icon: 'suppliers' },
    { id: 'activity', label: 'Activity', icon: 'activity' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.items);

const readLocation = () => {
  const p = new URLSearchParams(window.location.search);
  const s = p.get('s');
  return { section: ALL.some((m) => m.id === s) ? s : 'dashboard', sub: p.get('id') || '' };
};

export default function Shell({ user, signOut }) {
  const [loc, setLoc] = useState(readLocation);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setLoc(readLocation());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const go = useCallback((section, sub = '') => {
    const p = new URLSearchParams();
    if (section !== 'dashboard') p.set('s', section);
    if (sub) p.set('id', sub);
    const url = `/admin${p.toString() ? `?${p}` : ''}`;
    if (url !== window.location.pathname + window.location.search) window.history.pushState(null, '', url);
    setLoc({ section, sub }); setOpen(false);
    window.scrollTo(0, 0);
  }, []);
  const { section, sub } = loc;
  const current = ALL.find((m) => m.id === section);
  useEffect(() => { document.title = `${current?.label || 'Admin'} · Admin · Love’s Blinds`; }, [current]);

  let body;
  switch (section) {
    case 'dashboard': body = <DashboardSection go={go} />; break;
    case 'orders': body = <OrdersSection sub={sub} go={go} />; break;
    case 'financials': body = <FinancialsSection go={go} />; break;
    case 'promos': body = <PromosSection go={go} />; break;
    case 'customers': body = <CustomersSection sub={sub} go={go} />; break;
    case 'suppliers': body = <SuppliersSection />; break;
    case 'activity': body = <ActivitySection go={go} />; break;
    case 'colors': body = <ColorsSection />; break;
    case 'products': body = <ProductsSection />; break;
    case 'pricing': body = <PricingSection />; break;
    case 'settings': body = <SettingsSection />; break;
    default: body = (
      <div className="adm-card adm-soon">
        <h1>{current.label}</h1>
        <p className="adm-muted">Coming soon. This screen is part of the admin rebuild and lands in a later step.</p>
      </div>
    );
  }

  return (
    <div className="adm adm-shell">
      <header className="adm-topbar">
        <button className="adm-btn adm-menu-btn" aria-expanded={open} aria-controls="adm-nav" onClick={() => setOpen((o) => !o)}>{open ? 'Close' : 'Menu'}</button>
        <strong className="adm-brand-sm">Admin</strong>
        <button className="adm-btn adm-btn-quiet" onClick={() => signOut()}>Sign out</button>
      </header>
      <nav id="adm-nav" className={`adm-side${open ? ' is-open' : ''}`} aria-label="Admin sections">
        <div className="adm-brand">Love’s Blinds<span>Admin</span></div>
        {GROUPS.map((g, gi) => (
          <div key={gi} className="adm-navgroup">
            {g.label && <div className="adm-navlabel">{g.label}</div>}
            <ul>
              {g.items.map((m) => (
                <li key={m.id}>
                  <button className={`adm-nav-item${section === m.id ? ' is-current' : ''}`} onClick={() => go(m.id)} aria-current={section === m.id ? 'page' : undefined}>
                    <span className="adm-nav-text"><NavIcon name={m.icon} />{m.label}</span>{m.soon && <small>Soon</small>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div className="adm-side-foot">
          <a className="adm-small adm-sitelink" href="/" target="_blank" rel="noreferrer">View the site ↗</a>
          <div className="adm-muted adm-email" title={user?.email}>{user?.email}</div>
          <button className="adm-btn" onClick={() => signOut()}>Sign out</button>
        </div>
      </nav>
      <main className="adm-main">{body}</main>
    </div>
  );
}

// Small line icons for the menu (24px grid, drawn with the text color).
const PATHS = {
  dashboard: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  orders: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
  financials: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  promos: 'M3 12l9-9h8v8l-9 9zM15.5 8.5h.01',
  customers: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 100-6M22 21c0-3-2-5-5-5.5',
  colors: 'M12 3a9 9 0 100 18c1 0 1.5-.8 1.5-1.5 0-1-1-1.5-1-2.5s.8-1.5 2-1.5H17a4 4 0 004-4c0-4.5-4-8.5-9-8.5zM7.5 11h.01M10 7h.01M14.5 7h.01',
  products: 'M4 4h16v4H4zM4 10h16v4H4zM4 16h16v4H4z',
  pricing: 'M12 3v18M16.5 7.5C16 6 14.5 5 12 5c-2.5 0-4.5 1.2-4.5 3.2 0 4.6 9 2.4 9 7 0 2-2 3.3-4.5 3.3-2.7 0-4.3-1.2-4.8-3',
  suppliers: 'M3 7h13l-3-3M21 17H8l3 3',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00-1.2-2.9H3a2 2 0 110-4h.1a1.7 1.7 0 001.2-2.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 002.9-1.2V3a2 2 0 114 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 001.2 2.9H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
};
function NavIcon({ name }) {
  return <svg className="adm-nav-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={PATHS[name]} /></svg>;
}
