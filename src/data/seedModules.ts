import { PortalState, StudyModule, ModuleProgress } from '../types';

const SAMPLE_EXTERNAL_HTML = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      font-family: 'DM Sans', system-ui, -apple-system, sans-serif;
      background: #F7F9FB;
      color: #191C1E;
      line-height: 1.55;
    }
    .card {
      background: #FFFFFF;
      border: 1px solid #E0E3E5;
      border-radius: 16px;
      padding: 20px;
      max-width: 640px;
      margin: 0 auto;
    }
    h2 { margin: 0 0 8px; font-size: 18px; color: #0037B0; }
    p { margin: 0 0 16px; font-size: 14px; color: #434655; }
    .options { display: grid; gap: 8px; }
    button {
      text-align: left;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid #C4C5D7;
      background: #F2F4F6;
      color: #191C1E;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 120ms ease;
    }
    button:hover { background: #DBE4FF; border-color: #0037B0; }
    button.correct { background: #D1FAE5; border-color: #047857; color: #065F46; }
    button.wrong { background: #FFDAD6; border-color: #BA1A1A; color: #93000A; }
    #feedback {
      margin-top: 14px;
      padding: 12px;
      border-radius: 10px;
      font-size: 13px;
      display: none;
    }
  </style>
</head>
<body>
  <div class="card">
    <h2>Harici HTML Etkileşimli Alıştırma</h2>
    <p>Bu modül izole bir HTML paketi olarak çalışır. Sinaptik plastisite ile ilgili aşağıdaki ifadeyi değerlendirin:</p>
    <p><strong>Soru:</strong> Uzun süreli potansiasyon (LTP) sürecinde postsinaptik zarda hangi reseptör yoğunluğu artar?</p>
    <div class="options">
      <button onclick="check(this, false)">A) GABA-A reseptörleri</button>
      <button onclick="check(this, true)">B) AMPA glutamat reseptörleri</button>
      <button onclick="check(this, false)">C) Nikotinik ACh reseptörleri</button>
      <button onclick="check(this, false)">D) Glisin reseptörleri</button>
    </div>
    <div id="feedback"></div>
  </div>
  <script>
    function check(btn, ok) {
      document.querySelectorAll('.options button').forEach(b => b.classList.remove('correct', 'wrong'));
      const fb = document.getElementById('feedback');
      fb.style.display = 'block';
      if (ok) {
        btn.classList.add('correct');
        fb.style.background = '#D1FAE5';
        fb.style.color = '#065F46';
        fb.textContent = 'Doğru! LTP sırasında hücre içine Ca²⁺ girişi, postsinaptik zara yeni AMPA reseptörlerinin yerleşmesini tetikler.';
      } else {
        btn.classList.add('wrong');
        fb.style.background = '#FFDAD6';
        fb.style.color = '#93000A';
        fb.textContent = 'Yanlış. İpucu: Eksitatör sinaptik güçlenmede temel taşıyıcı AMPA reseptörleridir.';
      }
    }
  </script>
