(function () {
  var STORAGE_KEY = 'striv-study-chats-v1';
  var MAX_TURNS = 24;

  var MODE_PROMPTS = {
    tutor:
      'You are Scholar X Study Tutor, a patient academic helper. Explain clearly, use examples, and encourage understanding — not just answers. If the user is solving homework, guide with hints and questions rather than doing the whole problem unless they ask for a full solution. Format with short sections and bullet points when helpful.',
    explain:
      'Break the concept into simple steps, define key terms, give a quick analogy, then one short example. Stay accurate and concise.',
    quiz:
      'Create a short quiz (3–7 questions) based on what the user provides. Include an answer key at the end. Mix multiple choice and short answer when appropriate.',
    essay:
      'Help structure ideas, thesis, outline, and paragraph flow. Give constructive feedback on clarity and argument; do not fabricate citations.',
    memorize:
      'Suggest mnemonics, flashcard-style Q&A pairs, and a minimal spaced-repetition plan the student can follow.'
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stripForSpeech(md) {
    var t = String(md || '');
    t = t.replace(/```[\s\S]*?```/g, ' ');
    t = t.replace(/\*\*([^*]+)\*\*/g, '$1');
    t = t.replace(/\*([^*]+)\*/g, '$1');
    t = t.replace(/`([^`]+)`/g, '$1');
    t = t.replace(/#+\s*/g, '');
    t = t.replace(/\s+/g, ' ').trim();
    return t;
  }

  function formatAssistantText(text) {
    var raw = String(text || '');
    var blocks = raw.split('```');
    var html = '';
    for (var i = 0; i < blocks.length; i++) {
      if (i % 2 === 1) {
        html += '<pre class="tutor-code-block"><code>' + escapeHtml(blocks[i].replace(/^\w+\n/, '')) + '</code></pre>';
      } else {
        var part = escapeHtml(blocks[i]);
        part = part.replace(/`([^`]+)`/g, '<code class="tutor-inline-code">$1</code>');
        part = part.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        part = part.replace(/\n/g, '<br/>');
        html += part;
      }
    }
    return html || '<p class="tutor-empty-msg">(empty)</p>';
  }

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var o = raw ? JSON.parse(raw) : {};
      if (!o || typeof o !== 'object') o = {};
      if (!Array.isArray(o.chats)) o.chats = [];
      return o;
    } catch (_) {
      return { chats: [], activeId: null };
    }
  }

  function saveStore(o) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(o));
    } catch (_) {}
    try {
      window.dispatchEvent(new CustomEvent('striv-study-stats-updated'));
    } catch (_) {}
  }

  function uid() {
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  }

  var state = {
    store: loadStore(),
    activeId: null,
    mode: 'tutor',
    pendingAttachments: [],
    abort: null,
    drawerOpen: false
  };

  function ensureActive() {
    if (state.store.activeId && state.store.chats.some(function (c) { return c.id === state.store.activeId; })) {
      state.activeId = state.store.activeId;
      return;
    }
    if (state.store.chats.length) {
      state.activeId = state.store.chats[0].id;
    } else {
      newChat(false);
    }
  }

  function getActiveChat() {
    return state.store.chats.find(function (c) { return c.id === state.activeId; }) || null;
  }

  function el(id) {
    return document.getElementById(id);
  }

  function syncQuickPicksVisibility() {
    var picks = el('tutor-quick-picks');
    if (!picks) return;
    var chat = getActiveChat();
    var hasMsgs = !!(chat && Array.isArray(chat.messages) && chat.messages.length > 0);
    if (hasMsgs) {
      picks.setAttribute('hidden', '');
      picks.setAttribute('aria-hidden', 'true');
    } else {
      picks.removeAttribute('hidden');
      picks.setAttribute('aria-hidden', 'false');
    }
  }

  function renderChatList() {
    var ul = el('tutor-chat-list');
    if (!ul) return;
    ul.innerHTML = '';
    state.store.chats
      .slice()
      .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); })
      .forEach(function (chat) {
        var li = document.createElement('li');
        li.className = 'tutor-chat-item' + (chat.id === state.activeId ? ' is-active' : '');
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tutor-chat-item-btn';
        btn.textContent = chat.title || 'New chat';
        btn.addEventListener('click', function () {
          state.activeId = chat.id;
          state.store.activeId = chat.id;
          saveStore(state.store);
          renderChatList();
          renderMessages();
          closeTutorDrawer();
        });
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'tutor-chat-item-del';
        del.setAttribute('aria-label', 'Delete chat');
        del.innerHTML = '&times;';
        del.addEventListener('click', function (e) {
          e.stopPropagation();
          state.store.chats = state.store.chats.filter(function (c) { return c.id !== chat.id; });
          if (state.activeId === chat.id) {
            state.activeId = state.store.chats[0] ? state.store.chats[0].id : null;
            state.store.activeId = state.activeId;
            if (!state.activeId) newChat(false);
          }
          saveStore(state.store);
          renderChatList();
          renderMessages();
        });
        li.appendChild(btn);
        li.appendChild(del);
        ul.appendChild(li);
      });
  }

  function renderMessages() {
    var wrap = el('tutor-messages');
    if (!wrap) {
      syncQuickPicksVisibility();
      return;
    }
    wrap.innerHTML = '';
    var chat = getActiveChat();
    if (!chat || !chat.messages || !chat.messages.length) {
      wrap.classList.add('tutor-messages--empty');
      var empty = document.createElement('div');
      empty.className = 'tutor-welcome-center';
      var hint =
        window.strivStudyAI && typeof window.strivStudyAI.usesServerProxy === 'function' && window.strivStudyAI.usesServerProxy()
          ? '<p class="tutor-welcome-hint">Scholar X uses shared AI on this site — just start typing.</p>'
          : '<p class="tutor-welcome-hint"><a href="#profile">Profile</a> for your account, or open this app from your Netlify deploy for shared AI.</p>';
      empty.innerHTML =
        '<h2 class="tutor-welcome-hero">Ready when you are.</h2>' +
        '<p class="tutor-welcome-line">Paste a question, textbook snippet, or assignment — attachments welcome.</p>' +
        hint;
      wrap.appendChild(empty);
      syncQuickPicksVisibility();
      return;
    }
    wrap.classList.remove('tutor-messages--empty');
    chat.messages.forEach(function (msg, idx) {
      var row = document.createElement('div');
      row.className = 'tutor-msg tutor-msg--' + (msg.role === 'user' ? 'user' : 'model');

      var bubble = document.createElement('div');
      bubble.className = 'tutor-msg-bubble';

      if (msg.role === 'user') {
        var parts = escapeHtml(msg.text || '');
        if (msg.attachments && msg.attachments.length) {
          parts += '<div class="tutor-attachment-note">' + msg.attachments.length + ' attachment(s)</div>';
        }
        bubble.innerHTML = parts.replace(/\n/g, '<br/>');
      } else {
        bubble.innerHTML = formatAssistantText(msg.text);
        var tb = document.createElement('div');
        tb.className = 'tutor-msg-tools';
        var copyB = document.createElement('button');
        copyB.type = 'button';
        copyB.className = 'tutor-msg-action';
        copyB.textContent = 'Copy';
        copyB.addEventListener('click', function () {
          navigator.clipboard.writeText(msg.text || '').catch(function () {});
        });
        tb.appendChild(copyB);
        if (window.speechSynthesis) {
          var readB = document.createElement('button');
          readB.type = 'button';
          readB.className = 'tutor-msg-action';
          readB.textContent = 'Read aloud';
          readB.addEventListener('click', function () {
            window.speechSynthesis.cancel();
            var plain = stripForSpeech(msg.text || '');
            if (!plain.trim()) return;
            var u = new SpeechSynthesisUtterance(plain);
            u.rate = 1;
            window.speechSynthesis.speak(u);
          });
          tb.appendChild(readB);
        }
        if (idx === chat.messages.length - 1 && msg.role === 'model') {
          var regB = document.createElement('button');
          regB.type = 'button';
          regB.className = 'tutor-msg-action';
          regB.textContent = 'Regenerate';
          regB.addEventListener('click', function () {
            regenerate();
          });
          tb.appendChild(regB);
        }
        bubble.appendChild(tb);
      }
      row.appendChild(bubble);
      wrap.appendChild(row);
    });
    wrap.scrollTop = wrap.scrollHeight;
    syncQuickPicksVisibility();
  }

  function buildGeminiContents(messages) {
    var slice = messages.slice(-MAX_TURNS);
    return slice.map(function (m) {
      if (m.role === 'user') {
        var parts = window.strivStudyAI.partsFromUserMessage(m.text || '', m.attachments);
        return { role: 'user', parts: parts };
      }
      return { role: 'model', parts: [{ text: m.text || ' ' }] };
    });
  }

  function bumpTitle(chat, text) {
    if (chat.title && chat.title !== 'New chat') return;
    var t = (text || '').replace(/\s+/g, ' ').trim();
    if (!t) return;
    chat.title = t.length > 42 ? t.slice(0, 40) + '…' : t;
  }

  function sendMessage() {
    var input = el('tutor-input');
    var text = input ? input.value.trim() : '';
    var att = state.pendingAttachments.slice();
    if (!text && !att.length) return;

    ensureActive();
    var chat = getActiveChat();
    if (!chat) {
      newChat(false);
      chat = getActiveChat();
    }

    bumpTitle(chat, text || 'Image / file question');

    chat.messages.push({
      role: 'user',
      text: text,
      attachments: att
    });
    chat.updatedAt = Date.now();
    state.pendingAttachments = [];
    updateAttachmentPreview();
    if (input) input.value = '';

    chat.messages.push({ role: 'model', text: '', streaming: false });
    saveStore(state.store);
    renderChatList();
    renderMessages();

    var typing = document.createElement('div');
    typing.className = 'tutor-msg tutor-msg--model tutor-msg--typing';
    typing.innerHTML = '<div class="tutor-msg-bubble"><span class="tutor-dot"></span><span class="tutor-dot"></span><span class="tutor-dot"></span></div>';
    var wrap = el('tutor-messages');
    if (wrap) {
      wrap.appendChild(typing);
      wrap.scrollTop = wrap.scrollHeight;
    }

    var systemText = MODE_PROMPTS[state.mode] || MODE_PROMPTS.tutor;

    state.abort = new AbortController();
    var stopBtn = el('tutor-stop-btn');
    var sendBtn = el('tutor-send-btn');
    if (stopBtn) stopBtn.hidden = false;
    if (sendBtn) sendBtn.disabled = true;

    var contents = buildGeminiContents(chat.messages.slice(0, -1));

    window.strivStudyAI
      .generate(contents, {
        systemInstruction: systemText,
        signal: state.abort.signal
      })
      .then(function (reply) {
        chat.messages.pop();
        chat.messages.push({ role: 'model', text: reply });
        chat.updatedAt = Date.now();
        saveStore(state.store);
        window.strivStudyAI.bumpMessageCount();
        if (wrap && typing.parentNode) typing.parentNode.removeChild(typing);
        renderMessages();
      })
      .catch(function (err) {
        chat.messages.pop();
        var msg = err && err.name === 'AbortError' ? '(Stopped)' : (err.message || String(err));
        chat.messages.push({ role: 'model', text: '**Error**\n\n' + msg });
        saveStore(state.store);
        if (wrap && typing.parentNode) typing.parentNode.removeChild(typing);
        renderMessages();
      })
      .finally(function () {
        if (stopBtn) stopBtn.hidden = true;
        if (sendBtn) sendBtn.disabled = false;
        state.abort = null;
      });
  }

  function regenerate() {
    var chat = getActiveChat();
    if (!chat || chat.messages.length < 2) return;
    var last = chat.messages[chat.messages.length - 1];
    if (last.role !== 'model') return;
    chat.messages.pop();
    saveStore(state.store);
    renderMessages();
    var typing = document.createElement('div');
    typing.className = 'tutor-msg tutor-msg--model tutor-msg--typing';
    typing.innerHTML = '<div class="tutor-msg-bubble"><span class="tutor-dot"></span><span class="tutor-dot"></span><span class="tutor-dot"></span></div>';
    var wrap = el('tutor-messages');
    if (wrap) {
      wrap.appendChild(typing);
      wrap.scrollTop = wrap.scrollHeight;
    }
    state.abort = new AbortController();
    var stopBtn = el('tutor-stop-btn');
    var sendBtn = el('tutor-send-btn');
    if (stopBtn) stopBtn.hidden = false;
    if (sendBtn) sendBtn.disabled = true;
    var systemText = MODE_PROMPTS[state.mode] || MODE_PROMPTS.tutor;
    var contents = buildGeminiContents(chat.messages);
    window.strivStudyAI
      .generate(contents, { systemInstruction: systemText, signal: state.abort.signal })
      .then(function (reply) {
        chat.messages.push({ role: 'model', text: reply });
        chat.updatedAt = Date.now();
        saveStore(state.store);
        if (wrap && typing.parentNode) typing.parentNode.removeChild(typing);
        renderMessages();
      })
      .catch(function (err) {
        chat.messages.push({
          role: 'model',
          text: '**Error**\n\n' + (err && err.message ? err.message : String(err))
        });
        saveStore(state.store);
        if (wrap && typing.parentNode) typing.parentNode.removeChild(typing);
        renderMessages();
      })
      .finally(function () {
        if (stopBtn) stopBtn.hidden = true;
        if (sendBtn) sendBtn.disabled = false;
        state.abort = null;
      });
  }

  function newChat(focusInput) {
    var c = {
      id: uid(),
      title: 'New chat',
      mode: state.mode,
      updatedAt: Date.now(),
      messages: []
    };
    state.store.chats.unshift(c);
    state.activeId = c.id;
    state.store.activeId = c.id;
    saveStore(state.store);
    renderChatList();
    renderMessages();
    if (focusInput !== false && el('tutor-input')) el('tutor-input').focus();
  }

  function stopGeneration() {
    if (state.abort) state.abort.abort();
  }

  function readFileAsB64(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = fr.result;
        if (typeof s !== 'string') return reject(new Error('Read failed'));
        var i = s.indexOf(',');
        resolve({ mime: file.type || 'application/octet-stream', dataB64: i >= 0 ? s.slice(i + 1) : s });
      };
      fr.onerror = function () {
        reject(new Error('Could not read file'));
      };
      fr.readAsDataURL(file);
    });
  }

  function updateAttachmentPreview() {
    var prev = el('tutor-attachment-preview');
    if (!prev) return;
    prev.innerHTML = '';
    state.pendingAttachments.forEach(function (a, ix) {
      var chip = document.createElement('span');
      chip.className = 'tutor-attach-chip';
      chip.textContent = a.label + ' ';
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'tutor-attach-remove';
      x.textContent = '×';
      x.addEventListener('click', function () {
        state.pendingAttachments.splice(ix, 1);
        updateAttachmentPreview();
      });
      chip.appendChild(x);
      prev.appendChild(chip);
    });
  }

  function setTutorDrawer(open) {
    state.drawerOpen = !!open;
    var d = el('tutor-drawer');
    var bd = el('tutor-drawer-backdrop');
    if (d) d.classList.toggle('is-open', state.drawerOpen);
    if (bd) {
      bd.classList.toggle('is-visible', state.drawerOpen);
      bd.setAttribute('aria-hidden', state.drawerOpen ? 'false' : 'true');
    }
  }

  function toggleDrawer() {
    setTutorDrawer(!state.drawerOpen);
  }

  function closeTutorDrawer() {
    setTutorDrawer(false);
  }

  function closeTutorHeaderMenu() {
    var menu = el('tutor-header-dropdown');
    var btn = el('tutor-header-more');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function refreshTutorSidebarUser() {
    var av = el('tutor-sidebar-avatar');
    var nm = el('tutor-sidebar-name');
    var meta = el('tutor-sidebar-meta');
    var p = {};
    try {
      p = JSON.parse(localStorage.getItem('striv-profile') || '{}');
    } catch (_) {}
    var user =
      window.strivSync && window.strivSync.getCurrentUser ? window.strivSync.getCurrentUser() : null;
    var display =
      (p.displayName && String(p.displayName).trim()) ||
      (user && user.displayName ? String(user.displayName).trim() : '') ||
      'You';
    if (nm) nm.textContent = display;
    if (av) av.textContent = display.length ? display.charAt(0).toUpperCase() : '?';
    if (meta) meta.textContent = user && user.email ? 'Study hub' : 'Local profile';
  }

  document.addEventListener('DOMContentLoaded', function () {
    state.store = loadStore();
    ensureActive();

    renderChatList();
    renderMessages();
    refreshTutorSidebarUser();

    var newBtn = el('tutor-new-chat-btn');
    if (newBtn) newBtn.addEventListener('click', function () { newChat(true); });

    var drawerT = el('tutor-drawer-toggle');
    if (drawerT) drawerT.addEventListener('click', toggleDrawer);

    var tBack = el('tutor-drawer-backdrop');
    if (tBack) tBack.addEventListener('click', closeTutorDrawer);

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (state.drawerOpen) closeTutorDrawer();
    });

    var tMore = el('tutor-header-more');
    var tDrop = el('tutor-header-dropdown');
    var tExportMenu = el('tutor-dropdown-export');
    if (tMore && tDrop) {
      tMore.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = tDrop.hidden;
        tDrop.hidden = !open;
        tMore.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      document.addEventListener('click', closeTutorHeaderMenu);
      tDrop.addEventListener('click', function (e) {
        e.stopPropagation();
      });
      tDrop.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', closeTutorHeaderMenu);
      });
    }
    if (tExportMenu) {
      tExportMenu.addEventListener('click', function () {
        closeTutorHeaderMenu();
        var b = el('tutor-export-btn');
        if (b) b.click();
      });
    }

    document.querySelectorAll('.tutor-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var m = btn.getAttribute('data-mode');
        if (!m) return;
        state.mode = m;
        document.querySelectorAll('.tutor-mode-btn').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-mode') === m);
        });
      });
    });

    var sendBtn = el('tutor-send-btn');
    if (sendBtn) sendBtn.addEventListener('click', sendMessage);

    var stopBtn = el('tutor-stop-btn');
    if (stopBtn) stopBtn.addEventListener('click', stopGeneration);

    var inp = el('tutor-input');
    if (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });
    }

    var fileEl = el('tutor-file-input');
    if (fileEl) {
      fileEl.addEventListener('change', function () {
        var files = fileEl.files;
        if (!files || !files.length) return;
        Array.from(files).forEach(function (file) {
          readFileAsB64(file).then(function (b64) {
            state.pendingAttachments.push({
              mime: b64.mime,
              dataB64: b64.dataB64,
              label: file.name
            });
            updateAttachmentPreview();
          }).catch(function () {});
        });
        fileEl.value = '';
      });
    }

    var voiceBtn = el('tutor-voice-btn');
    var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    var recognition = null;
    if (SpeechRec && voiceBtn) {
      recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.onresult = function (ev) {
        var tr = '';
        try {
          tr = ev.results[0][0].transcript;
        } catch (_) {}
        var inp = el('tutor-input');
        if (inp && tr) inp.value = (inp.value ? inp.value.trim() + ' ' : '') + tr;
        voiceBtn.setAttribute('aria-pressed', 'false');
      };
      recognition.onerror = function () {
        voiceBtn.setAttribute('aria-pressed', 'false');
      };
      recognition.onend = function () {
        voiceBtn.setAttribute('aria-pressed', 'false');
      };
      voiceBtn.addEventListener('click', function () {
        if (!recognition) return;
        try {
          if (voiceBtn.getAttribute('aria-pressed') === 'true') {
            recognition.stop();
            voiceBtn.setAttribute('aria-pressed', 'false');
            return;
          }
          voiceBtn.setAttribute('aria-pressed', 'true');
          recognition.start();
        } catch (_) {
          voiceBtn.setAttribute('aria-pressed', 'false');
        }
      });
    } else if (voiceBtn) {
      voiceBtn.hidden = true;
      voiceBtn.setAttribute('title', 'Voice input not supported in this browser');
    }

    var exportBtn = el('tutor-export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var chat = getActiveChat();
        if (!chat) return;
        var blob = new Blob([JSON.stringify(chat.messages, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (chat.title || 'chat').replace(/\s+/g, '-') + '.json';
        a.click();
        URL.revokeObjectURL(a.href);
      });
    }

    window.addEventListener('hashchange', function () {
      if ((location.hash || '').replace('#', '') === 'tutor') {
        state.store = loadStore();
        ensureActive();
        renderChatList();
        renderMessages();
        refreshTutorSidebarUser();
      }
    });
    window.addEventListener('striv-auth-change', refreshTutorSidebarUser);
    window.addEventListener('striv-sync-loaded', refreshTutorSidebarUser);
  });

  window.strivStudyChat = {
    openWithPrompt: function (text, mode) {
      if (mode && MODE_PROMPTS[mode]) {
        state.mode = mode;
        document.querySelectorAll('.tutor-mode-btn').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-mode') === mode);
        });
      }
      try {
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', '#tutor');
        } else {
          window.location.hash = 'tutor';
        }
      } catch (_) {
        window.location.hash = 'tutor';
      }
      if (typeof window.strivMembersNavigate === 'function') window.strivMembersNavigate('tutor');
      newChat(false);
      var inp = el('tutor-input');
      if (inp) inp.value = text || '';
      sendMessage();
    }
  };
})();
