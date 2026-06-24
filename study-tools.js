(function () {
  var QUIZ_COUNT_KEY = 'striv-quiz-question-count';
  var TEXT_OUT_KEY = 'striv-study-text-output';

  var TOOLS = {
    summarize: {
      title: 'Summarize',
      desc: 'Key ideas and bullets — opens on its own page.',
      runLabel: 'Summarize',
      system:
        'Summarize clearly for studying: key ideas, vocabulary, and 3 takeaway bullets. Avoid fluff.',
      tutorMode: 'explain',
      tutorPrompt: 'Explain this passage in simpler terms step by step: '
    },
    quiz: {
      title: 'Quiz generator',
      desc: 'Own page · choose 1–40 questions · final score.',
      runLabel: 'Generate quiz',
      tutorMode: 'quiz',
      tutorPrompt: 'Help me deepen my weak areas on this topic: '
    },
    flash: {
      title: 'Flashcards',
      desc: 'Own page · flip · previous / next.',
      runLabel: 'Build flashcards',
      system:
        'Output ONLY a single JSON object (no markdown fences, no commentary). Schema: {"cards":[{"front":"question or term","back":"answer or definition"}]}. Create 8–16 cards from the pasted material only. Keep front and back concise.',
      tutorMode: 'memorize',
      tutorPrompt: 'Give me mnemonic devices and spaced-repetition schedule for: '
    },
    presentation: {
      title: 'Presentation generator',
      desc: 'Own page · slide deck from your notes.',
      runLabel: 'Build slides',
      system:
        'Output ONLY a single JSON object (no markdown fences, no commentary). Schema: {"deckTitle":"string","slides":[{"title":"string","bullets":["short bullet strings"]}]}. Create 6–12 slides from the user material. Each slide must have a clear title and 2–5 bullets. No speaker notes field required.',
      tutorMode: 'explain',
      tutorPrompt: 'Help me refine this presentation outline: '
    },
    essay: {
      title: 'Essay checker',
      desc: 'Pick a genre · feedback on its own page.',
      runLabel: 'Check essay',
      tutorMode: 'essay',
      tutorPrompt: 'Help me revise this essay draft (same genre): '
    },
    mindmap: {
      title: 'Mind map',
      desc: 'Own page · branching map from your topic.',
      runLabel: 'Generate map',
      system:
        'Output ONLY a single JSON object (no markdown fences, no commentary). Schema: {"center":"main topic string","branches":[{"label":"string","children":[{"label":"string","children":[]}]}]}. Use the user text to build 3–8 first-level branches; nest 0–3 levels where helpful. Every branch object uses "label" and optional "children" array (empty array if none).',
      tutorMode: 'explain',
      tutorPrompt: 'Expand and explain this mind map topic: '
    },
    study_guide: {
      title: 'Study guide',
      desc: 'Own page · objectives, glossary, mistakes, self-checks.',
      runLabel: 'Build guide',
      system:
        'Turn the user material into a study guide. Use clear markdown-style headings (##) for: Overview, Learning objectives (numbered), Key concepts (bullets), Mini glossary (term: short definition), Common mistakes, Self-check questions (numbered, with space for answers). Stay faithful to the source; do not invent facts.',
      tutorMode: 'explain',
      tutorPrompt: 'Go deeper on this study guide topic by topic: '
    },
    paraphrase: {
      title: 'Paraphrase',
      desc: 'Own page · same meaning, new wording.',
      runLabel: 'Paraphrase',
      system:
        'Paraphrase the user text completely in clear, fluent prose. Preserve meaning, numbers, dates, and technical terms where changing them would be inaccurate. Do not add new claims. Output only the paraphrase, no preamble.',
      tutorMode: 'explain',
      tutorPrompt: 'Check whether this paraphrase stays faithful to the original: '
    },
    practice_problems: {
      title: 'Practice problems',
      desc: 'Own page · questions with full solutions.',
      runLabel: 'Generate problems',
      system:
        'From the user material only, write 4–7 practice problems suited to the level of the notes. Number each problem. After all problems, write a line containing only --- then a section "Solutions" where each solution is numbered to match. Show reasoning and final answers clearly.',
      tutorMode: 'explain',
      tutorPrompt: 'Explain the trickiest step in these problems: '
    },
    explain_simple: {
      title: 'Simple explanation',
      desc: 'Own page · plain language + one analogy.',
      runLabel: 'Explain simply',
      system:
        'Explain the user topic for a motivated beginner. Use short paragraphs, define jargon when it appears, and include exactly one concrete analogy. End with three "quick recap" bullets. No fluff.',
      tutorMode: 'explain',
      tutorPrompt: 'Go one level deeper on: '
    },
    mnemonics: {
      title: 'Mnemonics',
      desc: 'Own page · memory tricks for lists and terms.',
      runLabel: 'Create mnemonics',
      system:
        'From the user content, propose memorable mnemonics (acronyms, vivid phrases, story chains, or chunking) for the hardest-to-remember items. Use a bullet list; keep each item under 3 lines. If the material is thin, say what is missing.',
      tutorMode: 'memorize',
      tutorPrompt: 'Help me rehearse these mnemonics: '
    },
    exam_prep: {
      title: 'Exam prep plan',
      desc: 'Own page · focus areas + 7-day checklist.',
      runLabel: 'Build plan',
      system:
        'Using only the user notes or topic list, output: (1) Likely exam emphasis — bullet list, (2) A 7-day prep schedule with one line per day, (3) Five rapid-fire review questions without answers. Be realistic about time; no invented syllabus content.',
      tutorMode: 'explain',
      tutorPrompt: 'Adjust this exam plan for my constraints: '
    },
    cheat_sheet: {
      title: 'Cheat sheet',
      desc: 'Own page · compact tables from your notes.',
      runLabel: 'Build cheat sheet',
      system:
        'Output ONLY a single JSON object (no markdown fences, no commentary). Schema: {"title":"short string","sections":[{"heading":"string","rows":[{"term":"string","value":"string"}]}]}. Build 2–6 sections from the user material only. Each row is one fact or formula reminder.',
      tutorMode: 'explain',
      tutorPrompt: 'Explain these cheat sheet entries in more depth: '
    },
    exam_mistakes: {
      title: 'Common exam mistakes',
      desc: 'Own page · pitfalls and how to avoid them.',
      runLabel: 'Analyze mistakes',
      system:
        'From the user notes or topic description only, list common exam mistakes students make, why each happens, and a concrete fix. Use clear ## headings per theme. Be specific; do not invent course policies.',
      tutorMode: 'explain',
      tutorPrompt: 'Help me practice avoiding these mistakes: '
    },
    timeline: {
      title: 'Timeline builder',
      desc: 'Own page · chronological events from your material.',
      runLabel: 'Build timeline',
      system:
        'Output ONLY a single JSON object (no markdown fences, no commentary). Schema: {"title":"string","events":[{"when":"date or year string","headline":"short label","detail":"one or two sentences"}]}. Order events chronologically. Base only on user material.',
      tutorMode: 'explain',
      tutorPrompt: 'Explain this timeline in more detail: '
    },
    charts: {
      title: 'Interactive charts',
      desc: 'Own page · bar, line, or pie from your numbers.',
      runLabel: 'Build chart',
      system:
        'Output ONLY a single JSON object (no markdown fences, no commentary). Schema: {"title":"string","chartType":"bar"|"line"|"pie"|"doughnut","labels":["category names"],"datasets":[{"label":"series name","data":[numbers same length as labels]}]}. Use one dataset unless comparison is obvious from the text. Numbers must be parseable floats.',
      tutorMode: 'explain',
      tutorPrompt: 'Interpret this chart data: '
    },
    translator: {
      title: 'Translator',
      desc: 'Own page · AI translation to the language you pick.',
      runLabel: 'Translate',
      system:
        'You are a precise translator. Output only the translated text with no quotes, preamble, or language tags.',
      tutorMode: 'explain',
      tutorPrompt: 'Refine this translation and explain nuance: '
    },
    pdf_notes: {
      title: 'PDF to notes',
      desc: 'Upload a PDF · study notes on their own page.',
      runLabel: 'Extract notes',
      system:
        'Extract clear study notes from the attached PDF: use ## headings, bullet key facts, equations in plain text, and end with three review questions. Stay faithful to the document.',
      tutorMode: 'explain',
      tutorPrompt: 'Help me go deeper on these PDF notes: '
    },
    youtube_notes: {
      title: 'YouTube to notes',
      desc: 'Own page · structured notes from a link + transcript.',
      runLabel: 'Create notes',
      system:
        'The user message starts with an optional YouTube URL line, then transcript or bullet capture from the video. Produce structured study notes with ## headings, key timestamps if present in the text, and a short recap. If the transcript is missing or too thin, say so in one line at the top then give best-effort outline from any description provided.',
      tutorMode: 'explain',
      tutorPrompt: 'Expand on these video notes: '
    }
  };

  var PLACEHOLDERS = {
    summarize: 'Paste notes or a reading…',
    quiz: 'Paste what you’re studying…',
    flash: 'Paste vocabulary, dates, formulas…',
    essay: 'Paste your essay draft…',
    presentation: 'Paste notes, an outline, or describe your talk…',
    mindmap: 'Paste a topic, chapter notes, or a list of ideas…',
    study_guide: 'Paste lecture notes, a chapter summary, or learning goals…',
    paraphrase: 'Paste the paragraph or article to rewrite in your own words…',
    practice_problems: 'Paste the concepts, sample problems, or textbook section…',
    explain_simple: 'Paste what you need explained (topic, question, or messy notes)…',
    mnemonics: 'Paste terms, dates, formulas, or lists you need to memorize…',
    exam_prep: 'Paste topics, learning outcomes, or what the exam covers…',
    cheat_sheet: 'Paste formulas, definitions, or dense notes to compress…',
    exam_mistakes: 'Paste topics, past mistakes, or what the exam covers…',
    timeline: 'Paste dates, eras, or narrative history notes…',
    charts: 'Paste a table, survey results, or any numbers with labels…',
    translator: 'Paste text to translate…',
    pdf_notes: 'Optional: add instructions (e.g. “focus on definitions”)…',
    youtube_notes: 'Line 1: video URL (optional). Below: paste transcript or detailed notes from the video…'
  };

  var TEXT_PAGE_KEYS = {
    summarize: 1,
    study_guide: 1,
    paraphrase: 1,
    practice_problems: 1,
    explain_simple: 1,
    mnemonics: 1,
    exam_prep: 1,
    youtube_notes: 1,
    exam_mistakes: 1,
    translator: 1,
    pdf_notes: 1
  };

  var currentKey = 'summarize';

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripJsonFence(text) {
    var t = String(text || '').trim();
    var m = /^```(?:json)?\s*([\s\S]*?)```$/im.exec(t);
    if (m) return m[1].trim();
    return t;
  }

  function extractJsonObject(text) {
    var raw = stripJsonFence(text);
    var start = raw.indexOf('{');
    var end = raw.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error('No JSON object in response');
    return JSON.parse(raw.slice(start, end + 1));
  }

  function readFileAsB64(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = fr.result;
        if (typeof s !== 'string') return reject(new Error('Read failed'));
        var i = s.indexOf(',');
        resolve({ mime: file.type || 'application/pdf', dataB64: i >= 0 ? s.slice(i + 1) : s });
      };
      fr.onerror = function () {
        reject(new Error('Could not read file'));
      };
      fr.readAsDataURL(file);
    });
  }

  function quizSystemInstruction(count) {
    count = Math.min(40, Math.max(1, parseInt(count, 10) || 10));
    return (
      'Output ONLY a single JSON object (no markdown fences, no commentary). Schema: {"questions":[{"question":"string","choices":["exactly four strings"],"correctIndex":0}]} where correctIndex is 0–3. Create exactly ' +
      count +
      ' questions as multiple choice; every question must have exactly 4 choices. Base everything strictly on the user pasted material.'
    );
  }

  function essaySystemInstruction(genreLabel) {
    return (
      'You are a supportive writing coach. The student selected this genre: ' +
      genreLabel +
      '. Read the student essay in the user message. Evaluate how well the draft fits that genre (structure, thesis or focal point, evidence or detail, voice, and conventions). Output plain text only (no JSON, no markdown code fences). Use clear headings in ALL CAPS on their own lines: OVERALL, GENRE_FIT, STRENGTHS, IMPROVEMENTS, NEXT_STEPS. Under each heading write concise bullets or short paragraphs. End with one line: READINESS_SCORE: X/10 where X is an integer.'
    );
  }

  function translatorUserMessage(body) {
    var lang = getTranslatorLangLabel();
    return 'Translate the following text into ' + lang + '.\n\n' + body;
  }

  function getTranslatorLangLabel() {
    var sel = el('study-tool-translate-lang');
    if (!sel || !sel.options || sel.selectedIndex < 0) return 'Spanish';
    return String(sel.options[sel.selectedIndex].text || 'Spanish');
  }

  var XP_KEY_FALLBACK = 'striv-home-xp';

  function awardStudyXp(delta) {
    delta = parseInt(delta, 10) || 0;
    if (!delta) return;
    if (typeof window.strivAwardHomeXp === 'function') {
      window.strivAwardHomeXp(delta);
      return;
    }
    try {
      var cur = parseInt(localStorage.getItem(XP_KEY_FALLBACK) || '0', 10);
      var xp = Math.max(0, cur + delta);
      localStorage.setItem(XP_KEY_FALLBACK, String(xp));
      if (window.strivSync && window.strivSync.saveAppData) window.strivSync.saveAppData({ xp: xp });
      window.dispatchEvent(new CustomEvent('striv-xp-updated'));
    } catch (_) {}
  }

  function goTextOutput(pageTitle, toolId, body) {
    try {
      sessionStorage.setItem(
        TEXT_OUT_KEY,
        JSON.stringify({ pageTitle: pageTitle, toolId: toolId, body: body })
      );
    } catch (e) {
      setOut('<p>Could not open the output page (storage blocked).</p>', true);
      return;
    }
    awardStudyXp(15);
    window.strivStudyAI.bumpMessageCount();
    window.location.href = 'study-text-output.html';
  }

  function normalizeQuizPayload(data) {
    var qs = data && data.questions;
    if (!Array.isArray(qs) || !qs.length) throw new Error('Quiz JSON missing "questions" array');
    var questions = [];
    qs.forEach(function (q) {
      if (!q || typeof q.question !== 'string' || !Array.isArray(q.choices)) return;
      var choices = q.choices.map(function (c) {
        return String(c);
      });
      if (choices.length !== 4) return;
      var correct = parseInt(q.correctIndex, 10);
      if (correct !== correct || correct < 0 || correct > 3) correct = 0;
      questions.push({ question: q.question, choices: choices, correctIndex: correct });
    });
    if (!questions.length) throw new Error('No valid multiple-choice questions in JSON');
    return { questions: questions };
  }

  function normalizeFlashPayload(data) {
    var rawCards = data && data.cards;
    if (!Array.isArray(rawCards) || !rawCards.length) throw new Error('Flashcards JSON missing "cards" array');
    var cards = [];
    rawCards.forEach(function (c) {
      if (!c || typeof c !== 'object') return;
      var front = c.front != null ? c.front : c.q;
      var back = c.back != null ? c.back : c.a;
      if (front == null && back == null) return;
      cards.push({
        front: front != null ? String(front) : '',
        back: back != null ? String(back) : ''
      });
    });
    if (!cards.length) throw new Error('No valid cards in JSON');
    return { cards: cards };
  }

  function normalizeBranches(children) {
    if (!Array.isArray(children)) return [];
    var out = [];
    children.forEach(function (b) {
      if (!b || typeof b !== 'object') return;
      var label = b.label != null ? String(b.label) : b.text != null ? String(b.text) : '';
      if (!label.trim()) return;
      out.push({ label: label.trim(), children: normalizeBranches(b.children) });
    });
    return out;
  }

  function normalizeMindmapPayload(data) {
    var center = data && data.center != null ? String(data.center).trim() : '';
    if (!center) throw new Error('Mind map JSON missing "center"');
    var branches = normalizeBranches(data.branches);
    if (!branches.length) throw new Error('Mind map has no branches');
    return { center: center, branches: branches };
  }

  function normalizePresentationPayload(data) {
    var deckTitle =
      data && data.deckTitle != null
        ? String(data.deckTitle).trim()
        : data && data.title != null
          ? String(data.title).trim()
          : 'Presentation';
    var rawSlides = data && data.slides;
    if (!Array.isArray(rawSlides) || !rawSlides.length) throw new Error('Presentation JSON missing "slides"');
    var slides = [];
    rawSlides.forEach(function (s) {
      if (!s || typeof s !== 'object') return;
      var t = s.title != null ? String(s.title).trim() : '';
      var bullets = Array.isArray(s.bullets) ? s.bullets.map(function (b) { return String(b); }).filter(Boolean) : [];
      if (!t && !bullets.length) return;
      slides.push({ title: t || 'Slide', bullets: bullets.length ? bullets : ['(no bullets)'] });
    });
    if (!slides.length) throw new Error('No valid slides in JSON');
    return { deckTitle: deckTitle || 'Presentation', slides: slides };
  }

  function normalizeCheatSheet(data) {
    var title = data && data.title != null ? String(data.title).trim() : 'Cheat sheet';
    var raw = data && data.sections;
    if (!Array.isArray(raw) || !raw.length) throw new Error('Cheat sheet JSON missing sections');
    var sections = [];
    raw.forEach(function (sec) {
      if (!sec || typeof sec !== 'object') return;
      var heading = sec.heading != null ? String(sec.heading) : sec.title != null ? String(sec.title) : 'Section';
      var rows = [];
      (Array.isArray(sec.rows) ? sec.rows : []).forEach(function (r) {
        if (!r || typeof r !== 'object') return;
        var term = r.term != null ? String(r.term) : r.key != null ? String(r.key) : '';
        var value = r.value != null ? String(r.value) : r.hint != null ? String(r.hint) : '';
        if (term || value) rows.push({ term: term, value: value });
      });
      sections.push({ heading: heading, rows: rows });
    });
    if (!sections.length) throw new Error('No cheat sheet sections');
    return { title: title || 'Cheat sheet', sections: sections };
  }

  function normalizeTimeline(data) {
    var title = data && data.title != null ? String(data.title).trim() : 'Timeline';
    var evs = [];
    (Array.isArray(data.events) ? data.events : []).forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      var when = e.when != null ? String(e.when) : e.date != null ? String(e.date) : '';
      var headline = e.headline != null ? String(e.headline) : e.title != null ? String(e.title) : '';
      var detail = e.detail != null ? String(e.detail) : e.text != null ? String(e.text) : '';
      if (when || headline || detail) {
        evs.push({ when: when, headline: headline, detail: detail });
      }
    });
    if (!evs.length) throw new Error('No timeline events');
    return { title: title || 'Timeline', events: evs };
  }

  function normalizeChartPayload(data) {
    var title = data && data.title != null ? String(data.title).trim() : 'Chart';
    var chartType = String(data && data.chartType ? data.chartType : 'bar').toLowerCase();
    if (['bar', 'line', 'pie', 'doughnut'].indexOf(chartType) === -1) chartType = 'bar';
    var labels = Array.isArray(data.labels) ? data.labels.map(function (l) { return String(l); }) : [];
    var datasets = [];
    if (Array.isArray(data.datasets)) {
      data.datasets.forEach(function (ds) {
        if (!ds || !Array.isArray(ds.data)) return;
        datasets.push({
          label: String(ds.label != null ? ds.label : 'Series'),
          data: ds.data.map(function (x) {
            return parseFloat(x) || 0;
          })
        });
      });
    }
    if (!labels.length) throw new Error('Chart missing labels');
    if (!datasets.length && Array.isArray(data.values)) {
      datasets.push({
        label: 'Values',
        data: data.values.map(function (x) {
          return parseFloat(x) || 0;
        })
      });
    }
    if (!datasets.length || !datasets[0].data.length) throw new Error('Chart missing data');
    return { title: title, chartType: chartType, labels: labels, datasets: datasets };
  }

  function setOut(html, isError) {
    var o = el('study-tool-modal-out');
    if (!o) return;
    o.hidden = !html && !isError;
    o.className =
      'study-tools-output study-tool-modal-out' + (isError ? ' study-tools-output--error' : '');
    o.innerHTML = html || '';
  }

  function syncModalExtras(key) {
    var exQ = el('study-tool-extra-quiz');
    var exE = el('study-tool-extra-essay');
    var exT = el('study-tool-extra-translator');
    var exP = el('study-tool-extra-pdf');
    if (exQ) exQ.hidden = key !== 'quiz';
    if (exE) exE.hidden = key !== 'essay';
    if (exT) exT.hidden = key !== 'translator';
    if (exP) exP.hidden = key !== 'pdf_notes';
  }

  function readQuizCount() {
    var inp = el('study-tool-quiz-count');
    var v = inp ? parseInt(inp.value, 10) : 10;
    if (v !== v || v < 1) v = 10;
    if (v > 40) v = 40;
    return v;
  }

  function persistQuizCount() {
    try {
      localStorage.setItem(QUIZ_COUNT_KEY, String(readQuizCount()));
    } catch (_) {}
  }

  function loadQuizCountIntoInput() {
    var inp = el('study-tool-quiz-count');
    if (!inp) return;
    var stored = 10;
    try {
      stored = parseInt(localStorage.getItem(QUIZ_COUNT_KEY) || '10', 10);
    } catch (_) {}
    if (stored !== stored || stored < 1) stored = 10;
    if (stored > 40) stored = 40;
    inp.value = String(stored);
  }

  function getEssayGenreLabel() {
    var sel = el('study-tool-essay-genre');
    if (!sel || !sel.options || sel.selectedIndex < 0) return 'General';
    return String(sel.options[sel.selectedIndex].text || sel.value || 'General');
  }

  function openModal(key) {
    var cfg = TOOLS[key];
    if (!cfg) return;
    currentKey = key;
    var overlay = el('study-tool-modal-overlay');
    var modal = el('study-tool-modal');
    var title = el('study-tool-modal-title');
    var desc = el('study-tool-modal-desc');
    var input = el('study-tool-modal-input');
    var runBtn = el('study-tool-modal-run');
    var tutorBtn = el('study-tool-modal-tutor');
    if (title) title.textContent = cfg.title;
    if (desc) desc.textContent = cfg.desc;
    syncModalExtras(key);
    if (key === 'quiz') loadQuizCountIntoInput();
    var pdfIn = el('study-tool-pdf-file');
    if (pdfIn) pdfIn.value = '';
    if (input) {
      input.value = '';
      input.placeholder = PLACEHOLDERS[key] || PLACEHOLDERS.summarize;
    }
    if (runBtn) runBtn.textContent = cfg.runLabel;
    if (tutorBtn) tutorBtn.hidden = false;
    setOut('', false);
    if (overlay) {
      overlay.classList.add('is-visible');
      overlay.setAttribute('aria-hidden', 'false');
    }
    if (modal) {
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      modal.classList.add('is-visible');
    }
    if (input) input.focus();
  }

  function closeModal() {
    var overlay = el('study-tool-modal-overlay');
    var modal = el('study-tool-modal');
    if (overlay) {
      overlay.classList.remove('is-visible');
      overlay.setAttribute('aria-hidden', 'true');
    }
    if (modal) {
      modal.hidden = true;
      modal.setAttribute('aria-hidden', 'true');
      modal.classList.remove('is-visible');
    }
  }

  function handleAiReply(reply) {
    if (currentKey === 'quiz') {
      try {
        var qdata = extractJsonObject(reply);
        var qPayload = normalizeQuizPayload(qdata);
        try {
          sessionStorage.setItem('striv-quiz-player', JSON.stringify(qPayload));
        } catch (e) {
          setOut('<p>Could not open the quiz (storage blocked).</p>', true);
          return;
        }
        awardStudyXp(20);
        window.strivStudyAI.bumpMessageCount();
        window.location.href = 'quiz-player.html';
        return;
      } catch (_) {
        setOut(
          '<p class="study-tools-json-fail">Could not build the quiz.</p><pre class="study-tools-raw-fallback">' +
            escapeHtml(reply.slice(0, 4000)) +
            (reply.length > 4000 ? '\n…' : '') +
            '</pre>',
          true
        );
        return;
      }
    }
    if (currentKey === 'flash') {
      try {
        var fdata = extractJsonObject(reply);
        var fPayload = normalizeFlashPayload(fdata);
        try {
          sessionStorage.setItem('striv-flash-player', JSON.stringify(fPayload));
        } catch (e2) {
          setOut('<p>Could not open flashcards (storage blocked).</p>', true);
          return;
        }
        awardStudyXp(20);
        window.strivStudyAI.bumpMessageCount();
        window.location.href = 'flash-player.html';
        return;
      } catch (_) {
        setOut(
          '<p class="study-tools-json-fail">Could not build flashcards.</p><pre class="study-tools-raw-fallback">' +
            escapeHtml(reply.slice(0, 4000)) +
            '</pre>',
          true
        );
        return;
      }
    }
    if (currentKey === 'presentation') {
      try {
        var pdata = extractJsonObject(reply);
        var pPayload = normalizePresentationPayload(pdata);
        try {
          sessionStorage.setItem('striv-presentation-output', JSON.stringify(pPayload));
        } catch (e3) {
          setOut('<p>Could not open the presentation page (storage blocked).</p>', true);
          return;
        }
        awardStudyXp(20);
        window.strivStudyAI.bumpMessageCount();
        window.location.href = 'presentation-output.html';
        return;
      } catch (_) {
        setOut(
          '<p class="study-tools-json-fail">Could not build slides.</p><pre class="study-tools-raw-fallback">' +
            escapeHtml(reply.slice(0, 4000)) +
            '</pre>',
          true
        );
        return;
      }
    }
    if (currentKey === 'mindmap') {
      try {
        var mdata = extractJsonObject(reply);
        var mPayload = normalizeMindmapPayload(mdata);
        try {
          sessionStorage.setItem('striv-mindmap-output', JSON.stringify(mPayload));
        } catch (e4) {
          setOut('<p>Could not open the mind map page (storage blocked).</p>', true);
          return;
        }
        awardStudyXp(20);
        window.strivStudyAI.bumpMessageCount();
        window.location.href = 'mindmap-output.html';
        return;
      } catch (_) {
        setOut(
          '<p class="study-tools-json-fail">Could not build the mind map.</p><pre class="study-tools-raw-fallback">' +
            escapeHtml(reply.slice(0, 4000)) +
            '</pre>',
          true
        );
        return;
      }
    }
    if (currentKey === 'essay') {
      var genreKey = el('study-tool-essay-genre') ? el('study-tool-essay-genre').value : '';
      var genreLabel = getEssayGenreLabel();
      var body = el('study-tool-modal-input') ? el('study-tool-modal-input').value.trim() : '';
      var preview = body.length > 400 ? body.slice(0, 400) + '…' : body;
      try {
        sessionStorage.setItem(
          'striv-essay-check-output',
          JSON.stringify({
            genreKey: genreKey,
            genreLabel: genreLabel,
            essayPreview: preview,
            feedbackText: reply
          })
        );
      } catch (e5) {
        setOut('<p>Could not open the essay feedback page (storage blocked).</p>', true);
        return;
      }
      awardStudyXp(20);
      window.strivStudyAI.bumpMessageCount();
      window.location.href = 'essay-check-output.html';
      return;
    }
    if (currentKey === 'cheat_sheet') {
      try {
        var cdata = extractJsonObject(reply);
        var cPayload = normalizeCheatSheet(cdata);
        try {
          sessionStorage.setItem('striv-cheat-sheet-output', JSON.stringify(cPayload));
        } catch (e6) {
          setOut('<p>Could not open cheat sheet (storage blocked).</p>', true);
          return;
        }
        awardStudyXp(20);
        window.strivStudyAI.bumpMessageCount();
        window.location.href = 'cheat-sheet-output.html';
        return;
      } catch (_) {
        setOut(
          '<p class="study-tools-json-fail">Could not build cheat sheet JSON.</p><pre class="study-tools-raw-fallback">' +
            escapeHtml(reply.slice(0, 4000)) +
            '</pre>',
          true
        );
        return;
      }
    }
    if (currentKey === 'timeline') {
      try {
        var tdata = extractJsonObject(reply);
        var tPayload = normalizeTimeline(tdata);
        try {
          sessionStorage.setItem('striv-timeline-output', JSON.stringify(tPayload));
        } catch (e7) {
          setOut('<p>Could not open timeline (storage blocked).</p>', true);
          return;
        }
        awardStudyXp(20);
        window.strivStudyAI.bumpMessageCount();
        window.location.href = 'timeline-output.html';
        return;
      } catch (_) {
        setOut(
          '<p class="study-tools-json-fail">Could not build timeline JSON.</p><pre class="study-tools-raw-fallback">' +
            escapeHtml(reply.slice(0, 4000)) +
            '</pre>',
          true
        );
        return;
      }
    }
    if (currentKey === 'charts') {
      try {
        var chdata = extractJsonObject(reply);
        var chPayload = normalizeChartPayload(chdata);
        try {
          sessionStorage.setItem('striv-charts-output', JSON.stringify(chPayload));
        } catch (e8) {
          setOut('<p>Could not open charts page (storage blocked).</p>', true);
          return;
        }
        awardStudyXp(20);
        window.strivStudyAI.bumpMessageCount();
        window.location.href = 'charts-output.html';
        return;
      } catch (_) {
        setOut(
          '<p class="study-tools-json-fail">Could not build chart JSON.</p><pre class="study-tools-raw-fallback">' +
            escapeHtml(reply.slice(0, 4000)) +
            '</pre>',
          true
        );
        return;
      }
    }
    if (TEXT_PAGE_KEYS[currentKey]) {
      var cfg = TOOLS[currentKey];
      var pageTitle = cfg ? cfg.title : 'Output';
      if (currentKey === 'translator') {
        pageTitle = 'Translation (' + getTranslatorLangLabel() + ')';
      }
      goTextOutput(pageTitle, currentKey, reply);
      return;
    }
    var escaped = reply
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    var html = escaped.replace(/\n/g, '<br/>');
    setOut('<div class="study-tools-result">' + html + '</div>', false);
    window.strivStudyAI.bumpMessageCount();
  }

  function runTool() {
    var cfg = TOOLS[currentKey];
    var input = el('study-tool-modal-input');
    var body = input ? input.value.trim() : '';

    if (currentKey === 'pdf_notes') {
      var fin = el('study-tool-pdf-file');
      var file = fin && fin.files && fin.files[0];
      if (!file) {
        setOut('<p>Choose a PDF file first.</p>', true);
        return;
      }
    } else if (!body) {
      setOut('<p>Paste some text first.</p>', true);
      return;
    }

    setOut('<p class="study-tools-loading">Thinking…</p>', false);

    var temp = 0.52;
    if (
      currentKey === 'quiz' ||
      currentKey === 'flash' ||
      currentKey === 'presentation' ||
      currentKey === 'mindmap' ||
      currentKey === 'cheat_sheet' ||
      currentKey === 'timeline' ||
      currentKey === 'charts'
    ) {
      temp = 0.35;
    } else if (currentKey === 'essay') {
      temp = 0.45;
    } else if (currentKey === 'paraphrase') {
      temp = 0.4;
    } else if (currentKey === 'summarize') {
      temp = 0.55;
    }

    var systemInstruction = cfg.system;
    var userParts;

    if (currentKey === 'quiz') {
      persistQuizCount();
      systemInstruction = quizSystemInstruction(readQuizCount());
      userParts = [{ text: body }];
    } else if (currentKey === 'essay') {
      systemInstruction = essaySystemInstruction(getEssayGenreLabel());
      userParts = [{ text: body }];
    } else if (currentKey === 'translator') {
      userParts = [{ text: translatorUserMessage(body) }];
    } else {
      userParts = [{ text: body }];
    }

    if (currentKey === 'pdf_notes') {
      var pdfFile = el('study-tool-pdf-file').files[0];
      readFileAsB64(pdfFile)
        .then(function (b64) {
          userParts = window.strivStudyAI.partsFromUserMessage(
            body || 'Extract concise study notes from this PDF.',
            [{ mime: b64.mime || 'application/pdf', dataB64: b64.dataB64 }]
          );
          return window.strivStudyAI.generate([{ role: 'user', parts: userParts }], {
            systemInstruction: systemInstruction,
            temperature: temp
          });
        })
        .then(function (reply) {
          handleAiReply(reply);
        })
        .catch(function (e) {
          setOut('<p>' + (e.message || String(e)) + '</p>', true);
        });
      return;
    }

    window.strivStudyAI
      .generate([{ role: 'user', parts: userParts }], {
        systemInstruction: systemInstruction,
        temperature: temp
      })
      .then(function (reply) {
        handleAiReply(reply);
      })
      .catch(function (e) {
        setOut('<p>' + (e.message || String(e)) + '</p>', true);
      });
  }

  function openTutorFollowUp() {
    var input = el('study-tool-modal-input');
    var text = input ? input.value.trim() : '';
    var cfg = TOOLS[currentKey];
    var prefix = cfg.tutorPrompt || '';
    if (currentKey === 'essay' && text) {
      prefix = 'Genre: ' + getEssayGenreLabel() + '. ' + (cfg.tutorPrompt || '');
    } else if (currentKey === 'translator' && text) {
      prefix = 'Target language: ' + getTranslatorLangLabel() + '. ' + (cfg.tutorPrompt || '');
    } else if (currentKey === 'pdf_notes') {
      prefix = (cfg.tutorPrompt || '') + ' Context (my notes from the tool): ';
    }
    if (window.strivStudyChat && window.strivStudyChat.openWithPrompt) {
      window.strivStudyChat.openWithPrompt(prefix + text, cfg.tutorMode || 'tutor');
    } else location.hash = '#tutor';
    closeModal();
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-tool-href]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var h = btn.getAttribute('data-tool-href');
        if (h) window.location.href = h;
      });
    });

    document.querySelectorAll('[data-tool-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openModal(btn.getAttribute('data-tool-modal'));
      });
    });

    var closeBtn = el('study-tool-modal-close');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    var overlay = el('study-tool-modal-overlay');
    if (overlay) overlay.addEventListener('click', closeModal);

    var runBtn = el('study-tool-modal-run');
    if (runBtn) runBtn.addEventListener('click', runTool);

    var tutorBtn = el('study-tool-modal-tutor');
    if (tutorBtn) tutorBtn.addEventListener('click', openTutorFollowUp);

    var qCount = el('study-tool-quiz-count');
    if (qCount) {
      qCount.addEventListener('change', persistQuizCount);
      qCount.addEventListener('input', function () {
        var v = parseInt(qCount.value, 10);
        if (v > 40) qCount.value = '40';
        if (v < 1 && qCount.value !== '') qCount.value = '1';
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && el('study-tool-modal') && el('study-tool-modal').classList.contains('is-visible')) {
        closeModal();
      }
    });
  });
})();
