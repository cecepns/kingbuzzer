import { Send, AtSign, Sparkles } from 'lucide-react';

  function matchPlatformKey(text = '') {
    const lower = String(text || '').toLowerCase();
    if (lower.includes('instagram') || /\big\b/.test(lower)) return 'instagram';
    if (lower.includes('tiktok') || lower.includes('tik tok')) return 'tiktok';
    if (lower.includes('youtube') || /\byt\b/.test(lower)) return 'youtube';
    if (lower.includes('twitter') || /\bx\b/.test(lower)) return 'twitter';
    if (lower.includes('telegram')) return 'telegram';
    return 'other';
  }

    export function getPlatformTheme(category = '', serviceName = '') {
      let platformKey = matchPlatformKey(category);
      if (platformKey === 'other' && serviceName) {
        platformKey = matchPlatformKey(serviceName);
      }

      if (platformKey === 'instagram') {
        return {
          key: 'instagram',
          label: 'Instagram',
          imageSrc: '/assets/socmed/instagram.svg',
          artworkBg: 'bg-gradient-to-br from-rose-50 via-pink-50 to-amber-50',
          badgeBg: 'bg-rose-500 text-white',
          icon: null,
        };
      }

        if (platformKey === 'tiktok') {
          return {
            key: 'tiktok',
            label: 'TikTok',
            imageSrc: '/assets/socmed/tiktok.svg',
            artworkBg: 'bg-gradient-to-br from-cyan-50 via-white to-rose-50',
            badgeBg: 'bg-slate-900 text-cyan-300',
            icon: null,
          };
        }

          if (platformKey === 'youtube') {
            return {
              key: 'youtube',
              label: 'YouTube',
              imageSrc: '/assets/socmed/youtube.svg',
              artworkBg: 'bg-gradient-to-br from-red-50 via-white to-amber-50',
              badgeBg: 'bg-red-600 text-white',
              icon: null,
            };
          }

            if (platformKey === 'twitter') {
              return {
                key: 'twitter',
                label: 'Twitter / X',
                imageSrc: null,
                artworkBg: 'bg-gradient-to-br from-sky-500 to-blue-600',
                badgeBg: 'bg-white text-sky-700',
                icon: AtSign,
              };
            }

              if (platformKey === 'telegram') {
                return {
                  key: 'telegram',
                  label: 'Telegram',
                  imageSrc: null,
                  artworkBg: 'bg-gradient-to-br from-cyan-500 to-sky-600',
                  badgeBg: 'bg-white text-cyan-700',
                  icon: Send,
                };
              }

              return {
                key: 'other',
                label: 'Sosmed',
                imageSrc: null,
                artworkBg: 'bg-gradient-to-br from-violet-600 to-indigo-600',
                badgeBg: 'bg-amber-300 text-slate-900',
                icon: Sparkles,
              };
            }
