import React, { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { DEFAULT_ADMIN_WHATSAPP, formatWhatsAppUrl } from '@/utils/formatters';

export default function FloatingWhatsApp({
  message = 'Halo Admin KingBuzzer, saya ingin bertanya tentang layanan.',
}) {
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_ADMIN_WHATSAPP);

  useEffect(() => {
    let active = true;
    request
      .get(API_ENDPOINTS.PUBLIC.SETTINGS)
      .then((res) => {
        if (!active) return;
        const remoteNumber = res?.data?.contact_whatsapp?.trim();
        if (remoteNumber) {
          setWhatsappNumber(remoteNumber);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const href = formatWhatsAppUrl(whatsappNumber, message);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat WhatsApp Admin"
      title={`Hubungi Admin via WhatsApp (${whatsappNumber})`}
      className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 neo-btn inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-xs sm:text-sm"
    >
      <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-white border-2 border-slate-900 shrink-0">
        <MessageCircle className="w-3.5 h-3.5 text-emerald-700 stroke-[2.5]" />
        <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-slate-900 animate-pulse" />
      </span>
      <span className="tracking-tight">Chat WhatsApp</span>
    </a>
  );
}