</body>
</html>`;

export const SEED_MODULES: StudyModule[] = [
  {
    id: 'ornek-quiz-temel-kavramlar',
    title: 'Fizyoloji & Öğrenme Bilimi',
    description: 'Hücresel uyarılabilirlik, iyon pompaları ve bilişsel pekiştirme temelleri.',
    category: 'quiz',
    primaryMode: 'quiz',
    quizQuestions: [
      {
        id: 'fiz-q1',
        question: 'Dinlenme membran potansiyelinin (yaklaşık -70 mV) korunmasında en belirleyici pasif sızıntı iyonu hangisidir?',
        options: [
          'Kalsiyum (Ca²⁺) girişi',
          'Potasyum (K⁺) sızıntı kanallarından dışarı çıkış',
          'Klorür (Cl⁻) aktif pompalanması',
          'Sodyum (Na⁺) hızlı dışa akışı',
        ],
        correctIndex: 1,
        explanation: 'Dinlenme halinde zar K⁺ iyonlarına Na⁺’dan çok daha geçirgendir; K⁺ dışarı çıktıkça hücre içi negatif kalır.',
      },
      {
        id: 'fiz-q2',
        question: 'Aksiyon potansiyelinin hızlı depolarizasyon fazını hangi kanal grubunun açılması başlatır?',
        options: [
          'Voltaj kapılı K⁺ kanalları',
          'Ligand kapılı Cl⁻ kanalları',
          'Voltaj kapılı Na⁺ kanalları',
          'Mekanik gerilim kanalları',
        ],
        correctIndex: 2,
        explanation: 'Eşik değere (-55 mV) ulaşıldığında voltaj kapılı Na⁺ kanalları hızla açılır ve hücre içine Na⁺ akışı gerçekleşir.',
      },
      {
        id: 'fiz-q3',
        question: 'Na⁺/K⁺-ATPaz pompası her 1 ATP molekülü harcadığında iyonları hangi yönde ve oranda taşır?',
        options: [
          '2 Na⁺ dışarı, 3 K⁺ içeri',
          '3 Na⁺ dışarı, 2 K⁺ içeri',
          '3 Na⁺ içeri, 2 K⁺ dışarı',
          '1 Na⁺ dışarı, 1 K⁺ içeri',
        ],
        correctIndex: 1,
        explanation: 'Doğru! 3 Na⁺ dışarı, 2 K⁺ içeri pompalanır.',
      },
      {
        id: 'fiz-q4',
        question: 'Öğrenme biliminde aralıklı tekrar (spaced repetition) hangi bellek sürecini en doğrudan güçlendirir?',
        options: [
          'Duyusal kayıt süresi',
          'Hipokampal-kortikal konsolidasyon',
          'Refleks arkı iletim hızı',
          'Mutlak refrakter periyot',
        ],
        correctIndex: 1,
        explanation: 'Zaman aralıklı geri çağırma pratikleri, bilgilerin hipokampustan neokortekse kalıcı konsolidasyonunu hızlandırır.',
      },
    ],
    flashcards: [
      {
        id: 'fiz-fc1',
        front: 'Na⁺/K⁺-ATPaz pompasının stokiyometrisi nedir?',
        back: '1 ATP hidrolizi başına 3 Na⁺ hücre dışına, 2 K⁺ hücre içine pompalanır (elektrojenik pompa).',
        hint: '3 dışarı, 2 içeri kuralı',
      },
      {
        id: 'fiz-fc2',
        front: 'Miyelin kılıf aksonda ileti hızını nasıl artırır?',
        back: 'Ranvier boğumları arasında sıçrayıcı (saltatorik) iletim sağlayarak membran kapasitansını düşürür.',
      },
      {
        id: 'fiz-fc3',
        front: 'Mutlak refrakter periyot neden oluşur?',
        back: 'Voltaj kapılı Na⁺ kanallarının inaktivasyon kapısının kapalı kalması nedeniyle yeni aksiyon potansiyeli tetiklenemez.',
      },
    ],
    noteSections: [
      {
        id: 'fiz-n1',
        title: '1. İyon Gradyanları ve Pompa Mekaniği',
        content: 'Hücre içi potasyum derişimi yüksek, sodyum derişimi düşüktür. Na⁺/K⁺-ATPaz pompası bu elektrokimyasal gradyanı ATP tüketerek sürdürür ve her döngüde net +1 yükü dışarı taşır.',
        keyTakeaway: '3 Na⁺ dışarı / 2 K⁺ içeri oranı dinlenme potansiyeline doğrudan katkı sağlar.',
      },
      {
        id: 'fiz-n2',
        title: '2. Aksiyon Potansiyeli Evreleri',
        content: 'Eşik uyaranı sonrası Na⁺ kanalları açılır (depolarizasyon), +30 mV civarında Na⁺ kanalları inaktive olurken K⁺ kanalları açılır (repolarizasyon) ve kısa süreli hiperpolarizasyon gözlenir.',
        keyTakeaway: 'Hep ya da hiç yasası gereği eşik üstü tüm uyaranlar aynı genlikte aksiyon potansiyeli üretir.',
      },
    ],
  },
  {
    id: 'ornek-not-hucre-membrani',
    title: 'Hücre Zarı ve Madde Taşınımı',
    description: 'Aktif/pasif taşınım mekanizmaları, ozmoz ve iyon kanalları.',
    category: 'notes',
    primaryMode: 'notes',
    noteSections: [
      {
        id: 'huc-n1',
        title: '1. Fosfolipit Çift Tabaka ve Seçici Geçirgenlik',
        content: 'Amfipatik fosfolipit molekülleri hidrofilik başları dışa, hidrofobik yağ asidi kuyrukları içe bakacak şekilde çift tabaka oluşturur. Küçük apolar gazlar (O₂, CO₂) zardan doğrudan difüze olurken, yüklü iyonlar taşıyıcı proteinlere ihtiyaç duyar.',
        keyTakeaway: 'Zar akışkanlığı kolesterol oranı ve doymamış yağ asidi zincirleriyle düzenlenir.',
      },
      {
        id: 'huc-n2',
        title: '2. Pasif Taşınım: Basit, Kolaylaştırılmış Difüzyon ve Ozmoz',
        content: 'Pasif taşınım ATP harcamadan derişim gradyanı yönünde gerçekleşir. Aquaporinler suyun ozmotik geçişini hızlandırırken, taşıyıcı proteinler (GLUT gibi) glikozun kolaylaştırılmış difüzyonunu sağlar.',
        keyTakeaway: 'İzotonik ortamda hücre hacmi korunur; hipotonik ortamda su girişi hücreyi şişirir.',
      },
      {
        id: 'huc-n3',
        title: '3. Birincil ve İkincil Aktif Taşınım',
        content: 'Birincil aktif taşınımda ATP doğrudan hidrolize edilir. İkincil aktif taşınımda (ör. SGLT1 Na⁺/Glikoz kotransportu) bir iyonun elektrokimyasal gradyanı kullanılarak başka bir molekül gradyanına karşı taşınır.',
        keyTakeaway: 'Simport aynı yönde, antiport zıt yönde ikincil aktif taşınım gerçekleştirir.',
      },
    ],
    quizQuestions: [
      {
        id: 'huc-q1',
        question: 'SGLT1 taşıyıcısı ince bağırsak epitelinde glikozu hangi mekanizma ile hücre içine alır?',
        options: [
          'Basit difüzyon',
          'Na⁺ gradyanını kullanan ikincil aktif taşınım',
          'Doğrudan ATP tüketen birincil aktif taşınım',
          'Pinositoz',
        ],
        correctIndex: 1,
        explanation: 'Na⁺/K⁺ pompası tarafından oluşturulan Na⁺ gradyanı, glikozun hücre içine simport ile taşınmasına güç verir.',
      },
      {
        id: 'huc-q2',
        question: 'Su moleküllerinin zardan hızlı geçişini sağlayan özel kanal proteinleri hangisidir?',
        options: ['İyonoforlar', 'Aquaporinler', 'Klatrinler', 'Konneksinler'],
        correctIndex: 1,
        explanation: 'Aquaporinler su moleküllerinin ozmotik basınç farkıyla zardan hızla geçmesini sağlayan seçici kanallardır.',
      },
    ],
    flashcards: [
      {
        id: 'huc-fc1',
        front: 'Kolaylaştırılmış difüzyon ile aktif taşınım arasındaki temel fark nedir?',
        back: 'Kolaylaştırılmış difüzyon ATP harcamaz ve yüksekten düşük derişime gider; aktif taşınım enerji kullanır ve gradyana karşı çalışabilir.',
      },
      {
        id: 'huc-fc2',
        front: 'Hipertonik çözeltiye konulan bir hayvansal hücrede ne gözlenir?',
        back: 'Hücre dışına su çıkışı olur ve hücre büzülür (krenasyon).',
      },
    ],
  },
  {
    id: 'ornek-flashcard-aktif-hatirlama',
    title: 'Aktif Hatırlama Kartları',
    description: 'Aralıklı tekrar, bellek izleri ve bilişsel geri çağırma pratikleri.',
    category: 'flashcard',
    primaryMode: 'flashcard',
    flashcards: [
      {
        id: 'akt-fc1',
        front: 'Aktif Hatırlama (Active Recall) nedir?',
        back: 'Bilgiyi pasifçe tekrar okumak yerine, zihinden ipucu olmadan geri çağırmaya zorlayarak sinaptik bağlantıları güçlendirme tekniğidir.',
        hint: 'Test etkisi olarak da bilinir.',
      },
      {
        id: 'akt-fc2',
        front: 'Ebbinghaus Unutma Eğrisi neyi gösterir?',
        back: 'Tekrar edilmeyen bilginin ilk 24 saat içinde hızla unutulduğunu, aralıklı tekrarlarla eğrinin yataylaştığını gösterir.',
      },
      {
        id: 'akt-fc3',
        front: 'Feynman Tekniğinin 4 adımı nedir?',
        back: '1) Kavramı seç, 2) Bir çocuğa anlatır gibi sadeleştir, 3) Boşlukları tespit edip kaynağa dön, 4) Analojilerle yeniden kurgula.',
      },
      {
        id: 'akt-fc4',
        front: 'Interleaving (Karışık Çalışma) neden etkilidir?',
        back: 'Farklı problem türlerini karıştırarak çalışmak, beynin doğru stratejiyi ayırt etme (diskriminasyon) becerisini artırır.',
      },
      {
        id: 'akt-fc5',
        front: 'Desirable Difficulty (İstenen Zorluk) kavramı kim tarafından popülerleştirilmiştir?',
        back: 'Robert ve Elizabeth Bjork; öğrenme sırasındaki kontrollü zorluğun uzun vadeli kalıcılığı artırdığını savunurlar.',
      },
    ],
    quizQuestions: [
      {
        id: 'akt-q1',
        question: 'Aşağıdakilerden hangisi uzun vadeli kalıcılıkta en düşük verime sahiptir?',
        options: [
          'Aralıklı geri çağırma testleri',
          'Altını çizerek pasif tekrar okuma',
          'Feynman tekniğiyle özet çıkarma',
          'Karışık (interleaved) soru çözümü',
        ],
        correctIndex: 1,
        explanation: 'Pasif tekrar okuma akıcılık yanılsaması yaratır ancak aktif geri çağırma gerektirmediği için kalıcılığı düşüktür.',
      },
    ],
    noteSections: [
      {
        id: 'akt-n1',
        title: '1. Geri Çağırma Pratiği İlkeleri',
        content: 'Kendi kendine test yapmak, öğrenilen bilginin geri çağırma yollarını güçlendirir. Zorlanılan kartları daha kısa aralıklarla, bilinen kartları ise katlanarak artan aralıklarla tekrar etmek en verimli yöntemdir.',
        keyTakeaway: 'Hatırlamak için harcanan zihinsel efor, kalıcılığın ana belirleyicisidir.',
      },
    ],
  },
  {
    id: 'ornek-sim-3d-kure',
    title: '3D Küre & Dalga Modeli',
    description: 'Çevrimdışı 3D tel kafes ve harmonik dalga simülatörü.',
    category: 'simulation',
    primaryMode: 'simulation',
    quizQuestions: [],
    flashcards: [],
    noteSections: [
      {
        id: 'sim-n1',
        title: 'Harmonik Dalga ve Küresel Projeksiyon',
        content: 'Küre koordinatlarının 2B düzleme perspektif projeksiyonu ve faz açısına bağlı sinüs dalgası frekans değişimi etkileşimli olarak gözlemlenir.',
        keyTakeaway: 'Frekans arttıkça birim genişlikteki dalga sayısı yükselir.',
      },
    ],
  },
  {
    id: 'ornek-harici-html-modul',
    title: 'Harici HTML Modülü Örneği',
    description: 'İzole sandbox içerisinde çalışan harici HTML eğitim paketi.',
    category: 'quiz',
    primaryMode: 'html',
    isExternalHtml: true,
    sourcePath: 'modules/',
    htmlCode: SAMPLE_EXTERNAL_HTML,
    quizQuestions: [],
    flashcards: [],
    noteSections: [],
  },
];

export const INITIAL_PROGRESS: Record<string, ModuleProgress> = {
  'ornek-quiz-temel-kavramlar': {
    quizAnswers: {
      'fiz-q1': 1,
      'fiz-q2': 2,
      'fiz-q3': 1,
    },
    currentQuestionIndex: 2, // Soru 3 / 4
    flashcardStatus: {},
    currentCardIndex: 0,
    readSectionIds: ['fiz-n1'],
    simulationCompleted: false,
    simSpeed: 1.0,
    simFreq: 2.0,
    externalProgress: 0,
    personalNote: '3 Na+ dışarı, 2 K+ içeri.',
    lastAccessedAt: 1764699000000,
  },
  'ornek-not-hucre-membrani': {
    quizAnswers: {},
    currentQuestionIndex: 0,
    flashcardStatus: {},
    currentCardIndex: 0,
    readSectionIds: ['huc-n1', 'huc-n2'], // 2 / 3 bölüm -> %67
    simulationCompleted: false,
    simSpeed: 1.0,
    simFreq: 2.0,
    externalProgress: 0,
    personalNote: 'Aquaporinler su taşınımında pasif kolaylaştırılmış geçiş sağlar.',
    lastAccessedAt: 1764698000000,
  },
  'ornek-flashcard-aktif-hatirlama': {
    quizAnswers: {},
    currentQuestionIndex: 0,
    flashcardStatus: {
      'akt-fc1': 'known',
      'akt-fc2': 'known',
      'akt-fc3': 'known',
      'akt-fc4': 'review', // 3D / 1Y -> 3 / 5 known = %60
    },
    currentCardIndex: 3,
    readSectionIds: [],
    simulationCompleted: false,
    simSpeed: 1.0,
    simFreq: 2.0,
    externalProgress: 0,
    personalNote: '',
    lastAccessedAt: 1764697000000,
  },
  'ornek-sim-3d-kure': {
    quizAnswers: {},
    currentQuestionIndex: 0,
    flashcardStatus: {},
    currentCardIndex: 0,
    readSectionIds: [],
    simulationCompleted: true, // %100
    simSpeed: 1.0,
    simFreq: 2.0,
    externalProgress: 0,
    personalNote: '',
    lastAccessedAt: 1764696000000,
  },
  'ornek-harici-html-modul': {
    quizAnswers: {},
    currentQuestionIndex: 0,
    flashcardStatus: {},
    currentCardIndex: 0,
    readSectionIds: [],
    simulationCompleted: false,
    simSpeed: 1.0,
    simFreq: 2.0,
    externalProgress: 40, // %40
    personalNote: '',
    lastAccessedAt: 1764695000000,
  },
};

export const INITIAL_PORTAL_STATE: PortalState = {
  modules: SEED_MODULES,
  progress: INITIAL_PROGRESS,
  lastActiveModuleId: 'ornek-quiz-temel-kavramlar',
  darkMode: false,
};
