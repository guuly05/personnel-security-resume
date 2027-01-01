/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useState, useEffect, useRef, useCallback } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { PERSONAL_INFO } from './constants.ts';
import { Icon } from './components/Icon.tsx';
import { SeoHead } from './components/SeoHead.tsx';
import { useTerminal } from './hooks/useTerminal.ts';
import { pathToSection, hashToSection, sectionToPath, type Section } from './routing.ts';
import { BLOG_POST_SLUGS } from './blog/postSlugs.ts';

// Code-split pages for faster initial bundle loading
const BirthdayConfetti = lazy(() =>
  import('./components/BirthdayConfetti.tsx').then((module) => ({ default: module.BirthdayConfetti })),
);
const Terminal = lazy(() =>
  import('./components/Terminal.tsx').then((module) => ({ default: module.Terminal })),
);
const SearchDialog = lazy(() => import('./search/SearchDialog.tsx').then((module) => ({ default: module.SearchDialog })));
const HomePage = lazy(() => import('./pages/Home.tsx'));
const AboutPage = lazy(() => import('./pages/About.tsx'));
const SkillsPage = lazy(() => import('./pages/Skills.tsx'));
const ExperiencePage = lazy(() => import('./pages/Experience.tsx'));
const CertificatesPage = lazy(() => import('./pages/Certificates.tsx'));
const PortfolioPage = lazy(() => import('./pages/Portfolio.tsx'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetail.tsx'));
const SystemsAtlasPage = lazy(() => import('./pages/SystemsAtlas.tsx'));
const BlogPage = lazy(() => import('./pages/Blog.tsx'));
const ContactPage = lazy(() => import('./pages/Contact.tsx'));
const BookCallPage = lazy(() => import('./pages/BookCall.tsx'));
const LegalPage = lazy(() => import('./pages/Legal.tsx'));
const AnnualRecapPage = lazy(() => import('./pages/AnnualRecap.tsx'));
const NotFoundPage = lazy(() => import('./pages/NotFound.tsx'));

// Load a destination while the user is aiming at it, so navigation does not
// wait for the browser to fetch and parse a page chunk after the click.
const prefetchedRoutes = new Set<Section>();
const prefetchRoute = (section: Section) => {
  if (prefetchedRoutes.has(section)) return;
  const loaders: Partial<Record<Section, () => Promise<unknown>>> = {
    home: () => import('./pages/Home.tsx'),
    about: () => import('./pages/About.tsx'),
    skills: () => import('./pages/Skills.tsx'),
    experience: () => import('./pages/Experience.tsx'),
    certificates: () => import('./pages/Certificates.tsx'),
    portfolio: () => import('./pages/Portfolio.tsx'),
    'portfolio-project': () => import('./pages/ProjectDetail.tsx'),
    systems: () => import('./pages/SystemsAtlas.tsx'),
    blog: () => import('./pages/Blog.tsx'),
    contact: () => import('./pages/Contact.tsx'),
    book: () => import('./pages/BookCall.tsx'),
    'privacy-policy': () => import('./pages/Legal.tsx'),
    'terms-of-service': () => import('./pages/Legal.tsx'),
    recap: () => import('./pages/AnnualRecap.tsx'),
    'not-found': () => import('./pages/NotFound.tsx'),
  };
  const load = loaders[section];
  if (!load) return;
  prefetchedRoutes.add(section);
  void load().catch(() => prefetchedRoutes.delete(section));
};

function checkIsJuly27Today(): boolean {
  const today = new Date();
  // July is month index 6 (0-indexed)
  return today.getMonth() === 6 && today.getDate() === 27;
}

type NavigationItem = {
  id: Section;
  label: string;
  icon: string;
};

const moreNavItems: NavigationItem[] = [
  { id: 'skills', label: 'Skills', icon: 'sparkles' },
  { id: 'certificates', label: 'Credentials', icon: 'graduation-cap' },
  { id: 'systems', label: 'Systems Atlas', icon: 'layers' },
  { id: 'blog', label: 'Writing', icon: 'book-open' },
  { id: 'book', label: 'Book a Call', icon: 'calendar-days' },
  { id: 'privacy-policy', label: 'Privacy Policy', icon: 'file-text' },
  { id: 'terms-of-service', label: 'Terms of Service', icon: 'file-text' },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>(() =>
    typeof window === 'undefined' ? 'home' : pathToSection(window.location.pathname, BLOG_POST_SLUGS),
  );
  const [activeProjectSlug, setActiveProjectSlug] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const segments = window.location.pathname.replace(/^\/+/, '').split('/');
    return segments[0] === 'portfolio' && segments[1] ? segments[1] : null;
  });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [hasOpenedTerminal, setHasOpenedTerminal] = useState(false);
  const [isBlogFocusMode, setIsBlogFocusMode] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);

  const terminal = useTerminal();
  const closeSearch = useCallback(() => setIsSearchOpen(false), []);
  const navigateSearchResult = useCallback((path: string) => {
    const state = window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
    window.history.replaceState({ ...state, scrollY: window.scrollY }, '', window.location.href);
    window.history.pushState({ scrollY: 0 }, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo(0, 0);
    setIsMenuOpen(false);
    setIsMoreMenuOpen(false);
  }, []);

  useEffect(() => {
    if (terminal.isOpen) setHasOpenedTerminal(true);
  }, [terminal.isOpen]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const isJuly27 = checkIsJuly27Today();

  useEffect(() => {
    if (!isMoreMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !moreMenuRef.current?.contains(event.target)) {
        setIsMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMoreMenuOpen(false);
        moreMenuButtonRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMoreMenuOpen]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const firstLink = mobileMenuRef.current?.querySelector<HTMLElement>('a[href]');
    firstLink?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        mobileMenuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  // Global keyboard shortcut: Ctrl+Alt+G toggles the terminal
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((open) => !open);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        terminal.toggleTerminal();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [terminal.toggleTerminal]);

  useEffect(() => {
    // Let the app own scroll restoration so client-side route changes behave
    // like document navigations while browser back/forward restores prior pages.
    window.history.scrollRestoration = 'manual';

    const saveScrollPosition = () => {
      const state = window.history.state && typeof window.history.state === 'object'
        ? window.history.state
        : {};
      window.history.replaceState({ ...state, scrollY: window.scrollY }, '', window.location.href);
    };

    const applyCurrentRoute = () => {
      const legacyHashSection = hashToSection(window.location.hash);
      if (legacyHashSection) {
        window.history.replaceState(null, '', sectionToPath(legacyHashSection));
        setActiveSection(legacyHashSection);
        return;
      }

      setActiveSection(pathToSection(window.location.pathname, BLOG_POST_SLUGS));
      const segments = window.location.pathname.replace(/^\/+/, '').split('/');
      setActiveProjectSlug(segments[0] === 'portfolio' && segments[1] ? segments[1] : null);
    };

    const handleDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const anchor = (event.target as Element | null)?.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute('download')) {
        return;
      }

      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) return;

      const nextSection = pathToSection(url.pathname, BLOG_POST_SLUGS);
      const isKnownRoute = nextSection !== 'not-found' || url.pathname === '/404';
      if (!isKnownRoute) return;

      event.preventDefault();
      saveScrollPosition();
      window.history.pushState({ scrollY: 0 }, '', url.pathname);
      window.dispatchEvent(new PopStateEvent('popstate'));
      window.scrollTo(0, 0);
      const segments = url.pathname.replace(/^\/+/, '').split('/');
      setActiveProjectSlug(segments[0] === 'portfolio' && segments[1] ? segments[1] : null);
      setIsMenuOpen(false);
      setIsMoreMenuOpen(false);
    };

    const handleRouteIntent = (event: Event) => {
      const anchor = (event.target as Element | null)?.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute('download')) return;
      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) return;
      const section = pathToSection(url.pathname, BLOG_POST_SLUGS);
      if (section !== 'not-found' || url.pathname === '/404') prefetchRoute(section);
    };

    window.addEventListener('popstate', applyCurrentRoute);
    let pendingScrollSave: number | null = null;
    const handleScroll = () => {
      if (pendingScrollSave !== null) return;
      pendingScrollSave = window.setTimeout(() => {
        pendingScrollSave = null;
        saveScrollPosition();
      }, 80);
    };
    const handlePopScroll = (event: PopStateEvent) => {
      if (pendingScrollSave !== null) {
        window.clearTimeout(pendingScrollSave);
        pendingScrollSave = null;
      }
      const scrollY = typeof event.state?.scrollY === 'number' ? event.state.scrollY : 0;
      window.requestAnimationFrame(() => window.scrollTo(0, scrollY));
    };
    window.addEventListener('popstate', handlePopScroll);
    window.addEventListener('scroll', handleScroll, { passive: true });
    saveScrollPosition();
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('pointerover', handleRouteIntent, { passive: true });
    document.addEventListener('focusin', handleRouteIntent);
    applyCurrentRoute();

    return () => {
      window.removeEventListener('popstate', applyCurrentRoute);
      window.removeEventListener('popstate', handlePopScroll);
      window.removeEventListener('scroll', handleScroll);
      if (pendingScrollSave !== null) window.clearTimeout(pendingScrollSave);
      document.removeEventListener('click', handleDocumentClick);
      document.removeEventListener('pointerover', handleRouteIntent);
      document.removeEventListener('focusin', handleRouteIntent);
    };
  }, []);

  useEffect(() => {
    if (activeSection !== 'blog') {
      setIsBlogFocusMode(false);
    }
  }, [activeSection]);

  const navItems: NavigationItem[] = [
    { id: 'portfolio', label: 'Projects', icon: 'layout' },
    { id: 'experience', label: 'Experience', icon: 'briefcase' },
    { id: 'about', label: 'About', icon: 'user' },
  ];

  const isBlogSection = activeSection === 'blog';
  const chromeClassName =
    isBlogSection && isBlogFocusMode ? 'opacity-0 pointer-events-none max-h-0 overflow-hidden' : '';

  return (
    <div className="site-shell min-h-screen p-3 sm:p-4 md:p-8 lg:p-12 selection:bg-[var(--accent)]/20 bg-[var(--color-bg)] text-[var(--color-text)] transition-colors duration-300">
      {/* Particle confetti only activates on July 27th */}
      {(isJuly27 || activeSection === 'recap') && (
        <Suspense fallback={null}>
          <BirthdayConfetti isActive />
        </Suspense>
      )}

      {/* Dynamic SEO head tags */}
      <SeoHead section={activeSection} />

      {/* Top Navbar */}
      <a className="skip-to-content" href="#main-content">Skip to content</a>
      <nav
        aria-label="Primary navigation"
        className={`site-nav max-w-7xl mx-auto mb-10 border-b border-[var(--border)] px-1 py-4 transition-colors duration-300 flex flex-wrap items-center justify-between gap-4 ${chromeClassName}`}
      >
        <div className="site-brand flex items-center gap-3 pl-2">
          <a
            href="/"
            onClick={() => {
              setActiveSection('home');
              setIsMenuOpen(false);
            }}
            className="inline-flex items-center gap-3"
            aria-label="Home"
          >
            <img src="/favicon.svg" alt="" className="h-10 w-10 rounded-lg" />
          </a>
          <div className="hidden sm:block">
            <span className="block text-sm font-bold leading-tight">{PERSONAL_INFO.name}</span>
            <p className="text-[10px] text-brand-cyan font-mono tracking-tighter uppercase">
              {PERSONAL_INFO.title}
            </p>
          </div>
        </div>

        {/* Desktop Nav */}
        <div className="site-primary-nav hidden xl:flex items-center gap-3 xl:gap-5">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={sectionToPath(item.id)}
              onClick={() => setActiveSection(item.id)}
              aria-current={activeSection === item.id || (item.id === 'portfolio' && activeSection === 'portfolio-project') ? 'page' : undefined}
              className={`border-b-2 py-2 text-sm transition-colors duration-200 ${
                (activeSection === item.id || (item.id === 'portfolio' && activeSection === 'portfolio-project'))
                  ? 'border-[var(--accent)] font-semibold text-[var(--color-text)]'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {item.label}
            </a>
          ))}
          <div className="site-more relative" ref={moreMenuRef}>
            <button
              ref={moreMenuButtonRef}
              type="button"
              aria-expanded={isMoreMenuOpen}
              aria-label="More pages"
              onClick={() => setIsMoreMenuOpen((open) => !open)}
              className={`site-more-trigger inline-flex items-center gap-1 py-2 text-sm transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                moreNavItems.some((item) => item.id === activeSection)
                  ? 'font-semibold text-[var(--accent)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              More
              <Icon
                name="chevron-right"
                size={14}
                className={`transition-transform ${isMoreMenuOpen ? 'rotate-90' : ''}`}
              />
            </button>
            {isMoreMenuOpen && (
                <div className="site-more-menu app-menu-enter absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl">
                  <p className="px-3 pb-2 pt-1 text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[var(--color-text-muted)]">
                    More pages
                  </p>
                  <nav aria-label="More pages" className="flex flex-col gap-1">
                    {moreNavItems.map((item) => (
                      <a
                        key={item.id}
                        href={sectionToPath(item.id)}
                        onClick={() => {
                          setActiveSection(item.id);
                          setIsMoreMenuOpen(false);
                        }}
                        aria-current={activeSection === item.id ? 'page' : undefined}
                        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                          activeSection === item.id
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'text-[var(--color-text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--color-text)]'
                        }`}
                      >
                        <Icon name={item.icon} size={17} />
                        <span>{item.label}</span>
                      </a>
                    ))}
                  </nav>
                </div>
            )}
          </div>
        </div>

        <div className="site-rail-actions hidden xl:flex items-center gap-2">
          <a href="/contact" onClick={() => setActiveSection('contact')} className="site-contact-link">Contact</a>
          <button type="button" onClick={() => setIsSearchOpen(true)} aria-label="Search portfolio" title="Search (Ctrl+K)" className="rounded-md border border-[var(--border)] p-2 text-[var(--color-text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
            <Icon name="search" size={18} />
          </button>
          <button
            type="button"
            onClick={terminal.toggleTerminal}
aria-label={terminal.isOpen ? 'Close terminal' : 'Open terminal'}
            aria-expanded={terminal.isOpen}
            title={terminal.isOpen ? 'Close terminal (Ctrl+Alt+G)' : 'Open terminal (Ctrl+Alt+G)'}
            className="rounded-md border border-[var(--border)] p-2 text-[var(--color-text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <Icon name="terminal" size={18} />
          </button>
          <a
            href="/assets/Guuleed-Maxamuud-Awabdi-CV.pdf"
            target="_blank"
            rel="noreferrer"
            className="rounded-md bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--color-bg)] transition hover:opacity-85 active:translate-y-px"
          >
            View my CV
          </a>
        </div>

        <div className="site-mobile-actions flex items-center gap-2 xl:hidden">
          <button type="button" onClick={() => { setIsSearchOpen(true); setIsMenuOpen(false); }} aria-label="Search portfolio" title="Search (Ctrl+K)" className="min-h-11 min-w-11 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2 text-[var(--color-text)] transition hover:border-[var(--accent)]">
            <Icon name="search" size={20} />
          </button>
          <button
            ref={mobileMenuButtonRef}
            type="button"
            onClick={() => setIsMenuOpen((value) => !value)}
            aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isMenuOpen}
            aria-controls={isMenuOpen ? 'mobile-navigation-menu' : undefined}
            className="min-h-11 min-w-11 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-2 text-[var(--color-text)] transition hover:border-[var(--accent)]"
          >
            <Icon name={isMenuOpen ? 'x' : 'menu'} size={20} />
          </button>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      {isMenuOpen && (
          <nav id="mobile-navigation-menu" ref={mobileMenuRef} aria-label="Mobile navigation" className="app-menu-enter xl:hidden fixed inset-x-4 top-24 z-40 surface-card max-h-[calc(100dvh_-_7rem)] overflow-y-auto overscroll-contain p-4 sm:p-6">
            <div className="mb-4 flex items-center gap-3">
              <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-md" />
              <div className="text-sm font-bold">{PERSONAL_INFO.name}</div>
            </div>
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <a
                  key={item.id}
                  href={sectionToPath(item.id)}
                  onClick={() => {
                    setActiveSection(item.id);
                    setIsMenuOpen(false);
                  }}
                  aria-current={activeSection === item.id || (item.id === 'portfolio' && activeSection === 'portfolio-project') ? 'page' : undefined}
                  className={`
                    flex items-center gap-4 px-4 py-3 rounded-md transition-colors
                    ${
                      (activeSection === item.id || (item.id === 'portfolio' && activeSection === 'portfolio-project'))
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--color-text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--color-text)]'
                    }
                  `}
                >
                  <Icon name={item.icon} size={20} />
                  <span className="text-sm font-medium">{item.label}</span>
                </a>
              ))}
              <a href="/contact" onClick={() => { setActiveSection('contact'); setIsMenuOpen(false); }} className="flex items-center gap-4 rounded-lg px-4 py-3 text-sm font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)]">
                <Icon name="mail" size={20} /><span>Contact</span>
              </a>
            </div>

            <details className="group mt-3 border-t border-[var(--border)] pt-3">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-md px-4 py-3 text-sm font-semibold text-[var(--color-text)] transition-colors hover:bg-[var(--surface-soft)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
                <span>More pages</span>
                <Icon
                  name="chevron-right"
                  size={16}
                  className="transition-transform group-open:rotate-90"
                />
              </summary>
              <div className="mt-1 flex flex-col gap-1 pl-3">
                {moreNavItems.map((item) => (
                  <a
                    key={item.id}
                    href={sectionToPath(item.id)}
                    onClick={() => {
                      setActiveSection(item.id);
                      setIsMenuOpen(false);
                    }}
                    aria-current={activeSection === item.id ? 'page' : undefined}
                    className={`flex items-center gap-4 rounded-md px-4 py-3 transition-colors ${
                      activeSection === item.id
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--color-text-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    <Icon name={item.icon} size={19} />
                    <span className="text-sm font-medium">{item.label}</span>
                  </a>
                ))}
              </div>
            </details>

            <a
              href="/assets/Guuleed-Maxamuud-Awabdi-CV.pdf"
              target="_blank"
              rel="noreferrer"
              className="mt-5 flex items-center justify-center gap-2 rounded-md bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--color-bg)] transition hover:opacity-85"
            >
              <Icon name="file-text" size={16} /> View my CV
            </a>
            <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
              <button
                type="button"
                onClick={() => { terminal.openTerminal(); setIsMenuOpen(false); }}
                aria-label="Open terminal"
                className="inline-flex items-center gap-2 rounded-md py-2 text-sm font-medium text-[var(--color-text-muted)] transition-colors hover:text-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <Icon name="terminal" size={17} />
                <span>Open terminal</span>
              </button>
              <span className="text-xs text-[var(--color-text-muted)]">Ctrl + Alt + G</span>
            </div>
          </nav>
      )}

      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} className="site-main max-w-7xl mx-auto relative">
        <Suspense
          fallback={
            <div className="flex h-64 w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] p-8">
              <div className="flex items-center gap-3 text-sm font-semibold text-[var(--color-text-muted)]">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
                <span>Loading section...</span>
              </div>
            </div>
          }
        >
            <div key={`${activeSection}:${activeProjectSlug ?? ''}`} className="app-route-enter">
              {activeSection === 'home' && <HomePage />}
              {activeSection === 'about' && <AboutPage />}
              {activeSection === 'skills' && <SkillsPage />}
              {activeSection === 'experience' && <ExperiencePage />}
              {activeSection === 'certificates' && <CertificatesPage />}
              {activeSection === 'portfolio' && <PortfolioPage />}
              {activeSection === 'portfolio-project' && <ProjectDetailPage slug={activeProjectSlug ?? ''} />}
              {activeSection === 'systems' && <SystemsAtlasPage />}
              {activeSection === 'book' && <BookCallPage />}
              {activeSection === 'blog' && (
                <BlogPage
                  isFocusMode={isBlogFocusMode}
                  onFocusModeChange={setIsBlogFocusMode}
                />
              )}
              {activeSection === 'contact' && <ContactPage />}
              {activeSection === 'privacy-policy' && <LegalPage kind="privacy" />}
              {activeSection === 'terms-of-service' && <LegalPage kind="terms" />}
              {activeSection === 'recap' && <AnnualRecapPage />}
              {activeSection === 'not-found' && <NotFoundPage />}
            </div>
        </Suspense>
      </main>

      <footer className={`site-footer max-w-7xl mx-auto mt-20 px-1 pb-8 ${chromeClassName}`}>
        <section className="footer-contact" aria-labelledby="footer-contact-title">
          <div>
            <p className="footer-kicker">Get in touch</p>
            <h2 id="footer-contact-title">Let’s build something useful.</h2>
            <p>Have a full-stack role or project in mind? I’d be glad to talk.</p>
          </div>
          <a href="/contact" onClick={() => setActiveSection('contact')} className="footer-contact-action">
            Contact me <Icon name="arrow-up-right" size={17} />
          </a>
        </section>

        <div className="footer-directory">
          <div className="footer-identity">
            <p>{PERSONAL_INFO.name}</p>
            <span>{PERSONAL_INFO.title}</span>
          </div>
          <nav aria-label="Footer directory" className="footer-link-groups">
            <div className="footer-link-group">
              <h3>Explore</h3>
              <a href="/portfolio" onClick={() => setActiveSection('portfolio')}>Work</a>
              <a href="/experience" onClick={() => setActiveSection('experience')}>Experience</a>
              <a href="/skills" onClick={() => setActiveSection('skills')}>Skills</a>
              <a href="/about" onClick={() => setActiveSection('about')}>About</a>
            </div>
            <div className="footer-link-group">
              <h3>More</h3>
              <a href="/certificates" onClick={() => setActiveSection('certificates')}>Credentials</a>
              <a href="/systems" onClick={() => setActiveSection('systems')}>Systems Atlas</a>
              <a href="/blog" onClick={() => setActiveSection('blog')}>Writing</a>
              <a href="/book" onClick={() => setActiveSection('book')}>Book a call</a>
            </div>
            <div className="footer-link-group">
              <h3>Connect</h3>
              <a href={PERSONAL_INFO.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              <a href={PERSONAL_INFO.github} target="_blank" rel="noreferrer">GitHub</a>
              <a href="/assets/Guuleed-Maxamuud-Awabdi-CV.pdf" target="_blank" rel="noreferrer">View CV</a>
              <a href="/contact" onClick={() => setActiveSection('contact')}>Contact</a>
            </div>
            <div className="footer-link-group">
              <h3>Legal</h3>
              <a href="/privacy-policy" onClick={() => setActiveSection('privacy-policy')}>Privacy policy</a>
              <a href="/terms-of-service" onClick={() => setActiveSection('terms-of-service')}>Terms of service</a>
            </div>
          </nav>
        </div>
        <div className="footer-copyright">
          <span>© {new Date().getFullYear()} {PERSONAL_INFO.name}</span>
          <span>All rights reserved.</span>
        </div>
      </footer>

      {isSearchOpen && <Suspense fallback={null}><SearchDialog open onClose={closeSearch} onNavigate={navigateSearchResult} /></Suspense>}

      {/* Terminal overlay — rendered at root so it floats above everything */}
      {hasOpenedTerminal && (
        <Suspense fallback={null}>
          <Terminal
            terminal={terminal}
            onNavigate={(destination) => {
              const path = destination.startsWith('/') ? destination : sectionToPath(destination as Section);
              const state = window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
              window.history.replaceState({ ...state, scrollY: window.scrollY }, '', window.location.href);
              window.history.pushState({ scrollY: 0 }, '', path);
              window.dispatchEvent(new PopStateEvent('popstate'));
              window.scrollTo(0, 0);
            }}
            onTheme={(t) => setTheme(t)}
          />
        </Suspense>
      )}
      <Analytics />
    </div>
  );
}
