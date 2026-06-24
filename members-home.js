(function () {
  var TASKS_KEY = 'striv-home-tasks';
  var WEEK_KEY = 'striv-home-week';
  var XP_KEY = 'striv-home-xp';
  var SELECTED_KEY = 'striv-home-selected';

  var SUGGESTED = [
    { label: 'Review lecture notes (25 min)', icon: '📖' },
    { label: 'Active recall: quiz yourself', icon: '🧠' },
    { label: 'Practice problems set', icon: '✏️' },
    { label: 'Read textbook chapter summary', icon: '📚' },
    { label: 'Spaced repetition deck', icon: '🗂️' },
    { label: 'Outline essay / report', icon: '📝' },
    { label: 'Pomodoro focus block', icon: '🍅' },
    { label: 'Explain topic out loud', icon: '💬' }
  ];

  function pickThreeSuggested(pool) {
    var copy = pool.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = copy[i];
      copy[i] = copy[j];
      copy[j] = t;
    }
    return copy.slice(0, 3);
  }

  function uid() {
    return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function getMonday(d) {
    d = new Date(d);
    var day = d.getDay();
    var diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  }

  function formatDate(d) {
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function readTasks() {
    try {
      var raw = localStorage.getItem(TASKS_KEY);
      var t = raw ? JSON.parse(raw) : {};
      return t && typeof t === 'object' ? t : {};
    } catch (_) {
      return {};
    }
  }

  function writeTasks(tasks) {
    try {
      var str = JSON.stringify(tasks);
      localStorage.setItem(TASKS_KEY, str);
      if (window.strivSync && window.strivSync.saveAppData) {
        window.strivSync.saveAppData({ tasks: str });
      }
    } catch (_) {}
  }

  function getWeekOffset() {
    return parseInt(localStorage.getItem(WEEK_KEY) || '0', 10) || 0;
  }

  function setWeekOffset(n) {
    try {
      localStorage.setItem(WEEK_KEY, String(n));
      if (window.strivSync && window.strivSync.saveAppData) {
        window.strivSync.saveAppData({ weekOffset: n });
      }
    } catch (_) {}
  }

  function getSelectedDate() {
    try {
      var s = localStorage.getItem(SELECTED_KEY);
      if (s && /^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    } catch (_) {}
    return formatDate(new Date());
  }

  function setSelectedDate(iso) {
    try {
      localStorage.setItem(SELECTED_KEY, iso);
      if (window.strivSync && window.strivSync.saveAppData) {
        window.strivSync.saveAppData({ selectedDate: iso });
      }
    } catch (_) {}
  }

  function xpAdd(amount) {
    amount = parseInt(amount, 10) || 0;
    if (!amount) return;
    var cur = parseInt(localStorage.getItem(XP_KEY) || '0', 10);
    var xp = Math.max(0, cur + amount);
    try {
      localStorage.setItem(XP_KEY, String(xp));
      if (window.strivSync && window.strivSync.saveAppData) {
        window.strivSync.saveAppData({ xp: xp });
      }
    } catch (_) {}
    window.dispatchEvent(new CustomEvent('striv-xp-updated'));
  }

  window.strivAwardHomeXp = function (delta) {
    xpAdd(parseInt(delta, 10) || 0);
  };

  function dayTasks(tasks, dateKey) {
    var slotObj = tasks[dateKey];
    if (slotObj && typeof slotObj === 'object' && !Array.isArray(slotObj)) {
      return slotObj;
    }
    if (Array.isArray(slotObj)) {
      return { morning: slotObj, afternoon: [], evening: [] };
    }
    return { morning: [], afternoon: [], evening: [] };
  }

  function countDayDone(slotObj) {
    var n = 0;
    ['morning', 'afternoon', 'evening'].forEach(function (slot) {
      var arr = slotObj[slot];
      if (Array.isArray(arr)) arr.forEach(function (t) { if (t && t.done) n++; });
    });
    return n;
  }

  function countDayTotal(slotObj) {
    var n = 0;
    ['morning', 'afternoon', 'evening'].forEach(function (slot) {
      var arr = slotObj[slot];
      if (Array.isArray(arr)) n += arr.length;
    });
    return n;
  }

  var state = {
    selected: getSelectedDate(),
    weekOffset: getWeekOffset(),
    modalSlot: 'morning',
    tasks: readTasks(),
    modalSuggested: []
  };

  function el(id) {
    return document.getElementById(id);
  }

  function setGreeting() {
    var h = new Date().getHours();
    var g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    var ge = el('home-greeting');
    if (ge) ge.textContent = g;
  }

  function renderSummary() {
    var slotObj = dayTasks(state.tasks, state.selected);
    var done = countDayDone(slotObj);
    var total = countDayTotal(slotObj);
    var sum = el('home-task-summary');
    if (sum) sum.textContent = done + '/' + total + ' study blocks done';
    var xpv = el('home-xp-value');
    if (xpv) xpv.textContent = String(parseInt(localStorage.getItem(XP_KEY) || '0', 10));
  }

  function renderCalendar() {
    var monday = getMonday(new Date());
    monday.setDate(monday.getDate() + state.weekOffset * 7);
    var monthEl = el('home-calendar-month');
    if (monthEl) monthEl.textContent = monday.toLocaleString(undefined, { month: 'long', year: 'numeric' });

    var daysWrap = el('home-calendar-days');
    if (!daysWrap) return;
    daysWrap.innerHTML = '';

    var todayKey = formatDate(new Date());

    for (var i = 0; i < 7; i++) {
      var d = new Date(monday);
      d.setDate(d.getDate() + i);
      var key = formatDate(d);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'home-day-btn';
      if (key === state.selected) btn.classList.add('is-selected');
      if (key === todayKey) btn.classList.add('is-today');

      var abbr = document.createElement('span');
      abbr.className = 'home-day-abbrev';
      abbr.textContent = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i];
      var num = document.createElement('span');
      num.className = 'home-day-num';
      num.textContent = String(d.getDate());
      btn.appendChild(abbr);
      btn.appendChild(num);

      btn.addEventListener('click', function (k) {
        return function () {
          state.selected = k;
          setSelectedDate(k);
          renderCalendar();
          renderSlots();
          renderSummary();
        };
      }(key));

      daysWrap.appendChild(btn);
    }
  }

  function taskRow(slot, task) {
    var row = document.createElement('div');
    row.className = 'home-slot-task';
    row.dataset.taskId = task.id;

    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'home-slot-check';
    cb.checked = !!task.done;
    cb.id = 'task-' + task.id;

    var label = document.createElement('label');
    label.className = 'home-slot-label' + (task.done ? ' is-done' : '');
    label.setAttribute('for', cb.id);
    label.textContent = task.label;

    cb.addEventListener('change', function () {
      var wasDone = task.done;
      task.done = cb.checked;
      label.classList.toggle('is-done', !!task.done);
      writeTasks(state.tasks);
      renderSummary();
      if (!wasDone && task.done) xpAdd(5);
      if (typeof window.updateProgress === 'function') window.updateProgress();
    });

    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'home-slot-remove';
    rm.setAttribute('aria-label', 'Remove');
    rm.textContent = '×';
    rm.addEventListener('click', function () {
      var sl = dayTasks(state.tasks, state.selected);
      sl[slot] = (sl[slot] || []).filter(function (t) { return t.id !== task.id; });
      state.tasks[state.selected] = sl;
      writeTasks(state.tasks);
      xpAdd(-10);
      renderSlots();
      renderSummary();
      if (typeof window.updateProgress === 'function') window.updateProgress();
    });

    row.appendChild(cb);
    row.appendChild(label);
    row.appendChild(rm);
    return row;
  }

  function renderSlots() {
    var sl = dayTasks(state.tasks, state.selected);

    ['morning', 'afternoon', 'evening'].forEach(function (slot) {
      var wrap = el('home-slot-' + slot);
      if (!wrap) return;
      wrap.innerHTML = '';
      var arr = sl[slot] || [];
      if (!arr.length) {
        var empty = document.createElement('p');
        empty.className = 'home-slot-empty';
        empty.textContent = 'No sessions yet.';
        wrap.appendChild(empty);
        return;
      }
      arr.forEach(function (t) {
        wrap.appendChild(taskRow(slot, t));
      });
    });
  }

  function openModal() {
    state.modalSuggested = pickThreeSuggested(SUGGESTED);
    var o = el('home-task-modal-overlay');
    var m = el('home-task-modal');
    renderSuggested();
    if (o) { o.classList.add('is-visible'); o.setAttribute('aria-hidden', 'false'); }
    if (m) { m.setAttribute('aria-hidden', 'false'); m.classList.add('is-visible'); }
  }

  function closeModal() {
    var o = el('home-task-modal-overlay');
    var m = el('home-task-modal');
    if (o) { o.classList.remove('is-visible'); o.setAttribute('aria-hidden', 'true'); }
    if (m) { m.setAttribute('aria-hidden', 'true'); m.classList.remove('is-visible'); }
    showModalView('task');
  }

  function showModalView(which) {
    var taskV = el('home-modal-task-view');
    var customV = el('home-modal-custom-view');
    if (taskV) taskV.hidden = which !== 'task';
    if (customV) customV.hidden = which !== 'custom';
  }

  function syncModalSlotButtons(scope) {
    var root = scope || document;
    root.querySelectorAll('.home-task-modal-time-btn').forEach(function (b) {
      var wrap = b.closest('.home-task-modal-time-group');
      if (!wrap) return;
      if (wrap.classList.contains('home-task-modal-time-group--custom')) return;
      b.classList.toggle('is-active', b.getAttribute('data-slot') === state.modalSlot);
    });
    document.querySelectorAll('.home-task-modal-time-group--custom .home-task-modal-time-btn').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-slot') === state.modalSlot);
    });
  }

  function renderSuggested() {
    var list = el('home-task-modal-suggested');
    if (!list) return;
    list.innerHTML = '';
    (state.modalSuggested || []).forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'home-task-suggested-card';
      b.setAttribute('role', 'listitem');
      var ic = document.createElement('span');
      ic.className = 'home-task-suggested-icon';
      ic.setAttribute('aria-hidden', 'true');
      ic.textContent = item.icon;
      var tx = document.createElement('span');
      tx.className = 'home-task-suggested-text';
      var title = document.createElement('span');
      title.className = 'home-task-suggested-title';
      title.textContent = item.label;
      tx.appendChild(title);
      b.appendChild(ic);
      b.appendChild(tx);
      b.addEventListener('click', function () {
        addTaskToSlot(state.modalSlot, item.label);
        closeModal();
      });
      list.appendChild(b);
    });
  }

  function addTaskToSlot(slot, label) {
    label = String(label || '').trim();
    if (!label) return;
    var sl = dayTasks(state.tasks, state.selected);
    if (!sl[slot]) sl[slot] = [];
    sl[slot].push({ id: uid(), label: label, done: false });
    state.tasks[state.selected] = sl;
    writeTasks(state.tasks);
    xpAdd(10);
    renderSlots();
    renderSummary();
    renderCalendar();
    if (typeof window.updateProgress === 'function') window.updateProgress();
  }

  document.addEventListener('DOMContentLoaded', function () {
    setGreeting();
    syncModalSlotButtons();

    renderCalendar();
    renderSlots();
    renderSummary();

    var thisWeekBtn = el('home-this-week-btn');
    if (thisWeekBtn) {
      thisWeekBtn.addEventListener('click', function () {
        state.weekOffset = 0;
        setWeekOffset(0);
        renderCalendar();
      });
    }

    document.querySelectorAll('.home-task-modal-time-group:not(.home-task-modal-time-group--custom) .home-task-modal-time-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.modalSlot = b.getAttribute('data-slot') || 'morning';
        syncModalSlotButtons();
      });
    });

    document.querySelectorAll('.home-task-modal-time-group--custom .home-task-modal-time-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.modalSlot = b.getAttribute('data-slot') || 'morning';
        syncModalSlotButtons(document.getElementById('home-modal-custom-view'));
      });
    });

    var fab = el('home-add-fab');
    if (fab) fab.addEventListener('click', openModal);

    var mo = el('home-task-modal-overlay');
    var mc = el('home-task-modal-close');
    if (mo) mo.addEventListener('click', closeModal);
    if (mc) mc.addEventListener('click', closeModal);

    var customBtn = el('home-task-custom-btn');
    if (customBtn) customBtn.addEventListener('click', function () { showModalView('custom'); syncModalSlotButtons(el('home-modal-custom-view')); });

    var backC = el('home-custom-back-btn');
    if (backC) backC.addEventListener('click', function () { showModalView('task'); });

    var addC = el('home-custom-add-btn');
    if (addC) {
      addC.addEventListener('click', function () {
        var inp = el('home-custom-task-input');
        addTaskToSlot(state.modalSlot, inp ? inp.value : '');
        if (inp) inp.value = '';
        closeModal();
      });
    }

    window.addEventListener('striv-sync-loaded', function () {
      state.tasks = readTasks();
      state.weekOffset = getWeekOffset();
      state.selected = getSelectedDate();
      renderCalendar();
      renderSlots();
      renderSummary();
    });

    window.addEventListener('striv-xp-updated', function () {
      renderSummary();
    });
  });
})();
