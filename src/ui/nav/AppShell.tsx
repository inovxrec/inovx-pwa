import { Suspense, lazy, useEffect, useState } from 'react';
import { Outlet, useLocation, useMatches } from 'react-router-dom';
import { useAuth } from '../../store/authStore';
import { useIsDesktop } from '../../hooks/useBreakpoint';
import { useHideOnScroll } from '../../hooks/useHideOnScroll';
import { offlineSinceLabel, useOnlineStatus } from '../../hooks/useOnlineStatus';
import { usePermissionCheck } from '../../hooks/usePermission';
import { useUnreadCount } from '../../hooks/useUnreadCount';
import { splitForBottomBar, visibleNavItems } from '../../lib/navConfig';
import { NavRail } from './NavRail';
import { BottomBar } from './BottomBar';
import { Header } from './Header';
import { MoreSheet } from './MoreSheet';
import { OfflineBanner } from './OfflineBanner';
import { PageTransition } from './PageTransition';
import { SearchPalette } from './SearchPalette';
import { PullToRefresh } from './PullToRefresh';
import { useSeason } from '../../seasonal/useSeason';
/*
  Fetched when a task is first opened, not before.

  As a static import this dragged TaskBody — and through it the whole patterns
  barrel, 242 KB — into the entry chunk, so every visitor downloaded the task
  drawer to look at the sign-in form. It only ever renders on desktop, after
  someone clicks a card.
*/
const TaskDrawer = lazy(() =>
  import('../../screens/task/TaskDetail').then((m) => ({ default: m.TaskDrawer })),
);
/*
  The festival's overlays — opening, fireworks, sparkler, the Deepavali ticket.
  Fetched only while the season is on.
*/
const DiwaliLayer = lazy(() =>
  import('../../seasonal/diwali/DiwaliLayer').then((m) => ({ default: m.DiwaliLayer })),
);
const NewYearLayer = lazy(() =>
  import('../../seasonal/newyear/NewYearLayer').then((m) => ({ default: m.NewYearLayer })),
);
const WinterLayer = lazy(() =>
  import('../../seasonal/winter/WinterLayer').then((m) => ({ default: m.WinterLayer })),
);
import './AppShell.css';

/** Route handles carry their own title so the header doesn't map paths itself. */
export interface RouteHandle {
  title?: string;
  /** Full-screen routes (task detail on mobile) show a back chevron. */
  back?: boolean;
}

/**
 * The authenticated frame: nav chrome, header, offline banner and the routed
 * screen.
 *
 * §8 fork #1 lives here. Below 1024px only the bottom bar is rendered and above
 * it only the rail — never both with one hidden, since §8 forbids using
 * display:none to hide desktop markup from phones.
 */
export function AppShell() {
  const { session } = useAuth();
  const can = usePermissionCheck();
  const isDesktop = useIsDesktop();
  const online = useOnlineStatus();
  const headerVisible = useHideOnScroll();
  const { season, level, date } = useSeason();
  const [moreOpen, setMoreOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  // ⌘K / Ctrl+K opens search from anywhere in the app.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // A screen with its own search bar (People) claims the shortcut first.
      if (event.defaultPrevented) return;
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearching(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const { pathname } = useLocation();
  const matches = useMatches();

  /*
    The nearest ancestor that names itself, not simply the last match — a
    nested route like /admin/members has no title of its own and would
    otherwise fall back to the app name.
  */
  const handle =
    ([...matches].reverse().find((match) => (match.handle as RouteHandle | undefined)?.title)
      ?.handle as RouteHandle | undefined) ?? {};

  const unread = useUnreadCount();
  const counts = { notifications: unread };

  const items = session ? visibleNavItems(session.role, can) : [];
  const { tabs, more } = splitForBottomBar(items);
  const moreActive = more.some((item) => pathname.startsWith(item.path));

  // A route change while the sheet is open would leave it covering the new
  // screen — including on browser back, which MoreSheet's own close can't
  // catch. Adjusting during render is the cheaper half of the trade against an
  // effect that would paint the stale sheet for a frame first.
  const [sheetPath, setSheetPath] = useState(pathname);
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    setMoreOpen(false);
  }

  return (
    <div className={isDesktop ? 'shell shell--rail' : 'shell'}>
      {/* §11 — the first stop for a keyboard, before the whole nav. */}
      <a className="shell__skip" href="#main">Skip to content</a>

      {isDesktop && <NavRail items={items} counts={counts} />}

      <div className="shell__frame">
        <Header
          title={handle.title ?? 'INOVX Ops'}
          showBack={handle.back}
          showLogo={!isDesktop}
          visible={headerVisible}
          onSearch={() => setSearching(true)}
        />

        {!online && <OfflineBanner offlineSince={offlineSinceLabel()} />}
        {searching && <SearchPalette onClose={() => setSearching(false)} />}
        {!isDesktop && <PullToRefresh />}
        {season === 'diwali' && (
          <Suspense fallback={null}>
            <DiwaliLayer level={level} date={date} />
          </Suspense>
        )}
        {(season === 'newyear-eve' || season === 'newyear') && (
          <Suspense fallback={null}>
            <NewYearLayer season={season} level={level} date={date} />
          </Suspense>
        )}
        {season?.startsWith('xmas') && (
          <Suspense fallback={null}>
            <WinterLayer season={season} level={level} date={date} />
          </Suspense>
        )}

        <main className="shell__main" id="main" tabIndex={-1}>
          <PageTransition routeKey={pathname}>
            <Outlet />
          </PageTransition>
        </main>

        {/*
          §9.8's desktop drawer lives at the shell level, driven by a ?task=
          search param, so the screen behind it stays mounted and interactive.
          It renders nothing when the param is absent, and nothing on mobile,
          where the task is a route of its own.
        */}
        {/* No fallback: the drawer animates in, and a spinner behind it would
            only flash. The board underneath stays interactive either way. */}
        {isDesktop && (
          <Suspense fallback={null}>
            <TaskDrawer />
          </Suspense>
        )}
      </div>

      {!isDesktop && (
        <>
          <BottomBar
            tabs={tabs}
            counts={counts}
            onMore={() => setMoreOpen(true)}
            moreOpen={moreOpen}
            moreActive={moreActive}
          />
          <MoreSheet
            open={moreOpen}
            onClose={() => setMoreOpen(false)}
            items={more}
            counts={counts}
          />
        </>
      )}
    </div>
  );
}
