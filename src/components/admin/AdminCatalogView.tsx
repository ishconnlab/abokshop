import {
  Copy,
  Edit3,
  Eye,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { EU_SIZES, PRODUCTS } from '../../data/catalog';
import {
  CategoryFilter,
  FootwearCategory,
  GenderCategory,
  Product,
} from '../../types/shop';
import { formatCurrency } from '../../utils/shopLogic';

interface AdminCatalogViewProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onPreviewProduct?: (product: Product) => void;
  onResetDemoData: () => void;
}

const PRESET_IMAGES = [
  {
    label: 'Jase Morris White',
    url: '/src/assets/images/shoe_jase_morris_white_1796545250744.jpg',
  },
  {
    label: 'Ray Venti Grey',
    url: '/src/assets/images/shoe_ray_venti_grey_1796545251027.jpg',
  },
  {
    label: 'Ross Zay Noir',
    url: '/src/assets/images/shoe_ross_zay_black_1796545251330.jpg',
  },
  {
    label: 'Logan Chad Noir',
    url: '/src/assets/images/shoe_logan_chelsea_black_1796540647407.jpg',
  },
  {
    label: 'Lizzy Lynn Boot',
    url: '/src/assets/images/shoe_lizzy_lynn_boot_1796545251481.jpg',
  },
  {
    label: 'Jones Gatsby Loafer',
    url: '/src/assets/images/shoe_elise_loafer_black_1796540647452.jpg',
  },
  {
    label: 'James Belt Noir',
    url: '/src/assets/images/acc_james_belt_black_1796545252281.jpg',
  },
  {
    label: 'Nova Socks 2-Pack',
    url: '/src/assets/images/acc_nova_socks_pack_1796545251677.jpg',
  },
];

