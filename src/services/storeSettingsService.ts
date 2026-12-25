import {getMissingSupabaseConfigError, getSupabaseClient} from '../lib/supabaseClient';

export interface WhatsAppLaunchResult {
  ok: boolean;
  url?: string;
  error?: string;
}

/**
 * Supabase "public.store_settings" (id="default") cədvəlindən
 * "whatsapp_phone" dəyərini hər klikdə önbelleksiz oxuyur.
 * Nömrə vitrin ekranında heç vaxt göstərilmir.
 */
export async function fetchWhatsAppPhone(): Promise<{phone: string | null; error: string | null}> {
  const configError = getMissingSupabaseConfigError();
  const client = getSupabaseClient();
  if (configError || !client) {
    return {
      phone: null,
      error: 'WhatsApp sifariş nömrəsi hazırda əlçatan deyil (Supabase bağlantısı tamamlanmayıb).',
    };
  }

  try {
    const {data, error} = await client
      .from('store_settings')
      .select('whatsapp_phone')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      return {
        phone: null,
        error: `WhatsApp ayarları oxuna bilmədi: ${error.message}`,
      };
    }

    const rawPhone =
      data && typeof data === 'object' && 'whatsapp_phone' in data && typeof data.whatsapp_phone === 'string'
        ? data.whatsapp_phone
        : '';

    const cleaned = rawPhone.replace(/\D/g, '');
    if (!cleaned || cleaned.length < 8) {
      return {
        phone: null,
        error: 'WhatsApp sifariş nömrəsi hələ təyin edilməyib. Zəhmət olmasa daha sonra yenidən cəhd edin.',
      };
    }

    return {phone: cleaned, error: null};
  } catch {
    return {
      phone: null,
      error: 'WhatsApp nömrəsini oxuyarkən şəbəkə xətası baş verdi.',
    };
  }
}

export async function launchWhatsAppWithMessage(message: string): Promise<WhatsAppLaunchResult> {
  const {phone, error} = await fetchWhatsAppPhone();
  if (!phone) {
    return {ok: false, error: error ?? 'WhatsApp sifariş nömrəsi boşdur.'};
  }

  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

  // window.open əvəzinə təhlükəsiz anchor elementi ilə yeni tabda açırıq
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  return {ok: true, url};
}
