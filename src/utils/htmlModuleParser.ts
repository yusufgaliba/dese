import {
  FlashcardItem,
  ModuleCategory,
  ModuleMode,
  NoteBlock,
  NoteSection,
  QuizQuestion,
  StudyModule,
} from '../types';

export interface ParsedHtmlResult {
  detectedTitle: string;
  detectedDescription: string;
  suggestedCategory: ModuleCategory;
  recommendedMode: ModuleMode;
  hasInteractiveContent: boolean;
  hasCanvasOrSim: boolean;
  noteSections: NoteSection[];
  quizQuestions: QuizQuestion[];
  flashcards: FlashcardItem[];
}

function cleanText(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, ' ').trim();
}

function sanitizeSafeHref(href: string | null): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed, 'https://example.invalid');
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      // Only allow genuine external http(s) URLs, not relative resolved against example.invalid
      if (/^https?:\/\//i.test(trimmed)) {
        return url.toString();
      }
    }
  } catch {
    return null;
  }
  return null;
}

function stripLeadingOptionLetter(text: string): string {
  return text.replace(/^[A-Fa-f0-9]\s*[).:-]\s*/, '').trim();
}

function extractInlineExplanation(rawHtml: string, doc: Document): string {
  const expEl = doc.querySelector(
    '[data-explanation], .explanation, .aciklama, .hint-text'
  );
  if (expEl && cleanText(expEl.textContent)) {
    return cleanText(expEl.textContent);
  }
  // Check common script patterns like "Doğru! ..." in single/double quotes
  const match = rawHtml.match(
    /['"]((?:Doğru|Correct|Tebrikler|Açıklama)[^'"\n]{8,260})['"]/i
  );
  if (match?.[1]) {
    return match[1].replace(/^Doğru!\s*/i, '').trim();
  }
  return 'Doğru seçenek işaretlendi.';
}

