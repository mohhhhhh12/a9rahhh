/* ============================================================
   مِداد (Midad) — Application Engine
   1AS Literature (جذع مشترك آداب) • Trimester 2 (الفصل الثاني)
   ============================================================ */

(function () {
  'use strict';

  const SUBJECTS = window.MIDAD_SUBJECTS || [];
  const LESSONS = window.MIDAD_LESSONS || [];
  const QUIZZES = window.MIDAD_QUIZZES || [];
  const FLASHCARDS = window.MIDAD_FLASHCARDS || [];

  const STORAGE_KEY = 'midad_1as_t2_state_v1';

  const DEFAULT_STATE = {
    theme: 'light',
    completed: [],
    bookmarks: [],
    masteredCards: [],
    bestQuizScore20: null,
    calcMode: 'direct', // 'direct' | 'detailed'
    infoCoeff: 1,
    includeAmazigh: false,
    calcScores: {},
    targetMoyenne: 14,
    // New features state
    xp: 0,
    streak: 0,
    lastStudyDate: null,
    pomodoroDone: 0,
    fontSize: 'md', // 'sm' | 'md' | 'lg'
    lessonNotes: {},
    examDate: '',
    plannerDone: [],
    customTasks: [],
    crDraft: {
      title: 'L\'importance de la lecture',
      author: 'Jean Dupont',
      source: 'un article de presse',
      date: '2025',
      theme: 'la lecture chez les jeunes',
      type: 'plaidoyer',
      thesis: 'la lecture est indispensable pour réussir ses études et développer sa culture.',
      arg1: 'elle enrichit le vocabulaire et améliore l\'expression écrite.',
      arg2: 'elle stimule l\'imagination et l\'esprit critique.',
      conclusion: 'il faut encourager les élèves à lire chaque jour.'
    },
    // AI Assistant state
    aiApiKey: '',
    aiModel: 'gemini-2.5-flash',
    aiHistory: []
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      return Object.assign(structuredClone(DEFAULT_STATE), JSON.parse(raw));
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }

  let state = loadState();

  // Active UI state (ephemeral)
  const ui = {
    view: 'home',
    subjectId: null,
    lessonId: null,
    subjectFilterTier: 'all',
    lessonCategoryFilter: 'all',
    quizFilterSubject: 'all',
    quizSession: null,
    flashSubject: 'all',
    flashIndex: 0,
    flashFlipped: false,
    flashDeck: [],
    focusMode: false,
    labTab: 'compte_rendu',
    activeTimelineIdx: 0,
    trigDeg: 60,
    aiSettingsOpen: false,
    aiPendingImage: null, // { dataUrl, base64, mimeType, name }
    aiLoading: false
  };

  // DOM shortcuts
  const $main = document.getElementById('app-main');
  const $progress = document.getElementById('reading-progress');
  const $toast = document.getElementById('toast');
  const $drawer = document.getElementById('mobile-drawer');
  const $searchModal = document.getElementById('search-modal');
  const $searchInput = document.getElementById('global-search-input');
  const $searchResults = document.getElementById('search-results');

  let toastTimer = null;
  function showToast(msg) {
    $toast.textContent = msg;
    $toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $toast.hidden = true; }, 2400);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function isMostlyLatin(str) {
    const s = String(str ?? '').replace(/<[^>]+>/g, '');
    const latin = (s.match(/[A-Za-zÀ-ÿ]/g) || []).length;
    const arabic = (s.match(/[\u0600-\u06FF]/g) || []).length;
    return latin > 0 && latin >= arabic;
  }

  function bidiClass(str) {
    return isMostlyLatin(str) ? 'bidi-ltr' : '';
  }

  function pluralQuestions(n) {
    if (n === 1) return 'سؤال واحد';
    if (n === 2) return 'سؤالان';
    if (n >= 3 && n <= 10) return `${n} أسئلة`;
    return `${n} سؤالاً`;
  }

  function pluralLessons(n) {
    if (n === 1) return 'درس واحد';
    if (n === 2) return 'درسان';
    if (n >= 3 && n <= 10) return `${n} دروس`;
    return `${n} درساً`;
  }

  function getSubject(id) {
    return SUBJECTS.find(s => s.id === id);
  }

  function getLessonsBySubject(id) {
    return LESSONS.filter(l => l.subjectId === id);
  }

  function getSubjectProgress(id) {
    const list = getLessonsBySubject(id);
    if (!list.length) return { done: 0, total: 0, pct: 0 };
    const done = list.filter(l => state.completed.includes(l.id)).length;
    return { done, total: list.length, pct: Math.round((done / list.length) * 100) };
  }

  function getGlobalProgress() {
    const total = LESSONS.length;
    const done = LESSONS.filter(l => state.completed.includes(l.id)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { done, total, pct };
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme === 'dark' ? 'dark' : 'light');
  }

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
    saveState();
  }

  // Gamification helpers (XP, Level, Streak, Badges)
  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addXP(points, reason) {
    state.xp = (state.xp || 0) + points;
    const today = todayIso();
    if (state.lastStudyDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
      state.streak = state.lastStudyDate === yIso ? (state.streak || 0) + 1 : 1;
      state.lastStudyDate = today;
    }
    saveState();
    if (reason) showToast(`${reason} (+${points} XP)`);
  }

  function getLevelInfo() {
    const xp = state.xp || 0;
    const level = Math.floor(xp / 100) + 1;
    const current = xp % 100;
    const titles = ['مبتدئ طموح', 'باحث نشيط', 'قارئ متميز', 'منافس قوي', 'نجم الآداب', 'أسطورة 1AS'];
    const title = titles[Math.min(titles.length - 1, level - 1)];
    return { xp, level, current, pct: current, title };
  }

  function getAchievements() {
    return [
      { id: 'first', icon: '🌱', title: 'البداية القوية', desc: 'أكمل أول درس لك في الفصل الثاني.', unlocked: state.completed.length >= 1 },
      { id: 'reader', icon: '📚', title: 'قارئ نهم', desc: 'أكمل 5 دروس أو أكثر.', unlocked: state.completed.length >= 5 },
      { id: 'quizstar', icon: '🏆', title: 'نجم الاختبارات', desc: 'احصل على 14/20 فأكثر في اختبار.', unlocked: state.bestQuizScore20 !== null && state.bestQuizScore20 >= 14 },
      { id: 'memory', icon: '🧠', title: 'حافظ القواعد', desc: 'احفظ 5 بطاقات أو أكثر.', unlocked: state.masteredCards.length >= 5 },
      { id: 'planner', icon: '🗓️', title: 'منظّم الوقت', desc: 'أنجز 3 مهام في خطة المراجعة.', unlocked: (state.plannerDone || []).length >= 3 },
      { id: 'notes', icon: '📝', title: 'صاحب الدفتر الذكي', desc: 'اكتب ملاحظتك الخاصة داخل درس.', unlocked: Object.values(state.lessonNotes || {}).some(v => String(v || '').trim().length > 0) }
    ];
  }

  function getDaysUntilExam() {
    if (!state.examDate) return null;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(state.examDate + 'T00:00:00');
    if (Number.isNaN(target.getTime())) return null;
    return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  }

  function toggleCompleted(lessonId) {
    const idx = state.completed.indexOf(lessonId);
    if (idx === -1) {
      state.completed.push(lessonId);
      addXP(25, 'أحسنت! تم تحديد الدرس كمكتمل ✓');
    } else {
      state.completed.splice(idx, 1);
      showToast('تمت إزالة علامة الإكمال');
      saveState();
    }
    render();
  }

  function toggleBookmark(lessonId) {
    const idx = state.bookmarks.indexOf(lessonId);
    if (idx === -1) {
      state.bookmarks.push(lessonId);
      showToast('تم حفظ الدرس في المفضلة ★');
    } else {
      state.bookmarks.splice(idx, 1);
      showToast('تمت إزالة الدرس من المفضلة');
    }
    saveState();
    render();
  }

  // Navigation
  function navigate(view, params = {}) {
    ui.view = view;
    if (params.subjectId !== undefined) {
      ui.subjectId = params.subjectId;
      ui.lessonCategoryFilter = 'all';
    }
    if (params.lessonId !== undefined) ui.lessonId = params.lessonId;
    if (params.quizSubject !== undefined) {
      ui.quizFilterSubject = params.quizSubject;
      ui.quizSession = null;
    }
    if (params.startQuiz) {
      startQuizSession(params.quizSubject || 'all');
    }
    if (params.flashSubject !== undefined) {
      ui.flashSubject = params.flashSubject;
      buildFlashDeck();
    }

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(btn => {
      const target = btn.dataset.view;
      const isActive =
        target === view ||
        (target === 'subjects' && (view === 'subject' || view === 'lesson'));
      btn.classList.toggle('active', isActive);
    });

    closeDrawer();
    window.scrollTo({ top: 0, behavior: 'instant' });
    $progress.style.width = '0%';
    render();
  }

  // ============================================================
  // VIEW: HOME DASHBOARD
  // ============================================================
  function renderHome() {
    const prog = getGlobalProgress();
    const radius = 30;
    const circ = 2 * Math.PI * radius;
    const offset = circ - (prog.pct / 100) * circ;
    const lv = getLevelInfo();
    const daysLeft = getDaysUntilExam();
    const unlockedCount = getAchievements().filter(a => a.unlocked).length;

    const filteredSubjects = ui.subjectFilterTier === 'all'
      ? SUBJECTS
      : SUBJECTS.filter(s => s.tier === ui.subjectFilterTier);

    return `
      <section class="hero">
        <div class="hero-pattern" aria-hidden="true"></div>
        <div class="container hero-grid">
          <div>
            <div class="hero-eyebrow">🇩🇿 الجزائر • السنة الأولى ثانوي • جذع مشترك آداب</div>
            <h1>كل دروس <span class="highlight">الفصل الثاني</span> لجميع المواد في مكان واحد</h1>
            <p class="hero-lead">
              ملخصات مركّزة ومبسّطة، قواعد وتمارين مع الحلول النموذجية، اختبارات تفاعلية بنظام /20، خطة مراجعة ذكية، مولّد Compte rendu، وحاسبة المعدل الرسمية.
            </p>
            <div class="hero-cta">
              <button class="btn btn-primary" data-go-view="subjects">📚 تصفّح جميع المواد</button>
              <button class="btn btn-secondary" data-go-view="lab">🧪 أدوات ذكية</button>
              <button class="btn btn-outline" data-go-view="planner">🗓️ خطة المراجعة</button>
            </div>
          </div>

          <div class="hero-panel">
            <div class="progress-ring-row">
              <div class="progress-ring">
                <svg width="72" height="72" viewBox="0 0 72 72">
                  <circle cx="36" cy="36" r="${radius}" fill="none" stroke="var(--border)" stroke-width="7" />
                  <circle cx="36" cy="36" r="${radius}" fill="none" stroke="var(--primary)" stroke-width="7"
                    stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${offset}" />
                </svg>
                <span class="progress-ring-value">${prog.pct}%</span>
              </div>
              <div class="progress-ring-info">
                <h3>تقدّمك في الفصل الثاني</h3>
                <p>أكملت ${prog.done} من أصل ${prog.total} درساً منظماً</p>
              </div>
            </div>
            <div class="hero-stats">
              <div class="stat-tile">
                <strong>${SUBJECTS.length}</strong>
                <span>مواد دراسية</span>
              </div>
              <div class="stat-tile">
                <strong>${LESSONS.length}</strong>
                <span>درس وملخص</span>
              </div>
              <div class="stat-tile">
                <strong>${QUIZZES.length}</strong>
                <span>سؤال تفاعلي</span>
              </div>
            </div>
            <div class="xp-strip">
              <span class="xp-pill level">⭐ المستوى ${lv.level} • ${lv.title}</span>
              <span class="xp-pill streak">🔥 ${state.streak || 0} يوم متتالي</span>
              <span class="xp-pill">🏅 ${unlockedCount}/6 شارات</span>
              <div class="xp-bar-wrap">
                <div class="xp-bar-meta">
                  <span>نقاط الخبرة: ${lv.xp} XP</span>
                  <span>${lv.current}/100 للمستوى التالي</span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${lv.pct}%;background:linear-gradient(90deg,var(--primary),var(--accent))"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="container">
        <div class="countdown-banner">
          <div class="countdown-banner-info">
            <div class="countdown-days">
              ${daysLeft !== null && daysLeft >= 0
                ? `<strong>${daysLeft}</strong><span>يوم</span>`
                : `<strong>🗓️</strong><span>ضبط</span>`}
            </div>
            <div>
              <strong style="font-family:var(--font-display);font-size:1.02rem">
                ${daysLeft !== null && daysLeft > 0
                  ? `متبقي ${daysLeft} يوماً على اختبارات الفصل الثاني!`
                  : daysLeft === 0
                    ? 'اليوم هو يوم بداية الاختبارات — بالتوفيق! 🤲'
                    : 'اضبط تاريخ اختبارات الفصل الثاني لتفعيل العدّاد التنازلي'}
              </strong>
              <div style="font-size:0.84rem;color:var(--text-muted)">
                ${daysLeft !== null && daysLeft >= 0
                  ? `تاريخ الاختبار المحدد: ${escapeHtml(state.examDate)} • افتح خطة المراجعة لتنظيم أسبوعك.`
                  : 'احصل على خطة مراجعة أسبوعية موزّعة حسب معاملات 1 ثانوي آداب.'}
              </div>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" data-go-view="planner">
            ${daysLeft !== null ? 'فتح خطة المراجعة ←' : 'ضبط التاريخ والخطة ←'}
          </button>
        </div>
      </section>

      <section class="container section">
        <div class="section-head">
          <div>
            <h2>📚 مواد الفصل الثاني (1AS آداب)</h2>
            <p>ركّز أولاً على مواد المعامل المرتفع (5 و 3) لأنها تحسم معدلك والتوجيه نحو 2 ثانوي.</p>
          </div>
        </div>

        <div class="filter-bar">
          <button class="chip ${ui.subjectFilterTier === 'all' ? 'active' : ''}" data-tier="all">جميع المواد (${SUBJECTS.length})</button>
          <button class="chip ${ui.subjectFilterTier === 'high' ? 'active' : ''}" data-tier="high">🔥 المعامل المرتفع (5 و 3)</button>
          <button class="chip ${ui.subjectFilterTier === 'mid' ? 'active' : ''}" data-tier="mid">⚖️ معامل 2</button>
          <button class="chip ${ui.subjectFilterTier === 'opt' ? 'active' : ''}" data-tier="opt">✨ إثرائية ومعامل 1</button>
        </div>

        <div class="subjects-grid">
          ${filteredSubjects.map(renderSubjectCard).join('')}
        </div>
      </section>

      <section class="container section">
        <div class="section-head">
          <div>
            <h2>🛠️ أدوات المراجعة الذكية</h2>
            <p>كل ما تحتاجه لتستعد لفروض واختبارات الفصل الثاني بثقة وهدوء.</p>
          </div>
        </div>
        <div class="tools-grid">
          <button class="tool-card" data-go-view="lab">
            <div class="tool-icon">🧪</div>
            <div>
              <h3>الأدوات الذكية الجديدة</h3>
              <p>مولّد Compte Rendu للفرنسية جاهز للنسخ، الخط الزمني التفاعلي للجزائر العثمانية، ومحوّل الزوايا.</p>
            </div>
          </button>
          <button class="tool-card" data-go-view="planner">
            <div class="tool-icon">🗓️</div>
            <div>
              <h3>خطة المراجعة الأسبوعية</h3>
              <p>جدول متوازن لـ 7 أيام حسب المعاملات مع عدّاد تنازلي للاختبارات ومهام مخصّصة.</p>
            </div>
          </button>
          <button class="tool-card" data-go-view="calculator">
            <div class="tool-icon">🧮</div>
            <div>
              <h3>حاسبة المعدل ومحاكي الهدف</h3>
              <p>مضبوطة على معاملات جذع مشترك آداب مع حساب النقاط اللازمة لبلوغ المعدل المستهدف.</p>
            </div>
          </button>
        </div>
      </section>
    `;
  }

  function renderSubjectCard(s) {
    const p = getSubjectProgress(s.id);
    const highClass = s.coeff >= 3 ? 'high' : '';
    return `
      <button class="subject-card" style="--subj-color:${s.color}" data-open-subject="${s.id}">
        <div class="subject-card-top">
          <div class="subject-icon">${s.icon}</div>
          <span class="coeff-pill ${highClass}">المعامل ${s.coeff}</span>
        </div>
        <h3>${escapeHtml(s.name)}</h3>
        <p class="${bidiClass(s.description)}">${escapeHtml(s.description)}</p>
        <div class="subject-progress">
          <div class="subject-progress-meta">
            <span>${p.done} / ${p.total} دروس</span>
            <span>${p.pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${p.pct}%"></div>
          </div>
        </div>
      </button>
    `;
  }

  // ============================================================
  // VIEW: ALL SUBJECTS
  // ============================================================
  function renderSubjectsPage() {
    const filteredSubjects = ui.subjectFilterTier === 'all'
      ? SUBJECTS
      : SUBJECTS.filter(s => s.tier === ui.subjectFilterTier);
    return `
      <div class="container section view-enter">
        <div class="section-head">
          <div>
            <h1>جميع مواد الأولى ثانوي آداب — الفصل الثاني</h1>
            <p>اختر مادة لعرض ملخصاتها ودروسها والتمارين المحلولة واختبارها التفاعلي.</p>
          </div>
        </div>
        <div class="filter-bar">
          <button class="chip ${ui.subjectFilterTier === 'all' ? 'active' : ''}" data-tier="all">الكل (${SUBJECTS.length})</button>
          <button class="chip ${ui.subjectFilterTier === 'high' ? 'active' : ''}" data-tier="high">🔥 أساسية (معامل 5 و 3)</button>
          <button class="chip ${ui.subjectFilterTier === 'mid' ? 'active' : ''}" data-tier="mid">⚖️ معامل 2</button>
          <button class="chip ${ui.subjectFilterTier === 'opt' ? 'active' : ''}" data-tier="opt">✨ أخرى (معامل 1)</button>
        </div>
        <div class="subjects-grid">
          ${filteredSubjects.map(renderSubjectCard).join('')}
        </div>
      </div>
    `;
  }

  // ============================================================
  // VIEW: SUBJECT DETAIL
  // ============================================================
  function renderSubjectDetail() {
    const subject = getSubject(ui.subjectId);
    if (!subject) return renderSubjectsPage();
    const allLessons = getLessonsBySubject(subject.id);
    const categories = ['all', ...new Set(allLessons.map(l => l.category))];
    const visibleLessons = ui.lessonCategoryFilter === 'all'
      ? allLessons
      : allLessons.filter(l => l.category === ui.lessonCategoryFilter);
    const p = getSubjectProgress(subject.id);
    const quizCount = QUIZZES.filter(q => q.subjectId === subject.id).length;
    const cardCount = FLASHCARDS.filter(c => c.subjectId === subject.id).length;

    return `
      <div class="container view-enter">
        <nav class="breadcrumbs" aria-label="مسار التنقل">
          <button data-go-view="home">الرئيسية</button>
          <span>/</span>
          <button data-go-view="subjects">المواد</button>
          <span>/</span>
          <span class="current">${escapeHtml(subject.name)}</span>
        </nav>

        <section class="subject-hero" style="--subj-color:${subject.color}">
          <div class="subject-hero-info">
            <div class="subject-hero-icon">${subject.icon}</div>
            <div>
              <h1>${escapeHtml(subject.name)}</h1>
              <p class="${bidiClass(subject.description)}">${escapeHtml(subject.description)}</p>
              <div class="subject-hero-meta">
                <span class="badge badge-accent">المعامل: ${subject.coeff}</span>
                <span class="badge badge-neutral">🕒 ${subject.hours}</span>
                <span class="badge badge-primary">الفصل الثاني</span>
                <span class="badge badge-success">الإنجاز: ${p.done}/${p.total} (${p.pct}%)</span>
              </div>
            </div>
          </div>
          <div class="subject-hero-actions">
            ${quizCount ? `<button class="btn btn-primary btn-sm" data-start-quiz="${subject.id}">✍️ اختبار المادة (${quizCount})</button>` : ''}
            ${cardCount ? `<button class="btn btn-outline btn-sm" data-open-flash="${subject.id}">🗂️ بطاقات الحفظ (${cardCount})</button>` : ''}
          </div>
        </section>

        ${subject.cheatsheet && subject.cheatsheet.length ? `
          <details class="cheatsheet" open>
            <summary>
              <span>⚡ الملخص السريع (ورقة المراجعة لليلة الاختبار)</span>
              <span class="badge badge-accent">${subject.cheatsheet.length} قواعد</span>
            </summary>
            <div class="cheatsheet-body">
              ${subject.cheatsheet.map(item => `
                <div class="cheat-item">
                  <strong class="${bidiClass(item.title)}">${escapeHtml(item.title)}</strong>
                  <span class="${bidiClass(item.desc)}">${escapeHtml(item.desc)}</span>
                </div>
              `).join('')}
            </div>
          </details>
        ` : ''}

        <div class="filter-bar">
          ${categories.map(cat => `
            <button class="chip ${ui.lessonCategoryFilter === cat ? 'active' : ''}" data-lesson-cat="${escapeHtml(cat)}">
              ${cat === 'all' ? `جميع الدروس (${allLessons.length})` : escapeHtml(cat)}
            </button>
          `).join('')}
        </div>

        <div class="lessons-list">
          ${visibleLessons.map(lesson => {
            const done = state.completed.includes(lesson.id);
            const saved = state.bookmarks.includes(lesson.id);
            const impClass = lesson.importance === 'أساسي للاختبار' ? 'badge-danger' : 'badge-info';
            return `
              <article class="lesson-row ${done ? 'completed' : ''}">
                <button class="check-btn ${done ? 'checked' : ''}" data-toggle-complete="${lesson.id}"
                  title="${done ? 'تم إكمال الدرس' : 'تحديد كمكتمل'}" aria-label="تحديد كمكتمل">✓</button>
                <div class="lesson-row-main" data-open-lesson="${lesson.id}">
                  <div class="lesson-row-badges">
                    <span class="badge badge-neutral">${escapeHtml(lesson.category)}</span>
                    <span class="badge ${impClass}">${escapeHtml(lesson.importance)}</span>
                    <span class="badge badge-primary">⏱ ${escapeHtml(lesson.duration)}</span>
                  </div>
                  <h3>${escapeHtml(lesson.title)}</h3>
                  <p>${escapeHtml(lesson.subtitle)}</p>
                </div>
                <div class="lesson-row-actions">
                  <button class="bookmark-btn ${saved ? 'saved' : ''}" data-toggle-bookmark="${lesson.id}"
                    title="${saved ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}" aria-label="حفظ في المفضلة">
                    ${saved ? '★' : '☆'}
                  </button>
                  <button class="btn btn-outline btn-sm" data-open-lesson="${lesson.id}">اقرأ الدرس ←</button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // ============================================================
  // VIEW: LESSON READER
  // ============================================================
  function renderLesson() {
    const lesson = LESSONS.find(l => l.id === ui.lessonId);
    if (!lesson) return renderSubjectsPage();
    const subject = getSubject(lesson.subjectId);
    const siblings = getLessonsBySubject(lesson.subjectId);
    const idx = siblings.findIndex(l => l.id === lesson.id);
    const prev = idx > 0 ? siblings[idx - 1] : null;
    const next = idx < siblings.length - 1 ? siblings[idx + 1] : null;
    const done = state.completed.includes(lesson.id);
    const saved = state.bookmarks.includes(lesson.id);

    return `
      <div class="container view-enter">
        <nav class="breadcrumbs" aria-label="مسار التنقل">
          <button data-go-view="home">الرئيسية</button>
          <span>/</span>
          <button data-open-subject="${subject.id}">${escapeHtml(subject.name)}</button>
          <span>/</span>
          <span class="current">${escapeHtml(lesson.title)}</span>
        </nav>

        <div class="lesson-layout ${ui.focusMode ? 'focus-mode' : ''}">
          <article class="lesson-article">
            <header class="lesson-header">
              <div class="lesson-row-badges">
                <span class="badge badge-primary">${subject.icon} ${escapeHtml(subject.shortName)}</span>
                <span class="badge badge-neutral">${escapeHtml(lesson.category)}</span>
                <span class="badge badge-accent">⏱ ${escapeHtml(lesson.duration)}</span>
                <span class="badge ${lesson.importance === 'أساسي للاختبار' ? 'badge-danger' : 'badge-info'}">${escapeHtml(lesson.importance)}</span>
              </div>
              <h1>${escapeHtml(lesson.title)}</h1>
              <p class="lesson-subtitle">${escapeHtml(lesson.subtitle)}</p>
              <div class="lesson-toolbar">
                <button class="btn ${done ? 'btn-secondary' : 'btn-primary'} btn-sm" data-toggle-complete="${lesson.id}">
                  ${done ? '✓ مكتمل (إلغاء)' : '✓ تحديد الدرس كمكتمل'}
                </button>
                <button class="btn btn-outline btn-sm" data-toggle-bookmark="${lesson.id}">
                  ${saved ? '★ محفوظ في المفضلة' : '☆ حفظ في المفضلة'}
                </button>
                <div class="font-ctrl" role="group" aria-label="حجم الخط">
                  <button data-font-size="sm" title="خط أصغر">A-</button>
                  <button data-font-size="md" title="خط عادي">A</button>
                  <button data-font-size="lg" title="خط أكبر">A+</button>
                </div>
                <button class="btn ${ui.focusMode ? 'btn-secondary' : 'btn-outline'} btn-sm" data-toggle-focus>
                  ${ui.focusMode ? '✕ إنهاء التركيز' : '📖 وضع التركيز'}
                </button>
                <button class="btn btn-outline btn-sm" data-print-lesson>🖨️ طباعة / PDF</button>
              </div>
            </header>

            ${lesson.objectives && lesson.objectives.length ? `
              <section class="objectives-box">
                <h4>🎯 أهداف الدرس</h4>
                <ul style="${lesson.objectives.every(isMostlyLatin) ? 'padding-right:0;padding-left:20px;direction:ltr;text-align:left;font-family:var(--font-ltr)' : ''}">
                  ${lesson.objectives.map(o => `<li class="${bidiClass(o)}">${escapeHtml(o)}</li>`).join('')}
                </ul>
              </section>
            ` : ''}

            <div class="lesson-content fs-${state.fontSize || 'md'}">
              ${lesson.html}
            </div>

            ${lesson.takeaways && lesson.takeaways.length ? `
              <section class="takeaways-box">
                <h3>📌 خلاصة للحفظ والمراجعة</h3>
                <ul>
                  ${lesson.takeaways.map(t => `<li>${escapeHtml(t)}</li>`).join('')}
                </ul>
              </section>
            ` : ''}

            ${lesson.exercise ? `
              <section class="exercise-card">
                <h3>✍️ تمرين تطبيقي مع الحل النموذجي</h3>
                <p class="${bidiClass(lesson.exercise.prompt)}" style="white-space:pre-line;margin:0">${escapeHtml(lesson.exercise.prompt)}</p>
                <details class="solution-details">
                  <summary>اضغط لإظهار الحل النموذجي</summary>
                  <div class="solution-body ${bidiClass(lesson.exercise.solution)}" style="white-space:pre-line">${escapeHtml(lesson.exercise.solution)}</div>
                </details>
              </section>
            ` : ''}

            <section class="notes-card">
              <div class="notes-card-head">
                <h3>📝 ملاحظاتي الخاصة بهذا الدرس</h3>
                <span class="badge badge-info">تُحفظ تلقائياً</span>
              </div>
              <textarea class="notes-textarea" data-note-lesson="${lesson.id}"
                placeholder="اكتب هنا ملاحظات أستاذك، رقم الصفحة من الكتاب المدرسي، أو أي مثال إضافي تحب تذكّره ليلة الاختبار...">${escapeHtml((state.lessonNotes && state.lessonNotes[lesson.id]) || '')}</textarea>
            </section>

            <footer class="lesson-nav-footer">
              ${prev ? `
                <button class="lesson-nav-btn prev" data-open-lesson="${prev.id}">
                  <small>→ الدرس السابق</small>
                  <strong>${escapeHtml(prev.title)}</strong>
                </button>
              ` : '<span></span>'}
              ${next ? `
                <button class="lesson-nav-btn next" data-open-lesson="${next.id}">
                  <small>الدرس التالي ←</small>
                  <strong>${escapeHtml(next.title)}</strong>
                </button>
              ` : `
                <button class="lesson-nav-btn next" data-start-quiz="${subject.id}">
                  <small>أنهيت دروس المادة! 🎉</small>
                  <strong>اختبر نفسك في ${escapeHtml(subject.shortName)} ←</strong>
                </button>
              `}
            </footer>
          </article>

          <aside class="lesson-sidebar">
            <div class="sidebar-card">
              <h4>${subject.icon} دروس ${escapeHtml(subject.shortName)}</h4>
              <div class="sidebar-lesson-list">
                ${siblings.map(item => `
                  <button class="sidebar-lesson-item ${item.id === lesson.id ? 'active' : ''}" data-open-lesson="${item.id}">
                    <span>${state.completed.includes(item.id) ? '✅' : '○'}</span>
                    <span>${escapeHtml(item.title)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
            <div class="sidebar-card">
              <h4>⚡ إجراءات سريعة</h4>
              <div style="display:grid;gap:8px">
                <button class="btn btn-primary btn-sm" data-start-quiz="${subject.id}">✍️ اختبار ${escapeHtml(subject.shortName)}</button>
                <button class="btn btn-outline btn-sm" data-open-flash="${subject.id}">🗂️ بطاقات حفظ المادة</button>
                <button class="btn btn-ghost btn-sm" data-open-subject="${subject.id}">العودة إلى صفحة المادة</button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    `;
  }

  // ============================================================
  // VIEW: INTERACTIVE QUIZZES
  // ============================================================
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startQuizSession(subjectId) {
    ui.quizFilterSubject = subjectId;
    const pool = subjectId === 'all'
      ? QUIZZES
      : QUIZZES.filter(q => q.subjectId === subjectId);
    const chosen = shuffle(pool).slice(0, subjectId === 'all' ? 12 : pool.length);
    ui.quizSession = {
      subjectId,
      questions: chosen,
      index: 0,
      score: 0,
      selected: null,
      finished: false
    };
    ui.view = 'quizzes';
    render();
  }

  function renderQuizzes() {
    if (!ui.quizSession) {
      const quizSubjects = SUBJECTS.filter(s => QUIZZES.some(q => q.subjectId === s.id));
      return `
        <div class="container section view-enter">
          <div class="section-head">
            <div>
              <h1>✍️ بنك الاختبارات التفاعلية (الفصل الثاني)</h1>
              <p>اختر مادة أو جرّب اختباراً شاملاً من جميع المواد مع تقييم فوري على 20/20.</p>
            </div>
            ${state.bestQuizScore20 !== null ? `<span class="badge badge-accent">🏆 أفضل نتيجة لك: ${state.bestQuizScore20}/20</span>` : ''}
          </div>

          <div class="subjects-grid">
            <button class="subject-card" style="--subj-color:var(--primary)" data-start-quiz="all">
              <div class="subject-card-top">
                <div class="subject-icon">🎯</div>
                <span class="coeff-pill high">شامل</span>
              </div>
              <h3>اختبار شامل للفصل الثاني</h3>
              <p>12 سؤالاً عشوائياً من جميع المواد لاختبار جاهزيتك الحقيقية للامتحانات.</p>
              <span class="badge badge-primary">ابدأ الآن ←</span>
            </button>

            ${quizSubjects.map(s => {
              const count = QUIZZES.filter(q => q.subjectId === s.id).length;
              return `
                <button class="subject-card" style="--subj-color:${s.color}" data-start-quiz="${s.id}">
                  <div class="subject-card-top">
                    <div class="subject-icon">${s.icon}</div>
                    <span class="coeff-pill">${pluralQuestions(count)}</span>
                  </div>
                  <h3>${escapeHtml(s.name)}</h3>
                  <p>اختبار سريع لتثبيت أهم مفاهيم وقواعد ${escapeHtml(s.shortName)} للفصل الثاني.</p>
                  <span class="badge badge-neutral">ابدأ الاختبار ←</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    const ses = ui.quizSession;
    const subjLabel = ses.subjectId === 'all' ? 'اختبار شامل' : (getSubject(ses.subjectId)?.name || '');

    if (ses.finished) {
      const score20 = Math.round((ses.score / ses.questions.length) * 20 * 10) / 10;
      if (state.bestQuizScore20 === null || score20 > state.bestQuizScore20) {
        state.bestQuizScore20 = score20;
        saveState();
      }
      const mention =
        score20 >= 16 ? 'ممتاز! أنت جاهز تماماً للامتحان 🏆' :
        score20 >= 14 ? 'جيد جداً! أداء رائع 🌟' :
        score20 >= 10 ? 'نتيجة مقبولة، واصل المراجعة 💪' :
        'تحتاج إلى مراجعة إضافية للدروس، لا تستسلم! 📖';

      return `
        <div class="container section quiz-shell view-enter">
          <div class="quiz-card quiz-result">
            <span class="badge badge-primary">${escapeHtml(subjLabel)}</span>
            <h1 style="margin:10px 0 18px;font-family:var(--font-display)">انتهى الاختبار!</h1>
            <div class="score-circle">
              <div>
                <strong>${score20}</strong>
                <span>من 20</span>
              </div>
            </div>
            <h2 style="font-family:var(--font-display);margin:0 0 8px">${mention}</h2>
            <p style="color:var(--text-muted);margin:0 0 22px">أجبت بشكل صحيح على ${ses.score} من أصل ${ses.questions.length} أسئلة.</p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap">
              <button class="btn btn-primary" data-start-quiz="${ses.subjectId}">🔄 إعادة الاختبار</button>
              <button class="btn btn-outline" data-quiz-back>اختيار مادة أخرى</button>
            </div>
          </div>
        </div>
      `;
    }

    const q = ses.questions[ses.index];
    const qSubj = getSubject(q.subjectId);
    const pct = Math.round(((ses.index) / ses.questions.length) * 100);
    const letters = ['أ', 'ب', 'ج', 'د'];
    const answered = ses.selected !== null;

    return `
      <div class="container section quiz-shell view-enter">
        <div class="quiz-top">
          <button class="btn btn-ghost btn-sm" data-quiz-back>→ جميع الاختبارات</button>
          <span class="badge badge-primary">${qSubj?.icon || ''} ${escapeHtml(qSubj?.shortName || subjLabel)}</span>
          <span class="badge badge-neutral">السؤال ${ses.index + 1} / ${ses.questions.length}</span>
        </div>
        <div class="progress-track" style="margin-bottom:16px">
          <div class="progress-fill" style="width:${pct}%;background:var(--primary)"></div>
        </div>
        <div class="quiz-card">
          <h2 class="quiz-question ${bidiClass(q.question)}">${escapeHtml(q.question)}</h2>
          <div class="quiz-options">
            ${q.options.map((opt, i) => {
              let cls = '';
              if (answered) {
                if (i === q.answer) cls = 'correct';
                else if (i === ses.selected) cls = 'wrong';
              }
              return `
                <button class="quiz-opt ${cls}" data-quiz-answer="${i}" ${answered ? 'disabled' : ''}>
                  <span class="quiz-opt-letter">${letters[i]}</span>
                  <span class="${bidiClass(opt)}">${escapeHtml(opt)}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${answered ? `
            <div class="quiz-explanation">
              <strong>${ses.selected === q.answer ? '✅ إجابة صحيحة!' : '❌ إجابة غير صحيحة.'}</strong>
              <span class="${bidiClass(q.explanation)}">${escapeHtml(q.explanation)}</span>
            </div>
            <div style="display:flex;justify-content:flex-end;margin-top:16px">
              <button class="btn btn-primary" data-quiz-next>
                ${ses.index + 1 < ses.questions.length ? 'السؤال التالي ←' : 'عرض النتيجة / 20 ←'}
              </button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // ============================================================
  // VIEW: FLASHCARDS
  // ============================================================
  function buildFlashDeck() {
    const pool = ui.flashSubject === 'all'
      ? FLASHCARDS
      : FLASHCARDS.filter(c => c.subjectId === ui.flashSubject);
    ui.flashDeck = pool.map(c => ({ ...c, key: `${c.subjectId}::${c.front}` }));
    ui.flashIndex = 0;
    ui.flashFlipped = false;
  }

  function renderFlashcards() {
    if (!ui.flashDeck.length) buildFlashDeck();
    const card = ui.flashDeck[ui.flashIndex];
    const subj = card ? getSubject(card.subjectId) : null;
    const isMastered = card && state.masteredCards.includes(card.key);
    const subjectsWithCards = SUBJECTS.filter(s => FLASHCARDS.some(c => c.subjectId === s.id));

    return `
      <div class="container section view-enter">
        <div class="section-head">
          <div>
            <h1>🗂️ بطاقات الحفظ والمراجعة السريعة</h1>
            <p>اضغط على البطاقة لقلبها واختبار حفظك لأهم المصطلحات والتواريخ والقوانين.</p>
          </div>
          <button class="btn btn-outline btn-sm" data-flash-shuffle>🔀 خلط البطاقات</button>
        </div>

        <div class="filter-bar">
          <button class="chip ${ui.flashSubject === 'all' ? 'active' : ''}" data-open-flash="all">الكل (${FLASHCARDS.length})</button>
          ${subjectsWithCards.map(s => {
            const cnt = FLASHCARDS.filter(c => c.subjectId === s.id).length;
            return `<button class="chip ${ui.flashSubject === s.id ? 'active' : ''}" data-open-flash="${s.id}">${s.icon} ${escapeHtml(s.shortName)} (${cnt})</button>`;
          }).join('')}
        </div>

        ${card ? `
          <div class="flashcard-stage">
            <div style="text-align:center;color:var(--text-muted);font-size:0.88rem;font-weight:700">
              البطاقة ${ui.flashIndex + 1} من ${ui.flashDeck.length}
              ${isMastered ? ' • <span style="color:var(--success)">✓ تم حفظها</span>' : ''}
            </div>

            <div class="flashcard-scene">
              <div class="flashcard-inner ${ui.flashFlipped ? 'flipped' : ''}" data-flash-flip role="button" tabindex="0" aria-label="اقلب البطاقة">
                <div class="flashcard-face">
                  <span class="flashcard-label">${subj?.icon || ''} ${escapeHtml(subj?.shortName || '')} • السؤال</span>
                  <h3 class="${bidiClass(card.front)}">${escapeHtml(card.front)}</h3>
                  <span class="flashcard-hint">اضغط لقلب البطاقة وإظهار الإجابة ↺</span>
                </div>
                <div class="flashcard-face flashcard-back">
                  <span class="flashcard-label">الإجابة</span>
                  <p class="${bidiClass(card.back)}">${escapeHtml(card.back)}</p>
                  <span class="flashcard-hint">اضغط للعودة للسؤال ↺</span>
                </div>
              </div>
            </div>

            <div class="flashcard-controls">
              <button class="btn btn-outline" data-flash-prev>→ السابقة</button>
              <button class="btn ${isMastered ? 'btn-secondary' : 'btn-primary'}" data-flash-master>
                ${isMastered ? '✓ محفوظة' : '✓ حفظت هذه البطاقة'}
              </button>
              <button class="btn btn-outline" data-flash-next>التالية ←</button>
            </div>
          </div>
        ` : `<div class="empty-state"><strong>لا توجد بطاقات لهذه المادة حالياً.</strong></div>`}
      </div>
    `;
  }

  // ============================================================
  // VIEW: MOYENNE CALCULATOR (1AS LITERATURE OFFICIAL)
  // ============================================================
  function getCalcSubjects() {
    const base = [
      { id: 'arabic', name: 'اللغة العربية وآدابها', coeff: 5 },
      { id: 'french', name: 'اللغة الفرنسية', coeff: 3 },
      { id: 'english', name: 'اللغة الإنجليزية', coeff: 3 },
      { id: 'histgeo', name: 'التاريخ والجغرافيا', coeff: 3 },
      { id: 'math', name: 'الرياضيات', coeff: 2 },
      { id: 'physics', name: 'العلوم الفيزيائية', coeff: 2 },
      { id: 'science', name: 'علوم الطبيعة والحياة', coeff: 2 },
      { id: 'islamic', name: 'العلوم الإسلامية', coeff: 2 },
      { id: 'info', name: 'الإعلام الآلي', coeff: state.infoCoeff },
      { id: 'pe', name: 'التربية البدنية والرياضية', coeff: 1 },
      { id: 'art', name: 'التربية الفنية / الموسيقية', coeff: 1 }
    ];
    return base;
  }

  function computeSubjectAvg(entry) {
    if (!entry) return null;
    if (state.calcMode === 'direct') {
      const v = parseFloat(entry.direct);
      return Number.isFinite(v) ? Math.min(20, Math.max(0, v)) : null;
    }
    const taq = parseFloat(entry.taq);
    const fard = parseFloat(entry.fard);
    const exam = parseFloat(entry.exam);
    if (!Number.isFinite(taq) && !Number.isFinite(fard) && !Number.isFinite(exam)) return null;
    const t = Number.isFinite(taq) ? Math.min(20, Math.max(0, taq)) : 0;
    const f = Number.isFinite(fard) ? Math.min(20, Math.max(0, fard)) : 0;
    const e = Number.isFinite(exam) ? Math.min(20, Math.max(0, exam)) : 0;
    return Math.round(((t + f + e * 2) / 4) * 100) / 100;
  }

  function computeOverallMoyenne() {
    const subs = getCalcSubjects();
    let totalPoints = 0;
    let totalCoeff = 0;
    let enteredCount = 0;

    subs.forEach(s => {
      const avg = computeSubjectAvg(state.calcScores[s.id]);
      if (avg !== null) {
        totalPoints += avg * s.coeff;
        totalCoeff += s.coeff;
        enteredCount++;
      }
    });

    let amazighBonus = 0;
    if (state.includeAmazigh) {
      const amAvg = computeSubjectAvg(state.calcScores['amazigh']);
      if (amAvg !== null && amAvg > 10) {
        amazighBonus = amAvg - 10;
        totalPoints += amazighBonus;
      }
    }

    const moyenne = totalCoeff > 0 ? Math.min(20, totalPoints / totalCoeff) : 0;
    return { totalPoints, totalCoeff, amazighBonus, moyenne, enteredCount };
  }

  function getMention(m, count) {
    if (!count) return { label: 'أدخل نقاطك لحساب المعدل', cls: 'badge-neutral' };
    if (m >= 16) return { label: 'امتياز / جيد جداً 🏆', cls: 'badge-success' };
    if (m >= 14) return { label: 'جيد جداً 🌟', cls: 'badge-primary' };
    if (m >= 12) return { label: 'جيد 👍', cls: 'badge-info' };
    if (m >= 10) return { label: 'مقبول (ناجح) ✓', cls: 'badge-accent' };
    return { label: 'دون المعدل — واصل الجهد 💪', cls: 'badge-danger' };
  }

  function getOrientationHint() {
    const ar = computeSubjectAvg(state.calcScores.arabic);
    const hg = computeSubjectAvg(state.calcScores.histgeo);
    const fr = computeSubjectAvg(state.calcScores.french);
    const en = computeSubjectAvg(state.calcScores.english);
    if (ar === null && fr === null && en === null) return 'أدخل نقاط العربية والتاريخ واللغات لإظهار توصية التوجيه نحو 2 ثانوي.';
    const litAvg = ((ar ?? 10) + (hg ?? 10)) / 2;
    const langAvg = ((fr ?? 10) + (en ?? 10)) / 2;
    if (langAvg >= 12 && langAvg > litAvg) return '✨ تميل نقاطك بقوة نحو شعبة: لغات أجنبية';
    if (litAvg >= 10) return '✨ تميل نقاطك نحو شعبة: آداب وفلسفة';
    return 'ركّز على رفع مواد المعامل المرتفع (العربية، الفرنسية، الإنجليزية، التاريخ والجغرافيا).';
  }

  function updateCalcSummaryDOM() {
    const res = computeOverallMoyenne();
    const mention = getMention(res.moyenne, res.enteredCount);
    const $score = document.getElementById('calc-final-score');
    const $mention = document.getElementById('calc-final-mention');
    const $pts = document.getElementById('calc-total-points');
    const $coef = document.getElementById('calc-total-coeff');
    const $bonus = document.getElementById('calc-amazigh-bonus');
    const $hint = document.getElementById('calc-orientation-hint');
    const $tmsg = document.getElementById('calc-target-msg');

    if ($score) $score.textContent = res.enteredCount ? res.moyenne.toFixed(2) : '0.00';
    if ($mention) { $mention.className = `badge calc-mention ${mention.cls}`; $mention.textContent = mention.label; }
    if ($pts) $pts.textContent = res.totalPoints.toFixed(2);
    if ($coef) $coef.textContent = res.totalCoeff;
    if ($bonus) $bonus.textContent = `+${res.amazighBonus.toFixed(2)}`;
    if ($hint) $hint.textContent = getOrientationHint();
    if ($tmsg) {
      const target = parseFloat(state.targetMoyenne) || 14;
      if (!res.enteredCount) $tmsg.textContent = 'أدخل نقاطك لإظهار كم نقطة إضافية تحتاج.';
      else {
        const diff = (target - res.moyenne) * res.totalCoeff;
        $tmsg.innerHTML = diff <= 0
          ? `🎉 ممتاز! أنت تتجاوز هدفك (${target}/20) بـ +${Math.abs(diff).toFixed(1)} نقطة موزونة.`
          : `تحتاج إلى <strong>+${diff.toFixed(1)}</strong> نقطة موزونة (أي تقريباً <strong>+${(diff / res.totalCoeff).toFixed(2)}</strong> في كل مادة).`;
      }
    }

    getCalcSubjects().concat(state.includeAmazigh ? [{ id: 'amazigh', coeff: 1 }] : []).forEach(s => {
      const avg = computeSubjectAvg(state.calcScores[s.id]);
      const $avgCell = document.getElementById(`avg-cell-${s.id}`);
      if ($avgCell) $avgCell.textContent = avg !== null ? avg.toFixed(2) : '—';
    });
  }

  function renderCalculator() {
    const subs = getCalcSubjects();
    const res = computeOverallMoyenne();
    const mention = getMention(res.moyenne, res.enteredCount);

    const rows = state.includeAmazigh
      ? [...subs, { id: 'amazigh', name: 'اللغة الأمازيغية (اختيارية: ما فوق 10)', coeff: '+' }]
      : subs;

    return `
      <div class="container section view-enter">
        <div class="section-head">
          <div>
            <h1>🧮 حاسبة المعدل الفصلي — 1 ثانوي جذع مشترك آداب</h1>
            <p>تحسب معدلك تلقائياً وفق المعاملات الرسمية الجزائرية وتحفظ نقاطك على جهازك.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="chip ${state.calcMode === 'direct' ? 'active' : ''}" data-calc-mode="direct">إدخال المعدل مباشرة</button>
            <button class="chip ${state.calcMode === 'detailed' ? 'active' : ''}" data-calc-mode="detailed">تقويم + فرض + اختبار×2</button>
          </div>
        </div>

        <div class="calc-layout">
          <div class="calc-card">
            <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;margin-bottom:14px;font-size:0.88rem">
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
                <span>معامل الإعلام الآلي:</span>
                <select id="info-coeff-select" class="calc-input" style="width:62px">
                  <option value="1" ${state.infoCoeff === 1 ? 'selected' : ''}>1</option>
                  <option value="2" ${state.infoCoeff === 2 ? 'selected' : ''}>2</option>
                </select>
              </label>
              <label style="display:flex;align-items:center;gap:6px;cursor:pointer">
                <input type="checkbox" id="toggle-amazigh" ${state.includeAmazigh ? 'checked' : ''} />
                <span>إضافة اللغة الأمازيغية (نقاط إضافية فوق 10)</span>
              </label>
              <button class="btn btn-ghost btn-sm" id="calc-reset-btn" style="margin-right:auto">🗑️ مسح النقاط</button>
            </div>

            <div style="overflow-x:auto">
              <table class="calc-table">
                <thead>
                  <tr>
                    <th>المادة</th>
                    <th>المعامل</th>
                    ${state.calcMode === 'direct'
                      ? '<th>معدل المادة /20</th>'
                      : '<th>التقويم</th><th>الفرض</th><th>الاختبار</th>'}
                    <th>المعدل</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map(s => {
                    const entry = state.calcScores[s.id] || {};
                    const avg = computeSubjectAvg(entry);
                    return `
                      <tr>
                        <td><strong>${escapeHtml(s.name)}</strong></td>
                        <td><span class="badge ${s.coeff >= 3 ? 'badge-accent' : 'badge-neutral'}">${s.coeff}</span></td>
                        ${state.calcMode === 'direct' ? `
                          <td><input class="calc-input" type="number" min="0" max="20" step="0.25" placeholder="—"
                            data-calc-id="${s.id}" data-calc-field="direct" value="${escapeHtml(entry.direct ?? '')}" /></td>
                        ` : `
                          <td><input class="calc-input" type="number" min="0" max="20" step="0.25" placeholder="—"
                            data-calc-id="${s.id}" data-calc-field="taq" value="${escapeHtml(entry.taq ?? '')}" /></td>
                          <td><input class="calc-input" type="number" min="0" max="20" step="0.25" placeholder="—"
                            data-calc-id="${s.id}" data-calc-field="fard" value="${escapeHtml(entry.fard ?? '')}" /></td>
                          <td><input class="calc-input" type="number" min="0" max="20" step="0.25" placeholder="—"
                            data-calc-id="${s.id}" data-calc-field="exam" value="${escapeHtml(entry.exam ?? '')}" /></td>
                        `}
                        <td><strong id="avg-cell-${s.id}" dir="ltr">${avg !== null ? avg.toFixed(2) : '—'}</strong></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <aside class="calc-summary">
            <span style="font-size:0.86rem;color:var(--text-muted);font-weight:700">معدّلك الفصلي المتوقع</span>
            <div class="calc-big-score" id="calc-final-score">${res.enteredCount ? res.moyenne.toFixed(2) : '0.00'}</div>
            <span class="badge calc-mention ${mention.cls}" id="calc-final-mention">${mention.label}</span>

            <div class="calc-breakdown">
              <div><span>مجموع النقاط:</span><strong id="calc-total-points" dir="ltr">${res.totalPoints.toFixed(2)}</strong></div>
              <div><span>مجموع المعاملات:</span><strong id="calc-total-coeff" dir="ltr">${res.totalCoeff}</strong></div>
              <div><span>بونص الأمازيغية:</span><strong id="calc-amazigh-bonus" dir="ltr">+${res.amazighBonus.toFixed(2)}</strong></div>
            </div>

            <div class="callout tip" style="text-align:right;margin-top:16px;font-size:0.86rem">
              <div class="callout-title">🧭 مؤشّر التوجيه نحو 2 ثانوي</div>
              <span id="calc-orientation-hint">${escapeHtml(getOrientationHint())}</span>
            </div>

            <div class="callout example" style="text-align:right;margin-top:12px;font-size:0.86rem">
              <div class="callout-title">🎯 محاكي المعدل المستهدف</div>
              <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">
                <span>هدفي للفصل الثاني:</span>
                <input id="target-moyenne-input" class="calc-input" type="number" min="10" max="20" step="0.5" value="${state.targetMoyenne || 14}" />
              </label>
              <div id="calc-target-msg">${(() => {
                const target = parseFloat(state.targetMoyenne) || 14;
                if (!res.enteredCount) return 'أدخل نقاطك لإظهار كم نقطة إضافية تحتاج.';
                const diff = (target - res.moyenne) * res.totalCoeff;
                if (diff <= 0) return `🎉 ممتاز! أنت تتجاوز هدفك (${target}/20) بـ +${Math.abs(diff).toFixed(1)} نقطة موزونة.`;
                return `تحتاج إلى <strong>+${diff.toFixed(1)}</strong> نقطة موزونة (أي تقريباً <strong>+${(diff / res.totalCoeff).toFixed(2)}</strong> في كل مادة).`;
              })()}</div>
            </div>

            <button class="btn btn-outline btn-sm" id="calc-sample-btn" style="width:100%;margin-top:10px">✨ تعبئة نموذج تجريبي</button>
          </aside>
        </div>
      </div>
    `;
  }

  // ============================================================
  // VIEW: SAVED, PROGRESS & ACHIEVEMENTS
  // ============================================================
  function renderSaved() {
    const savedLessons = LESSONS.filter(l => state.bookmarks.includes(l.id));
    const prog = getGlobalProgress();
    const lv = getLevelInfo();
    const badges = getAchievements();

    return `
      <div class="container section view-enter">
        <div class="section-head">
          <div>
            <h1>⭐ المفضلة والشارات وتقدّم المراجعة</h1>
            <p>المستوى ${lv.level} (${lv.title}) • ${lv.xp} XP • 🔥 ${state.streak || 0} يوم متتالي • أكملت ${prog.done}/${prog.total} درساً (${prog.pct}%).</p>
          </div>
          <button class="btn btn-outline btn-sm" id="reset-progress-btn">↺ إعادة ضبط التقدم</button>
        </div>

        <h2 style="font-family:var(--font-display);font-size:1.2rem;margin:10px 0 12px">🏅 شارات الإنجاز (${badges.filter(b => b.unlocked).length}/${badges.length})</h2>
        <div class="badges-grid">
          ${badges.map(b => `
            <div class="ach-badge ${b.unlocked ? 'unlocked' : 'locked'}">
              <div class="ach-icon">${b.icon}</div>
              <div>
                <h4>${escapeHtml(b.title)}</h4>
                <p>${escapeHtml(b.desc)}</p>
              </div>
            </div>
          `).join('')}
        </div>

        <h2 style="font-family:var(--font-display);font-size:1.2rem;margin:10px 0 12px">الدروس المحفوظة في المفضلة (${savedLessons.length})</h2>
        ${savedLessons.length ? `
          <div class="lessons-list">
            ${savedLessons.map(l => {
              const s = getSubject(l.subjectId);
              return `
                <article class="lesson-row">
                  <div class="lesson-row-main" data-open-lesson="${l.id}">
                    <div class="lesson-row-badges">
                      <span class="badge badge-primary">${s?.icon || ''} ${escapeHtml(s?.shortName || '')}</span>
                      <span class="badge badge-neutral">${escapeHtml(l.category)}</span>
                    </div>
                    <h3>${escapeHtml(l.title)}</h3>
                    <p>${escapeHtml(l.subtitle)}</p>
                  </div>
                  <div class="lesson-row-actions">
                    <button class="bookmark-btn saved" data-toggle-bookmark="${l.id}" title="إزالة">★</button>
                    <button class="btn btn-primary btn-sm" data-open-lesson="${l.id}">اقرأ</button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <strong>لا توجد دروس محفوظة بعد</strong>
            اضغط على أيقونة النجمة ☆ بجانب أي درس لحفظه هنا للرجوع إليه بسرعة ليلة الامتحان.
          </div>
        `}

        <h2 style="font-family:var(--font-display);font-size:1.2rem;margin:28px 0 12px">نسبة الإنجاز حسب المادة</h2>
        <div class="subjects-grid">
          ${SUBJECTS.map(renderSubjectCard).join('')}
        </div>
      </div>
    `;
  }

  // ============================================================
  // VIEW: STUDY PLANNER & EXAM COUNTDOWN
  // ============================================================
  const WEEKLY_PLAN = [
    { day: 'الأحد', tag: 'العربية (5)', tasks: [
      { id: 'sun-1', text: 'مراجعة درس الشعر العباسي ومظاهر التجديد + مثال تطبيقي.' },
      { id: 'sun-2', text: 'حل تمرينين في كان وإنّ وأخواتها.' }
    ]},
    { day: 'الإثنين', tag: 'الفرنسية (3)', tasks: [
      { id: 'mon-1', text: 'مراجعة الفرق بين Plaidoyer و Réquisitoire وحفظ الروابط.' },
      { id: 'mon-2', text: 'تجربة مولّد Compte rendu في الأدوات الذكية.' }
    ]},
    { day: 'الثلاثاء', tag: 'التاريخ والجغرافيا (3)', tasks: [
      { id: 'tue-1', text: 'حفظ المراحل الأربع للحكم العثماني والبايليكات الثلاثة.' },
      { id: 'tue-2', text: 'تصفح الخط الزمني التفاعلي للجزائر (1492–1830).' }
    ]},
    { day: 'الأربعاء', tag: 'الإنجليزية (3)', tasks: [
      { id: 'wed-1', text: 'مراجعة Reported Speech وتغييرات الأزمنة والضمائر.' },
      { id: 'wed-2', text: 'التدرب على Conditionals (0, 1, 2) وفقرة التلوث.' }
    ]},
    { day: 'الخميس', tag: 'الرياضيات + العلوم', tasks: [
      { id: 'thu-1', text: 'حل تمرين جملة معادلتين ومؤشرات الإحصاء.' },
      { id: 'thu-2', text: 'مراجعة المنعكس العضلي والتيار المتناوب.' }
    ]},
    { day: 'الجمعة', tag: 'الإسلامية + الإعلام الآلي', tasks: [
      { id: 'fri-1', text: 'مراجعة مصادر التشريع وأركان القياس ووسائل تثبيت العقيدة.' },
      { id: 'fri-2', text: 'مراجعة دوال Excel: SOMME, MOYENNE, SI.' }
    ]},
    { day: 'السبت', tag: 'يوم الاختبار الشامل', tasks: [
      { id: 'sat-1', text: 'إنجاز الاختبار الشامل للفصل الثاني ومحاولة تحقيق 15/20 فأكثر.' },
      { id: 'sat-2', text: 'مراجعة بطاقات الحفظ وتحديث الملاحظات الصعبة.' }
    ]}
  ];

  function renderPlanner() {
    const daysLeft = getDaysUntilExam();
    const totalTasks = WEEKLY_PLAN.reduce((s, d) => s + d.tasks.length, 0) + (state.customTasks || []).length;
    const doneTasks = (state.plannerDone || []).length;
    const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

    return `
      <div class="container section view-enter">
        <div class="section-head">
          <div>
            <h1>🗓️ خطة المراجعة الذكية والعدّاد التنازلي</h1>
            <p>خطة أسبوعية متوازنة موزّعة حسب معاملات 1 ثانوي جذع مشترك آداب للفصل الثاني.</p>
          </div>
          <span class="badge badge-primary">إنجاز الخطة: ${pct}% (${doneTasks}/${totalTasks})</span>
        </div>

        <div class="planner-grid">
          <div class="planner-days">
            ${WEEKLY_PLAN.map(d => `
              <div class="day-card">
                <h3><span>${d.day}</span><span class="badge badge-accent">${d.tag}</span></h3>
                ${d.tasks.map(t => {
                  const checked = (state.plannerDone || []).includes(t.id);
                  return `
                    <label class="task-item ${checked ? 'done' : ''}">
                      <input type="checkbox" data-plan-task="${t.id}" ${checked ? 'checked' : ''} />
                      <span>${escapeHtml(t.text)}</span>
                    </label>
                  `;
                }).join('')}
              </div>
            `).join('')}

            <div class="day-card">
              <h3><span>📌 مهامي المخصّصة</span><span class="badge badge-info">${(state.customTasks || []).length}</span></h3>
              ${(state.customTasks || []).length
                ? (state.customTasks || []).map(t => {
                    const checked = (state.plannerDone || []).includes(t.id);
                    return `
                      <div class="task-item ${checked ? 'done' : ''}">
                        <input type="checkbox" data-plan-task="${t.id}" ${checked ? 'checked' : ''} />
                        <span>${escapeHtml(t.text)}</span>
                        <button class="task-del-btn" data-del-task="${t.id}" title="حذف المهمة">✕</button>
                      </div>
                    `;
                  }).join('')
                : `<p style="font-size:0.84rem;color:var(--text-muted);margin:6px 0">أضف مهامك الخاصة (مثل حل فرض الأستاذ أو حفظ قصيدة).</p>`}
              <div class="custom-task-row">
                <input id="custom-task-input" class="text-input" type="text" placeholder="أضف مهمة جديدة..." />
                <button class="btn btn-primary btn-sm" id="add-custom-task-btn">إضافة</button>
              </div>
            </div>
          </div>

          <aside class="sidebar-card" style="position:sticky;top:calc(var(--header-h) + 18px)">
            <h4>⏳ العدّاد التنازلي للاختبارات</h4>
            <div style="text-align:center;margin:14px 0">
              <div class="calc-big-score" style="font-size:2.6rem">${daysLeft !== null && daysLeft >= 0 ? `${daysLeft} يوم` : '—'}</div>
              <p style="font-size:0.86rem;color:var(--text-muted);margin:0">
                ${daysLeft === null ? 'اختر تاريخ بداية اختبارات الفصل الثاني:' : daysLeft === 0 ? 'اليوم بداية الاختبارات — موفّق!' : daysLeft < 0 ? 'التاريخ المختار قد مضى.' : 'استغل كل يوم بهدوء وثقة!'}
              </p>
            </div>
            <label style="display:block;font-size:0.84rem;font-weight:700;margin-bottom:6px">تاريخ بداية الاختبارات:</label>
            <input id="exam-date-input" class="text-input" type="date" value="${escapeHtml(state.examDate || '')}" />
            <div class="callout tip" style="margin-top:14px;font-size:0.84rem">
              <div class="callout-title">💡 قاعدة 25 / 5 الذهبية</div>
              استخدم أيقونة المؤقت بالأعلى: ذاكر 25 دقيقة بدون هاتف ثم استرح 5 دقائق. تحصل على <strong>+30 XP</strong> بعد كل جلسة!
            </div>
          </aside>
        </div>
      </div>
    `;
  }

  // ============================================================
  // VIEW: SMART LAB (Compte Rendu Builder + Ottoman Timeline + Trig Converter)
  // ============================================================
  const OTTOMAN_TIMELINE = [
    { year: '1492', title: 'سقوط غرناطة والأندلس', desc: 'بداية التهديد الصليبي الإسباني والبرتغالي لسواحل بلاد المغرب الإسلامي الضعيفة والمتفككة.' },
    { year: '1505', title: 'احتلال المرسى الكبير', desc: 'استولى الإسبان على ميناء المرسى الكبير الاستراتيجي غرب الجزائر.' },
    { year: '1509', title: 'احتلال مدينة وهران', desc: 'توسّع الاحتلال الإسباني ليشمل وهران وميناءها الحيوي.' },
    { year: '1510', title: 'احتلال بجاية وبناء حصن البنيون', desc: 'سيطرت إسبانيا على بجاية وأنشأت حصن البنيون قبالة ميناء الجزائر لفرض الإتاوات والرقابة.' },
    { year: '1518', title: 'انضمام الجزائر رسمياً للدولة العثمانية', desc: 'استشهاد عروج وخلافة خير الدين بربروس، الذي بايع السلطان سليم الأول وتأسست إيالة الجزائر (بداية مرحلة البايلربايات 1518–1588).' },
    { year: '1541', title: 'فشل حملة شارلكان', desc: 'هزيمة كبرى للإمبراطور الإسباني شارلكان أمام دفاعات الجزائر والأسطول البحري.' },
    { year: '1588', title: 'بداية مرحلة الباشوات', desc: 'دامت حتى 1659م، كان الباشا يعيَّن لمدة 3 سنوات فقط وشهدت اضطرابات داخلية.' },
    { year: '1659', title: 'بداية مرحلة الأغوات', desc: 'مرحلة قصيرة ومتوترة (1659–1671م) تزعمها رياس البحر والإنكشارية.' },
    { year: '1671', title: 'بداية مرحلة الدايات', desc: 'أقوى مراحل السيادة: استقلال شبه تام عن الباب العالي وتنظيم الدواوين والبايليكات (1671–1830م).' },
    { year: '1792', title: 'تحرير وهران نهائياً', desc: 'تحرير وهران والمرسى الكبير من الاحتلال الإسباني واتخاذها عاصمة لبايليك الغرب.' },
    { year: '1795', title: 'معاهدة السلام مع الولايات المتحدة', desc: 'دليل قاطع على هيبة الأسطول الجزائري ومكانة الجزائر الدبلوماسية الدولية.' },
    { year: '1827', title: 'معركة نافارين البحرية', desc: 'تحطيم معظم الأسطول الجزائري أمام التحالف الأوروبي (20 أكتوبر 1827)، ما مهّد لاحتلال 1830م.' }
  ];

  function buildCompteRenduText(d) {
    const clean = (s, fallback) => String(s || fallback).trim().replace(/[.。]+$/, '');
    const verb = d.type === 'plaidoyer' ? 'défendre et plaider en faveur de' : 'dénoncer et critiquer';
    const label = d.type === 'plaidoyer' ? 'un plaidoyer' : 'un réquisitoire';
    return `Dans ce texte intitulé « ${clean(d.title, '[Titre]')} », extrait de ${clean(d.source, '[Source]')} (${clean(d.date, 'date')}), l'auteur ${clean(d.author, '[Auteur]')} aborde le thème de ${clean(d.theme, '[Thème]')}. Il s'agit d'un texte argumentatif (${label}) à travers lequel il cherche à ${verb} son point de vue.

Tout d'abord, l'auteur affirme que ${clean(d.thesis, '[Thèse]')}. Ensuite, il avance plusieurs arguments pour convaincre le lecteur : il explique que ${clean(d.arg1, '[Argument 1]')}. De plus, il souligne que ${clean(d.arg2, '[Argument 2]')}.

Enfin, il conclut en insistant sur le fait que ${clean(d.conclusion, '[Conclusion]')}.`;
  }

  function renderLab() {
    const d = state.crDraft || DEFAULT_STATE.crDraft;
    const deg = Number(ui.trigDeg ?? 60);
    const rad = deg * Math.PI / 180;
    const sinV = Math.sin(rad);
    const cosV = Math.cos(rad);
    const ev = OTTOMAN_TIMELINE[ui.activeTimelineIdx] || OTTOMAN_TIMELINE[0];

    return `
      <div class="container section view-enter">
        <div class="section-head">
          <div>
            <h1>🧪 الأدوات الذكية (مختبر 1 ثانوي آداب)</h1>
            <p>أدوات تفاعلية مبتكرة لتسهيل الحفظ، كتابة الوضعيات الإدماجية، وحساب الزوايا بسرعة.</p>
          </div>
        </div>

        <div class="filter-bar">
          <button class="chip ${ui.labTab === 'compte_rendu' ? 'active' : ''}" data-lab-tab="compte_rendu">🇫🇷 مولّد Compte Rendu</button>
          <button class="chip ${ui.labTab === 'timeline' ? 'active' : ''}" data-lab-tab="timeline">📜 الخط الزمني (1492–1830)</button>
          <button class="chip ${ui.labTab === 'trig' ? 'active' : ''}" data-lab-tab="trig">📐 محوّل الدرجات ↔ الراديان</button>
        </div>

        ${ui.labTab === 'compte_rendu' ? `
          <div class="lab-panel">
            <h2 style="margin:0 0 6px;font-family:var(--font-display)">مولّد التقرير الموضوعي الجاهز (Compte rendu objectif)</h2>
            <p style="margin:0 0 16px;color:var(--text-muted);font-size:0.9rem">املأ المعلومات التالية ليُولّد لك الموقع تقريراً فرنسياً منظماً بضمير الغائب جاهزاً للنسخ والمراجعة!</p>
            <div class="lab-form-grid">
              <div class="lab-field"><label>العنوان (Titre)</label><input class="text-input bidi-ltr" data-cr-field="title" value="${escapeHtml(d.title)}" /></div>
              <div class="lab-field"><label>الكاتب (Auteur)</label><input class="text-input bidi-ltr" data-cr-field="author" value="${escapeHtml(d.author)}" /></div>
              <div class="lab-field"><label>المصدر (Source)</label><input class="text-input bidi-ltr" data-cr-field="source" value="${escapeHtml(d.source)}" /></div>
              <div class="lab-field"><label>السنة / التاريخ (Date)</label><input class="text-input bidi-ltr" data-cr-field="date" value="${escapeHtml(d.date)}" /></div>
              <div class="lab-field"><label>الموضوع (Thème)</label><input class="text-input bidi-ltr" data-cr-field="theme" value="${escapeHtml(d.theme)}" /></div>
              <div class="lab-field">
                <label>نوع النص الحجاجي (Type)</label>
                <select class="text-input bidi-ltr" data-cr-field="type">
                  <option value="plaidoyer" ${d.type === 'plaidoyer' ? 'selected' : ''}>Plaidoyer (دفاع / مع)</option>
                  <option value="requisitoire" ${d.type === 'requisitoire' ? 'selected' : ''}>Réquisitoire (استنكار / ضد)</option>
                </select>
              </div>
              <div class="lab-field" style="grid-column:1/-1"><label>الأطروحة (La thèse)</label><input class="text-input bidi-ltr" data-cr-field="thesis" value="${escapeHtml(d.thesis)}" /></div>
              <div class="lab-field"><label>الحجة الأولى (Argument 1)</label><input class="text-input bidi-ltr" data-cr-field="arg1" value="${escapeHtml(d.arg1)}" /></div>
              <div class="lab-field"><label>الحجة الثانية (Argument 2)</label><input class="text-input bidi-ltr" data-cr-field="arg2" value="${escapeHtml(d.arg2)}" /></div>
              <div class="lab-field" style="grid-column:1/-1"><label>الخاتمة (Conclusion)</label><input class="text-input bidi-ltr" data-cr-field="conclusion" value="${escapeHtml(d.conclusion)}" /></div>
            </div>
            <div class="lab-output" id="cr-output">${escapeHtml(buildCompteRenduText(d))}</div>
            <div style="display:flex;justify-content:flex-end;margin-top:12px">
              <button class="btn btn-primary btn-sm" id="copy-cr-btn">📋 نسخ التقرير كاملاً</button>
            </div>
          </div>
        ` : ui.labTab === 'timeline' ? `
          <div class="lab-panel">
            <h2 style="margin:0 0 6px;font-family:var(--font-display)">📜 الخط الزمني التفاعلي للجزائر في العهد العثماني (1492–1830)</h2>
            <p style="margin:0 0 18px;color:var(--text-muted);font-size:0.9rem">اضغط على أي تاريخ لقراءة ملخصه السريع وتثبيته للامتحان.</p>
            <div class="callout rule" style="margin-bottom:18px">
              <div class="callout-title">📅 ${ev.year}م — ${escapeHtml(ev.title)}</div>
              ${escapeHtml(ev.desc)}
            </div>
            <div class="timeline">
              ${OTTOMAN_TIMELINE.map((item, i) => `
                <button class="timeline-item ${i === ui.activeTimelineIdx ? 'active' : ''}" data-timeline-idx="${i}" style="text-align:right;border:1px solid var(--border);width:100%">
                  <span class="timeline-year">${item.year}</span>
                  <h4>${escapeHtml(item.title)}</h4>
                  <p>${escapeHtml(item.desc)}</p>
                </button>
              `).join('')}
            </div>
          </div>
        ` : `
          <div class="lab-panel" style="max-width:680px;margin-inline:auto">
            <h2 style="margin:0 0 6px;font-family:var(--font-display)">📐 محوّل الدرجات ↔ الراديان ومؤشرات المثلثات</h2>
            <p style="margin:0 0 18px;color:var(--text-muted);font-size:0.9rem">حرّك المؤشر أو اختر زاوية شهيرة لرؤية قيمتها بالراديان و sin و cos فوراً.</p>
            <div class="filter-bar">
              ${[0, 30, 45, 60, 90, 120, 180].map(a => `<button class="chip ${deg === a ? 'active' : ''}" data-trig-preset="${a}">${a}°</button>`).join('')}
            </div>
            <div style="margin:14px 0">
              <input id="trig-slider" type="range" min="0" max="360" step="1" value="${deg}" style="width:100%;accent-color:var(--primary)" />
            </div>
            <div class="hero-stats" style="grid-template-columns:repeat(4,1fr)">
              <div class="stat-tile"><strong id="trig-deg-val" dir="ltr">${deg}°</strong><span>الدرجة</span></div>
              <div class="stat-tile"><strong id="trig-rad-val" dir="ltr">${rad.toFixed(3)}</strong><span>راديان</span></div>
              <div class="stat-tile"><strong id="trig-sin-val" dir="ltr">${sinV.toFixed(3)}</strong><span>sin(x)</span></div>
              <div class="stat-tile"><strong id="trig-cos-val" dir="ltr">${cosV.toFixed(3)}</strong><span>cos(x)</span></div>
            </div>
            <div class="math-formula" id="trig-check" style="margin-top:16px">
              cos²(${deg}°) + sin²(${deg}°) = ${(cosV * cosV + sinV * sinV).toFixed(4)} = 1 ✓
            </div>
          </div>
        `}
      </div>
    `;
  }

  // ============================================================
  // VIEW: AI STUDY ASSISTANT ("مِداد AI") — Chat + Vision (Images)
  // ============================================================
  const AI_SYSTEM_PROMPT = `أنت "مِداد AI"، أستاذ جزائري خبير ومساعد ذكي مخصص لتلاميذ السنة الأولى ثانوي جذع مشترك آداب (1AS Lettres) في الفصل الثاني.
- أجب بالعربية الفصحى الواضحة والمنظمة (أو بالفرنسية/الإنجليزية إذا طلب التلميذ ذلك أو كانت المادة لغة أجنبية).
- عند استلام صورة لتمرين أو نص أو صفحة كراس: اقرأ ما في الصورة بدقة، ثم اشرح الحل خطوة بخطوة بطريقة بيداغوجية سهلة مع القاعدة المستعملة.
- ساعد التلميذ في الإعراب، البلاغة، التقطيع العروضي، التواريخ العثمانية، العلوم الإسلامية، الفرنسية (Plaidoyer/Réquisitoire/Compte rendu)، الإنجليزية (Reported Speech/Conditionals)، الرياضيات، الفيزياء، العلوم الطبيعية، والإعلام الآلي.`;

  function formatAiText(raw) {
    let text = escapeHtml(raw || '');
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    text = text.replace(/_([^_\n]+)_/g, '<em>$1</em>');
    const lines = text.split('\n');
    let html = '';
    let inList = false;
    for (const line of lines) {
      const tr = line.trim();
      if (/^[-•*]\s+/.test(tr)) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += `<li>${tr.replace(/^[-•*]\s+/, '')}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        if (tr) html += `<p>${tr}</p>`;
      }
    }
    if (inList) html += '</ul>';
    return html || `<p>${text}</p>`;
  }

  function normalizeSearchText(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '') // remove Arabic diacritics
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\p{L}\p{N}\s+\-*/=().°]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function trySolveOfflineMath(raw) {
    const q = String(raw || '').trim();
    // 1) Degrees to radians: e.g. "60 درجة" / "120°" / "convert 45 deg"
    const degMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:°|درجه|درجة|deg)/i);
    if (degMatch && /راديان|rad|حول|convert|sin|cos/i.test(normalizeSearchText(q))) {
      const deg = parseFloat(degMatch[1]);
      const rad = (deg * Math.PI) / 180;
      return `📐 **حل التحويل وحساب المثلثات للزاوية ${deg}°:**\n- بالراديان: \`${deg} × (π / 180) = ${rad.toFixed(4)} rad\`\n- \`sin(${deg}°) = ${Math.sin(rad).toFixed(4)}\`\n- \`cos(${deg}°) = ${Math.cos(rad).toFixed(4)}\`\n- التحقق: \`cos² + sin² = 1 ✓\``;
    }

    // 2) Simple linear equation: ax + b = c  (e.g. 2x + 4 = 10 or -3x - 5 = 7 or x + 3 = 8)
    const eqMatch = q.replace(/\s+/g, '').match(/^([+-]?\d*(?:\.\d+)?)x([+-]\d+(?:\.\d+)?)?=([+-]?\d+(?:\.\d+)?)$/i);
    if (eqMatch) {
      const aRaw = eqMatch[1];
      const a = aRaw === '' || aRaw === '+' ? 1 : aRaw === '-' ? -1 : parseFloat(aRaw);
      const b = eqMatch[2] ? parseFloat(eqMatch[2]) : 0;
      const c = parseFloat(eqMatch[3]);
      if (a === 0) return 'لا يمكن الحل لأن معامل x يساوي 0.';
      const rhs = c - b;
      const x = rhs / a;
      return `🧮 **حل المعادلة خطوة بخطوة:**\n- المعادلة: \`${eqMatch[0]}\`\n- ننقل الثابت للطرف الثاني: \`${a}x = ${c} ${b >= 0 ? '-' : '+'} ${Math.abs(b)} = ${rhs}\`\n- نقسم الطرفين على \`${a}\`: **\`x = ${Number.isInteger(x) ? x : x.toFixed(3)}\`**\n- التحقق: \`${a}(${Number.isInteger(x) ? x : x.toFixed(3)}) + (${b}) = ${(a * x + b).toFixed(2)}\` ✓`;
    }

    // 3) Pure arithmetic expression: e.g. "25 * 4 + 10" or "(15+14+13)/3"
    const expr = q.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').trim();
    if (/^[0-9+\-*/().\s]+$/.test(expr) && /[+\-*/]/.test(expr) && /\d/.test(expr)) {
      try {
        const val = Function(`"use strict"; return (${expr});`)();
        if (typeof val === 'number' && Number.isFinite(val)) {
          return `🧮 **نتيجة الحساب:**\n\`${expr} = ${Number.isInteger(val) ? val : val.toFixed(4)}\``;
        }
      } catch { /* ignore invalid expressions */ }
    }
    return null;
  }

  const AI_KB = [
    {
      keys: ['استعاره', 'مكنيه', 'تصريحيه', 'صوره بيانيه', 'بيان'],
      answer: `**الفرق بين الاستعارة المكنية والتصريحية:**\n- **الاستعارة المكنية:** نذكر **المشبه** ونحذف **المشبه به** مع بقاء لازمة من لوازمه.\n  مثال: *«ابتسمَ الدهرُ»* ← شبّه الدهر بإنسان يبتسم، حذف الإنسان وترك (ابتسم).\n- **الاستعارة التصريحية:** نحذف **المشبه** ونصرّح بـ **المشبه به**.\n  مثال: *«أشرقتِ الشمسُ في الفصل»* (قاصداً العلم أو الأستاذ).\n- **سر البلاغة:** التشخيص (إذا كان المشبه به إنساناً)، التجسيم (معنوي ← مادي)، أو التوضيح.`
    },
    {
      keys: ['تشبيه', 'مرسل', 'بليغ', 'مجمل', 'موكد'],
      answer: `**أركان التشبيه:** المشبه، المشبه به، الأداة، وجه الشبه.\n- **المرسل المفصّل (التام):** الأركان الأربعة كاملة (*الجندي كالأسد في الشجاعة*).\n- **المؤكّد:** حُذفت الأداة (*الجندي أسد في الشجاعة*).\n- **المجمل:** حُذف وجه الشبه (*الجندي كالأسد*).\n- **البليغ:** المشبه + المشبه به فقط (*الجندي أسدٌ*).`
    },
    {
      keys: ['كان واخواتها', 'نواسخ', 'اصبح', 'اضحي', 'امسي', 'بات', 'ظل', 'صار', 'ليس'],
      answer: `**كان وأخواتها (أفعال ناقصة):**\nتدخل على الجملة الاسمية فتـ **ترفع المبتدأ (اسمها)** و **تنصب الخبر (خبرها)**.\nمثال: *كانَ العلمُ نوراً* (العلمُ: اسم كان مرفوع، نوراً: خبر كان منصوب).\nأما **إنّ وأخواتها (حروف مشبّهة بالفعل)** فعكسها: **تنصب الاسم وترفع الخبر** (*إنّ العلمَ نورٌ*).`
    },
    {
      keys: ['ان واخواتها', 'لعل', 'ليت', 'لكن', 'كان للتشبيه', 'انما'],
      answer: `**إنّ وأخواتها:** إنّ، أنّ، كأنّ، لكنّ، ليت، لعلّ.\n- عملها: **تنصب المبتدأ (اسمها)** و **ترفع الخبر (خبرها)**.\n- مثال: *لعلّ النصرَ قريبٌ*.\n- قاعدة **«ما» الكافّة:** إذا اتّصلت بها تكفّها عن العمل (*إنّما المؤمنونَ إخوةٌ*).`
    },
    {
      keys: ['عروض', 'تقطيع', 'كتابه عروضيه', 'بحر', 'رموز عروضيه'],
      answer: `**القاعدة الذهبية في العروض:** «كلّ ما يُنطق يُكتب، وكلّ ما لا يُنطق لا يُكتب».\n- فكّ الشدة (الأول ساكن والثاني متحرك): *مُحَمَّد ← مُحَمْمَد*.\n- التنوين يُكتب نوناً ساكنة: *شَمْسٌ ← شَمْسُنْ*.\n- تحذف اللام الشمسية وهمزة الوصل وسط الكلام: *وَالشَّمْسُ ← وَشْشَمْسُ*.\n- الرموز: المتحرك \`/\` والساكن \`0\`.`
    },
    {
      keys: ['عباسي', 'تجديد', 'زهد', 'ابو العتاهيه', 'ابو نواس', 'ابو تمام', 'المتنبي'],
      answer: `**الشعر في العصر العباسي (132هـ – 656هـ):**\n- **أسباب التجديد:** حركة الترجمة (بيت الحكمة)، الامتزاج الثقافي مع الفرس واليونان، الترف العمراني.\n- **مظاهر التجديد:** سهولة الألفاظ، رقة المعاني، ظهور أغراض جديدة (وصف القصور والطبيعة، الزهد، الحكمة الفلسفية، الشعر التعليمي)، التخلي عن المقدمة الطللية.\n- **أبرز الرواد:** أبو العتاهية (الزهد)، أبو نواس (الثورة على الأطلال)، أبو تمام (الصنعة البديعية)، المتنبي (الحكمة والفخر).`
    },
    {
      keys: ['مراحل', 'عثماني', 'دايات', 'باشوات', 'اغوات', 'بايلربايات', '1518', '1671', '1588'],
      answer: `**المراحل الأربع للحكم العثماني في الجزائر (1518–1830):**\n- **البايلربايات (1518–1588م):** قوة الأسطول وصد حملة شارلكان (1541م).\n- **الباشوات (1588–1659م):** يُعيَّن الباشا لـ 3 سنوات فقط؛ اضطرابات داخلية.\n- **الأغوات (1659–1671م):** مرحلة قصيرة ومتوترة بقيادة رياس البحر والانكشارية.\n- **الدايات (1671–1830م):** **استقلال شبه تام** عن الباب العالي وتحرير وهران نهائياً (1792م).`
    },
    {
      keys: ['بايليك', 'بايليكات', 'قسنطينه', 'المديه', 'وهران', 'دار السلطان', 'تنظيم اداري'],
      answer: `**التقسيم الإداري للجزائر في العهد العثماني:**\n- **دار السلطان:** الجزائر العاصمة وضواحيها (مقر الداي).\n- **بايليك الشرق:** عاصمته **قسنطينة** (أكبر وأغنى البايليكات).\n- **بايليك التيطري:** عاصمته **المدية**.\n- **بايليك الغرب:** مازونة ← معسكر ← **وهران** (بعد تحريرها سنة 1792م).`
    },
    {
      keys: ['بربروس', 'عروج', 'خير الدين', 'البنيون', 'انضمام الجزائر', 'سليم الاول'],
      answer: `**انضمام الجزائر للدولة العثمانية (1515–1518م):**\n- بعد احتلال إسبانيا للمرسى الكبير (1505)، وهران (1509)، وبجاية + بناء حصن البنيون (1510)، استنجد أهالي الجزائر بالإخوة بربروس.\n- حرّر عروج السواحل حتى استُشهد 1518م، فخلفه أخوه **خير الدين** وعرض الانضمام للخلافة العثمانية، فأقرّه السلطان **سليم الأول** بايلرباياً وتأسست **إيالة الجزائر (1518م)**.`
    },
    {
      keys: ['زياده طبيعيه', 'كثافه سكانيه', 'مواليد', 'وفيات', 'ديمغرافي', 'بيئات'],
      answer: `**قوانين الجغرافيا الأساسية (الفصل الثاني):**\n- **الزيادة الطبيعية (‰)** = \`معدل المواليد الخام − معدل الوفيات الخام\`.\n- **الكثافة السكانية** = \`عدد السكان ÷ المساحة (نسمة/كم²)\`.\n- **البيئة المعتدلة** هي الأعلى تركزاً سكانياً في العالم لمناخها المعتدل وسهولها الخصبة.`
    },
    {
      keys: ['مصادر التشريع', 'قياس', 'اجماع', 'سنه', 'تقريريه', 'اركان القياس'],
      answer: `**مصادر التشريع الإسلامي المتفق عليها:**\n1. القرآن الكريم ← 2. السنة النبوية (قولية، فعلية، تقريرية) ← 3. الإجماع ← 4. القياس.\n**أركان القياس الأربعة:** الأصل (المقيس عليه)، الفرع (المقيس)، الحكم الشرعي، **العلّة**.\n*مثال:* تحريم المخدرات قياساً على الخمر لعلة **الإسكار وإذهاب العقل**.`
    },
    {
      keys: ['plaidoyer', 'requisitoire', 'melioratif', 'pejoratif', 'argumentatif', 'فرنسيه'],
      answer: `**Plaidoyer vs Réquisitoire (Projet 2 — 1AS):**\n- **Plaidoyer :** L'auteur **défend** une cause (il est *pour*). Il utilise un **lexique mélioratif** (*bénéfique, indispensable, utile*).\n- **Réquisitoire :** L'auteur **dénonce / critique** un phénomène négatif (il est *contre*). Il utilise un **lexique péjoratif** (*dangereux, néfaste, fléau*).\n- **Plan :** Introduction (thème + thèse) → Développement (arguments + exemples + connecteurs) → Conclusion.`
    },
    {
      keys: ['compte rendu', 'تقرير موضوعي', 'accroche'],
      answer: `**Compte rendu objectif (قالب جاهز):**\n- **Accroche :** Dans ce texte intitulé « [Titre] », extrait de [Source] ([Date]), l'auteur [Nom] aborde le thème de [Thème]. C'est un texte argumentatif ([plaidoyer / réquisitoire]).\n- **Résumé (3e personne, au présent) :** Tout d'abord, l'auteur affirme que... Ensuite, il explique que... Enfin, il conclut que...\n- ⚠️ لا تستعمل أبداً الضمير \`je\` ولا تعطِ رأيك الشخصي! (جرّب **مولّد Compte rendu** في صفحة **أدوات ذكية**).`
    },
    {
      keys: ['reported speech', 'indirect speech', 'كلام منقول', 'direct'],
      answer: `**Reported Speech (Unit 3 — At the Crossroads):**\nعندما يكون فعل النقل في الماضي (\`said / asked / told\`):\n- Present Simple (\`play\`) → Past Simple (\`played\`)\n- Present Continuous (\`is doing\`) → Past Continuous (\`was doing\`)\n- Past Simple (\`did\`) → Past Perfect (\`had done\`)\n- \`will → would\` | \`can → could\` | \`today → that day\` | \`tomorrow → the next day\` | \`yesterday → the day before\`.\n- Yes/No question → \`if / whether\` | Order → \`to + stem\` (or \`not to\`).`
    },
    {
      keys: ['conditional', 'unless', 'شرطيه', 'if'],
      answer: `**Conditionals (Unit 4 — Back to Nature):**\n- **Type 0 (truth):** \`If + Present Simple, Present Simple\`.\n- **Type 1 (future possibility):** \`If + Present Simple, will + stem\`.\n- **Type 2 (imaginary / advice):** \`If + Past Simple, would + stem\` (*If I were you...*).\n- **Unless = If ... not** (*Unless we stop pollution = If we don't stop pollution*).`
    },
    {
      keys: ['احصاء', 'متوسط', 'وسيط', 'مدي', 'تباين', 'انحراف معياري', 'منوال'],
      answer: `**قوانين الإحصاء المهمة (الفصل الثاني):**\n- **المتوسط الحسابي:** \`x̄ = Σ(nᵢ · xᵢ) / N\`.\n- **المنوال:** القيمة ذات أكبر تكرار.\n- **الوسيط:** القيمة الوسطى بعد ترتيب القيم **تصاعدياً**.\n- **المدى:** \`أكبر قيمة − أصغر قيمة\`.\n- **التباين والانحراف المعياري:** \`V = Σnᵢ(xᵢ − x̄)² / N\` و \`σ = √V\`.`
    },
    {
      keys: ['شعاع', 'ارتباط خطي', 'معادله مستقيم', 'توازي'],
      answer: `**الحساب الشعاعي ومعادلة مستقيم:**\n- مركّبتا الشعاع: \`AB = (xB − xA ; yB − yA)\`.\n- شرط الارتباط الخطي: \`u(x;y) ∥ v(x';y') ⟺ x·y' − x'·y = 0\`.\n- معادلة المستقيم: \`y = ax + b\` حيث \`a = (yB − yA) / (xB − xA)\`.`
    },
    {
      keys: ['منعكس', 'قوس انعكاسي', 'رساله عصبيه', 'مشبك', 'مخدرات'],
      answer: `**المنعكس العضلي والرسالة العصبية:**\n- مسار القوس الانعكاسي: **مستقبل حسي ← عصبون حسي ← النخاع الشوكي ← عصبون حركي ← عضلة منفذة**.\n- طبيعة الرسالة: **كهربائية** على طول الليف العصبي، و**كيميائية** على مستوى المشبك.\n- المخدرات تعرقل النقل المشبكي وتسبّب الإدمان وفقدان التوازن.`
    },
    {
      keys: ['هرمون', 'دوره مبيضيه', 'fsh', 'lh', 'اباضه', 'استروجين', 'بروجستيرون'],
      answer: `**التحكم الهرموني في الدورة المبيضية:**\n- تحت السرير البصري يفرز \`GnRH\` ← يحفّز الغدة النخامية لإفراز \`FSH\` (نمو الجريبات وإفراز الإستروجين) و \`LH\` (ذروة **الإباضة** حوالي اليوم 14 وتشكيل الجسم الأصفر).\n- المبيض يفرز **الإستروجينات** (نمو بطانة الرحم) و**البروجستيرون** (زيادة سمكها للتعشيش).`
    },
    {
      keys: ['تيار متناوب', 'تواتر', 'دور', 'قاطع تفاضلي', 'منصهره', 'امن كهربائي'],
      answer: `**التيار المتناوب والأمن الكهربائي:**\n- القوانين: \`f = 1/T\` | \`U_max = U_eff · √2\` | \`E = P · t\` (في الجزائر: \`f = 50 Hz\` و \`U_eff = 220 V\`).\n- **المنصهرة:** تحمي الأجهزة من الاستقصار.\n- **القاطع التفاضلي:** يحمي **الأشخاص** من الصعق الكهربائي عند تسرب التيار.`
    },
    {
      keys: ['excel', 'somme', 'moyenne', 'دوال', 'جدول حسابي', 'si'],
      answer: `**أهم دوال Excel / Calc (كل صيغة تبدأ بـ \`=\`):**\n- \`=SOMME(A1:A5)\` / \`=SUM\` — المجموع.\n- \`=MOYENNE(A1:A5)\` / \`=AVERAGE\` — المتوسط.\n- \`=MAX(A1:A5)\` و \`=MIN(A1:A5)\` — أكبر وأصغر قيمة.\n- \`=SI(B2>=10;"ناجح";"راسب")\` — دالة شرطية.`
    }
  ];

  function buildOfflineAiReply(question, hasImage) {
    const raw = (question || '').trim();
    const norm = normalizeSearchText(raw);

    if (hasImage && !state.aiApiKey) {
      return `استلمت صورتك بنجاح! 📷\n\nلقراءة الصور وحل التمارين المصوّرة تلقائياً، يحتاج الموقع إلى مفتاح **Google Gemini API** المجاني (لأن المتصفح وحده لا يملك محرك رؤية ذكاء اصطناعي).\n- اضغط **«⚙️ إعداد المفتاح»** بالأعلى ثم الصق المفتاح المجاني من: \`aistudio.google.com/apikey\`\n- وبعد الحفظ أعد إرسال الصورة وسأحلّ التمرين خطوة بخطوة!`;
    }

    if (!norm) {
      return 'اكتب سؤالك (مثل: *ما الفرق بين الاستعارة المكنية والتصريحية؟* أو *2x + 4 = 10* أو *اشرح Reported Speech*) وسأجيبك مباشرة!';
    }

    // 1) Try live math / equation / degree-radian solver first!
    const mathAns = trySolveOfflineMath(raw);
    if (mathAns) return mathAns;

    // 2) Match against rich structured Q&A knowledge base (scoring by keyword hits)
    let bestKB = null;
    let bestKBScore = 0;
    for (const entry of AI_KB) {
      let score = 0;
      for (const k of entry.keys) {
        const nk = normalizeSearchText(k);
        if (norm.includes(nk)) score += nk.length >= 5 ? 3 : 2;
      }
      if (score > bestKBScore) {
        bestKBScore = score;
        bestKB = entry;
      }
    }
    if (bestKB && bestKBScore >= 2) {
      return bestKB.answer + `\n\n_ملاحظة: للإجابة الحرة على أي سؤال خارج المنهاج أو لحل الصور، أضف مفتاح Gemini من **⚙️ إعداد المفتاح**._`;
    }

    // 3) Smart normalized search across all 36 lessons (returns actual takeaways + worked exercise & solution!)
    const tokens = norm.split(/\s+/).filter(w => w.length >= 2 && !['ما','هو','هي','في','من','الي','على','عن','لي','هل','كيف','اعطني','اشرح','مع','او'].includes(w));
    const stem = w => w.replace(/^ال/, '');
    const scoredLessons = LESSONS.map(l => {
      const s = getSubject(l.subjectId);
      const hay = normalizeSearchText(`${l.title} ${l.subtitle} ${l.category} ${s?.name || ''} ${(l.takeaways || []).join(' ')} ${l.html.replace(/<[^>]+>/g, ' ')}`);
      let score = 0;
      for (const t of tokens) {
        const st = stem(t);
        if (hay.includes(t) || (st.length >= 3 && hay.includes(st))) score += st.length >= 5 ? 3 : 1;
      }
      return { lesson: l, subject: s, score };
    }).filter(x => x.score >= 2).sort((a, b) => b.score - a.score);

    if (scoredLessons.length) {
      const top = scoredLessons[0];
      let reply = `**إجابة من درس: ${top.lesson.title}** (${top.subject?.shortName || ''})\n\n`;
      if (top.lesson.takeaways && top.lesson.takeaways.length) {
        top.lesson.takeaways.forEach(t => { reply += `- ${t}\n`; });
      }
      if (top.lesson.exercise) {
        reply += `\n**مثال محلول:**\n- ${top.lesson.exercise.prompt}\n- **الحل:** ${top.lesson.exercise.solution.replace(/\n/g, ' ')}`;
      }
      return reply;
    }

    // 4) Also check flashcards & quizzes for a direct exact answer!
    const quizHit = QUIZZES.find(qz => {
      const qNorm = normalizeSearchText(qz.question);
      return tokens.some(t => stem(t).length >= 3 && qNorm.includes(stem(t)));
    });
    if (quizHit) {
      return `**الإجابة المباشرة:** ${quizHit.options[quizHit.answer]}\n- الشرح: ${quizHit.explanation}`;
    }

    return `لست متأكداً من إجابة **«${raw}»** في الوضع المحلي (بدون مفتاح API).\n- جرّب سؤالاً محدداً في أحد الدروس أو معادلة مثل: \`2x + 6 = 14\` أو \`60 درجة\`.\n- أو أضف **مفتاح Gemini API المجاني** من زر **«⚙️ إعداد المفتاح»** بالأعلى ليصبح لديك ذكاء اصطناعي حقيقي يجيب على كل شيء ويحلّ صور التمارين!`;
  }

  async function callGeminiVision(promptText, imageObj) {
    const apiKey = (state.aiApiKey || '').trim();
    const model = state.aiModel || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const recentTurns = (state.aiHistory || []).slice(-6).map(m => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.text || (m.hasImage ? '[صورة تمرين]' : '') }]
    }));

    const userParts = [];
    if (promptText && promptText.trim()) userParts.push({ text: promptText.trim() });
    if (imageObj && imageObj.base64) {
      userParts.push({
        inlineData: {
          mimeType: imageObj.mimeType || 'image/jpeg',
          data: imageObj.base64
        }
      });
      if (!promptText || !promptText.trim()) {
        userParts.unshift({ text: 'اقرأ هذه الصورة بدقة واشرح وحل ما فيها خطوة بخطوة لتلميذ 1 ثانوي جذع مشترك آداب في الجزائر.' });
      }
    }

    recentTurns.push({ role: 'user', parts: userParts });

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: AI_SYSTEM_PROMPT }] },
        contents: recentTurns,
        generationConfig: { temperature: 0.45, maxOutputTokens: 1400 }
      })
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const errMsg = errJson?.error?.message || `HTTP ${res.status}`;
      throw new Error(errMsg);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('\n').trim();
    if (!text) throw new Error('لم يُرجع النموذج نصاً. جرّب صياغة أوضح أو نموذجاً آخر.');
    return text;
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('يرجى اختيار ملف صورة صالح (JPG / PNG / WebP)');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      showToast('حجم الصورة كبير جداً (الحد الأقصى 6MB)');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.split(',')[1] || '';
      ui.aiPendingImage = { dataUrl, base64, mimeType: file.type, name: file.name || 'image.png' };
      showToast('📷 تم إرفاق الصورة — اكتب طلبك أو اضغط إرسال');
      if (ui.view === 'ai') render();
    };
    reader.readAsDataURL(file);
  }

  async function sendAiMessage(customText) {
    if (ui.aiLoading) return;
    const inp = document.getElementById('ai-prompt-input');
    const text = (customText !== undefined ? customText : (inp ? inp.value : '')).trim();
    const img = ui.aiPendingImage;
    if (!text && !img) {
      showToast('اكتب سؤالاً أو أرفق صورة تمرين أولاً');
      return;
    }

    if (!state.aiHistory) state.aiHistory = [];
    // Keep image preview in session DOM (don't blow localStorage quota with giant base64)
    state.aiHistory.push({
      role: 'user',
      text: text || 'حلّ التمرين الموجود في هذه الصورة خطوة بخطوة.',
      imageUrl: img ? img.dataUrl : null,
      hasImage: Boolean(img),
      time: new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })
    });
    // Cap stored history to last 20 messages & strip old base64 previews
    if (state.aiHistory.length > 20) state.aiHistory = state.aiHistory.slice(-20);

    ui.aiPendingImage = null;
    ui.aiLoading = true;
    render();
    scrollAiToBottom();

    let replyText = '';
    try {
      if (state.aiApiKey && state.aiApiKey.trim()) {
        replyText = await callGeminiVision(text, img);
      } else {
        await new Promise(r => setTimeout(r, 320));
        replyText = buildOfflineAiReply(text, Boolean(img));
      }
      addXP(10);
    } catch (err) {
      replyText = `⚠️ تعذّر الاتصال بـ **Gemini API**:\n\`${err.message}\`\n\nتحقّق من صحة المفتاح أو الاتصال بالإنترنت أو اختر نموذجاً آخر من **«⚙️ إعداد المفتاح»**.`;
    }

    state.aiHistory.push({
      role: 'assistant',
      text: replyText,
      time: new Date().toLocaleTimeString('ar-DZ', { hour: '2-digit', minute: '2-digit' })
    });
    // Strip heavy image dataUrls before persisting to localStorage
    const toPersist = state.aiHistory.map((m, idx) =>
      idx < state.aiHistory.length - 4 ? { ...m, imageUrl: null } : m
    );
    state.aiHistory = toPersist;
    saveState();
    ui.aiLoading = false;
    render();
    scrollAiToBottom();
  }

  function scrollAiToBottom() {
    requestAnimationFrame(() => {
      const box = document.getElementById('ai-messages-box');
      if (box) box.scrollTop = box.scrollHeight;
    });
  }

  function renderAI() {
    const hasKey = Boolean(state.aiApiKey && state.aiApiKey.trim());
    const history = state.aiHistory || [];
    const quickPrompts = [
      'اشرح لي الاستعارة المكنية والتصريحية مع مثال',
      'لخّص المراحل الأربع للحكم العثماني في الجزائر',
      'كيف أفرّق بين Plaidoyer و Réquisitoire؟',
      'اشرح لي Reported Speech بإيجاز',
      'أعطني قوانين الإحصاء المهمة للفصل الثاني'
    ];

    return `
      <div class="container section ai-shell view-enter">
        <div class="ai-card">
          <div class="ai-header">
            <div class="ai-header-title">
              <div class="ai-avatar">🤖</div>
              <div>
                <h1>مِداد AI — المساعد الذكي للصور والتمارين</h1>
                <p>أرسل صورة تمرينك أو اسأل في أي مادة من مواد 1 ثانوي آداب — الفصل الثاني</p>
              </div>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <span class="badge ${hasKey ? 'badge-success' : 'badge-accent'}">
                ${hasKey ? '● Gemini Vision مفعّل' : '● الوضع المحلي (بدون مفتاح)'}
              </span>
              <button class="btn btn-outline btn-sm" id="ai-settings-toggle">⚙️ إعداد المفتاح</button>
              ${history.length ? `<button class="btn btn-ghost btn-sm" id="ai-clear-btn">🗑️ مسح</button>` : ''}
            </div>
          </div>

          ${ui.aiSettingsOpen ? `
            <div class="ai-settings-panel">
              <div style="font-size:0.86rem;color:var(--text-muted)">
                أدخل مفتاح <strong>Google Gemini API</strong> المجاني لتفعيل <strong>تحليل الصور وحل التمارين بالذكاء الاصطناعي الحقيقي</strong>. يُحفظ المفتاح محلياً في متصفحك فقط ولا يُرسل لأي طرف آخر.
                <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" class="ltr-inline" style="margin-inline-start:6px">aistudio.google.com/apikey ↗</a>
              </div>
              <div class="ai-settings-row">
                <input id="ai-key-input" type="password" class="text-input bidi-ltr" placeholder="AIzaSy..." value="${escapeHtml(state.aiApiKey || '')}" />
                <select id="ai-model-select" class="text-input bidi-ltr" style="max-width:210px">
                  <option value="gemini-2.5-flash" ${state.aiModel === 'gemini-2.5-flash' ? 'selected' : ''}>gemini-2.5-flash (موصى به)</option>
                  <option value="gemini-2.0-flash" ${state.aiModel === 'gemini-2.0-flash' ? 'selected' : ''}>gemini-2.0-flash</option>
                  <option value="gemini-1.5-flash" ${state.aiModel === 'gemini-1.5-flash' ? 'selected' : ''}>gemini-1.5-flash</option>
                </select>
                <button class="btn btn-primary btn-sm" id="ai-save-key-btn">حفظ المفتاح</button>
                ${hasKey ? `<button class="btn btn-outline btn-sm" id="ai-remove-key-btn">إزالة</button>` : ''}
              </div>
            </div>
          ` : ''}

          <div class="ai-quick-prompts">
            ${quickPrompts.map(p => `<button class="chip" data-ai-quick="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('')}
          </div>

          <div id="ai-messages-box" class="ai-messages">
            ${history.length === 0 ? `
              <div class="ai-msg assistant">
                <div class="ai-msg-meta">🤖 مِداد AI</div>
                <p>مرحباً بك! أنا مساعدك الذكي لمنهاج <strong>السنة الأولى ثانوي جذع مشترك آداب — الفصل الثاني</strong>.</p>
                <ul>
                  <li>اسألني في أي درس: الإعراب، البلاغة، العروض، التاريخ والجغرافيا، الفرنسية، الإنجليزية، الرياضيات، العلوم أو الفيزياء.</li>
                  <li>اضغط على <strong>📎 إرفاق صورة</strong> (أو اسحب الصورة هنا / اضغط <code>Ctrl+V</code>) لإرسال صورة تمرينك وحلّه!</li>
                </ul>
              </div>
            ` : history.map(m => `
              <div class="ai-msg ${m.role}">
                <div class="ai-msg-meta">${m.role === 'user' ? 'أنت' : '🤖 مِداد AI'} • ${escapeHtml(m.time || '')}</div>
                ${m.imageUrl ? `<img class="ai-msg-img" src="${m.imageUrl}" alt="صورة التمرين المرفقة" />` : (m.hasImage ? `<div class="badge badge-neutral" style="margin-bottom:6px">📷 صورة مرفقة</div>` : '')}
                ${formatAiText(m.text)}
              </div>
            `).join('')}

            ${ui.aiLoading ? `
              <div class="ai-msg assistant">
                <div class="ai-msg-meta">🤖 مِداد AI يفكّر...</div>
                <div class="ai-typing"><span></span><span></span><span></span></div>
              </div>
            ` : ''}
          </div>

          <div class="ai-composer">
            ${ui.aiPendingImage ? `
              <div class="ai-preview-bar">
                <img src="${ui.aiPendingImage.dataUrl}" alt="معاينة الصورة" />
                <div style="flex:1;min-width:0">
                  <strong style="display:block;font-size:0.86rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(ui.aiPendingImage.name)}</strong>
                  <small style="color:var(--text-muted)">صورة جاهزة للإرسال مع سؤالك</small>
                </div>
                <button class="icon-btn small" id="ai-remove-img-btn" aria-label="إزالة الصورة">✕</button>
              </div>
            ` : ''}

            <div class="ai-composer-row">
              <label class="btn btn-outline btn-sm ai-attach-label" title="إرفاق صورة أو التقاط صورة بالكاميرا">
                📎 صورة
                <input id="ai-file-input" type="file" accept="image/*" capture="environment" hidden />
              </label>
              <textarea id="ai-prompt-input" class="ai-textarea" placeholder="اكتب سؤالك هنا أو الصق صورة بـ Ctrl+V..." rows="1"></textarea>
              <button class="btn btn-primary btn-sm" id="ai-send-btn" ${ui.aiLoading ? 'disabled' : ''}>إرسال ↵</button>
            </div>
            <div class="ai-drop-hint">
              <span>💡 يمكنك سحب صورة وإفلاتها داخل المحادثة أو لصقها بـ Ctrl+V</span>
              <span>${hasKey ? 'متصل بـ ' + escapeHtml(state.aiModel || 'gemini-2.5-flash') : 'يعمل الآن بالوضع المحلي الذكي'}</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================
  // GLOBAL RENDER
  // ============================================================
  function render() {
    let html = '';
    switch (ui.view) {
      case 'home': html = renderHome(); break;
      case 'subjects': html = renderSubjectsPage(); break;
      case 'subject': html = renderSubjectDetail(); break;
      case 'lesson': html = renderLesson(); break;
      case 'planner': html = renderPlanner(); break;
      case 'lab': html = renderLab(); break;
      case 'ai': html = renderAI(); break;
      case 'quizzes': html = renderQuizzes(); break;
      case 'flashcards': html = renderFlashcards(); break;
      case 'calculator': html = renderCalculator(); break;
      case 'saved': html = renderSaved(); break;
      default: html = renderHome();
    }
    $main.innerHTML = html;
  }

  // Render mobile drawer subjects list once
  function populateDrawerSubjects() {
    const $list = document.getElementById('drawer-subjects-list');
    $list.innerHTML = `<div style="font-size:0.78rem;color:var(--text-muted);padding:4px 12px;font-weight:700">المواد الدراسية</div>` +
      SUBJECTS.map(s => `
        <button class="drawer-link" data-open-subject="${s.id}" style="display:flex;justify-content:space-between;align-items:center">
          <span>${s.icon} ${escapeHtml(s.shortName)}</span>
          <span class="badge badge-neutral">${s.coeff}</span>
        </button>
      `).join('');
  }

  function openDrawer() { $drawer.hidden = false; }
  function closeDrawer() { $drawer.hidden = true; }

  // ============================================================
  // GLOBAL SEARCH
  // ============================================================
  function openSearch() {
    $searchModal.hidden = false;
    $searchInput.value = '';
    renderSearchResults('');
    setTimeout(() => $searchInput.focus(), 40);
  }

  function closeSearch() {
    $searchModal.hidden = true;
  }

  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      const quick = LESSONS.filter(l => l.importance === 'أساسي للاختبار').slice(0, 6);
      $searchResults.innerHTML = `
        <div style="font-size:0.78rem;color:var(--text-muted);padding:6px 12px;font-weight:700">دروس أساسية مقترحة للفصل الثاني</div>
        ${quick.map(l => {
          const s = getSubject(l.subjectId);
          return `
            <button class="search-hit" data-search-lesson="${l.id}">
              <span class="search-hit-icon">${s?.icon || '📄'}</span>
              <div>
                <strong>${escapeHtml(l.title)}</strong>
                <small>${escapeHtml(s?.name || '')} • ${escapeHtml(l.category)}</small>
              </div>
            </button>
          `;
        }).join('')}
      `;
      return;
    }

    const lessonHits = LESSONS.filter(l => {
      const s = getSubject(l.subjectId);
      const hay = `${l.title} ${l.subtitle} ${l.category} ${s?.name || ''} ${l.html.replace(/<[^>]+>/g, ' ')}`.toLowerCase();
      return hay.includes(q);
    }).slice(0, 10);

    const subjHits = SUBJECTS.filter(s => `${s.name} ${s.shortName} ${s.description}`.toLowerCase().includes(q));

    if (!lessonHits.length && !subjHits.length) {
      $searchResults.innerHTML = `<div class="empty-state" style="border:none;padding:24px">لا توجد نتائج مطابقة لـ «${escapeHtml(query)}».</div>`;
      return;
    }

    $searchResults.innerHTML =
      subjHits.map(s => `
        <button class="search-hit" data-search-subject="${s.id}">
          <span class="search-hit-icon">${s.icon}</span>
          <div>
            <strong>${escapeHtml(s.name)}</strong>
            <small>مادة دراسية • المعامل ${s.coeff}</small>
          </div>
        </button>
      `).join('') +
      lessonHits.map(l => {
        const s = getSubject(l.subjectId);
        return `
          <button class="search-hit" data-search-lesson="${l.id}">
            <span class="search-hit-icon">${s?.icon || '📄'}</span>
            <div>
              <strong>${escapeHtml(l.title)}</strong>
              <small>${escapeHtml(s?.shortName || '')} • ${escapeHtml(l.category)}</small>
            </div>
          </button>
        `;
      }).join('');
  }

  // ============================================================
  // POMODORO STUDY TIMER
  // ============================================================
  const $timerWidget = document.getElementById('timer-widget');
  const $timerDisplay = document.getElementById('timer-display');
  const $timerModeLabel = document.getElementById('timer-mode-label');
  const $timerStartBtn = document.getElementById('timer-start-btn');

  let timerMinutes = 25;
  let timerSecondsLeft = 25 * 60;
  let timerInterval = null;

  function renderTimerDisplay() {
    const m = String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0');
    const s = String(timerSecondsLeft % 60).padStart(2, '0');
    $timerDisplay.textContent = `${m}:${s}`;
  }

  function stopTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    $timerStartBtn.textContent = 'ابدأ';
  }

  document.getElementById('timer-toggle-btn').addEventListener('click', () => {
    $timerWidget.hidden = !$timerWidget.hidden;
  });
  document.getElementById('timer-close-btn').addEventListener('click', () => {
    $timerWidget.hidden = true;
  });
  $timerStartBtn.addEventListener('click', () => {
    if (timerInterval) {
      stopTimer();
    } else {
      $timerStartBtn.textContent = 'إيقاف مؤقت';
      timerInterval = setInterval(() => {
        timerSecondsLeft--;
        renderTimerDisplay();
        if (timerSecondsLeft <= 0) {
          stopTimer();
          state.pomodoroDone = (state.pomodoroDone || 0) + 1;
          addXP(30, '⏰ انتهت جلسة المذاكرة! خذ استراحة قصيرة.');
          timerSecondsLeft = timerMinutes * 60;
          renderTimerDisplay();
        }
      }, 1000);
    }
  });
  document.getElementById('timer-reset-btn').addEventListener('click', () => {
    stopTimer();
    timerSecondsLeft = timerMinutes * 60;
    renderTimerDisplay();
  });
  document.querySelectorAll('[data-timer-min]').forEach(btn => {
    btn.addEventListener('click', () => {
      stopTimer();
      document.querySelectorAll('[data-timer-min]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      timerMinutes = Number(btn.dataset.timerMin);
      $timerModeLabel.textContent = btn.dataset.timerLabel;
      timerSecondsLeft = timerMinutes * 60;
      renderTimerDisplay();
    });
  });

  // ============================================================
  // GLOBAL EVENT DELEGATION
  // ============================================================
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a, [data-flash-flip]');
    if (!t) return;

    if (t.matches('[data-close-drawer]')) return closeDrawer();
    if (t.matches('[data-close-search]')) return closeSearch();

    if (t.dataset.nav) {
      e.preventDefault();
      return navigate(t.dataset.nav);
    }
    if (t.dataset.view) return navigate(t.dataset.view);
    if (t.dataset.goView) return navigate(t.dataset.goView);
    if (t.dataset.openSubject) return navigate('subject', { subjectId: t.dataset.openSubject });
    if (t.dataset.openLesson) return navigate('lesson', { lessonId: t.dataset.openLesson });

    if (t.dataset.searchLesson) {
      closeSearch();
      return navigate('lesson', { lessonId: t.dataset.searchLesson });
    }
    if (t.dataset.searchSubject) {
      closeSearch();
      return navigate('subject', { subjectId: t.dataset.searchSubject });
    }

    if (t.dataset.tier) {
      ui.subjectFilterTier = t.dataset.tier;
      return render();
    }
    if (t.dataset.lessonCat) {
      ui.lessonCategoryFilter = t.dataset.lessonCat;
      return render();
    }

    if (t.dataset.toggleComplete) return toggleCompleted(t.dataset.toggleComplete);
    if (t.dataset.toggleBookmark) return toggleBookmark(t.dataset.toggleBookmark);
    if (t.matches('[data-print-lesson]')) return window.print();

    // AI Assistant actions
    if (t.id === 'ai-settings-toggle') {
      ui.aiSettingsOpen = !ui.aiSettingsOpen;
      return render();
    }
    if (t.id === 'ai-save-key-btn') {
      const inp = document.getElementById('ai-key-input');
      const sel = document.getElementById('ai-model-select');
      state.aiApiKey = inp ? inp.value.trim() : '';
      state.aiModel = sel ? sel.value : 'gemini-2.5-flash';
      ui.aiSettingsOpen = false;
      saveState();
      showToast(state.aiApiKey ? '✅ تم حفظ المفتاح وتفعيل Gemini Vision!' : 'تم التبديل للوضع المحلي');
      return render();
    }
    if (t.id === 'ai-remove-key-btn') {
      state.aiApiKey = '';
      saveState();
      showToast('تمت إزالة المفتاح والعودة للوضع المحلي');
      return render();
    }
    if (t.id === 'ai-clear-btn') {
      state.aiHistory = [];
      ui.aiPendingImage = null;
      saveState();
      showToast('تم مسح المحادثة');
      return render();
    }
    if (t.id === 'ai-remove-img-btn') {
      ui.aiPendingImage = null;
      return render();
    }
    if (t.id === 'ai-send-btn') {
      return sendAiMessage();
    }
    if (t.dataset.aiQuick) {
      return sendAiMessage(t.dataset.aiQuick);
    }

    // Reading font size & focus mode
    if (t.dataset.fontSize) {
      state.fontSize = t.dataset.fontSize;
      saveState();
      return render();
    }
    if (t.matches('[data-toggle-focus]')) {
      ui.focusMode = !ui.focusMode;
      return render();
    }

    // Smart Lab actions
    if (t.dataset.labTab) {
      ui.labTab = t.dataset.labTab;
      return render();
    }
    if (t.dataset.timelineIdx !== undefined) {
      ui.activeTimelineIdx = Number(t.dataset.timelineIdx);
      return render();
    }
    if (t.dataset.trigPreset !== undefined) {
      ui.trigDeg = Number(t.dataset.trigPreset);
      return render();
    }
    if (t.id === 'copy-cr-btn') {
      const out = document.getElementById('cr-output');
      if (out && navigator.clipboard) {
        navigator.clipboard.writeText(out.textContent).then(() => showToast('📋 تم نسخ التقرير إلى الحافظة!'));
      } else {
        showToast('حدّد النص واضغط Ctrl+C للنسخ');
      }
      return;
    }

    // Study planner custom tasks
    if (t.id === 'add-custom-task-btn') {
      const inp = document.getElementById('custom-task-input');
      const text = inp ? inp.value.trim() : '';
      if (!text) return showToast('اكتب عنوان المهمة أولاً');
      if (!state.customTasks) state.customTasks = [];
      state.customTasks.push({ id: `cust-${Date.now()}`, text });
      saveState();
      showToast('تمت إضافة المهمة ✓');
      return render();
    }
    if (t.dataset.delTask) {
      const id = t.dataset.delTask;
      state.customTasks = (state.customTasks || []).filter(x => x.id !== id);
      state.plannerDone = (state.plannerDone || []).filter(x => x !== id);
      saveState();
      return render();
    }

    // Calculator sample fill
    if (t.id === 'calc-sample-btn') {
      state.calcMode = 'direct';
      state.calcScores = {
        arabic: { direct: '15.5' },
        french: { direct: '14' },
        english: { direct: '15' },
        histgeo: { direct: '14.5' },
        math: { direct: '12' },
        physics: { direct: '11.5' },
        science: { direct: '13' },
        islamic: { direct: '16' },
        info: { direct: '16.5' },
        pe: { direct: '17' },
        art: { direct: '15' }
      };
      saveState();
      showToast('تمت تعبئة نموذج تجريبي — عدّل النقاط حسب نتائجك ✨');
      return render();
    }

    // Quiz actions
    if (t.dataset.startQuiz) return startQuizSession(t.dataset.startQuiz);
    if (t.matches('[data-quiz-back]')) {
      ui.quizSession = null;
      return render();
    }
    if (t.dataset.quizAnswer !== undefined && ui.quizSession && ui.quizSession.selected === null) {
      const choice = Number(t.dataset.quizAnswer);
      const q = ui.quizSession.questions[ui.quizSession.index];
      ui.quizSession.selected = choice;
      if (choice === q.answer) {
        ui.quizSession.score++;
        addXP(10);
      }
      return render();
    }
    if (t.matches('[data-quiz-next]') && ui.quizSession) {
      ui.quizSession.index++;
      ui.quizSession.selected = null;
      if (ui.quizSession.index >= ui.quizSession.questions.length) {
        ui.quizSession.finished = true;
      }
      return render();
    }

    // Flashcards actions
    if (t.dataset.openFlash !== undefined) {
      ui.flashSubject = t.dataset.openFlash;
      buildFlashDeck();
      return navigate('flashcards');
    }
    if (t.matches('[data-flash-flip]')) {
      ui.flashFlipped = !ui.flashFlipped;
      const inner = document.querySelector('.flashcard-inner');
      if (inner) inner.classList.toggle('flipped', ui.flashFlipped);
      return;
    }
    if (t.matches('[data-flash-next]') && ui.flashDeck.length) {
      ui.flashIndex = (ui.flashIndex + 1) % ui.flashDeck.length;
      ui.flashFlipped = false;
      return render();
    }
    if (t.matches('[data-flash-prev]') && ui.flashDeck.length) {
      ui.flashIndex = (ui.flashIndex - 1 + ui.flashDeck.length) % ui.flashDeck.length;
      ui.flashFlipped = false;
      return render();
    }
    if (t.matches('[data-flash-shuffle]') && ui.flashDeck.length) {
      ui.flashDeck = shuffle(ui.flashDeck);
      ui.flashIndex = 0;
      ui.flashFlipped = false;
      showToast('تم خلط البطاقات 🔀');
      return render();
    }
    if (t.matches('[data-flash-master]') && ui.flashDeck.length) {
      const key = ui.flashDeck[ui.flashIndex].key;
      const idx = state.masteredCards.indexOf(key);
      if (idx === -1) {
        state.masteredCards.push(key);
        addXP(10, '✓ بطاقة محفوظة!');
      } else {
        state.masteredCards.splice(idx, 1);
        saveState();
      }
      return render();
    }

    // Calculator actions
    if (t.dataset.calcMode) {
      state.calcMode = t.dataset.calcMode;
      saveState();
      return render();
    }
    if (t.id === 'calc-reset-btn') {
      state.calcScores = {};
      saveState();
      showToast('تم مسح جميع النقاط');
      return render();
    }
    if (t.id === 'reset-progress-btn') {
      state.completed = [];
      state.bookmarks = [];
      state.masteredCards = [];
      state.bestQuizScore20 = null;
      state.xp = 0;
      state.streak = 0;
      state.lastStudyDate = null;
      state.plannerDone = [];
      saveState();
      showToast('تمت إعادة ضبط التقدم');
      return render();
    }
  });

  // Live inputs (search, calculator, notes, compte rendu builder, trig slider, target moyenne)
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'global-search-input') {
      renderSearchResults(t.value);
      return;
    }
    if (t.dataset.noteLesson) {
      if (!state.lessonNotes) state.lessonNotes = {};
      state.lessonNotes[t.dataset.noteLesson] = t.value;
      saveState();
      return;
    }
    if (t.id === 'target-moyenne-input') {
      state.targetMoyenne = t.value;
      saveState();
      updateCalcSummaryDOM();
      return;
    }
    if (t.dataset.crField) {
      if (!state.crDraft) state.crDraft = { ...DEFAULT_STATE.crDraft };
      state.crDraft[t.dataset.crField] = t.value;
      saveState();
      const out = document.getElementById('cr-output');
      if (out) out.textContent = buildCompteRenduText(state.crDraft);
      return;
    }
    if (t.id === 'trig-slider') {
      const deg = Number(t.value);
      ui.trigDeg = deg;
      const rad = deg * Math.PI / 180;
      const s = Math.sin(rad);
      const c = Math.cos(rad);
      const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      set('trig-deg-val', `${deg}°`);
      set('trig-rad-val', rad.toFixed(3));
      set('trig-sin-val', s.toFixed(3));
      set('trig-cos-val', c.toFixed(3));
      set('trig-check', `cos²(${deg}°) + sin²(${deg}°) = ${(c * c + s * s).toFixed(4)} = 1 ✓`);
      return;
    }
    if (t.dataset.calcId && t.dataset.calcField) {
      const id = t.dataset.calcId;
      const field = t.dataset.calcField;
      if (!state.calcScores[id]) state.calcScores[id] = {};
      state.calcScores[id][field] = t.value;
      saveState();
      updateCalcSummaryDOM();
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.id === 'ai-file-input' && e.target.files && e.target.files[0]) {
      handleImageFile(e.target.files[0]);
      e.target.value = '';
    }
    if (e.target.id === 'info-coeff-select') {
      state.infoCoeff = Number(e.target.value) === 2 ? 2 : 1;
      saveState();
      render();
    }
    if (e.target.id === 'toggle-amazigh') {
      state.includeAmazigh = e.target.checked;
      saveState();
      render();
    }
    if (e.target.id === 'exam-date-input') {
      state.examDate = e.target.value;
      saveState();
      showToast('تم تحديث تاريخ الاختبارات ⏳');
      render();
    }
    if (e.target.dataset.planTask) {
      const id = e.target.dataset.planTask;
      if (!state.plannerDone) state.plannerDone = [];
      if (e.target.checked) {
        if (!state.plannerDone.includes(id)) {
          state.plannerDone.push(id);
          addXP(15, 'مهمة منجزة!');
        }
      } else {
        state.plannerDone = state.plannerDone.filter(x => x !== id);
        saveState();
      }
      render();
    }
    if (e.target.dataset.crField) {
      if (!state.crDraft) state.crDraft = { ...DEFAULT_STATE.crDraft };
      state.crDraft[e.target.dataset.crField] = e.target.value;
      saveState();
      const out = document.getElementById('cr-output');
      if (out) out.textContent = buildCompteRenduText(state.crDraft);
    }
  });

  // Topbar controls
  document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);
  document.getElementById('search-open-btn').addEventListener('click', openSearch);
  document.getElementById('menu-toggle').addEventListener('click', openDrawer);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      closeSearch();
      closeDrawer();
    } else if (e.key === 'Enter' && e.target.id === 'custom-task-input') {
      e.preventDefault();
      const btn = document.getElementById('add-custom-task-btn');
      if (btn) btn.click();
    } else if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'ai-prompt-input') {
      e.preventDefault();
      sendAiMessage();
    }
  });

  // Clipboard paste (Ctrl+V) image upload in AI view
  document.addEventListener('paste', (e) => {
    if (ui.view !== 'ai') return;
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          handleImageFile(file);
        }
        break;
      }
    }
  });

  // Drag & Drop image upload into AI chat box
  document.addEventListener('dragover', (e) => {
    if (ui.view !== 'ai') return;
    const box = e.target.closest('#ai-messages-box, .ai-card');
    if (box) {
      e.preventDefault();
      const msgBox = document.getElementById('ai-messages-box');
      if (msgBox) msgBox.classList.add('drag-over');
    }
  });
  document.addEventListener('dragleave', (e) => {
    if (ui.view !== 'ai') return;
    const msgBox = document.getElementById('ai-messages-box');
    if (msgBox && !e.relatedTarget) msgBox.classList.remove('drag-over');
  });
  document.addEventListener('drop', (e) => {
    if (ui.view !== 'ai') return;
    const msgBox = document.getElementById('ai-messages-box');
    if (msgBox) msgBox.classList.remove('drag-over');
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      e.preventDefault();
      handleImageFile(file);
    }
  });

  // Scroll reading progress bar
  window.addEventListener('scroll', () => {
    if (ui.view !== 'lesson') {
      $progress.style.width = '0%';
      return;
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0;
    $progress.style.width = `${pct}%`;
  }, { passive: true });

  // Initialize app
  applyTheme();
  populateDrawerSubjects();
  render();
})();
