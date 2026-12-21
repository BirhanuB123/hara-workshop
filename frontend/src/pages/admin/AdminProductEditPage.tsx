import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowUp, ImageOff, Star, Trash2, Upload } from 'lucide-react';
import { adminProductsApi, apiError } from '../../services/adminApi';
import { Button, Card, ErrorNote, InfoNote, Loading, dateTime } from '../../components/admin/ui';
import { Area, Bilingual, FieldSet, Input, Select, Toggle } from '../../components/admin/form';
import type { ProductDetail, ProductInput, ProductOptions } from '../../types/admin';

/** Every control is a string so inputs stay controlled; conversion happens in `toPayload`. */
type FormState = Record<string, string | boolean>;

const BLANK: FormState = {
  name: '', name_am: '', sku: '', slug: '',
  service_category: 'METAL_WORKS', subcategory: '', subcategory_am: '',
  category_id: '', service_id: '', product_type: '',
  short_description: '', short_description_am: '',
  description: '', description_am: '', detailed_description: '',
  material: '', material_am: '',
  metal_materials: '', wood_materials: '', finish_options: '', applications: '',
  customization_options: '', estimated_production_time: '1-3 weeks',
  dimensions_length: '', dimensions_width: '', dimensions_height: '', dimensions_unit: 'cm',
  starting_price: '', unit: 'piece',
  stock_status: 'MADE_TO_ORDER',
  is_active: true, is_featured: false, is_customizable: true,
};

const fromProduct = (p: ProductDetail): FormState => {
  const out: FormState = { ...BLANK };
  for (const key of Object.keys(BLANK)) {
    const value = (p as unknown as Record<string, unknown>)[key];
    if (typeof value === 'boolean') out[key] = value;
    else out[key] = value === null || value === undefined ? '' : String(value);
  }
  return out;
};

/** The two relation columns take a uuid or null — an empty select must not send "". */
const RELATIONS = ['category_id', 'service_id'];

const toPayload = (form: FormState): ProductInput => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(form)) {
    if (typeof value === 'boolean') out[key] = value;
    else if (RELATIONS.includes(key)) out[key] = value === '' ? null : value;
    else out[key] = value;
  }
  return out as ProductInput;
};