function extractQuizQuestions(
  doc: Document,
  rawHtml: string,
  idPrefix: string
): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const usedOptionContainers = new Set<Element>();

  // Strategy 1: Containers with quiz buttons (onclick="...(true/false)" or data-correct or .correct)
  const candidateButtons = Array.from(doc.querySelectorAll('button')).filter(
    (btn) => {
      const onclick = btn.getAttribute('onclick') || '';
      const hasBoolCheck =
        /\(\s*[^)]*,\s*(true|false)\s*\)/i.test(onclick) ||
        /\b(true|false)\b/i.test(onclick);
      const hasDataCorrect =
        btn.hasAttribute('data-correct') || btn.hasAttribute('data-answer');
      const inOptions = Boolean(
        btn.closest('.options, .choices, .quiz-options, .answers, [data-quiz]')
      );
      return hasBoolCheck || hasDataCorrect || inOptions;
    }
  );

  // Group buttons by their immediate parent container
  const groups = new Map<Element, HTMLButtonElement[]>();
  for (const btn of candidateButtons) {
    const parent = btn.parentElement;
    if (!parent) continue;
    const arr = groups.get(parent) ?? [];
    arr.push(btn);
    groups.set(parent, arr);
  }

  let qIdx = 0;
  for (const [container, btns] of groups.entries()) {
    if (btns.length < 2 || btns.length > 6) continue;
    usedOptionContainers.add(container);

    let correctIndex = -1;
    const options = btns.map((btn, i) => {
      const onclick = btn.getAttribute('onclick') || '';
      const dataCorrect = btn.getAttribute('data-correct');
      if (
        dataCorrect === 'true' ||
        dataCorrect === '1' ||
        btn.classList.contains('correct') ||
        /,\s*true\s*\)/i.test(onclick) ||
        /\(\s*true\s*\)/i.test(onclick)
      ) {
        correctIndex = i;
      }
      return stripLeadingOptionLetter(cleanText(btn.textContent));
    });

    if (options.some((o) => !o)) continue;

    // Find closest question prompt preceding the options container
    let questionText = '';
    const wrapper =
      container.closest(
        '.question, .quiz-card, .card, article, section, [data-question]'
      ) ?? container.parentElement;

    if (wrapper) {
      // Look for explicit question element or the last paragraph/heading before options
      const explicitQ = wrapper.querySelector(
        '.question-text, .soru, [data-question-text], h3, h2'
      );
      let prev: Element | null = container.previousElementSibling;
      while (prev) {
        const txt = cleanText(prev.textContent);
        if (txt.length >= 10) {
          questionText = txt.replace(/^Soru\s*\d*\s*[:.-]?\s*/i, '').trim();
          break;
        }
        prev = prev.previousElementSibling;
      }
      if (!questionText && explicitQ) {
        questionText = cleanText(explicitQ.textContent);
      }
    }

    if (!questionText) {
      questionText = `Soru ${qIdx + 1}`;
    }

    const explanation = extractInlineExplanation(rawHtml, doc);

    questions.push({
      id: `${idPrefix}-q-${qIdx + 1}`,
      question: questionText,
      options,
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
      explanation,
    });
    qIdx += 1;
  }

  // Strategy 2: Radio-button quiz groups (<input type="radio" name="...">)
  const radioGroups = new Map<string, HTMLInputElement[]>();
  doc.querySelectorAll<HTMLInputElement>('input[type="radio"]').forEach((inp) => {
    const name = inp.getAttribute('name') || 'quiz-radio';
    const arr = radioGroups.get(name) ?? [];
    arr.push(inp);
    radioGroups.set(name, arr);
  });

  for (const [, radios] of radioGroups.entries()) {
    if (radios.length < 2 || radios.length > 6) continue;
    let correctIndex = -1;
    const options: string[] = [];
    for (let i = 0; i < radios.length; i++) {
      const r = radios[i];
      if (
        r.getAttribute('data-correct') === 'true' ||
        r.value.toLowerCase() === 'correct' ||
        r.value.toLowerCase() === 'true'
      ) {
        correctIndex = i;
      }
      const label =
        r.closest('label') ||
        (r.id ? doc.querySelector(`label[for="${CSS.escape(r.id)}"]`) : null);
      const text = stripLeadingOptionLetter(
        cleanText(label?.textContent || r.nextSibling?.textContent || r.value)
      );
      if (text) options.push(text);
    }
    if (options.length < 2) continue;

    const fieldset =
      radios[0].closest('fieldset, .question, article, section') ??
      radios[0].parentElement?.parentElement;
    const legend = fieldset?.querySelector('legend, h2, h3, h4, p');
    const questionText =
      cleanText(legend?.textContent).replace(/^Soru\s*\d*\s*[:.-]?\s*/i, '') ||
      `Soru ${qIdx + 1}`;

    questions.push({
      id: `${idPrefix}-q-${qIdx + 1}`,
      question: questionText,
      options,
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
      explanation: extractInlineExplanation(rawHtml, doc),
    });
    qIdx += 1;
  }

  return questions;
}

function extractFlashcards(doc: Document, idPrefix: string): FlashcardItem[] {
  const cards: FlashcardItem[] = [];
  let idx = 0;

  // Pattern 1: <details><summary>Front</summary>Back</details>
  doc.querySelectorAll('details').forEach((details) => {
    const summary = details.querySelector('summary');
    if (!summary) return;
    const front = cleanText(summary.textContent);
    const clone = details.cloneNode(true) as HTMLElement;
    clone.querySelector('summary')?.remove();
    const back = cleanText(clone.textContent);
    if (front && back) {
      cards.push({ id: `${idPrefix}-fc-${++idx}`, front, back });
    }
  });

  // Pattern 2: <dl><dt>Term</dt><dd>Definition</dd></dl>
  doc.querySelectorAll('dl').forEach((dl) => {
    const children = Array.from(dl.children);
    for (let i = 0; i < children.length; i++) {
      if (children[i].tagName === 'DT') {
        const front = cleanText(children[i].textContent);
        const dd = children[i + 1];
        if (dd && dd.tagName === 'DD') {
          const back = cleanText(dd.textContent);
          if (front && back) {
            cards.push({ id: `${idPrefix}-fc-${++idx}`, front, back });
          }
        }
      }
    }
  });

  // Pattern 3: Explicit .flashcard / [data-front][data-back] / .front + .back pairs
  doc
    .querySelectorAll('.flashcard, [data-flashcard], [data-front]')
    .forEach((el) => {
      const attrFront = el.getAttribute('data-front');
      const attrBack = el.getAttribute('data-back');
      if (attrFront && attrBack) {
        cards.push({
          id: `${idPrefix}-fc-${++idx}`,
          front: cleanText(attrFront),
          back: cleanText(attrBack),
        });
        return;
      }
      const frontEl = el.querySelector('.front, .card-front, .term, h3, h4');
      const backEl = el.querySelector('.back, .card-back, .definition, p');
      const front = cleanText(frontEl?.textContent);
      const back = cleanText(backEl?.textContent);
      if (front && back && front !== back) {
        cards.push({ id: `${idPrefix}-fc-${++idx}`, front, back });
      }
    });

  // Pattern 4: Simple reveal-answer card (a heading + hidden element revealed by a button)
  if (cards.length === 0) {
    const hiddenAnswers = Array.from(
      doc.querySelectorAll<HTMLElement>('[style*="display:none"], [style*="display: none"], .answer[hidden]')
    );
    for (const ansEl of hiddenAnswers) {
      const answerText = cleanText(ansEl.textContent);
      if (answerText.length < 8) continue;
      const box = ansEl.closest('.box, .card, section, article, div');
      const heading = box?.querySelector('h1, h2, h3, h4');
      const promptText = cleanText(heading?.textContent);
      if (promptText && promptText !== answerText) {
        cards.push({
          id: `${idPrefix}-fc-${++idx}`,
          front: promptText,
          back: answerText,
        });
      }
    }
  }

  return cards;
}

