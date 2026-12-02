import React, { useEffect, useMemo, useRef, useState } from 'react';
import { buildThemeAdaptiveHtmlDoc } from '../utils/htmlModuleParser';

interface AdaptiveHtmlStageProps {
  moduleId: string;
  title: string;
  htmlCode: string;
  darkMode: boolean;
  isFullscreen?: boolean;
  applyPortalTheme: boolean;
  onTogglePortalTheme: () => void;
  onToggleFullscreen: () => void;
}

export const AdaptiveHtmlStage: React.FC<AdaptiveHtmlStageProps> = ({
  moduleId,
  title,
  htmlCode,
  darkMode,
  isFullscreen = false,
  applyPortalTheme,
  onTogglePortalTheme,
  onToggleFullscreen,
}) => {
  const [contentHeight, setContentHeight] = useState<number>(460);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Per-instance unique token to validate incoming postMessage height events
  const instanceToken = useMemo(
    () => `cp-${moduleId}-${applyPortalTheme ? 't' : 'o'}-${darkMode ? 'd' : 'l'}`,
    [moduleId, applyPortalTheme, darkMode]
  );

  const srcDoc = useMemo(
    () =>
      buildThemeAdaptiveHtmlDoc(
        htmlCode,
        darkMode,
        applyPortalTheme,
        instanceToken
      ),
    [htmlCode, darkMode, applyPortalTheme, instanceToken]
  );

  useEffect(() => {
    setContentHeight(460);
  }, [instanceToken]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        iframeRef.current &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }
      const data = event.data;
      if (
        !data ||
        typeof data !== 'object' ||
        data.type !== 'cp-iframe-height' ||
        data.token !== instanceToken
      ) {
        return;
      }
      const rawHeight = Number(data.height);
      if (!Number.isFinite(rawHeight)) return;
      const clamped = Math.min(6000, Math.max(280, Math.ceil(rawHeight) + 24));
      setContentHeight(clamped);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [instanceToken]);

  return (
    <div className="flex flex-col gap-3 w-full">
      {/* Compact Stage Toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 p-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high">
          <button
            type="button"
            onClick={() => {
              if (!applyPortalTheme) onTogglePortalTheme();
            }}
            className={`px-3 py-1.5 min-h-[34px] rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              applyPortalTheme
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Portal Teması
          </button>
          <button
            type="button"
            onClick={() => {
              if (applyPortalTheme) onTogglePortalTheme();
            }}
            className={`px-3 py-1.5 min-h-[34px] rounded-full text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              !applyPortalTheme
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Orijinal Stil
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[38px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface text-[12px] font-semibold hover:bg-light-surface-container dark:hover:bg-dark-surface-container-highest transition-colors whitespace-nowrap cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {isFullscreen ? 'close_fullscreen' : 'open_in_full'}
          </span>
          <span>{isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}</span>
        </button>
      </div>

      {/* Auto-Resizing Sandboxed Iframe */}
      <div
        className={`w-full rounded-[16px] overflow-hidden border border-light-surface-container dark:border-dark-surface-container-high transition-colors ${
          applyPortalTheme
            ? 'bg-light-surface dark:bg-dark-surface'
            : 'bg-white'
        }`}
      >
        <iframe
          ref={iframeRef}
          key={instanceToken}
          title={title}
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-forms"
          style={{
            height: isFullscreen
              ? 'calc(100vh - 150px)'
              : `${contentHeight}px`,
          }}
          className="w-full block border-0 transition-[height] duration-200"
        />
      </div>
    </div>
  );
};