export const AdminProductEditPage: React.FC = () => {
  const { ref = '' } = useParams();
  const isNew = ref === 'new';
  const navigate = useNavigate();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [options, setOptions] = useState<ProductOptions | null>(null);
  const [form, setForm] = useState<FormState>(BLANK);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fileInput = useRef<HTMLInputElement>(null);

  const set = (field: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  };

  const applyProduct = (data: ProductDetail) => {
    setProduct(data);
    setForm(fromProduct(data));
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    const options$ = adminProductsApi.options();
    const product$ = isNew ? Promise.resolve(null) : adminProductsApi.get(ref);

    Promise.all([options$, product$])
      .then(([o, p]) => {
        if (cancelled) return;
        setOptions(o.data);
        if (p) applyProduct(p.data);
        else setForm(BLANK);
      })
      .catch((err) => { if (!cancelled) setLoadError(apiError(err, 'Could not load this product.')); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [ref, isNew]);

  /**
   * Only the fields that actually changed are sent. Rebuilding the "original" payload
   * through the same conversion keeps the comparison honest — a Money field arrives as
   * "12000.00" and would otherwise never match the "12000" sitting in the input.
   */
  const changed = useMemo((): ProductInput => {
    const next = toPayload(form);
    if (!product) return next;
    const original = toPayload(fromProduct(product)) as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(next)) {
      if (!Object.is(value, original[key])) out[key] = value;
    }
    return out as ProductInput;
  }, [form, product]);

  const dirty = Object.keys(changed).length > 0;

  /**
   * The four columns the database has no default for. Checked here as well as server-side
   * so a new product is not submitted only to come back as a 400 naming one field at a time.
   */
  const missing = ['name', 'sku', 'description', 'material'].filter((f) => !String(form[f]).trim());
  const canSave = isNew ? missing.length === 0 : dirty;

  const save = async () => {
    setBusy('save');
    setError('');
    setSaved(false);
    try {
      if (isNew) {
        const { data } = await adminProductsApi.create(changed);
        // Photos need a product id, so land on the saved record rather than staying here.
        navigate(`/admin/products/${encodeURIComponent(data.sku)}`, { replace: true });
        return;
      }
      const { data } = await adminProductsApi.update(ref, changed);
      applyProduct(data);
      setSaved(true);
      // The SKU is part of the URL; renaming it would leave this page pointing at nothing.
      if (data.sku !== ref && !isNew) navigate(`/admin/products/${encodeURIComponent(data.sku)}`, { replace: true });
    } catch (err) {
      setError(apiError(err, 'Could not save the product.'));
    } finally {
      setBusy('');
    }
  };

  const photoAction = async (name: string, call: () => Promise<{ data: ProductDetail }>) => {
    setBusy(name);
    setError('');
    try {
      const { data } = await call();
      // Keep unsaved text edits: only the gallery is refreshed from the response.
      setProduct(data);
    } catch (err) {
      setError(apiError(err, 'Could not update the pictures.'));
    } finally {
      setBusy('');
    }
  };

  const uploadFiles = (files: FileList | null) => {
    if (!files || !files.length) return;
    void photoAction('upload', () => adminProductsApi.addImages(ref, Array.from(files)));
    if (fileInput.current) fileInput.current.value = '';
  };

  const move = (index: number, delta: number) => {
    if (!product) return;
    const ids = product.images.map((i) => i.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void photoAction('reorder', () => adminProductsApi.reorderImages(ref, ids));
  };

  const remove = async () => {
    setBusy('delete');
    setError('');
    try {
      await adminProductsApi.remove(ref);
      navigate('/admin/products', { replace: true });
    } catch (err) {
      setError(apiError(err, 'Could not delete the product.'));
      setBusy('');
      setConfirmDelete(false);
    }
  };

  if (loading) return <Loading label={isNew ? 'Preparing the form…' : 'Loading product…'} />;

  if (loadError) {
    return (
      <div className="space-y-4">
        <ErrorNote>{loadError}</ErrorNote>
        <Link to="/admin/products" className="text-sm font-semibold text-forge-700 hover:text-brand-red">
          ← Back to products
        </Link>
      </div>
    );
  }

  const group = options?.service_categories.find((sc) => sc.value === form.service_category);
  const usage = product?.usage;

  return (
    <div className="pb-24">
      <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-sm font-semibold text-forge-500 hover:text-brand-red">
        <ArrowLeft className="w-4 h-4" aria-hidden /> Products
      </Link>

      <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight">
        {isNew ? 'New product' : product?.name}
      </h1>
      {product && (
        <p className="mt-1 text-sm text-forge-500">
          {product.sku} · last changed {dateTime(product.updated_at)}
        </p>
      )}

      {error && <div className="mt-4"><ErrorNote>{error}</ErrorNote></div>}
      {!options?.cloudinary_ready && !isNew && (
        <div className="mt-4">
          <InfoNote>Cloudinary is not configured on the server, so pictures cannot be uploaded yet.</InfoNote>
        </div>
      )}

      <FieldSet legend="Name and code">
        <Bilingual label="Name" base="name" value={String(form.name)} valueAm={String(form.name_am)} onChange={set} maxLength={200} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="sku" label="SKU" hint="unique" maxLength={50}
            value={String(form.sku)} placeholder="CHR-001"
            onChange={(e) => set('sku', e.target.value.toUpperCase())}
          />
          <Input
            id="slug" label="URL slug" hint="blank = from the name" maxLength={220}
            value={String(form.slug)} onChange={(e) => set('slug', e.target.value)}
          />
        </div>
      </FieldSet>

      <FieldSet legend="Where it belongs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            id="service_category" label="Material group"
            value={String(form.service_category)}
            onChange={(e) => { set('service_category', e.target.value); set('subcategory', ''); set('subcategory_am', ''); }}
          >
            {options?.service_categories.map((sc) => <option key={sc.value} value={sc.value}>{sc.label}</option>)}
          </Select>

          <Select
            id="subcategory" label="Subcategory"
            value={String(form.subcategory)}
            onChange={(e) => {
              const picked = group?.subcategories.find((s) => s.name === e.target.value);
              set('subcategory', e.target.value);
              // The Amharic twin is filled from the shared map, so it is never left blank
              // just because nobody typed it.
              set('subcategory_am', picked?.name_am ?? '');
            }}
          >
            <option value="">—</option>
            {group?.subcategories.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
          </Select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select id="category_id" label="Catalog category" value={String(form.category_id)} onChange={(e) => set('category_id', e.target.value)}>
            <option value="">—</option>
            {options?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select id="service_id" label="Service" value={String(form.service_id)} onChange={(e) => set('service_id', e.target.value)}>
            <option value="">—</option>
            {options?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </Select>
        </div>

        <Input id="product_type" label="Product type" hint="optional, free text" maxLength={100}
          value={String(form.product_type)} onChange={(e) => set('product_type', e.target.value)} />
      </FieldSet>

      <FieldSet legend="What it is" hint="The short description is what shows on catalog cards.">
        <Bilingual label="Short description" base="short_description" multiline rows={2} maxLength={350}
          value={String(form.short_description)} valueAm={String(form.short_description_am)} onChange={set} />
        <Bilingual label="Description" base="description" multiline rows={4}
          value={String(form.description)} valueAm={String(form.description_am)} onChange={set} />
        <Area id="detailed_description" label="Detailed description" hint="optional" rows={4}
          value={String(form.detailed_description)} onChange={(e) => set('detailed_description', e.target.value)} />
      </FieldSet>

      <FieldSet legend="Materials and finish">
        <Bilingual label="Main material" base="material" value={String(form.material)} valueAm={String(form.material_am)} onChange={set} maxLength={200} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input id="metal_materials" label="Metal used" maxLength={255} value={String(form.metal_materials)} onChange={(e) => set('metal_materials', e.target.value)} />
          <Input id="wood_materials" label="Wood used" maxLength={255} value={String(form.wood_materials)} onChange={(e) => set('wood_materials', e.target.value)} />
          <Input id="finish_options" label="Finish options" maxLength={255} value={String(form.finish_options)} onChange={(e) => set('finish_options', e.target.value)} />
          <Input id="applications" label="Where it is used" maxLength={255} value={String(form.applications)} onChange={(e) => set('applications', e.target.value)} />
        </div>
        <Area id="customization_options" label="Customisation options" rows={2}
          value={String(form.customization_options)} onChange={(e) => set('customization_options', e.target.value)} />
      </FieldSet>

      <FieldSet legend="Size, price and lead time">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Input id="dimensions_length" label="Length" inputMode="decimal" value={String(form.dimensions_length)} onChange={(e) => set('dimensions_length', e.target.value)} />
          <Input id="dimensions_width" label="Width" inputMode="decimal" value={String(form.dimensions_width)} onChange={(e) => set('dimensions_width', e.target.value)} />
          <Input id="dimensions_height" label="Height" inputMode="decimal" value={String(form.dimensions_height)} onChange={(e) => set('dimensions_height', e.target.value)} />
          <Input id="dimensions_unit" label="Unit" maxLength={10} value={String(form.dimensions_unit)} onChange={(e) => set('dimensions_unit', e.target.value)} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input id="starting_price" label="Starting price (ETB)" inputMode="decimal" value={String(form.starting_price)}
            onChange={(e) => set('starting_price', e.target.value)} />
          <Input id="unit" label="Sold per" maxLength={30} value={String(form.unit)} onChange={(e) => set('unit', e.target.value)} />
          <Input id="estimated_production_time" label="Lead time" maxLength={100}
            value={String(form.estimated_production_time)} onChange={(e) => set('estimated_production_time', e.target.value)} />
        </div>
      </FieldSet>

      <FieldSet legend="Availability">
        <Select id="stock_status" label="Stock" value={String(form.stock_status)} onChange={(e) => set('stock_status', e.target.value)}>
          {options?.stock_statuses.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ').toLowerCase()}</option>)}
        </Select>
        <div className="pt-1 divide-y divide-lime-300">
          <Toggle label="Visible on the website" hint="Turn off to take it down without deleting it."
            checked={Boolean(form.is_active)} onChange={(v) => set('is_active', v)} />
          <Toggle label="Featured" hint="Shows first on the home page and catalog."
            checked={Boolean(form.is_featured)} onChange={(v) => set('is_featured', v)} />
          <Toggle label="Can be customised" hint="Tells customers this can be made to their measurements."
            checked={Boolean(form.is_customizable)} onChange={(v) => set('is_customizable', v)} />
        </div>
      </FieldSet>

      {/* ---------- photos ---------- */}
      {isNew ? (
        <Card className="mt-4 p-4">
          <p className="text-sm text-forge-500">Save the product first, then its pictures can be added here.</p>
        </Card>
      ) : (
        <FieldSet legend="Pictures" hint="The first picture is the main one. Use the arrows to change the order shown on the site.">
          {product && product.images.length === 0 && (
            <p className="text-sm text-forge-500">No pictures yet. A product without a photo looks unfinished on the catalog.</p>
          )}

          <div className="space-y-2">
            {product?.images.map((image, index) => (
              <div key={image.id} className="flex items-center gap-3 border border-lime-300 rounded-sm p-2">
                <div className="w-14 h-14 shrink-0 bg-lime-100 border border-lime-300 rounded-sm overflow-hidden flex items-center justify-center">
                  {image.image
                    ? <img src={image.image} alt={image.caption ?? ''} className="w-full h-full object-cover" loading="lazy" />
                    : <ImageOff className="w-5 h-5 text-forge-400" aria-hidden />}
                </div>

                <div className="min-w-0 flex-1">
                  {image.is_primary && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-red">
                      <Star className="w-3 h-3 fill-current" aria-hidden /> Main
                    </span>
                  )}
                  <Input
                    id={`caption-${image.id}`}
                    aria-label="Caption"
                    placeholder="Caption (optional)"
                    maxLength={150}
                    defaultValue={image.caption ?? ''}
                    onBlur={(e) => {
                      if (e.target.value !== (image.caption ?? '')) {
                        void photoAction('caption', () => adminProductsApi.setImageCaption(ref, image.id, e.target.value));
                      }
                    }}
                  />
                </div>

                <div className="shrink-0 flex items-center gap-1">
                  <button type="button" aria-label="Move up" disabled={index === 0 || Boolean(busy)}
                    onClick={() => move(index, -1)}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-sm border border-lime-400 bg-white disabled:opacity-40 hover:border-forge transition-colors">
                    <ArrowUp className="w-4 h-4" aria-hidden />
                  </button>
                  <button type="button" aria-label="Move down" disabled={index === (product?.images.length ?? 1) - 1 || Boolean(busy)}
                    onClick={() => move(index, 1)}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-sm border border-lime-400 bg-white disabled:opacity-40 hover:border-forge transition-colors">
                    <ArrowDown className="w-4 h-4" aria-hidden />
                  </button>
                  {!image.is_primary && (
                    <button type="button" aria-label="Make this the main picture" disabled={Boolean(busy)}
                      onClick={() => void photoAction('primary', () => adminProductsApi.setPrimaryImage(ref, image.id))}
                      className="w-9 h-9 inline-flex items-center justify-center rounded-sm border border-lime-400 bg-white disabled:opacity-40 hover:border-forge transition-colors">
                      <Star className="w-4 h-4" aria-hidden />
                    </button>
                  )}
                  <button type="button" aria-label="Delete this picture" disabled={Boolean(busy)}
                    onClick={() => void photoAction('removeImage', () => adminProductsApi.removeImage(ref, image.id))}
                    className="w-9 h-9 inline-flex items-center justify-center rounded-sm border border-brand-red/40 bg-white text-brand-red-dark disabled:opacity-40 hover:bg-brand-red/5 transition-colors">
                    <Trash2 className="w-4 h-4" aria-hidden />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="hidden"
            onChange={(e) => uploadFiles(e.target.files)}
          />
          <Button
            busy={busy === 'upload'}
            disabled={!options?.cloudinary_ready}
            onClick={() => fileInput.current?.click()}
          >
            <Upload className="w-4 h-4" aria-hidden /> Add pictures
          </Button>
          <p className="text-xs text-forge-500">PNG, JPG or WEBP. Up to 10MB each, 10 at a time.</p>
        </FieldSet>
      )}

      {/* ---------- danger zone ---------- */}
      {!isNew && (
        <FieldSet legend="Delete" hint="Hiding is reversible. Deleting is not.">
          {confirmDelete ? (
            <div className="space-y-3">
              <ErrorNote>
                Delete <strong>{product?.sku}</strong> and its {product?.images.length} picture
                {product?.images.length === 1 ? '' : 's'} for good?
                {usage && (usage.quotes > 0 || usage.order_items > 0) && (
                  <>
                    {' '}It is referenced by {usage.quotes} quote{usage.quotes === 1 ? '' : 's'} and{' '}
                    {usage.order_items} order item{usage.order_items === 1 ? '' : 's'} — those keep their
                    recorded name and code, but will no longer link to a catalog entry.
                  </>
                )}
              </ErrorNote>
              <div className="flex flex-wrap gap-2">
                <Button variant="danger" busy={busy === 'delete'} onClick={remove}>Yes, delete it</Button>
                <Button onClick={() => setConfirmDelete(false)}>Keep it</Button>
              </div>
            </div>
          ) : (
            <Button variant="danger" onClick={() => setConfirmDelete(true)}>Delete this product</Button>
          )}
        </FieldSet>
      )}

      {/* Sticky so Save is reachable without scrolling to the bottom of a long form. */}
      <div className="fixed bottom-0 left-0 right-0 bg-lime/95 backdrop-blur border-t border-lime-300">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <Button variant="primary" busy={busy === 'save'} disabled={!canSave} onClick={save}>
            {isNew ? 'Create product' : 'Save changes'}
          </Button>
          {isNew && missing.length > 0 && (
            <span className="text-sm text-forge-500">Still needed: {missing.join(', ')}</span>
          )}
          {!isNew && saved && !dirty && <span className="text-sm text-forge-500">Saved.</span>}
          {!isNew && dirty && (
            <span className="text-sm text-forge-500">
              {Object.keys(changed).length} unsaved change{Object.keys(changed).length === 1 ? '' : 's'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