function parseTable(table: Element): NoteBlock | null {
  const headers: string[] = [];
  const rows: string[][] = [];

  const theadThs = table.querySelectorAll('thead th');
  if (theadThs.length > 0) {
    theadThs.forEach((th) => headers.push(cleanText(th.textContent)));
  }

  const trList = Array.from(table.querySelectorAll('tbody tr, tr'));
  const seen = new Set<Element>();
  for (const tr of trList) {
    if (seen.has(tr)) continue;
    seen.add(tr);
    if (tr.closest('thead')) continue;
    const cells = Array.from(tr.children).filter(
      (c) => c.tagName === 'TD' || c.tagName === 'TH'
    );
    if (cells.length === 0) continue;
    if (
      headers.length === 0 &&
      cells.every((c) => c.tagName === 'TH')
    ) {
      cells.forEach((c) => headers.push(cleanText(c.textContent)));
      continue;
    }
    const rowValues = cells.map((c) => cleanText(c.textContent));
    if (rowValues.some(Boolean)) {
      rows.push(rowValues);
    }
  }

  if (headers.length === 0 && rows.length === 0) return null;
  return { type: 'table', headers, rows };
}

function extractNoteSections(doc: Document, idPrefix: string): NoteSection[] {
  const cloneBody = doc.body.cloneNode(true) as HTMLElement;
  // Strip non-content / interactive-only tags before reading prose structure
  cloneBody
    .querySelectorAll('script, style, noscript, iframe, canvas, svg, nav, footer, form, button, input, select, textarea')
    .forEach((el) => el.remove());

  const sections: NoteSection[] = [];
  let currentTitle = '';
  let currentBlocks: NoteBlock[] = [];
  let currentTakeaway = '';

  const flushSection = () => {
    if (currentBlocks.length === 0 && !currentTakeaway) return;
    const summaryText =
      currentBlocks.find((b) => b.type === 'paragraph')?.text ||
      (currentBlocks[0]?.type === 'list' ? currentBlocks[0].items.join(' • ') : '') ||
      currentTakeaway ||
      '';
    sections.push({
      id: `${idPrefix}-sec-${sections.length + 1}`,
      title: currentTitle || `Bölüm ${sections.length + 1}`,
      content: summaryText,
      keyTakeaway: currentTakeaway,
      blocks: currentBlocks,
    });
    currentBlocks = [];
    currentTakeaway = '';
  };

  const walk = (node: Element) => {
    const tag = node.tagName;

    if (tag === 'H1' || tag === 'H2') {
      const heading = cleanText(node.textContent);
      if (heading) {
        if (currentBlocks.length > 0 || currentTakeaway) {
          flushSection();
        }
        currentTitle = heading;
      }
      return;
    }

    if (tag === 'H3' || tag === 'H4') {
      const sub = cleanText(node.textContent);
      if (sub) {
        if (!currentTitle) {
          currentTitle = sub;
        } else {
          currentBlocks.push({ type: 'subheading', text: sub });
        }
      }
      return;
    }

    if (tag === 'P') {
      const text = cleanText(node.textContent);
      if (text) {
        currentBlocks.push({ type: 'paragraph', text });
      }
      // Extract safe external links inside paragraph
      node.querySelectorAll('a[href]').forEach((a) => {
        const safe = sanitizeSafeHref(a.getAttribute('href'));
        const label = cleanText(a.textContent);
        if (safe && label) {
          currentBlocks.push({ type: 'link', label, href: safe });
        }
      });
      return;
    }

    if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(node.children)
        .filter((c) => c.tagName === 'LI')
        .map((li) => cleanText(li.textContent))
        .filter(Boolean);
      if (items.length > 0) {
        currentBlocks.push({
          type: 'list',
          ordered: tag === 'OL',
          items,
        });
      }
      return;
    }

    if (tag === 'TABLE') {
      const tableBlock = parseTable(node);
      if (tableBlock) {
        currentBlocks.push(tableBlock);
      }
      return;
    }

    if (tag === 'PRE') {
      const code = (node.textContent || '').trim();
      if (code) {
        currentBlocks.push({ type: 'code', code });
      }
      return;
    }

    if (tag === 'BLOCKQUOTE' || node.classList.contains('callout') || node.classList.contains('note')) {
      const text = cleanText(node.textContent);
      if (text) {
        if (!currentTakeaway) {
          currentTakeaway = text;
        } else {
          currentBlocks.push({ type: 'callout', text });
        }
      }
      return;
    }

    if (tag === 'A') {
      const safe = sanitizeSafeHref(node.getAttribute('href'));
      const label = cleanText(node.textContent);
      if (safe && label) {
        currentBlocks.push({ type: 'link', label, href: safe });
      }
      return;
    }

    // Container element: recurse into children
    const elementChildren = Array.from(node.children);
    if (elementChildren.length === 0) {
      const directText = cleanText(node.textContent);
      if (directText.length >= 16) {
        currentBlocks.push({ type: 'paragraph', text: directText });
      }
      return;
    }

    for (const child of elementChildren) {
      walk(child);
    }
  };

  walk(cloneBody);
  flushSection();

  // Fallback if body had plain text without semantic tags
  if (sections.length === 0) {
    const plainText = cleanText(cloneBody.textContent);
    if (plainText.length > 0) {
      sections.push({
        id: `${idPrefix}-sec-1`,
        title: 'İçerik Özeti',
        content: plainText,
        keyTakeaway: '',
        blocks: [{ type: 'paragraph', text: plainText }],
      });
    }
  }

  return sections;
}

