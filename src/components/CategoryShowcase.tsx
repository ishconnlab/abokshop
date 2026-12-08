import { CategoryFilter, GenderFilter } from '../types/shop';
import { useTranslation } from '../utils/i18nContext';
import { handleProductImageError } from '../utils/shopLogic';

interface CategoryShowcaseProps {
  onSelectCategory: (gender: GenderFilter, category: CategoryFilter) => void;
  columns?: 2 | 4;
}

const TILES: {
  title: string;
  image: string;
  gender: GenderFilter;
  category: CategoryFilter;
}[] = [
  {
    title: 'M E N',
    image: '/src/assets/images/shoe_ross_zay_black_1796545251330.jpg',
    gender: 'men',
    category: 'all',
  },
  {
    title: 'W O M E N',
    image: '/src/assets/images/shoe_lizzy_lynn_boot_1796545251481.jpg',
    gender: 'women',
    category: 'all',
  },
  {
    title: 'S N E A K E R S',
    image: '/src/assets/images/shoe_jase_morris_white_1796545250744.jpg',
    gender: 'all',
    category: 'sneakers',
  },
  {
    title: 'L O A F E R S',
    image: '/src/assets/images/shoe_elise_loafer_black_1796540647452.jpg',
    gender: 'all',
    category: 'loafers',
  },
];

export function CategoryShowcase({
  onSelectCategory,
  columns = 4,
}: CategoryShowcaseProps) {
  const { t } = useTranslation();
  return (
    <section
      aria-label="Shop by collection category"
      className="bg-white border-b border-neutral-200"
    >
      <div
        className={`grid gap-px bg-neutral-200 ${
          columns === 2 ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'
        }`}
      >
        {TILES.map((tile) => (
          <button
            key={tile.title}
            type="button"
            onClick={() => onSelectCategory(tile.gender, tile.category)}
            className="group relative aspect-[3/4] sm:aspect-[4/5] bg-[#F5F5F5] overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-black"
          >
            <img
              src={tile.image}
              alt={`${tile.title.replace(/\s+/g, '')} collection`}
              onError={handleProductImageError}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6 flex flex-col items-center text-center gap-1.5">
              <h3 className="text-base sm:text-xl font-bold tracking-[0.22em] text-white">
                {tile.title}
              </h3>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white border-b border-white pb-0.5 group-hover:text-neutral-200">
                {t('hero.shopCta')}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
