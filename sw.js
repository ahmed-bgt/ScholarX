var CACHE_NAME = 'scholarx-v8';
var urlsToCache = [
  'members.html',
  'Index.html',
  'waitlist-avatar-1.jpg',
  'waitlist-avatar-2.jpg',
  'waitlist-avatar-3.jpg',
  'styles.css',
  'index-landing.css',
  'script.js',
  'members-home.js',
  'coach.js',
  'scholarx logo white.png',
  'favicon-32.png',
  'favicon-192.png',
  'favicon-512.png',
  'apple-touch-icon.png'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache) {
        return cache.addAll(urlsToCache);
      })
      .catch(function() {})
  );
  self.skipWaiting();
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  var url;
  try {
    url = new URL(req.url);
  } catch (_) {
    url = { pathname: '' };
  }
  if (url.pathname.indexOf('/.netlify/functions/') === 0) {
    event.respondWith(fetch(req));
    return;
  }
  if (
    /study-ai\.js$|study-chat\.js$|study-tools\.js$|study-players\.css$|grade-tracker\.js$|quiz-player\.html$|flash-player\.html$|presentation-output\.html$|essay-check-output\.html$|mindmap-output\.html$|study-text-output\.html$|cheat-sheet-output\.html$|timeline-output\.html$|charts-output\.html$|pomodoro\.html$|study-with-me\.html$/i.test(
      url.pathname
    )
  ) {
    event.respondWith(fetch(req));
    return;
  }
  event.respondWith(
    caches.match(req)
      .then(function(response) {
        if (response) return response;
        return fetch(req);
      })
      .catch(function() {})
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.map(function(key) {
        if (key !== CACHE_NAME) return caches.delete(key);
      }));
    })
  );
  self.clients.claim();
});
