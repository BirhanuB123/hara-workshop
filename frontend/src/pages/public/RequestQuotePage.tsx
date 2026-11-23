import React, { useState, useEffect } from 'react';
import { useSearchParams, useLocation, Link } from 'react-router-dom';
import { Send, CheckCircle2, AlertCircle, Truck, Wrench, ArrowRight, Upload, FileText, X, Check, Clock } from 'lucide-react';
import { productsApi, quotesApi } from '../../services/api';
import { Product } from '../../types';
import { useLanguageStore } from '../../store/languageStore';
import { useProductOrderStore } from '../../store/productOrderStore';
import { CATALOG_PRODUCTS } from '../../data/catalogProducts';
import { getProductImageUrl, mapServiceCategoryToDropdown } from '../../utils/productUtils';
import { PhoneInputWithCountry } from '../../components/common/PhoneInputWithCountry';
import { validatePhoneNumber } from '../../utils/phoneValidation';
import { img } from '../../utils/siteImages';
import { QUOTE_AM } from '../../data/quoteCopy';
import { MATERIALS } from '../../data/catalogCategories';

export const RequestQuotePage: React.FC = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { language } = useLanguageStore();
  const { selectedProduct: storeProduct, setSelectedProduct, clearSelectedProduct } = useProductOrderStore();

  // 1. URL Query Parameters
  const productIdParam = searchParams.get('productId') || searchParams.get('id') || '';
  const skuParam = searchParams.get('sku') || searchParams.get('code') || '';
  const nameParam = searchParams.get('name') || searchParams.get('product') || '';
  const serviceParam = searchParams.get('service') || '';
  const materialParam = searchParams.get('material') || '';

  // Synchronously resolve candidate product from route state, query params, store, or in-memory catalog
  const resolveCandidate = (): Product | null => {
    // A. Route state from <Link state={{ product }}> or navigate(..., { state: { product } })
    const stateProd = (location.state as any)?.product as Product | undefined;
    if (stateProd && stateProd.name) return stateProd;

    // B. Lookup in CATALOG_PRODUCTS by SKU, ID, slug, or Name
    const lookupKey = (skuParam || productIdParam || nameParam).trim().toLowerCase();
    if (lookupKey) {
      const match = CATALOG_PRODUCTS.find(
        (p) =>
          (p.sku && p.sku.toLowerCase() === lookupKey) ||
          (p.id && p.id.toLowerCase() === lookupKey) ||
          (p.slug && p.slug.toLowerCase() === lookupKey) ||
          (p.name && p.name.toLowerCase() === lookupKey)
      );
      if (match) return match;
    }

    // C. Check persistent store (sessionStorage) only when no conflicting query params are present
    const stored = storeProduct || useProductOrderStore.getState().selectedProduct;
    if (stored) {
      if (!lookupKey && !serviceParam && !materialParam) return stored;
      if (
        lookupKey && (
          (stored.sku && stored.sku.toLowerCase() === lookupKey) ||
          (stored.id && stored.id.toLowerCase() === lookupKey) ||
          (stored.name && stored.name.toLowerCase() === lookupKey)
        )
      ) {
        return stored;
      }
    }

    return null;
  };

  const initialProd = resolveCandidate();
  const [selectedProduct, setLocalSelectedProduct] = useState<Product | null>(initialProd);

  // 2. Customer Information (always blank and editable by customer)
  const [customerName, setCustomerName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneCountry, setPhoneCountry] = useState('ET');
  const [email, setEmail] = useState('');

  // 3. Project Specifications (pre-filled from selected product, editable by customer)
  const [projectTitle, setProjectTitle] = useState(
    initialProd
      ? (language === 'am' && initialProd.name_am ? initialProd.name_am : initialProd.name)
      : (nameParam || '')
  );
  const [serviceCategory, setServiceCategory] = useState<string>(
    initialProd
      ? mapServiceCategoryToDropdown(initialProd.service_category, initialProd.service_category_display)
      : mapServiceCategoryToDropdown(serviceParam, serviceParam)
  );
  const [description, setDescription] = useState(
    initialProd
      ? (language === 'am' && (initialProd.description_am || initialProd.short_description_am)
          ? (initialProd.description_am || initialProd.short_description_am)!
          : (initialProd.description || initialProd.short_description || `Order request for ${initialProd.name} (${initialProd.sku}).`))
      : ''
  );
  const [materialPreference, setMaterialPreference] = useState(
    initialProd
      ? (language === 'am' && initialProd.material_am ? initialProd.material_am : (initialProd.material || ''))
      : materialParam
  );
  const [customProductCode, setCustomProductCode] = useState(
    initialProd ? (initialProd.sku || '') : (skuParam || '')
  );
  const [customerNotes, setCustomerNotes] = useState('');

  // 4. Order Quantity (editable by customer, required)
  const [quantity, setQuantity] = useState<number>(1);
  const [quantityInput, setQuantityInput] = useState<string>('1');

  // 5. Architectural Drawings & Reference Files (Section 14)
  const [attachments, setAttachments] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // 6. Delivery & Site Installation (Section 15)
  const [deliveryRequired, setDeliveryRequired] = useState(true);
  const [installationRequired, setInstallationRequired] = useState(false);
  const [siteLocation, setSiteLocation] = useState('');
  const [preferredDate, setPreferredDate] = useState('');

  // Form Submission State
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(1);

  const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.dxf', '.dwg', '.webp'];
  const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB
  const MAX_FILES = 10;

  // Helper to apply product details to state
  const applyProductData = (prod: Product | null) => {
    if (!prod) {
      setLocalSelectedProduct(null);
      setSelectedProduct(null);
      return;
    }
    setLocalSelectedProduct(prod);
    setSelectedProduct(prod);
    setProjectTitle(language === 'am' && prod.name_am ? prod.name_am : prod.name);
    setServiceCategory(mapServiceCategoryToDropdown(prod.service_category, prod.service_category_display));
    setDescription(
      language === 'am' && (prod.description_am || prod.short_description_am)
        ? (prod.description_am || prod.short_description_am)!
        : (prod.description || prod.short_description || `Order request for ${prod.name} (${prod.sku}).`)
    );
    setMaterialPreference(language === 'am' && prod.material_am ? prod.material_am : (prod.material || prod.material_am || ''));
    setCustomProductCode(prod.sku || '');
  };

  // Synchronize on navigation, query parameter changes, or page refresh
  useEffect(() => {
    const candidate = resolveCandidate();
    if (candidate) {
      applyProductData(candidate);
      return;
    }

    const lookupKey = productIdParam || skuParam;
    if (!lookupKey && (serviceParam || nameParam || materialParam)) {
      clearSelectedProduct();
      setLocalSelectedProduct(null);
      setProjectTitle(nameParam || '');
      if (serviceParam) {
        setServiceCategory(mapServiceCategoryToDropdown(serviceParam, serviceParam));
      }
      setMaterialPreference(materialParam || '');
      setCustomProductCode('');
      return;
    }

    // If not found in memory catalog and query parameter exists, fetch from backend API
    if (lookupKey) {
      const apiCall = (lookupKey.length === 36 && productIdParam)
        ? productsApi.getById(productIdParam)
        : productsApi.getAll({ search: skuParam || lookupKey, page_size: 1 });

      apiCall
        .then((res: any) => {
          const list = res.data?.results || (Array.isArray(res.data) ? res.data : [res.data]);
          if (list && list.length > 0 && list[0]?.name) {
            applyProductData(list[0]);
          } else {
            clearSelectedProduct();
            setLocalSelectedProduct(null);
            if (nameParam) setProjectTitle(nameParam);
            if (serviceParam) setServiceCategory(mapServiceCategoryToDropdown(serviceParam, serviceParam));
            if (materialParam) setMaterialPreference(materialParam);
            setCustomProductCode(skuParam || '');
          }
        })
        .catch((err: any) => console.warn('Product pre-fetch warning:', err));
    }
  }, [location.state, productIdParam, skuParam, nameParam, serviceParam, materialParam]);

  // Handle clearing the selected product (allows custom request mode)
  const handleClearSelectedProduct = () => {
    clearSelectedProduct();
    setLocalSelectedProduct(null);
    setSearchParams({});
    setProjectTitle('');
    setDescription('');
    setMaterialPreference('');
    setCustomProductCode('');
  };

  // File handling
  const processFiles = (files: File[]) => {
    setFileError(null);
    if (attachments.length + files.length > MAX_FILES) {
      setFileError(
        language === 'am'
          ? `በአንድ ጥያቄ ውስጥ እስከ ${MAX_FILES} ፋይሎች ብቻ ማያያዝ ይችላሉ።`
          : `You can attach at most ${MAX_FILES} files per request.`
      );
      return;
    }

    const valid: File[] = [];

    for (const file of files) {
      const parts = file.name.split('.');
      const ext = parts.length > 1 ? '.' + parts.pop()!.toLowerCase() : '';
      if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
        setFileError(
          language === 'am'
            ? `የፋይል አይነት "${ext || 'none'}" ተቀባይነት የለውም። እባክዎ PDF, DXF, DWG, PNG, JPG ወይም WEBP ይስቀሉ።`
            : `File type "${ext || 'none'}" is not supported. Please upload PDF, DXF, DWG, PNG, JPG, or WEBP.`
        );
        return;
      }
      if (file.size <= 0) {
        setFileError(
          language === 'am'
            ? `ፋይል "${file.name}" ባዶ ነው።`
            : `File "${file.name}" is empty.`
        );
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setFileError(
          language === 'am'
            ? `ፋይል "${file.name}" ከ25 ሜጋባይት ይበልጣል።`
            : `File "${file.name}" exceeds the 25 MB limit.`
        );
        return;
      }
      valid.push(file);
    }

    setAttachments((prev) => [...prev, ...valid]);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    processFiles(Array.from(e.target.files));
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const removeAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  // Check if order references an existing website product with predefined price
  const hasPredefinedPrice = Boolean(selectedProduct && Number(selectedProduct.starting_price) > 0);
  const unitPrice = hasPredefinedPrice ? Number(selectedProduct!.starting_price) : 0;

  // Baseline Estimation: strictly for products already listed on the website with predefined prices
  // Custom orders submitted by customers are NOT automatically priced
  const calculateBaselineQuote = (): number | null => {
    if (!hasPredefinedPrice) {
      return null;
    }
    const qty = Math.max(Number(quantity) || 1, 1);
    let total = unitPrice * qty;
    if (deliveryRequired) total += 1500;
    if (installationRequired) total += 2500;
    return Math.round(total);
  };

  const baselineQuote = calculateBaselineQuote();

  const validate = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    const nameTrim = customerName.trim();
    const emailTrim = email.trim();
    const titleTrim = projectTitle.trim();

    if (!nameTrim) {
      errors.customerName = language === 'am' ? 'የደንበኛ ስም ማስገባት ግዴታ ነው' : 'Customer Name is required';
    } else if (nameTrim.length > 200) {
      errors.customerName = 'Customer Name cannot exceed 200 characters.';
    }

    const phoneRes = validatePhoneNumber(phoneNumber, phoneCountry, language);
    if (!phoneRes.isValid) {
      errors.phoneNumber = phoneRes.error || (language === 'am' ? 'ስልክ ቁጥር ማስገባት ግዴታ ነው' : 'Please enter a valid phone number');
    }

    if (!emailTrim || emailTrim.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      errors.email = language === 'am' ? 'ትክክለኛ ኢሜይል አድራሻ ያስገቡ' : 'A valid Email address is required';
    }
    if (!titleTrim) {
      errors.projectTitle = language === 'am' ? 'የፕሮጀክት ርዕስ ማስገባት ግዴታ ነው' : 'Project Title is required';
    } else if (titleTrim.length > 200) {
      errors.projectTitle = 'Project Title cannot exceed 200 characters.';
    }
    if (!description.trim()) {
      errors.description = language === 'am' ? 'የፕሮጀክት ዝርዝር መግለጫ ማስገባት ግዴታ ነው' : 'Project description & requirements are required';
    }
    const parsedQty = parseInt(quantityInput, 10);
    if (Number.isNaN(parsedQty) || parsedQty < 1 || parsedQty > 1000000) {
      errors.quantity = language === 'am'
        ? 'ብዛት ከ1 እስከ 1,000,000 መሆን አለበት'
        : 'Quantity must be between 1 and 1,000,000';
    }

    setValidationErrors(errors);
    return errors;
  };

  // Which fields belong to which step, so errors are shown (and the user is sent) to the right place.
  const STEP_KEYS: Record<number, string[]> = {
    1: ['projectTitle', 'description', 'quantity'],
    2: [],
    3: ['customerName', 'phoneNumber', 'email'],
  };
  const goNext = () => {
    const errs = validate();
    const mine = Object.fromEntries(Object.entries(errs).filter(([k]) => STEP_KEYS[step].includes(k)));
    setValidationErrors(mine);
    if (Object.keys(mine).length) return;
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const errs = validate();
    if (Object.keys(errs).length) {
      const first = [1, 2, 3].find((n) => STEP_KEYS[n].some((k) => errs[k])) ?? 3;
      setStep(first);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('customer_name', customerName.trim());
      const phoneRes = validatePhoneNumber(phoneNumber, phoneCountry, language);
      const normalizedPhone = phoneRes.normalized || phoneNumber.trim();
      formData.append('phone_number', normalizedPhone);
      formData.append('customer_phone', normalizedPhone);
      formData.append('email', email.trim());
      formData.append('customer_email', email.trim());
      formData.append('project_title', projectTitle.trim());
      formData.append('service_category', serviceCategory);
      formData.append('service_type', serviceCategory);
      formData.append('description', description.trim());
      if (materialPreference) formData.append('material_preference', materialPreference.trim());
      if (customerNotes) formData.append('customer_notes', customerNotes.trim());

      const safeQuantity = Math.min(1000000, Math.max(1, parseInt(quantityInput, 10) || quantity || 1));
      formData.append('quantity', String(safeQuantity));

      formData.append('delivery_required', String(deliveryRequired));
      formData.append('installation_required', String(installationRequired));
      if (siteLocation) formData.append('site_location', siteLocation.trim());
      if (preferredDate) formData.append('preferred_completion_date', preferredDate);

      if (hasPredefinedPrice && baselineQuote !== null) {
        formData.append('estimated_baseline', String(baselineQuote));
      } else {
        formData.append('estimated_baseline', '0');
      }

      if (selectedProduct) {
        if (selectedProduct.id && selectedProduct.id !== 'custom-model') {
          formData.append('product_id', selectedProduct.id);
          formData.append('product', selectedProduct.id);
        }
        if (selectedProduct.sku) formData.append('product_code', selectedProduct.sku);
        formData.append('product_name', selectedProduct.name);
        formData.append('product_category', selectedProduct.subcategory || selectedProduct.category_name || selectedProduct.product_type || '');
        const pImg = getProductImageUrl(selectedProduct);
        if (pImg) {
          formData.append('product_image_url', pImg);
        }
      } else if (customProductCode.trim()) {
        formData.append('product_code', customProductCode.trim());
      }

      attachments.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await quotesApi.create(formData);
      clearSelectedProduct();
      setAttachments([]);
      setValidationErrors({});
      setFileError(null);
      setSubmittedResult(res.data);
      window.scrollTo({ top: 100, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Order submission error:', err);
      const detail = err.response?.data?.error || err.response?.data?.detail || err.response?.data?.message;
      setErrorMsg(
        detail ||
        (language === 'am'
          ? 'ጥያቄዎን በአሁኑ ሰዓት ማስተላለፍ አልተቻለም። እባክዎ እንደገና ይሞክሩ ወይም በቀጥታ በቴሌግራም ያግኙን።'
          : "We couldn't complete your request right now. Please try again or contact HARA WORKSHOP directly through Telegram.")
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // SUBMISSION SUCCESS CONFIRMATION SCREEN
  // =========================================================================
  if (submittedResult) {
    return (
      <div className="min-h-screen bg-lime text-forge py-16 px-4 sm:px-6 lg:px-8 text-left">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="w-20 h-20 rounded-sm bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <div className="text-center space-y-2">
            <span className="text-xs font-bold text-timber   bg-emerald-100/80 px-3 py-1 rounded-sm border border-emerald-200">
              {language === 'am' ? 'ጥያቄው ደርሷል' : 'Quotation Received'}
            </span>
            <h1 className="text-3xl sm:text-4xl font-medium text-forge  tracking-tight">
              {language === 'am' ? 'ጥያቄዎ በስርዓቱ ተመዝግቧል' : 'Quotation Received & Recorded'}
            </h1>
            <p className="text-xs sm:text-sm text-forge-700 max-w-xl mx-auto leading-relaxed">
              {language === 'am'
                ? 'HARA WORKSHOPን ስለመረጡ እናመሰግናለን። የፕሮጀክት ጥያቄዎ በተሳካ ሁኔታ በሲስተማችን ተመዝግቧል።'
                : 'Thank you for choosing HARA WORKSHOP. Your project quotation request has been successfully recorded in our workshop ledger.'}
            </p>
          </div>

          {/* Structured Order Summary Card */}
          <div className="bg-white border border-lime-300 rounded-sm p-6 sm:p-8 space-y-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-lime-300 gap-2">
              <div>
                <span className="text-[11px] font-semibold text-forge-500  block">
                  {language === 'am' ? 'የመከታተያ ቁጥር' : 'Tracking Reference'}
                </span>
                <span className="text-lg font-medium text-brand-red font-mono">
                  {submittedResult.quote_number}
                </span>
              </div>
              {(() => {
                const telStatus = submittedResult.telegram_status;
                const details = submittedResult.telegram_details || {};
                const destEntries = Object.values(details) as Array<{ status?: string }>;
                const deliveredCount = destEntries.filter(
                  (d) => d?.status === 'sent' || d?.status === 'already_sent'
                ).length;

                if (telStatus === 'sent' || (destEntries.length > 0 && deliveredCount === destEntries.length)) {
                  return (
                    <div className="text-xs font-semibold text-timber bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-sm inline-flex items-center gap-1.5 self-start">
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>{language === 'am' ? 'ለማኔጅመንት እና ለማናጀር ሳሙኤል ተልኳል' : 'Dispatched to Management & Manager Samuel'}</span>
                    </div>
                  );
                } else if (telStatus === 'partial' || deliveredCount > 0) {
                  return (
                    <div className="text-xs font-semibold text-forge-700 bg-lime border border-lime-300 px-3 py-1.5 rounded-sm inline-flex items-center gap-1.5 self-start">
                      <Check className="w-4 h-4 text-forge-500" />
                      <span>{language === 'am' ? 'ለማኔጅመንት ግሩፕ ተልኳል (የቀጥታ ማሳወቂያ በመጠባበቅ ላይ)' : 'Dispatched to Management Group (Direct chat pending)'}</span>
                    </div>
                  );
                } else if (telStatus === 'simulated') {
                  return (
                    <div className="text-xs font-semibold text-forge-700 bg-lime border border-lime-300 px-3 py-1.5 rounded-sm inline-flex items-center gap-1.5 self-start">
                      <Clock className="w-4 h-4 text-forge-500" />
                      <span>{language === 'am' ? 'በሲስተም ተመዝግቧል (የሙከራ ሁነታ)' : 'Logged in Ledger (Simulation Mode)'}</span>
                    </div>
                  );
                } else if (telStatus === 'failed') {
                  return (
                    <div className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-sm inline-flex items-center gap-1.5 self-start">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span>{language === 'am' ? 'በሲስተም ተመዝግቧል (የቴሌግራም ማሳወቂያ አልደረሰም — ማናጀሩ ይመለከተዋል)' : 'Logged in Ledger (Telegram delivery failed — staff will review)'}</span>
                    </div>
                  );
                } else {
                  return (
                    <div className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-sm inline-flex items-center gap-1.5 self-start">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span>{language === 'am' ? 'በሲስተም ተመዝግቧል (የቴሌግራም መላክ በመጠባበቅ ላይ)' : 'Logged in Ledger (Telegram Delivery Pending)'}</span>
                    </div>
                  );
                }
              })()}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
              <div>
                <span className="text-forge-500  font-semibold text-xs">{language === 'am' ? 'የፕሮጀክት ርዕስ' : 'Project Title'}:</span>
                <p className="text-forge font-bold mt-0.5">{submittedResult.project_title || projectTitle}</p>
              </div>
              <div>
                <span className="text-forge-500  font-semibold text-xs">{language === 'am' ? 'የአገልግሎት ዘርፍ' : 'Service Category'}:</span>
                <p className="text-forge font-semibold mt-0.5">
                  {submittedResult.service_category || (selectedProduct ? (selectedProduct.service_category_display || selectedProduct.service || selectedProduct.category_name) : serviceCategory)}
                </p>
              </div>
              <div>
                <span className="text-forge-500  font-semibold text-xs">{language === 'am' ? 'የተመረጠ ምርት' : 'Selected Product'}:</span>
                <p className="text-forge font-semibold mt-0.5">
                  {submittedResult.product_name || (selectedProduct ? (language === 'am' && selectedProduct.name_am ? selectedProduct.name_am : selectedProduct.name) : (language === 'am' ? 'ብጁ የዕደ-ጥበብ ማዘዣ' : 'Custom Bespoke Fabrication'))}
                </p>
              </div>
              {submittedResult.product_code && (
                <div>
                  <span className="text-forge-500  font-semibold text-xs">{language === 'am' ? 'የምርት ኮድ' : 'Product Code'}:</span>
                  <p className="text-brand-red font-mono font-bold mt-0.5">{submittedResult.product_code}</p>
                </div>
              )}
              <div>
                <span className="text-forge-500  font-semibold text-xs">{language === 'am' ? 'ብዛት' : 'Quantity'}:</span>
                <p className="text-forge font-bold mt-0.5">{submittedResult.quantity || quantity || 1}</p>
              </div>
              <div>
                <span className="text-forge-500  font-semibold text-xs">
                  {submittedResult.has_predefined_price && Number(submittedResult.estimated_baseline) > 0
                    ? (language === 'am' ? 'ግምታዊ ዋጋ' : 'Approximate Baseline')
                    : (language === 'am' ? 'የዋጋ ሁኔታ' : 'Pricing Status')}
                  :
                </span>
                {submittedResult.has_predefined_price && Number(submittedResult.estimated_baseline) > 0 ? (
                  <p className="text-forge font-mono font-bold mt-0.5">
                    {Number(submittedResult.estimated_baseline).toLocaleString()} {language === 'am' ? 'ብር' : 'ETB'}
                  </p>
                ) : (
                  <p className="text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-sm text-xs font-semibold mt-1 inline-block">
                    {language === 'am' ? 'ዋጋው ጥያቄዎ ከተገመገመ በኋላ የሚቀርብ ይሆናል።' : 'Price will be provided after reviewing your request.'}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-lime-300 text-xs text-forge-700 leading-relaxed bg-lime-50 p-4 rounded-sm">
              <p>
                {language === 'am'
                  ? 'የእጅ ጥበብ ባለሙያዎቻችን የተላኩትን ዝርዝሮች ገምግመው የመጨረሻውን የዋጋ እና የማምረቻ ጊዜ በስልክ ወይም በቴሌግራም ያሳውቁዎታል።'
                  : 'Our master craftsmen will review your specifications, reference drawings, and selected item before confirming your final quotation and fabrication timeline.'}
              </p>
            </div>
          </div>

          {/* Telegram Order Updates Card */}
          <div className="bg-white border border-lime-300 rounded-sm p-6 sm:p-7 space-y-4 shadow-sm text-left">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-sm bg-[#229ED9] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Send className="w-5 h-5 -rotate-12 translate-x-0.5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-medium text-forge tracking-tight">
                  {language === 'am' ? 'የትዕዛዝ መረጃዎችን በቴሌግራም ይከታተሉ' : 'Get Order Updates on Telegram'}
                </h3>
                <p className="text-xs sm:text-sm text-forge-700 leading-relaxed">
                  {language === 'am'
                    ? `የእኛን ይፋዊ ቴሌግራም ቦት (@${submittedResult.telegram_bot_username || 'HaraWorkshopOrdersBot'}) በማገናኘት ትዕዛዝዎ ሲገመገም፣ ማምረት ሲጀመር እና ዝግጁ ሲሆን ፈጣን ማሳወቂያዎችን በቀጥታ ያግኙ።`
                    : `Connect our official Telegram bot (@${submittedResult.telegram_bot_username || 'HaraWorkshopOrdersBot'}) to receive instant confirmation and real-time status updates as your order progresses through fabrication.`}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <a
                href={submittedResult.telegram_deep_link || `https://t.me/${submittedResult.telegram_bot_username || 'HaraWorkshopOrdersBot'}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 bg-[#229ED9] hover:bg-[#1b88bd] text-white font-bold py-3.5 px-6 rounded-sm text-xs sm:text-sm   transition-all shadow-md hover:shadow-lg active:scale-95"
              >
                <Send className="w-4 h-4" />
                <span>{language === 'am' ? 'የትዕዛዝ መረጃዎችን በቴሌግራም ይከታተሉ' : 'Get Order Updates on Telegram'}</span>
              </a>
            </div>

            <p className="text-[11px] sm:text-xs text-forge-500 italic pt-1 border-t border-lime-300/60">
              {language === 'am'
                ? 'ማሳሰቢያ፦ የቴሌግራም ማሳወቂያ አማራጭ ነው። ትዕዛዝዎ በስርዓቱ ውስጥ ሙሉ በሙሉ ተመዝግቧል፣ ማስተናገድም ጀምረናል።'
                : 'Note: Telegram notifications are completely optional. Your order has already been successfully received and will be processed regardless.'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <a
              href="https://t.me/Manager_Samuel_A"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center space-x-2 bg-lime hover:bg-lime-300 text-forge font-bold py-3.5 px-6 rounded-sm text-xs   transition-all border border-lime-300 w-full sm:w-auto"
            >
              <Send className="w-4 h-4 text-[#229ED9]" />
              <span>{language === 'am' ? 'ማናጀር ሳሙኤልን ያነጋግሩ (@Manager_Samuel_A)' : 'Contact Manager Samuel (@Manager_Samuel_A)'}</span>
            </a>

            <Link
              to="/products"
              className="inline-flex items-center justify-center space-x-2 bg-forge hover:bg-black text-white font-semibold py-3.5 px-6 rounded-sm text-xs transition-colors w-full sm:w-auto"
            >
              <span>{language === 'am' ? 'ተጨማሪ ምርቶችን ይመልከቱ' : 'Browse More Products'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN PUBLIC ORDER FORM
  // =========================================================================
  const L = (key: string): string => {
    const full = key in QUOTE_AM ? key : Object.keys(QUOTE_AM).find((k) => k.startsWith(key));
    if (!full) return key;
    return language === 'am' ? QUOTE_AM[full] : full;
  };
  const STEPS = [L('What do you need?'), L('Size & delivery'), L('Your details')];
  const SERVICE_OPTIONS = [
    { value: 'Metal Works (Fabrication & Welding)', mat: MATERIALS[0] },
    { value: 'Wood Works (Carpentry & Custom Furniture)', mat: MATERIALS[1] },
    { value: 'Hybrid Metal + Wood Construction', mat: MATERIALS[2] },
  ];

  const input = (bad?: string) =>
    `w-full bg-white border rounded-sm px-4 py-3 text-base text-forge placeholder:text-forge-500/70 focus:outline-none focus:border-forge ${bad ? 'border-red-500' : 'border-lime-300'}`;
  const label = 'block text-sm font-semibold text-forge mb-1.5';
  const fieldError = (msg?: string) => (msg ? <p className="text-xs text-red-600 mt-1">{msg}</p> : null);
  const toggle = (on: boolean) =>
    `w-full text-left flex items-start gap-3 p-4 rounded-sm border transition-colors ${on ? 'border-forge bg-white' : 'border-lime-300 bg-lime-50 hover:border-forge-400'}`;

  return (
    <div className="bg-lime min-h-screen">
      <header className="bg-brushed-steel text-white border-b-4 border-brand-red">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <h1 className="text-3xl sm:text-5xl font-medium">{L('Bespoke Order Request')}</h1>
          <p className="mt-3 text-sm sm:text-base text-forge-200 hidden sm:block">{L('Specify your metal, wood')}</p>
        </div>
      </header>

      <form
        onSubmit={(e) => { if (step < 3) { e.preventDefault(); goNext(); } else { handleSubmit(e); } }}
        className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12"
        noValidate
      >
        {/* Progress */}
        <ol className="flex items-center gap-2 mb-8" aria-label="Progress">
          {STEPS.map((name, i) => {
            const n = i + 1;
            const done = step > n, current = step === n;
            return (
              <li key={n} className="flex-1">
                <div className={`h-1 rounded-full ${done || current ? 'bg-brand-red' : 'bg-lime-300'}`} />
                <p className={`mt-2 text-xs sm:text-sm ${current ? 'font-semibold text-forge' : 'text-forge-500'} ${current ? '' : 'hidden sm:block'}`}>
                  <span className="sm:hidden">{L('Step')} {n} {L('of')} 3 · </span>{name}
                </p>
              </li>
            );
          })}
        </ol>

        {/* ---------- STEP 1: what ---------- */}
        {step === 1 && (
          <div className="space-y-6">
            {selectedProduct && (
              <div className="flex items-center gap-4 p-3 bg-white border border-lime-300 rounded-sm">
                <img src={getProductImageUrl(selectedProduct)} alt="" className="w-20 h-16 object-cover rounded-sm bg-lime" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold truncate">{language === 'am' && selectedProduct.name_am ? selectedProduct.name_am : selectedProduct.name}</p>
                  {selectedProduct.sku && <p className="text-xs text-forge-500">{selectedProduct.sku}</p>}
                </div>
                <button type="button" onClick={handleClearSelectedProduct} className="p-2 text-forge-500 hover:text-brand-red" aria-label={L('Clear Selection')} title={L('Clear Selection')}>
                  <X className="w-5 h-5" />
                </button>
              </div>
            )}

            <div>
              <span className={label}>{L('Service Category *')}</span>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {SERVICE_OPTIONS.map((o) => (
                  <button key={o.value} type="button" onClick={() => setServiceCategory(o.value)}
                    className={`px-2 py-4 sm:py-5 text-sm sm:text-base font-semibold rounded-sm border text-center transition-colors ${serviceCategory === o.value ? 'bg-forge text-white border-forge' : 'bg-white text-forge-700 border-lime-300 hover:border-forge'}`}>
                    {language === 'am' ? o.mat.am : o.mat.en}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={label} htmlFor="q-title">{L('Project Title *')}</label>
              <input id="q-title" value={projectTitle} onChange={(e) => { setProjectTitle(e.target.value); if (validationErrors.projectTitle) setValidationErrors((p) => ({ ...p, projectTitle: '' })); }}
                placeholder={L('e.g. Modern Steel & Hardwood Dining Table')} className={input(validationErrors.projectTitle)} />
              {fieldError(validationErrors.projectTitle)}
            </div>

            <div>
              <label className={label} htmlFor="q-desc">{L('Project Description & Specific Requirements *')}</label>
              <textarea id="q-desc" rows={5} value={description} onChange={(e) => { setDescription(e.target.value); if (validationErrors.description) setValidationErrors((p) => ({ ...p, description: '' })); }}
                placeholder={L('Explain what you want built')} className={input(validationErrors.description)} />
              {fieldError(validationErrors.description)}
            </div>

            <div className="max-w-[12rem]">
              <label className={label} htmlFor="q-qty">{L('Quantity *')}</label>
              <input id="q-qty" type="number" min="1" max="1000000" inputMode="numeric" value={quantityInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuantityInput(val);
                  const parsed = parseInt(val, 10);
                  if (!Number.isNaN(parsed) && parsed > 0) setQuantity(Math.min(1000000, parsed));
                  else if (val.trim() === '') setQuantity(0);
                  if (validationErrors.quantity) setValidationErrors((p) => ({ ...p, quantity: '' }));
                }}
                onBlur={() => {
                  const parsed = parseInt(quantityInput, 10);
                  if (Number.isNaN(parsed) || parsed < 1) { setQuantity(1); setQuantityInput('1'); }
                  else { const c = Math.min(1000000, parsed); setQuantity(c); setQuantityInput(String(c)); }
                }}
                className={`${input(validationErrors.quantity)} tabular-nums`} />
              {fieldError(validationErrors.quantity)}
            </div>
          </div>
        )}

        {/* ---------- STEP 2: size & delivery ---------- */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <span className={label}>{L('Add reference files (optional)')}</span>
              <div
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-upload-input')?.click()}
                className={`border-2 border-dashed rounded-sm p-8 text-center cursor-pointer transition-colors ${isDragging ? 'border-brand-red bg-white' : 'border-lime-300 bg-lime-50 hover:border-forge-400'}`}
              >
                <input id="file-upload-input" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.dxf,.dwg,.webp" onChange={handleFileInput} className="hidden" />
                <Upload className="w-8 h-8 text-forge-500 mx-auto mb-2" />
                <p className="text-sm font-semibold">{L('Click to browse or drag and drop files here')}</p>
                <p className="text-xs text-forge-500 mt-1">{L('PDF, DXF, DWG, PNG, JPG, WEBP')}</p>
              </div>
              {fileError && (
                <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-sm text-sm text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" /> <span>{fileError}</span>
                </div>
              )}
              {attachments.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {attachments.map((file, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-3 p-3 bg-white border border-lime-300 rounded-sm text-sm">
                      <span className="flex items-center gap-2 min-w-0">
                        <FileText className="w-4 h-4 text-forge-500 flex-shrink-0" />
                        <span className="truncate">{file.name}</span>
                        <span className="text-xs text-forge-500 flex-shrink-0">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                      </span>
                      <button type="button" onClick={() => removeAttachment(idx)} className="p-1 text-forge-500 hover:text-brand-red" aria-label="Remove file"><X className="w-4 h-4" /></button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-3">
              <button type="button" className={toggle(deliveryRequired)} onClick={() => setDeliveryRequired(!deliveryRequired)} aria-pressed={deliveryRequired}>
                <Truck className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <span className="flex-1"><span className="block font-semibold">{L('Add Transport & Delivery')}</span><span className="block text-sm text-forge-700">{L('Secure vehicle transport')}</span></span>
                {deliveryRequired && <Check className="w-5 h-5 text-brand-red flex-shrink-0" />}
              </button>
              <button type="button" className={toggle(installationRequired)} onClick={() => setInstallationRequired(!installationRequired)} aria-pressed={installationRequired}>
                <Wrench className="w-5 h-5 mt-0.5 flex-shrink-0" />
                <span className="flex-1"><span className="block font-semibold">{L('Add On-Site Structural')}</span><span className="block text-sm text-forge-700">{L('Structural welding, bolting')}</span></span>
                {installationRequired && <Check className="w-5 h-5 text-brand-red flex-shrink-0" />}
              </button>
            </div>

            {(deliveryRequired || installationRequired) && (
              <div>
                <label className={label} htmlFor="q-site">{L('Site Installation / Delivery Location')}</label>
                <input id="q-site" value={siteLocation} onChange={(e) => setSiteLocation(e.target.value)} placeholder={L('e.g. Bole Medhanialem')} className={input()} />
              </div>
            )}

            <details className="group border border-lime-300 rounded-sm bg-lime-50">
              <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold">{L('More details (optional)')}</summary>
              <div className="px-4 pb-4 space-y-5">
                <div>
                  <label className={label} htmlFor="q-mat">{L('Material Preference (Optional)')}</label>
                  <input id="q-mat" value={materialPreference} onChange={(e) => setMaterialPreference(e.target.value)} placeholder={L('e.g. Mild Steel')} className={input()} />
                </div>
                <div>
                  <label className={label} htmlFor="q-date">{L('Preferred Target Completion Date (Optional)')}</label>
                  <input id="q-date" type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} className={input()} />
                </div>
                <div>
                  <label className={label} htmlFor="q-notes">{L('Customization Requests & Specific Notes (Optional)')}</label>
                  <textarea id="q-notes" rows={3} value={customerNotes} onChange={(e) => setCustomerNotes(e.target.value)} placeholder={L('e.g. Specific finish color')} className={input()} />
                </div>
                {!selectedProduct && (
                  <div>
                    <label className={label} htmlFor="q-code">{L('Product Code / Model SKU')}</label>
                    <input id="q-code" value={customProductCode} onChange={(e) => setCustomProductCode(e.target.value)} placeholder={L('e.g. CHR-001')} className={input()} />
                  </div>
                )}
              </div>
            </details>
          </div>
        )}

        {/* ---------- STEP 3: you + review ---------- */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <label className={label} htmlFor="q-name">{L('Customer Name *')}</label>
              <input id="q-name" value={customerName} autoComplete="name" onChange={(e) => { setCustomerName(e.target.value); if (validationErrors.customerName) setValidationErrors((p) => ({ ...p, customerName: '' })); }}
                placeholder={L('e.g. Abebe Kebede')} className={input(validationErrors.customerName)} />
              {fieldError(validationErrors.customerName)}
            </div>

            <div>
              <PhoneInputWithCountry
                value={phoneNumber}
                onChange={(phone, _isValid, countryCode) => {
                  setPhoneNumber(phone);
                  setPhoneCountry(countryCode);
                  if (validationErrors.phoneNumber) {
                    const res = validatePhoneNumber(phone, countryCode, language);
                    if (res.isValid) setValidationErrors((prev) => ({ ...prev, phoneNumber: '' }));
                  }
                }}
                onBlur={() => {
                  const res = validatePhoneNumber(phoneNumber, phoneCountry, language);
                  if (!res.isValid && phoneNumber.trim()) setValidationErrors((prev) => ({ ...prev, phoneNumber: res.error || '' }));
                }}
                error={validationErrors.phoneNumber}
              />
            </div>

            <div>
              <label className={label} htmlFor="q-email">{L('Email Address *')}</label>
              <input id="q-email" type="email" value={email} autoComplete="email" onChange={(e) => { setEmail(e.target.value); if (validationErrors.email) setValidationErrors((p) => ({ ...p, email: '' })); }}
                placeholder="name@example.com" className={input(validationErrors.email)} />
              {fieldError(validationErrors.email)}
            </div>

            <section className="bg-white border border-lime-300 rounded-sm p-5">
              <h2 className="font-display text-xl">{L('Review your request')}</h2>
              <dl className="mt-3 divide-y divide-lime-300 text-sm">
                {[
                  [L('Service Category'), serviceCategory],
                  [L('Project Title'), projectTitle],
                  [L('Quantity'), String(quantity || quantityInput)],
                  ...(selectedProduct ? [[L('Selected Product'), `${selectedProduct.name}${selectedProduct.sku ? ` (${selectedProduct.sku})` : ''}`]] : []),
                  [L('Delivery'), deliveryRequired ? L('Included') : L('Not Included')],
                  [L('Installation'), installationRequired ? L('Included') : L('Not Included')],
                  ...(attachments.length ? [[L('Files attached'), String(attachments.length)]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-forge-500">{k}</dt><dd className="font-medium text-right">{v}</dd></div>
                ))}
              </dl>
              {hasPredefinedPrice && baselineQuote !== null ? (
                <p className="mt-3 pt-3 border-t border-lime-300 flex items-baseline justify-between">
                  <span className="text-sm text-forge-700">{L('Approximate Workshop Baseline')}</span>
                  <span className="text-lg font-semibold tabular-nums">ETB {baselineQuote.toLocaleString('en-US')}</span>
                </p>
              ) : (
                <p className="mt-3 pt-3 border-t border-lime-300 text-sm text-forge-700">{L('Price will be provided after reviewing your request.')}</p>
              )}
            </section>

            {errorMsg && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-sm text-sm text-red-700 flex items-start gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" /> <span>{errorMsg}</span>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="mt-10 flex items-center justify-between gap-4">
          {step > 1 ? (
            <button type="button" onClick={() => { setStep(step - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="px-6 py-3 text-sm font-semibold border border-forge-400 rounded-sm hover:border-forge transition-colors">{L('Back')}</button>
          ) : <span />}
          {step < 3 ? (
            <button type="submit" className="px-8 py-3.5 text-sm font-semibold bg-forge text-white rounded-sm hover:bg-forge-800 transition-colors inline-flex items-center gap-2">
              {L('Next')} <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button type="submit" disabled={submitting} className="px-8 py-3.5 text-sm font-semibold bg-brand-red text-white rounded-sm hover:bg-brand-red-dark disabled:bg-forge-200 transition-colors inline-flex items-center gap-2">
              {submitting ? L('Submitting to Workshop...') : L('Submit Order Request')} {!submitting && <Send className="w-4 h-4" />}
            </button>
          )}
        </div>

        <p className="mt-8 text-center text-sm text-forge-700">
          {L('Or message us on Telegram')}:{' '}
          <a href="https://t.me/Manager_Samuel_A" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-red hover:text-brand-red-dark">@Manager_Samuel_A</a>
        </p>
      </form>
    </div>
  );
};