export function parseHtmlModule(
  rawHtml: string,
  idPrefix = 'html'
): ParsedHtmlResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml || '', 'text/html');

  const titleFromTag = cleanText(doc.querySelector('title')?.textContent);
  const titleFromH1 = cleanText(doc.querySelector('h1, h2')?.textContent);
  const detectedTitle = titleFromTag || titleFromH1 || 'HTML Modülü';

  const hasCanvas = Boolean(doc.querySelector('canvas'));
  const hasRangeOrSimControls = Boolean(
    doc.querySelector('input[type="range"], svg animate, svg animateTransform')
  );
  const scriptContent = Array.from(doc.querySelectorAll('script'))
    .map((s) => s.textContent || '')
    .join('\n');
  const hasThreeOrAnimation =
    /requestAnimationFrame|getContext\s*\(\s*['"](2d|webgl|webgl2)['"]|THREE\.|Chart\(/i.test(
      scriptContent
    );
  const hasInteractiveScripts = scriptContent.trim().length > 20;
  const hasCanvasOrSim =
    hasCanvas || hasThreeOrAnimation || hasRangeOrSimControls;
  const hasInteractiveContent =
    hasCanvasOrSim ||
    hasInteractiveScripts ||
    Boolean(doc.querySelector('button, input, select, form, details'));

  const quizQuestions = extractQuizQuestions(doc, rawHtml, idPrefix);
  const flashcards = extractFlashcards(doc, idPrefix);
  const noteSections = extractNoteSections(doc, idPrefix);

  let suggestedCategory: ModuleCategory = 'notes';
  let recommendedMode: ModuleMode = 'notes';

  if (hasCanvasOrSim) {
    suggestedCategory = 'simulation';
    recommendedMode = 'html';
  } else if (quizQuestions.length > 0) {
    suggestedCategory = 'quiz';
    recommendedMode = 'quiz';
  } else if (flashcards.length > 0 && noteSections.length <= 1) {
    suggestedCategory = 'flashcard';
    recommendedMode = 'flashcard';
  } else if (noteSections.length > 0) {
    suggestedCategory = 'notes';
    recommendedMode = 'notes';
  } else {
    suggestedCategory = 'notes';
    recommendedMode = 'html';
  }

  const firstParagraph =
    noteSections[0]?.content ||
    quizQuestions[0]?.question ||
    flashcards[0]?.front ||
    'Yüklenen HTML çalışma içeriği.';
  const detectedDescription =
    firstParagraph.length > 130
      ? `${firstParagraph.slice(0, 127).trim()}...`
      : firstParagraph;

  return {
    detectedTitle,
    detectedDescription,
    suggestedCategory,
    recommendedMode,
    hasInteractiveContent,
    hasCanvasOrSim,
    noteSections,
    quizQuestions,
    flashcards,
  };
}

