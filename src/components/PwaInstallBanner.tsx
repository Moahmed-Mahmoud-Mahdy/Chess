import React from 'react';
import { Download, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import type { Language } from '../types/game';
import { t } from '../data/i18n';

interface Props {
  lang: Language;
  showBanner: boolean;
  isIosSafari: boolean;
  isOnline: boolean;
  iosGuideOpen: boolean;
  onInstall: () => void;
  onDismissBanner: () => void;
  onCloseIosGuide: () => void;
}

export const PwaInstallBanner: React.FC<Props> = ({
  lang,
  showBanner,
  isIosSafari,
  isOnline,
  iosGuideOpen,
  onInstall,
  onDismissBanner,
  onCloseIosGuide,
}) => {
  return (
    <>
      {/* Subtle Offline Indicator Pill (Bosses & 2P remain 100% playable offline!) */}
      {!isOnline && (
        <div className="pwa-offline-pill" role="status">
          <WifiOff size={14} />
          <span>{t('pwaOfflineNote', lang)}</span>
        </div>
      )}

      {/* Sleek Non-Intrusive Install App Banner on Phones/Browsers */}
      {showBanner && (
        <div className="pwa-install-banner" role="dialog" aria-label={t('pwaInstallTitle', lang)}>
          <div className="pwa-install-icon">
            <img src="/pwa-192x192.png" alt="BossChess" width={40} height={40} />
          </div>
          <div className="pwa-install-copy">
            <strong>{t('pwaInstallTitle', lang)}</strong>
            <span>{isIosSafari ? t('pwaInstallSubIos', lang) : t('pwaInstallSub', lang)}</span>
          </div>
          <button type="button" className="pwa-install-cta" onClick={onInstall}>
            <Download size={15} />
            <span>{t('pwaInstallBtn', lang)}</span>
          </button>
          <button
            type="button"
            className="pwa-install-close"
            onClick={onDismissBanner}
            aria-label={t('cancelTarget', lang)}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Clean 2-Step iOS Safari "Add to Home Screen" Guide */}
      {iosGuideOpen && (
        <div className="pwa-ios-backdrop" onClick={onCloseIosGuide}>
          <div className="pwa-ios-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="pwa-ios-head">
              <div className="pwa-ios-title">
                <Smartphone size={18} color="#81b64c" />
                <span>{t('pwaIosGuideTitle', lang)}</span>
              </div>
              <button
                type="button"
                className="pwa-install-close"
                onClick={onCloseIosGuide}
                aria-label={t('cancelTarget', lang)}
              >
                <X size={17} />
              </button>
            </div>
            <ol className="pwa-ios-steps">
              <li>
                <span className="pwa-step-badge">1</span>
                <Share size={17} color="#69b8f5" />
                <span>{t('pwaIosStep1', lang)}</span>
              </li>
              <li>
                <span className="pwa-step-badge">2</span>
                <PlusSquare size={17} color="#81b64c" />
                <span>{t('pwaIosStep2', lang)}</span>
              </li>
            </ol>
            <button type="button" className="cta-play-btn" onClick={onCloseIosGuide}>
              <span>{t('pwaIosGotIt', lang)}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
