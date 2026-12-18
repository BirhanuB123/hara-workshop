import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, ArrowRight } from 'lucide-react';
import { useLanguageStore } from '../../store/languageStore';
import { img } from '../../utils/siteImages';

export const AboutPage: React.FC = () => {
  const { t } = useLanguageStore();

  const principles = [
    { title: t('about.philosophy'), desc: t('about.philosophyDesc') },
    { title: t('about.expert'), desc: t('about.expertDesc') },
    { title: t('about.quality'), desc: t('about.qualityDesc') },
  ];

  const credentials: [string, string][] = [
    [t('about.companyName'), t('about.companyNameVal')],
    [t('about.registration'), t('about.registrationVal')],
    [t('about.facility'), t('about.facilityVal')],
    [t('about.qualityAssurance'), t('about.qualityAssuranceVal')],
    [t('about.serviceArea'), t('about.serviceAreaVal')],
  ];

  return (
    <div className="min-h-screen bg-lime text-forge text-left">
      <header className="bg-brushed-steel text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <h1 className="text-3xl sm:text-5xl font-medium">{t('about.title')}</h1>
          <p className="mt-3 font-display text-lg sm:text-xl text-forge-200">{t('about.subtitle')}</p>
          <p className="mt-5 max-w-2xl text-sm sm:text-base leading-relaxed text-forge-200">{t('about.desc')}</p>
        </div>
      </header>

      {/* The workshop floor, since this is the page that has to earn trust. */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
        <div className="aspect-[16/9] sm:aspect-[21/9] overflow-hidden rounded-sm bg-forge">
          <img
            src={img('/images/services/service-hero-workshop.jpg')}
            alt={t('about.facilities')}
            width={1376}
            height={774}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* How we work — plain blocks on rules, not cards inside cards. */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-10">
          {principles.map((p) => (
            <div key={p.title} className="border-t border-forge pt-5">
              <h2 className="text-xl font-medium">{p.title}</h2>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-forge-700">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Visit, then the formal details */}
      <section className="bg-lime-50 border-y border-lime-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
          <div>
            <h2 className="text-2xl sm:text-3xl font-medium">{t('about.visitUs')}</h2>
            <p className="mt-4 max-w-prose text-sm sm:text-base leading-relaxed text-forge-700">
              {t('about.visitDesc')}
            </p>

            <ul className="mt-8 space-y-1">
              <li className="flex items-start gap-3 py-2 text-sm sm:text-base">
                <MapPin className="w-5 h-5 mt-0.5 shrink-0 text-forge-500" aria-hidden />
                <span>{t('contact.addressVal')}</span>
              </li>
              <li>
                <a
                  href="tel:+251926629999"
                  className="flex items-center gap-3 h-11 text-sm sm:text-base font-semibold hover:text-brand-red transition-colors"
                >
                  <Phone className="w-5 h-5 shrink-0 text-forge-500" aria-hidden />
                  {t('navigation.phone')}
                </a>
              </li>
              <li className="flex items-start gap-3 py-2 text-sm sm:text-base">
                <Clock className="w-5 h-5 mt-0.5 shrink-0 text-forge-500" aria-hidden />
                <span>{t('contact.hoursVal')}</span>
              </li>
            </ul>

            <Link
              to="/contact"
              className="mt-8 inline-flex items-center gap-2 bg-brand-red hover:bg-brand-red-dark text-white font-semibold px-7 h-14 rounded-sm transition-colors"
            >
              {t('about.scheduleConsultation')} <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-medium">{t('about.credentialsTitle')}</h2>
            <dl className="mt-6 divide-y divide-lime-300 border-y border-lime-300 text-sm sm:text-base">
              {credentials.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-3.5">
                  <dt className="text-forge-500">{k.replace(/:$/, '')}</dt>
                  <dd className="font-medium text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
};
