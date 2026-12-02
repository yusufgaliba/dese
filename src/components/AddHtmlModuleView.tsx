import React, { useMemo, useRef, useState } from 'react';
import { ModuleCategory } from '../types';
import { parseHtmlModule } from '../utils/htmlModuleParser';

interface AddHtmlModuleViewProps {
  onAddModule: (title: string, category: ModuleCategory, htmlCode: string) => void;
}

const TEMPLATES: Record<
  'notes' | 'quiz' | 'simulation',
  { title: string; category: ModuleCategory; html: string }
> = {
  notes: {
    title: 'Mitokondri ve Enerji Metabolizması',
    category: 'notes',
    html: `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8" /><title>Mitokondri ve Enerji Metabolizması</title></head>
<body>
  <h1>1. Hücresel Solunum Basamakları</h1>
  <p>Ökaryotik hücrelerde ATP üretimi glikoliz, Krebs döngüsü ve oksidatif fosforilasyon aşamalarından oluşur.</p>
  <ul>
    <li>Glikoliz sitoplazmada gerçekleşir ve net 2 ATP üretir.</li>
    <li>Krebs döngüsü mitokondri matriksinde NADH ve FADH₂ oluşturur.</li>
    <li>Elektron taşıma zinciri iç zardaki kristalar üzerinde yer alır.</li>
  </ul>
  <blockquote>Önemli: Proton gradyanı ATP sentaz enzimi üzerinden kemiozmozla ATP sentezini yürütür.</blockquote>
  <h2>2. Aşamaların Karşılaştırması</h2>
  <table>
    <thead><tr><th>Aşama</th><th>Konum</th><th>Net ATP</th></tr></thead>
    <tbody>
      <tr><td>Glikoliz</td><td>Sitoplazma</td><td>2 ATP</td></tr>
      <tr><td>Krebs Döngüsü</td><td>Matriks</td><td>2 ATP</td></tr>
      <tr><td>Oksidatif Fosforilasyon</td><td>İç Zar (Krista)</td><td>~28 ATP</td></tr>
    </tbody>
  </table>
</body>
</html>`,
  },
  quiz: {
    title: 'Biyokimya Hızlı Quiz',
    category: 'quiz',
    html: `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8" /><title>Biyokimya Hızlı Quiz</title></head>
<body>
  <div class="quiz-card">
    <p>Soru 1: Enzimlerin tepkime hızını artırırken değiştirdiği temel nicelik hangisidir?</p>
    <div class="options">
      <button onclick="check(this, false)">A) Tepkimenin serbest enerji farkı (ΔG)</button>
      <button onclick="check(this, true)">B) Aktivasyon enerjisi eşiği</button>
      <button onclick="check(this, false)">C) Denge sabiti (Keq)</button>
      <button onclick="check(this, false)">D) Ürünlerin toplam entalpisi</button>
    </div>
    <p class="explanation">Enzimler tepkimenin ΔG değerini değiştirmeden aktivasyon enerjisini düşürür.</p>
  </div>
</body>
</html>`,
  },
  simulation: {
    title: 'Sarkaç ve Harmonik Hareket Simülasyonu',
    category: 'simulation',
    html: `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>Sarkaç Simülasyonu</title>
  <style>
    body { margin: 0; padding: 20px; font-family: sans-serif; }
    .wrap { max-width: 680px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
    canvas { width: 100%; height: 260px; border-radius: 14px; background: #101415; display: block; }
    label { display: flex; justify-content: space-between; font-size: 14px; font-weight: 600; }
    input[type="range"] { width: 100%; }
  </style>
</head>
<body>
  <div class="wrap">
    <h2>Basit Sarkaç Etkileşimli Modeli</h2>
    <canvas id="c" width="600" height="260"></canvas>
    <label><span>İp Uzunluğu</span><span id="lenVal">150 px</span></label>
    <input id="len" type="range" min="80" max="200" value="150" />
  </div>
  <script>
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    const slider = document.getElementById('len');
    const val = document.getElementById('lenVal');
    let L = 150, t = 0;
    slider.addEventListener('input', e => { L = Number(e.target.value); val.textContent = L + ' px'; });
    function frame() {
      ctx.fillStyle = '#101415';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const omega = Math.sqrt(9.8 / (L / 40));
      const angle = 0.65 * Math.cos(omega * t);
      const ox = canvas.width / 2, oy = 24;
      const bx = ox + Math.sin(angle) * L, by = oy + Math.cos(angle) * L;
      ctx.strokeStyle = 'rgba(183,196,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.fill();
      t += 0.03;
      requestAnimationFrame(frame);
    }
    frame();
  </script>
</body>
</html>`,
  },
};

