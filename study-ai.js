/**
 * Shared Gemini client for Study Tutor & Tools.
 * - Production: same-origin Netlify function `/.netlify/functions/gemini` (server holds GEMINI_API_KEY).
 * - Override: set window.SCHOLARX_GEMINI_PROXY_BASE (or legacy STRIV_GEMINI_PROXY_BASE) before this script.
 * - Local static dev (e.g. Live Server): no default proxy — optional Profile key, or `netlify dev` on :8888.
 */
(function () {
  var GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';

  function shouldUseDefaultSameOriginProxy() {
    if (typeof window === 'undefined' || !window.location) return false;
    if (window.location.protocol === 'file:') return false;
    var host = (window.location.hostname || '').toLowerCase();
    var port = String(window.location.port || '');
    var isLanIp =
      /^192\.168\./.test(host) ||
      /^10\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    var isLocalhost = host === 'localhost' || host === '127.0.0.1';
    var isNetlifyDev = isLocalhost && port === '8888';
    if (isLanIp && !isNetlifyDev) return false;
    if (isLocalhost && !isNetlifyDev) return false;
    return true;
  }

  function proxyBase() {
    if (typeof window === 'undefined') return '';
    var b = window.SCHOLARX_GEMINI_PROXY_BASE || window.STRIV_GEMINI_PROXY_BASE;
    if (b) return String(b).replace(/\/$/, '');
    if (shouldUseDefaultSameOriginProxy()) {
      return '/.netlify/functions/gemini';
    }
    return '';
  }

  function readProfile() {
    try {
      var raw = localStorage.getItem('striv-profile');
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function getCredentials() {
    var p = readProfile();
    var keyInput = document.getElementById('profile-gemini-key');
    var modelSelect = document.getElementById('profile-gemini-model');
    var key = '';
    var model = 'gemini-2.5-flash';
    if (keyInput && keyInput.value.trim()) key = keyInput.value.trim();
    else key = (p.geminiKey || '').trim();
    if (modelSelect && modelSelect.value) model = modelSelect.value.trim();
    else if (p.geminiModel) model = String(p.geminiModel).trim();
    return { key: key, model: model };
  }

  function partsFromUserMessage(text, attachments) {
    var parts = [];
    if (Array.isArray(attachments)) {
      attachments.forEach(function (a) {
        if (!a || !a.mime || !a.dataB64) return;
        parts.push({ inline_data: { mime_type: a.mime, data: a.dataB64 } });
      });
    }
    if (text) parts.push({ text: text });
    if (!parts.length) parts.push({ text: ' ' });
    return parts;
  }

  /**
   * @param {Array<{role:string,parts:object[]}>} contents Gemini chat turns (user/model)
   * @param {{systemInstruction?:string,temperature?:number,signal?:AbortSignal}} opts
   * @returns {Promise<string>}
   */
  function generate(contents, opts) {
    opts = opts || {};
    var cred = getCredentials();
    var useProxy = !!proxyBase();
    if (!useProxy && !cred.key) {
      return Promise.reject(
        new Error(
          'AI is not available here yet. Deploy on Netlify with GEMINI_API_KEY set, or run `netlify dev` (port 8888).'
        )
      );
    }
    var model = cred.model.replace(/^models\//, '');

    var body = {
      contents: contents,
      generationConfig: {
        temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.7,
        maxOutputTokens: 8192
      }
    };

    if (opts.systemInstruction) {
      body.systemInstruction = { parts: [{ text: opts.systemInstruction }] };
    }

    var url;
    var reqBody;
    if (useProxy) {
      url = proxyBase();
      reqBody = JSON.stringify({
        model: model,
        contents: body.contents,
        generationConfig: body.generationConfig,
        systemInstruction: body.systemInstruction
      });
    } else {
      url = GEMINI_BASE + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(cred.key);
      reqBody = JSON.stringify(body);
    }

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: reqBody,
      signal: opts.signal || undefined
    })
      .then(function (res) {
        return res.text().then(function (raw) {
          var trimmed = (raw || '').trim();
          if (!trimmed) {
            var emptyHint = !res.ok
              ? 'Server returned an empty body (HTTP ' + res.status + ').'
              : 'Empty response from AI. Check the model name or server configuration (GEMINI_API_KEY on Netlify).';
            throw new Error(emptyHint);
          }
          var json;
          try {
            json = JSON.parse(trimmed);
          } catch (_) {
            var preview = trimmed.length > 160 ? trimmed.slice(0, 160) + '…' : trimmed;
            throw new Error(
              'Response was not valid JSON (HTTP ' + res.status + '). Confirm the AI function URL and that GEMINI_API_KEY is set on the server. Preview: ' +
                preview
            );
          }
          if (!res.ok) {
            var errObj = json && json.error;
            var msg =
              (errObj && errObj.message) ||
              (typeof errObj === 'string' ? errObj : '') ||
              res.statusText ||
              'Request failed';
            throw new Error(msg);
          }
          var text = '';
          try {
            var c = json.candidates && json.candidates[0];
            var cc = c && c.content && c.content.parts;
            if (Array.isArray(cc)) {
              cc.forEach(function (pt) {
                if (pt && pt.text) text += pt.text;
              });
            }
          } catch (_) {}
          return text || '(No response text)';
        });
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') throw err;
        throw err instanceof Error ? err : new Error(String(err));
      });
  }

  window.strivStudyAI = {
    getCredentials: getCredentials,
    generate: generate,
    partsFromUserMessage: partsFromUserMessage,
    STUDY_STATS_KEY: 'striv-study-stats',
    usesServerProxy: function () {
      return !!proxyBase();
    },
    getProxyBase: function () {
      return proxyBase();
    }
  };

  function bumpStudyStat(field, amount) {
    amount = amount || 1;
    var o = {};
    try {
      o = JSON.parse(localStorage.getItem(window.strivStudyAI.STUDY_STATS_KEY) || '{}');
    } catch (_) {}
    o[field] = (parseInt(o[field], 10) || 0) + amount;
    o.lastActive = new Date().toISOString().slice(0, 10);
    try {
      localStorage.setItem(window.strivStudyAI.STUDY_STATS_KEY, JSON.stringify(o));
    } catch (_) {}
    try {
      window.dispatchEvent(new CustomEvent('striv-study-stats-updated'));
    } catch (_) {}
  }

  window.strivStudyAI.bumpSessionCount = function () {
    bumpStudyStat('sessions', 1);
  };
  window.strivStudyAI.bumpMessageCount = function () {
    bumpStudyStat('messages', 1);
  };
})();