/**
 * Hydrates an external HTML module on-the-fly if it was saved before
 * native conversion existed (e.g., seed sample or older backup).
 */
export function hydrateExternalHtmlModule(mod: StudyModule): StudyModule {
  if (!mod.isExternalHtml || !mod.htmlCode) return mod;
  const alreadyParsed =
    mod.noteSections.length > 0 ||
    mod.quizQuestions.length > 0 ||
    mod.flashcards.length > 0;
  if (alreadyParsed) return mod;

  const parsed = parseHtmlModule(mod.htmlCode, mod.id);
  return {
    ...mod,
    hasInteractiveContent: parsed.hasInteractiveContent,
    noteSections: parsed.noteSections,
    quizQuestions: parsed.quizQuestions,
    flashcards: parsed.flashcards,
    primaryMode: parsed.recommendedMode,
  };
}

/**
 * Builds an enhanced srcDoc document for the sandboxed Interactive Stage iframe:
 * - Optionally injects Çalışma Portalı fonts, light/dark color tokens, and responsive rules
 * - Injects a lightweight height-reporting ResizeObserver bridge validated by instanceToken
 */
export function buildThemeAdaptiveHtmlDoc(
  rawHtml: string,
  darkMode: boolean,
  applyPortalTheme: boolean,
  instanceToken: string
): string {
  const safeToken = JSON.stringify(instanceToken).replace(/</g, '\\u003c');

  const portalThemeCss = applyPortalTheme
    ? `
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" />
    <style data-cp-portal-theme="true">
      :root {
        --cp-bg: ${darkMode ? '#101415' : '#F7F9FB'};
        --cp-surface: ${darkMode ? '#191C1E' : '#FFFFFF'};
        --cp-surface-low: ${darkMode ? '#272A2C' : '#F2F4F6'};
        --cp-border: ${darkMode ? '#323537' : '#E0E3E5'};
        --cp-text: ${darkMode ? '#E0E3E5' : '#191C1E'};
        --cp-text-muted: ${darkMode ? '#C4C5D7' : '#434655'};
        --cp-primary: ${darkMode ? '#B7C4FF' : '#0037B0'};
        --cp-on-primary: ${darkMode ? '#002682' : '#FFFFFF'};
        --cp-primary-soft: ${darkMode ? 'rgba(29, 78, 216, 0.35)' : '#DBE4FF'};
        color-scheme: ${darkMode ? 'dark' : 'light'};
      }
      *, *::before, *::after { box-sizing: border-box; }
      html {
        margin: 0;
        padding: 0;
        background: var(--cp-bg) !important;
        color: var(--cp-text) !important;
        font-family: "DM Sans", system-ui, -apple-system, sans-serif !important;
        -webkit-font-smoothing: antialiased;
      }
      body {
        margin: 0 !important;
        padding: 20px !important;
        background: var(--cp-bg) !important;
        color: var(--cp-text) !important;
        font-family: "DM Sans", system-ui, -apple-system, sans-serif !important;
        line-height: 1.6;
        overflow-x: hidden;
      }
      h1, h2, h3, h4 {
        font-family: "Bricolage Grotesque", "DM Sans", sans-serif !important;
        color: var(--cp-text) !important;
        letter-spacing: -0.02em;
      }
      p, li, td, th, label, span {
        color: inherit;
      }
      a { color: var(--cp-primary); }
      .card, .box, .panel, .container, article, section {
        background-color: var(--cp-surface);
        border-color: var(--cp-border);
        color: var(--cp-text);
      }
      pre, code {
        font-family: "JetBrains Mono", monospace !important;
        background: var(--cp-surface-low) !important;
        color: var(--cp-text) !important;
        border-radius: 10px;
      }
      pre { padding: 12px 14px; overflow-x: auto; }
      table {
        width: 100%;
        border-collapse: collapse;
        display: block;
        overflow-x: auto;
        border-radius: 12px;
      }
      th, td {
        border: 1px solid var(--cp-border);
        padding: 8px 12px;
        text-align: left;
      }
      th { background: var(--cp-surface-low); font-weight: 600; }
      img, svg, canvas, video { max-width: 100%; height: auto; }
      button, input, select, textarea {
        font-family: "DM Sans", system-ui, sans-serif;
      }
      button {
        border-radius: 10px;
        transition: opacity 150ms ease, background-color 150ms ease;
      }
      ${
        darkMode
          ? `
      button:not(.correct):not(.wrong) {
        background-color: var(--cp-surface-low);
        color: var(--cp-text);
        border-color: var(--cp-border);
      }
      input, select, textarea {
        background-color: var(--cp-surface-low);
        color: var(--cp-text);
        border-color: var(--cp-border);
      }
      `
          : ''
      }
    </style>`
    : `
    <style data-cp-portal-reset="true">
      *, *::before, *::after { box-sizing: border-box; }
      html, body { max-width: 100%; overflow-x: hidden; }
      img, svg, canvas, video { max-width: 100%; }
    </style>`;

  const heightBridgeScript = `
    <script data-cp-height-bridge="true">
      (function () {
        var TOKEN = ${safeToken};
        var lastH = 0;
        function report() {
          try {
            var body = document.body;
            var html = document.documentElement;
            if (!body || !html) return;
            var h = Math.max(
              body.scrollHeight,
              body.offsetHeight,
              html.scrollHeight
            );
            if (Math.abs(h - lastH) >= 4) {
              lastH = h;
              window.parent.postMessage({ type: 'cp-iframe-height', token: TOKEN, height: h }, '*');
            }
          } catch (e) {}
        }
        if (typeof ResizeObserver !== 'undefined') {
          var ro = new ResizeObserver(report);
          if (document.documentElement) ro.observe(document.documentElement);
          window.addEventListener('DOMContentLoaded', function () {
            if (document.body) ro.observe(document.body);
            report();
          });
        }
        window.addEventListener('load', function () {
          report();
          setTimeout(report, 180);
          setTimeout(report, 600);
        });
        document.addEventListener('click', function () {
          setTimeout(report, 60);
        });
        setTimeout(report, 80);
      })();
    </script>`;

  const trimmed = (rawHtml || '').trim();
  const hasHtmlWrapper = /<html[\s>]/i.test(trimmed) || /<body[\s>]/i.test(trimmed);

  if (!hasHtmlWrapper) {
    return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${portalThemeCss}
</head>
<body>
  ${trimmed || '<p>İçerik boş.</p>'}
  ${heightBridgeScript}
</body>
</html>`;
  }

  let docStr = trimmed;
  if (/<\/head>/i.test(docStr)) {
    docStr = docStr.replace(/<\/head>/i, `${portalThemeCss}\n</head>`);
  } else if (/<body[\s>]/i.test(docStr)) {
    docStr = docStr.replace(/<body/i, `<head>${portalThemeCss}</head><body`);
  } else {
    docStr = `${portalThemeCss}\n${docStr}`;
  }

  if (/<\/body>/i.test(docStr)) {
    docStr = docStr.replace(/<\/body>/i, `${heightBridgeScript}\n</body>`);
  } else {
    docStr = `${docStr}\n${heightBridgeScript}`;
  }

  return docStr;
}