export const AddHtmlModuleView: React.FC<AddHtmlModuleViewProps> = ({
  onAddModule,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ModuleCategory>('notes');
  const [htmlCode, setHtmlCode] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const liveAnalysis = useMemo(() => {
    if (!htmlCode.trim()) return null;
    return parseHtmlModule(htmlCode, 'preview');
  }, [htmlCode]);

  const analysisSummaryParts = useMemo(() => {
    if (!liveAnalysis) return [];
    const parts: string[] = [];
    if (liveAnalysis.noteSections.length > 0) {
      parts.push(`${liveAnalysis.noteSections.length} Ders Notu Bölümü`);
    }
    if (liveAnalysis.quizQuestions.length > 0) {
      parts.push(`${liveAnalysis.quizQuestions.length} Quiz Sorusu`);
    }
    if (liveAnalysis.flashcards.length > 0) {
      parts.push(`${liveAnalysis.flashcards.length} Flashcard`);
    }
    if (liveAnalysis.hasCanvasOrSim) {
      parts.push('Etkileşimli Simülasyon Algılandı');
    } else if (liveAnalysis.hasInteractiveContent) {
      parts.push('Etkileşimli Sahne Destekli');
    }
    return parts;
  }, [liveAnalysis]);

  const processHtmlFile = async (file: File) => {
    setErrorMsg(null);
    const text = await file.text();
    const parsed = parseHtmlModule(text, 'upload');
    setHtmlCode(text);
    setFileName(file.name);
    setCategory(parsed.suggestedCategory);
    if (!title.trim()) {
      const cleanedFile = file.name.replace(/\.(html|htm)$/i, '');
      setTitle(
        parsed.detectedTitle && parsed.detectedTitle !== 'HTML Modülü'
          ? parsed.detectedTitle
          : cleanedFile
      );
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processHtmlFile(file);
    e.target.value = '';
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processHtmlFile(file);
    }
  };

  const handleApplyTemplate = (key: 'notes' | 'quiz' | 'simulation') => {
    const tpl = TEMPLATES[key];
    setTitle(tpl.title);
    setCategory(tpl.category);
    setHtmlCode(tpl.html);
    setFileName(null);
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Lütfen modül için bir başlık girin.');
      return;
    }
    if (!htmlCode.trim()) {
      setErrorMsg('Lütfen bir .html dosyası yükleyin veya HTML kodu yapıştırın.');
      return;
    }
    setErrorMsg(null);
    onAddModule(title.trim(), category, htmlCode);
  };

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-[22px] lg:text-[28px] font-bold text-light-on-surface dark:text-dark-on-surface">
          HTML Modül Ekle
        </h1>
        <p className="text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          Yüklediğiniz .html dosyaları otomatik analiz edilerek portalın yerel ders notu, quiz, flashcard veya tema uyumlu etkileşimli sahnesine dönüştürülür.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-[20px] p-5 lg:p-6 border border-light-surface-container dark:border-dark-surface-container-high flex flex-col gap-4"
      >
        {/* File Dropzone */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-[16px] p-5 flex flex-col items-center text-center gap-1 cursor-pointer transition-colors ${
            isDragging
              ? 'border-light-primary bg-light-primary-container/30 dark:border-dark-primary dark:bg-dark-primary-container/30'
              : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high hover:border-light-primary dark:hover:border-dark-primary'
          }`}
        >
          <span
            className="material-symbols-outlined text-[28px] text-light-primary dark:text-dark-primary"
            aria-hidden="true"
          >
            upload_file
          </span>
          <span className="font-title text-[16px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            {fileName ? `Seçilen dosya: ${fileName}` : '.html dosyası seçin'}
          </span>
          <span className="text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Cihazınızdan dosya yükleyin veya buraya sürükleyip bırakın
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept=".html,.htm,text/html"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Live Offline Analysis Preview (Clean Unboxed Metadata) */}
        {liveAnalysis && analysisSummaryParts.length > 0 && (
          <div className="rounded-[12px] px-4 py-3 bg-light-primary-container/45 dark:bg-dark-primary-container/35 flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-light-on-primary-container dark:text-dark-on-primary-container">
              Yerel Dönüştürme Özeti
            </span>
            <p className="text-[13px] text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {analysisSummaryParts.join(' · ')}
            </p>
          </div>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Modül Başlığı
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Örn: Biyokimya Quiz"
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface">
            Kategori
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ModuleCategory)}
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface text-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          >
            <option value="notes">Ders Notları</option>
            <option value="quiz">İnteraktif Quizler</option>
            <option value="flashcard">Flashcard Desteleri</option>
            <option value="simulation">Simülasyon & 3D</option>
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label
              htmlFor="html-code-input"
              className="text-[12px] font-semibold text-light-on-surface dark:text-dark-on-surface"
            >
              HTML Kodu
            </label>
            <div className="flex items-center gap-3 text-[12px] font-semibold">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-normal">
                Örnek Doldur:
              </span>
              <button
                type="button"
                onClick={() => handleApplyTemplate('notes')}
                className="text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                Ders Notu
              </button>
              <button
                type="button"
                onClick={() => handleApplyTemplate('quiz')}
                className="text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                Quiz
              </button>
              <button
                type="button"
                onClick={() => handleApplyTemplate('simulation')}
                className="text-light-primary dark:text-dark-primary hover:underline cursor-pointer"
              >
                Simülasyon
              </button>
            </div>
          </div>
          <textarea
            id="html-code-input"
            rows={6}
            value={htmlCode}
            onChange={(e) => setHtmlCode(e.target.value)}
            placeholder="<!DOCTYPE html>..."
            className="w-full px-3.5 py-2.5 rounded-[12px] bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-mono text-[13px] focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary"
          />
        </div>

        {errorMsg && (
          <p className="text-[13px] font-medium text-light-error dark:text-dark-error">
            {errorMsg}
          </p>
        )}

        <button
          type="submit"
          className="w-full py-3 px-5 min-h-[46px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold text-[14px] cursor-pointer hover:opacity-95 transition-opacity"
        >
          Modülü Dönüştür ve Aç
        </button>
      </form>
    </div>
  );
};
