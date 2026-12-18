import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { useLanguageStore } from '../../store/languageStore';
import { contactApi } from '../../services/api';
import { PhoneInputWithCountry } from '../../components/common/PhoneInputWithCountry';
import { validatePhoneNumber } from '../../utils/phoneValidation';

export const ContactPage: React.FC = () => {
  const { t, language } = useLanguageStore();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    message: '',
  });
  const [phoneCountry, setPhoneCountry] = useState('ET');
  const [errors, setErrors] = useState<{ name?: string; phone?: string; email?: string; message?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validate = () => {
    const newErrors: { name?: string; phone?: string; email?: string; message?: string } = {};
    const nameClean = formData.name.trim();
    if (!nameClean) {
      newErrors.name = t('contact.nameRequired') || 'Customer name is required.';
    } else if (nameClean.length > 200) {
      newErrors.name = 'Name cannot exceed 200 characters.';
    }
    const phoneRes = validatePhoneNumber(formData.phone, phoneCountry, language);
    if (!phoneRes.isValid) {
      newErrors.phone = phoneRes.error || t('contact.phoneRequired') || 'Phone number is required.';
    }
    const emailClean = formData.email.trim();
    if (emailClean && (emailClean.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClean))) {
      newErrors.email = language === 'am' ? 'ትክክለኛ ኢሜይል አድራሻ ያስገቡ' : 'Please enter a valid email address.';
    }
    const messageClean = formData.message.trim();
    if (!messageClean) {
      newErrors.message = t('contact.messageRequired') || 'Message / inquiry is required.';
    } else if (messageClean.length > 5000) {
      newErrors.message = 'Message cannot exceed 5000 characters.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === 'phone') {
      finalValue = value;
    }
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    if (submitError) {
      setSubmitError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await contactApi.sendMessage({
        name: formData.name.trim(),
        phone: validatePhoneNumber(formData.phone, phoneCountry, language).normalized || formData.phone.trim(),
        email: formData.email.trim() || undefined,
        message: formData.message.trim(),
      });

      if (res.data?.success) {
        setSent(true);
        // Only clear form after confirmed delivery
        setFormData({
          name: '',
          phone: '',
          email: '',
          message: '',
        });
        setErrors({});
      } else {
        setSubmitError(res.data?.error || t('contact.deliveryError'));
      }
    } catch (err: any) {
      const errData = err.response?.data;
      if (errData?.errors) {
        setErrors(errData.errors);
      }
      setSubmitError(errData?.error || errData?.detail || errData?.message || t('contact.deliveryError'));
      // Keep form inputs preserved so the customer can retry without retyping!
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setSent(false);
    setSubmitError(null);
    setErrors({});
  };

  const field = (bad?: string) =>
    `w-full h-12 bg-white border rounded-sm px-4 text-base text-forge placeholder:text-forge-500 focus:outline-none focus:border-forge transition-colors ${
      bad ? 'border-red-600' : 'border-lime-400'
    }`;
  const labelClass = 'block text-sm font-semibold text-forge mb-1.5';

  return (
    <div className="min-h-screen bg-lime text-forge text-left">
      <header className="bg-brushed-steel text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="max-w-3xl text-3xl sm:text-5xl font-medium">{t('contact.title')}</h1>
          <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-forge-200">{t('contact.subtitle')}</p>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-12 lg:gap-20 items-start">

          {/* Where to find us — one plain list, no nested cards, no coloured chips */}
          <section>
            <h2 className="text-2xl sm:text-3xl font-medium">{t('contact.detailsTitle')}</h2>

            <dl className="mt-6 divide-y divide-lime-300 border-y border-lime-300">
              <div className="py-4 flex gap-4">
                <MapPin className="w-5 h-5 mt-0.5 shrink-0 text-forge-500" aria-hidden />
                <div>
                  <dt className="font-semibold">{t('contact.addressLabel')}</dt>
                  <dd className="mt-1 text-sm sm:text-base text-forge-700 leading-relaxed">
                    {t('contact.addressBole')}
                    {language === 'en' && <span className="block text-forge-500">ቦሌ አረብሳ፣ የውሃ ታንከር አጠገብ</span>}
                    <span className="block">{t('contact.addressCity')}</span>
                  </dd>
                </div>
              </div>

              <div className="py-2 flex gap-4">
                <Phone className="w-5 h-5 mt-3.5 shrink-0 text-forge-500" aria-hidden />
                <div>
                  <dt className="mt-2 font-semibold">{t('contact.phoneLabel')}</dt>
                  <dd>
                    <a
                      href="tel:+251926629999"
                      className="inline-flex items-center h-11 font-semibold hover:text-brand-red transition-colors"
                    >
                      {t('navigation.phone')}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="py-2 flex gap-4">
                <Send className="w-5 h-5 mt-3.5 shrink-0 text-forge-500" aria-hidden />
                <div>
                  <dt className="mt-2 font-semibold">{t('contact.telegramLabel')}</dt>
                  <dd>
                    <a
                      href="https://t.me/Manager_Samuel_A"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center h-11 font-semibold hover:text-brand-red transition-colors"
                    >
                      @Manager_Samuel_A
                    </a>
                    <span className="block pb-2 text-sm text-forge-500">
                      {language === 'am' ? 'የስራ አስኪያጅ ሳሙኤል ቀጥተኛ ቴሌግራም' : 'Direct Workshop Manager Contact'}
                    </span>
                  </dd>
                </div>
              </div>

              <div className="py-2 flex gap-4">
                <Mail className="w-5 h-5 mt-3.5 shrink-0 text-forge-500" aria-hidden />
                <div>
                  <dt className="mt-2 font-semibold">{t('contact.emailLabel')}</dt>
                  <dd>
                    <a
                      href="mailto:info@haraworkshop.com"
                      className="inline-flex items-center h-11 hover:text-brand-red transition-colors"
                    >
                      info@haraworkshop.com
                    </a>
                  </dd>
                </div>
              </div>

              <div className="py-4 flex gap-4">
                <Clock className="w-5 h-5 mt-0.5 shrink-0 text-forge-500" aria-hidden />
                <div>
                  <dt className="font-semibold">{t('contact.hoursLabel')}</dt>
                  <dd className="mt-1 text-sm sm:text-base text-forge-700 leading-relaxed">
                    {t('contact.hoursVal')}
                    <span className="block text-forge-500">{t('contact.closedVal')}</span>
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          {/* Send a message */}
          <section>
            <h2 className="text-2xl sm:text-3xl font-medium">{t('contact.formTitle')}</h2>
            <p className="mt-3 text-sm sm:text-base text-forge-700 leading-relaxed">{t('contact.formSubtitle')}</p>

            {sent ? (
              <div className="mt-8 border-t border-forge pt-8">
                <p className="inline-flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden /> {t('contact.successTitle')}
                </p>
                <p className="mt-3 max-w-prose text-sm sm:text-base text-forge-700 leading-relaxed">
                  {t('contact.successDesc')}
                </p>
                <p className="mt-2 text-sm text-forge-500 leading-relaxed">{t('contact.telegramSuccess')}</p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-7 inline-flex items-center px-6 h-12 border border-forge-400 hover:border-forge text-forge text-sm font-semibold rounded-sm transition-colors"
                >
                  {t('contact.sendAnother')}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
                {submitError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-sm flex items-start gap-3 text-sm">
                    <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden />
                    <div>
                      <p className="font-semibold text-red-900">
                        {language === 'am' ? 'መልዕክት መላክ አልተሳካም' : 'Message Delivery Notice'}
                      </p>
                      <p className="mt-1 text-forge-700 leading-relaxed">{submitError}</p>
                      <p className="mt-1 text-forge-500 leading-relaxed">
                        {language === 'am'
                          ? 'የእርስዎ መልዕክት አልተሰረዘም። እባክዎ እንደገና ይሞክሩ ወይም በቀጥታ በስልክ/ቴሌግራም ያግኙን።'
                          : 'Your form input has been preserved. You can retry sending or reach us directly via Telegram or phone.'}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="contact-name" className={labelClass}>
                      {t('contact.yourName').replace(/\s*\*\s*$/, '')} <span className="text-brand-red">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      aria-invalid={errors.name ? true : undefined}
                      aria-describedby={errors.name ? 'contact-name-error' : undefined}
                      placeholder={t('contact.namePlaceholder')}
                      className={field(errors.name)}
                    />
                    {errors.name && <p id="contact-name-error" className="mt-1.5 text-xs text-red-700">{errors.name}</p>}
                  </div>

                  <PhoneInputWithCountry
                    id="contact-phone"
                    value={formData.phone}
                    onChange={(phone, _isValid, countryCode) => {
                      setFormData((prev) => ({ ...prev, phone }));
                      setPhoneCountry(countryCode);
                      if (errors.phone) {
                        const res = validatePhoneNumber(phone, countryCode, language);
                        if (res.isValid) {
                          setErrors((prev) => ({ ...prev, phone: undefined }));
                        }
                      }
                    }}
                    onBlur={() => {
                      const res = validatePhoneNumber(formData.phone, phoneCountry, language);
                      if (!res.isValid && formData.phone.trim()) {
                        setErrors((prev) => ({ ...prev, phone: res.error }));
                      }
                    }}
                    error={errors.phone}
                    label={t('contact.yourPhone')}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className={labelClass}>{t('contact.yourEmail')}</label>
                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    placeholder={t('contact.emailPlaceholder')}
                    className={field(errors.email)}
                  />
                  {errors.email && <p id="contact-email-error" className="mt-1.5 text-xs text-red-700">{errors.email}</p>}
                </div>

                <div>
                  <label htmlFor="contact-message" className={labelClass}>
                    {t('contact.message').replace(/\s*\*\s*$/, '')} <span className="text-brand-red">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    required
                    aria-invalid={errors.message ? true : undefined}
                    aria-describedby={errors.message ? 'contact-message-error' : undefined}
                    placeholder={t('contact.msgPlaceholder')}
                    className={`${field(errors.message)} h-auto py-3 leading-relaxed`}
                  />
                  {errors.message && <p id="contact-message-error" className="mt-1.5 text-xs text-red-700">{errors.message}</p>}
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 bg-brand-red hover:bg-brand-red-dark disabled:bg-forge-400 text-white font-semibold px-8 h-14 rounded-sm transition-colors"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                        <span>{t('contact.sending')}</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" aria-hidden />
                        <span>{t('contact.sendBtn')}</span>
                      </>
                    )}
                  </button>

                  <p className="text-sm text-forge-500">
                    {language === 'am'
                      ? 'መልዕክትዎ በቀጥታ ለስራ አስኪያጃችን ቴሌግራም ይደርሳል'
                      : 'Dispatched directly to the workshop admin Telegram'}
                  </p>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