export function AdminCatalogView({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onPreviewProduct,
  onResetDemoData,
}: AdminCatalogViewProps) {
  const productFormRef = useRef<HTMLFormElement | null>(null);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productFormOpen, setProductFormOpen] = useState(false);

  const [pSku, setPSku] = useState('');
  const [pName, setPName] = useState('');
  const [pSubtitle, setPSubtitle] = useState('');
  const [pCategory, setPCategory] = useState<FootwearCategory>('sneakers');
  const [pGender, setPGender] = useState<GenderCategory>('unisex');
  const [pPrice, setPPrice] = useState('250000');
  const [pCompareAtPrice, setPCompareAtPrice] = useState('');
  const [pColorway, setPColorway] = useState('Obsidian Black / Matte Sole');
  const [pMaterial, setPMaterial] = useState('100% Portuguese Calfskin');
  const [pSole, setPSole] = useState('Extralight EVA Cupsole (4.0 cm)');
  const [pHeelHeight, setPHeelHeight] = useState('3.0 cm');
  const [pSoleThickness, setPSoleThickness] = useState('2.2 cm');
  const [pFitNote, setPFitNote] = useState('True to EU size.');
  const [pDescription, setPDescription] = useState(
    'Crafted in limited monochrome batch with featherlight architectural comfort.'
  );
  const [pTag, setPTag] = useState('New Drop');
  const [pImage, setPImage] = useState(PRESET_IMAGES[0].url);
  const [pSizes, setPSizes] = useState<number[]>([38, 39, 40, 41, 42, 43, 44]);

  const [catalogCategoryFilter, setCatalogCategoryFilter] =
    useState<CategoryFilter>('all');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<
    string | null
  >(null);
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (
        catalogCategoryFilter !== 'all' &&
        p.category !== catalogCategoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.colorway.toLowerCase().includes(q) ||
        p.gender.toLowerCase().includes(q)
      );
    });
  }, [products, catalogCategoryFilter, catalogSearch]);

  const showNotice = (msg: string) => {
    setCatalogNotice(msg);
    window.setTimeout(() => setCatalogNotice(null), 2800);
  };

  const scrollToForm = () => {
    window.setTimeout(() => {
      productFormRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 40);
  };

  const openNewProductForm = () => {
    setEditingProductId(null);
    setPSku(`ABK-NEW-${String(products.length + 1).padStart(2, '0')}`);
    setPName('');
    setPSubtitle('Architectural Monochrome Calfskin');
    setPCategory('sneakers');
    setPGender('unisex');
    setPPrice('250000');
    setPCompareAtPrice('');
    setPColorway('Triple Noir / Matte Sole');
    setPMaterial('100% Full-Grain Calfskin');
    setPSole('Lightweight Blown EVA Outsole (4.0 cm)');
    setPHeelHeight('3.0 cm');
    setPSoleThickness('2.2 cm');
    setPFitNote('True to EU size.');
    setPDescription(
      'Hand-finished monochrome silhouette combining structured Italian leather with extralight cushioning.'
    );
    setPTag('New Drop');
    setPImage(PRESET_IMAGES[0].url);
    setPSizes([38, 39, 40, 41, 42, 43, 44]);
    setProductFormOpen(true);
    scrollToForm();
  };

  const openEditProductForm = (product: Product) => {
    setEditingProductId(product.id);
    setPSku(product.sku);
    setPName(product.name);
    setPSubtitle(product.subtitle);
    setPCategory(product.category);
    setPGender(product.gender);
    setPPrice(String(product.price));
    setPCompareAtPrice(
      product.compareAtPrice ? String(product.compareAtPrice) : ''
    );
    setPColorway(product.colorway);
    setPMaterial(product.material);
    setPSole(product.sole);
    setPHeelHeight(product.heelHeight || '');
    setPSoleThickness(product.soleThickness || '');
    setPFitNote(product.fitNote);
    setPDescription(product.description);
    setPTag(product.tag || '');
    setPImage(product.image);
    setPSizes([...product.sizes]);
    setProductFormOpen(true);
    scrollToForm();
  };

  const handleCloneProduct = (product: Product) => {
    const clone: Product = {
      ...product,
      id: `${product.id}-copy-${Date.now().toString().slice(-4)}`,
      sku: `${product.sku}-C`,
      name: `${product.name} (Copy)`,
      sizes: [...product.sizes],
      gallery: product.gallery ? [...product.gallery] : [product.image],
    };
    onAddProduct(clone);
    showNotice(`Duplicated "${product.name}" in catalog.`);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    const priceNum = Math.max(1000, Math.round(Number(pPrice) || 231000));
    const parsedCompare = Number(pCompareAtPrice);
    const compareNum =
      parsedCompare && parsedCompare > priceNum
        ? Math.round(parsedCompare)
        : undefined;
    const validSizes =
      pSizes.length > 0 ? [...pSizes].sort((a, b) => a - b) : [40, 41, 42];
    const existing = editingProductId
      ? products.find((p) => p.id === editingProductId)
      : undefined;

    const cleanImage = pImage.trim() || PRODUCTS[0].image;
    const gallery = existing?.gallery?.length
      ? [cleanImage, ...existing.gallery.filter((g) => g !== cleanImage)]
      : [cleanImage];

    const computedTag =
      pTag.trim() ||
      (compareNum ? `Save ${formatCurrency(compareNum - priceNum)}` : undefined);

    const nextProduct: Product = {
      id:
        editingProductId ||
        `${pName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`,
      sku: pSku.trim() || 'ABK-001',
      name: pName.trim(),
      subtitle: pSubtitle.trim() || 'Monochrome Calfskin Edition',
      category: pCategory,
      gender: pGender,
      price: priceNum,
      compareAtPrice: compareNum,
      colorway: pColorway.trim() || 'Monochrome Black',
      colorGroup: existing?.colorGroup,
      material: pMaterial.trim() || 'Full-Grain Calfskin',
      sole: pSole.trim() || 'Extralight EVA Sole',
      heelHeight: pHeelHeight.trim() || undefined,
      soleThickness: pSoleThickness.trim() || undefined,
      fitNote: pFitNote.trim() || 'True to EU size.',
      description: pDescription.trim(),
      image: cleanImage,
      gallery,
      sizes: validSizes,
      tag: computedTag,
    };

    if (editingProductId) {
      onUpdateProduct(nextProduct);
      showNotice(
        `Updated "${nextProduct.name}" (${formatCurrency(nextProduct.price)}).`
      );
    } else {
      onAddProduct(nextProduct);
      showNotice(
        `Created "${nextProduct.name}" (${formatCurrency(nextProduct.price)}).`
      );
    }
    setProductFormOpen(false);
    setEditingProductId(null);
  };

  return (
    <div className="space-y-5">
      {catalogNotice && (
        <div
          role="status"
          className="bg-black text-white rounded-lg px-4 py-2.5 text-xs font-semibold tracking-wide"
        >
          {catalogNotice}
        </div>
      )}

      {/* Catalog Toolbar */}
      <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg overflow-x-auto no-scrollbar">
          {(
            ['all', 'sneakers', 'boots', 'loafers', 'accessories'] as CategoryFilter[]
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatalogCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                catalogCategoryFilter === cat
                  ? 'bg-white text-black shadow-xs font-semibold'
                  : 'text-neutral-600 hover:text-black'
              }`}
            >
              {cat === 'all' ? 'All Items' : cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 min-w-0">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search catalog by SKU, model, or colorway"
              value={catalogSearch}
              onChange={(e) => setCatalogSearch(e.target.value)}
              placeholder="Search SKU, model, colorway..."
              className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-neutral-300 bg-white text-xs sm:text-sm text-black focus:outline-none focus:border-black"
            />
          </div>

          <div className="hidden lg:inline-flex items-center p-1 bg-neutral-100 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-black shadow-xs'
                  : 'text-neutral-500 hover:text-black'
              }`}
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-black shadow-xs'
                  : 'text-neutral-500 hover:text-black'
              }`}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            data-testid="admin-add-product-btn"
            onClick={openNewProductForm}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-lg bg-black text-white text-xs font-semibold hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Product CRUD Editor Form with Live Preview Card */}
      {productFormOpen && (
        <form
          ref={productFormRef}
          data-testid="admin-product-form"
          onSubmit={handleSaveProduct}
          className="bg-white border border-black rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 border-b border-neutral-200 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-black">
                {editingProductId ? 'Edit Catalog Item' : 'Add New Catalog Item'}
              </h2>
              <p className="text-xs text-neutral-500">
                Changes sync immediately across the Storefront &amp; Checkout
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setProductFormOpen(false);
                setEditingProductId(null);
              }}
              className="text-xs font-semibold text-neutral-600 hover:text-black underline shrink-0"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Form Fields */}
            <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="admin-prod-sku" className="block text-xs font-medium text-neutral-600 mb-1">
                  SKU Code *
                </label>
                <input
                  id="admin-prod-sku"
                  type="text"
                  required
                  value={pSku}
                  onChange={(e) => setPSku(e.target.value)}
                  placeholder="21098000-30X"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-prod-name-input" className="block text-xs font-medium text-neutral-600 mb-1">
                  Model Name *
                </label>
                <input
                  id="admin-prod-name-input"
                  type="text"
                  required
                  data-testid="admin-prod-name"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Jase Morris"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-prod-subtitle" className="block text-xs font-medium text-neutral-600 mb-1">
                  Subtitle
                </label>
                <input
                  id="admin-prod-subtitle"
                  type="text"
                  value={pSubtitle}
                  onChange={(e) => setPSubtitle(e.target.value)}
                  placeholder="White Sneakers for Men"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-prod-price-input" className="block text-xs font-medium text-neutral-600 mb-1">
                  Active Price (RWF) *
                </label>
                <input
                  id="admin-prod-price-input"
                  type="number"
                  required
                  min={1000}
                  step={500}
                  data-testid="admin-prod-price"
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  placeholder="231000"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="admin-prod-compare-price" className="block text-xs font-medium text-neutral-600 mb-1">
                  Compare-At Price (RWF)
                </label>
                <input
                  id="admin-prod-compare-price"
                  type="number"
                  min={0}
                  step={500}
                  value={pCompareAtPrice}
                  onChange={(e) => setPCompareAtPrice(e.target.value)}
                  placeholder="Optional (e.g. 330000)"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="admin-prod-category" className="block text-xs font-medium text-neutral-600 mb-1">
                    Category
                  </label>
                  <select
                    id="admin-prod-category"
                    value={pCategory}
                    onChange={(e) =>
                      setPCategory(e.target.value as FootwearCategory)
                    }
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-neutral-300 bg-white text-sm"
                  >
                    <option value="sneakers">Sneakers</option>
                    <option value="boots">Boots</option>
                    <option value="loafers">Loafers</option>
                    <option value="accessories">Accessories</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="admin-prod-gender" className="block text-xs font-medium text-neutral-600 mb-1">
                    Gender
                  </label>
                  <select
                    id="admin-prod-gender"
                    value={pGender}
                    onChange={(e) =>
                      setPGender(e.target.value as GenderCategory)
                    }
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-neutral-300 bg-white text-sm"
                  >
                    <option value="unisex">Unisex</option>
                    <option value="men">Men</option>
                    <option value="women">Women</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="admin-prod-colorway" className="block text-xs font-medium text-neutral-600 mb-1">
                  Colorway
                </label>
                <input
                  id="admin-prod-colorway"
                  type="text"
                  value={pColorway}
                  onChange={(e) => setPColorway(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-prod-material" className="block text-xs font-medium text-neutral-600 mb-1">
                  Upper Material
                </label>
                <input
                  id="admin-prod-material"
                  type="text"
                  value={pMaterial}
                  onChange={(e) => setPMaterial(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
                />
              </div>

              <div>
                <label htmlFor="admin-prod-tag" className="block text-xs font-medium text-neutral-600 mb-1">
                  Badge / Tag
                </label>
                <input
                  id="admin-prod-tag"
                  type="text"
                  value={pTag}
                  onChange={(e) => setPTag(e.target.value)}
                  placeholder="Save RWF ... or Online Exclusive"
                  className="w-full min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="admin-prod-preset-img" className="block text-xs font-medium text-neutral-600 mb-1">
                  Studio Asset or Upload Image
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    id="admin-prod-preset-img"
                    value={
                      PRESET_IMAGES.some((img) => img.url === pImage)
                        ? pImage
                        : ''
                    }
                    onChange={(e) => {
                      if (e.target.value) setPImage(e.target.value);
                    }}
                    className="flex-1 min-h-[40px] px-3 rounded-lg border border-neutral-300 bg-white text-sm"
                  >
                    <option value="">Custom Uploaded Photo</option>
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                  <label className="min-h-[40px] px-4 rounded-lg border border-black bg-white text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-black hover:text-white transition-colors shrink-0">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="admin-prod-heel" className="block text-xs font-medium text-neutral-600 mb-1">
                    Heel Height
                  </label>
                  <input
                    id="admin-prod-heel"
                    type="text"
                    value={pHeelHeight}
                    onChange={(e) => setPHeelHeight(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-neutral-300 bg-white text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="admin-prod-sole-thickness" className="block text-xs font-medium text-neutral-600 mb-1">
                    Sole Thickness
                  </label>
                  <input
                    id="admin-prod-sole-thickness"
                    type="text"
                    value={pSoleThickness}
                    onChange={(e) => setPSoleThickness(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 rounded-lg border border-neutral-300 bg-white text-sm"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label htmlFor="admin-prod-description" className="block text-xs font-medium text-neutral-600 mb-1">
                  Designer&apos;s Description
                </label>
                <textarea
                  id="admin-prod-description"
                  rows={2}
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  className="w-full p-3 rounded-lg border border-neutral-300 bg-white text-sm"
                />
              </div>
            </div>

            {/* Live Card Preview */}
            <div className="lg:col-span-3 border border-neutral-200 rounded-xl p-3.5 bg-neutral-50 space-y-2.5">
              <p className="text-[11px] font-semibold text-neutral-500">
                Storefront Preview
              </p>
              <div className="aspect-[4/5] bg-white border border-neutral-200 rounded-lg overflow-hidden">
                <img
                  src={pImage}
                  alt={pName || 'Product preview'}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-0.5">
                <p className="text-[11px] text-neutral-500 truncate">
                  {pSku || 'SKU'} · {pCategory}
                </p>
                <p className="text-sm font-semibold text-black truncate">
                  {pName || 'New Model Name'}
                </p>
                <p className="text-xs font-bold text-black tabular-nums">
                  {formatCurrency(Number(pPrice) || 0)}
                </p>
              </div>
            </div>
          </div>

          {/* EU Size Matrix */}
          <div className="border-t border-neutral-200 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-semibold text-black">
                In-Stock EU Sizes (36–46)
              </p>
              <div className="flex items-center gap-3 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setPSizes([...EU_SIZES])}
                  className="underline hover:text-neutral-600"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setPSizes([])}
                  className="underline hover:text-neutral-600"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-2">
              {EU_SIZES.map((sz) => {
                const active = pSizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() =>
                      setPSizes((prev) =>
                        prev.includes(sz)
                          ? prev.filter((x) => x !== sz)
                          : [...prev, sz]
                      )
                    }
                    className={`min-w-[44px] h-10 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? 'bg-black text-white border-black'
                        : 'bg-white text-black border-neutral-300 hover:border-black'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="submit"
              data-testid="admin-save-product-btn"
              className="w-full sm:w-auto rounded-lg bg-black text-white px-6 py-2.5 min-h-[42px] text-xs font-semibold hover:bg-neutral-800 transition-colors"
            >
              {editingProductId ? 'Save Product Updates' : 'Publish to Storefront'}
            </button>
          </div>
        </form>
      )}

      {/* Catalog List: Desktop Table / Grid + Mobile Cards */}
      {filteredCatalog.length === 0 ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-black">
            No matching catalog items found
          </p>
          <p className="text-xs text-neutral-500">
            Adjust your filter or publish a new item into the storefront.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openNewProductForm}
              className="rounded-lg bg-black text-white px-4 py-2 text-xs font-semibold"
            >
              Add New Product
            </button>
            {products.length === 0 && (
              <button
                type="button"
                onClick={onResetDemoData}
                className="rounded-lg border border-black px-4 py-2 text-xs font-semibold"
              >
                Restore Default Catalog
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          {viewMode === 'table' && (
            <div className="hidden lg:block bg-white border border-neutral-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/80 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">SKU</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">EU Stock</th>
                      <th className="py-3 px-4 text-right">Price (RWF)</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-xs">
                    {filteredCatalog.map((item) => {
                      const hasDiscount =
                        typeof item.compareAtPrice === 'number' &&
                        item.compareAtPrice > item.price;
                      const confirmingDelete = confirmDeleteProductId === item.id;
                      return (
                        <tr
                          key={item.id}
                          data-testid={`admin-product-${item.id}`}
                          className="hover:bg-neutral-50/80 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                loading="lazy"
                                decoding="async"
                                className="w-11 h-12 rounded-md object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="font-semibold text-black truncate">
                                  {item.name}
                                </p>
                                <p className="text-[11px] text-neutral-500 truncate">
                                  {item.colorway}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-neutral-600 tabular-nums whitespace-nowrap">
                            {item.sku}
                          </td>
                          <td className="py-3 px-4 capitalize text-neutral-700 whitespace-nowrap">
                            {item.category} · {item.gender}
                          </td>
                          <td className="py-3 px-4 text-neutral-600 tabular-nums max-w-[180px] truncate">
                            {item.sizes.length} sizes ({item.sizes[0]}–{item.sizes[item.sizes.length - 1]})
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                            {hasDiscount && (
                              <span className="text-[11px] text-neutral-600 line-through mr-1.5">
                                {formatCurrency(item.compareAtPrice!)}
                              </span>
                            )}
                            <span className="font-bold text-black">
                              {formatCurrency(item.price)}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              <button
                                type="button"
                                data-testid={`edit-product-${item.id}`}
                                onClick={() => openEditProductForm(item)}
                                aria-label={`Edit ${item.name}`}
                                className="h-8 px-2.5 rounded-lg border border-neutral-300 text-[11px] font-semibold hover:border-black inline-flex items-center gap-1 transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCloneProduct(item)}
                                aria-label={`Duplicate ${item.name}`}
                                className="h-8 w-8 rounded-lg border border-neutral-200 inline-flex items-center justify-center text-neutral-600 hover:border-black hover:text-black transition-colors"
                              >
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              {onPreviewProduct && (
                                <button
                                  type="button"
                                  onClick={() => onPreviewProduct(item)}
                                  aria-label={`Preview ${item.name} in store`}
                                  className="h-8 w-8 rounded-lg border border-neutral-200 inline-flex items-center justify-center text-neutral-600 hover:border-black hover:text-black transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                              {confirmingDelete ? (
                                <div className="inline-flex items-center gap-1 ml-1">
                                  <button
                                    type="button"
                                    data-testid={`confirm-delete-${item.id}`}
                                    onClick={() => {
                                      onDeleteProduct(item.id);
                                      setConfirmDeleteProductId(null);
                                      showNotice(`Deleted "${item.name}".`);
                                    }}
                                    className="h-8 px-2.5 rounded-lg bg-red-600 text-white text-[11px] font-semibold"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDeleteProductId(null)
                                    }
                                    className="h-8 px-2 rounded-lg border border-neutral-300 text-[11px] font-semibold"
                                  >
                                    Keep
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`delete-product-${item.id}`}
                                  onClick={() =>
                                    setConfirmDeleteProductId(item.id)
                                  }
                                  aria-label={`Delete ${item.name}`}
                                  className="h-8 w-8 rounded-lg border border-neutral-200 inline-flex items-center justify-center text-neutral-500 hover:text-red-600 hover:border-red-300 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Responsive Cards Grid (Used always on mobile/tablet, and on desktop when Grid mode selected) */}
          <div
            className={`${
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4'
                : 'grid lg:hidden grid-cols-1 md:grid-cols-2 gap-4'
            }`}
          >
            {filteredCatalog.map((item) => {
              const hasDiscount =
                typeof item.compareAtPrice === 'number' &&
                item.compareAtPrice > item.price;
              const confirmingDelete = confirmDeleteProductId === item.id;
              return (
                <div
                  key={item.id}
                  data-testid={`grid-admin-product-${item.id}`}
                  className="bg-white border border-neutral-200 hover:border-black rounded-xl p-4 flex gap-3.5 items-start transition-colors"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    decoding="async"
                    className="w-20 h-24 rounded-lg object-cover bg-neutral-100 border border-neutral-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {item.sku} · {item.category} · {item.gender}
                      </p>
                      <h3 className="text-sm font-semibold text-black truncate">
                        {item.name}
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-1.5 tabular-nums">
                      {hasDiscount && (
                        <span className="text-[11px] text-neutral-600 line-through">
                          {formatCurrency(item.compareAtPrice!)}
                        </span>
                      )}
                      <span className="text-sm font-bold text-black">
                        {formatCurrency(item.price)}
                      </span>
                    </div>

                    <p className="text-[11px] text-neutral-600 break-words">
                      EU: {item.sizes.join(', ')}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        data-testid={`grid-edit-product-${item.id}`}
                        onClick={() => openEditProductForm(item)}
                        className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg border border-neutral-300 text-xs font-semibold hover:border-black transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCloneProduct(item)}
                        aria-label={`Duplicate ${item.name}`}
                        className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg border border-neutral-300 text-xs font-semibold hover:border-black transition-colors"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Clone</span>
                      </button>

                      {onPreviewProduct && (
                        <button
                          type="button"
                          onClick={() => onPreviewProduct(item)}
                          aria-label={`Preview ${item.name} in store`}
                          className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg border border-neutral-300 text-xs font-semibold hover:border-black transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                      )}

                      {confirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            data-testid={`grid-confirm-delete-${item.id}`}
                            onClick={() => {
                              onDeleteProduct(item.id);
                              setConfirmDeleteProductId(null);
                              showNotice(`Deleted "${item.name}".`);
                            }}
                            className="px-2.5 min-h-[36px] rounded-lg bg-red-600 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteProductId(null)}
                            className="px-2 min-h-[36px] rounded-lg border border-neutral-300 text-xs font-semibold"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          data-testid={`grid-delete-product-${item.id}`}
                          onClick={() => setConfirmDeleteProductId(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-lg border border-neutral-300 text-xs font-semibold text-neutral-600 hover:text-red-600 hover:border-red-300 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
