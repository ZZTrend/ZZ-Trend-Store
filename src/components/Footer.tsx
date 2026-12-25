import {useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {launchWhatsAppWithMessage} from '../services/storeSettingsService';
import {BrandMark} from './BrandMark';

export function Footer() {
  const [waError, setWaError] = useState<string | null>(null);
  const [isOpeningWa, setIsOpeningWa] = useState(false);

  const handleSupportClick = async () => {
    setWaError(null);
    setIsOpeningWa(true);
    try {
      const result = await launchWhatsAppWithMessage('Salam! ZZ Trend məhsulları ilə bağlı sualım var.');
      if (!result.ok) {
        setWaError(result.error ?? 'WhatsApp nömrəsi hələ təyin edilməyib.');
      }
    } finally {
      setIsOpeningWa(false);
    }
  };

  return (
    <footer className="border-t border-[#E6E6E1] bg-[#F4F4F0] pb-20 md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:items-end">
          <div className="space-y-3">
            <BrandMark />
            <p className="max-w-xs text-sm leading-relaxed text-[#5C5C56]">
              Seçilmiş gündəlik geyim, çanta, ayaqqabı və aksesuarlar. Bütün qiymətlər AZN ilə göstərilir.
            </p>
          </div>

          <div className="space-y-1.5 text-sm text-[#5C5C56]">
            <p className="font-semibold text-[#141413]">Çatdırılma şərtləri</p>
            <p>Bakı daxili 80 AZN üzəri pulsuz · Regionlara poçt və kuryer</p>
            <p>Ödəniş: Qapıda nağd və ya kartla köçürmə</p>
          </div>

          <div className="flex flex-col items-start gap-2 md:items-end">
            <button
              type="button"
              onClick={handleSupportClick}
              disabled={isOpeningWa}
              className="inline-flex min-h-[44px] items-center gap-1.5 border-b border-[#141413] pb-0.5 text-sm font-semibold text-[#141413] transition-opacity hover:opacity-70 disabled:opacity-50"
            >
              <span>{isOpeningWa ? 'Açılır...' : 'WhatsApp ilə əlaqə'}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            </button>
            {waError && (
              <p role="alert" className="text-xs font-medium text-[#8F2424] md:text-right">
                {waError}
              </p>
            )}
            <p className="text-xs text-[#7A7A73]">© {new Date().getFullYear()} ZZ Trend. Bütün hüquqlar qorunur.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
