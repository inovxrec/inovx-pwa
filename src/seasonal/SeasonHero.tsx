import { DiwaliHero, type RangoliRing } from './diwali/DiwaliHero';
import { NewYearHero } from './newyear/NewYearHero';
import { WinterHero } from './winter/WinterHero';
import { useSeason } from './useSeason';

/**
 * The festive band at the top of My Day, the Command Deck and Oversight —
 * whichever season it is, or nothing. The Christmas easter egg is meant to be
 * found, not announced, so it has no hero.
 */
export function SeasonHero({ rangoli }: { rangoli?: RangoliRing[] } = {}) {
  const { season, date } = useSeason();
  if (season === 'diwali') return <DiwaliHero rangoli={rangoli} />;
  if (season === 'newyear-eve' || season === 'newyear') return <NewYearHero date={date} />;
  if (season && season !== 'xmas-egg') return <WinterHero date={date} />;
  return null;
}
