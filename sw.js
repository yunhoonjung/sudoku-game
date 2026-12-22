'use strict';

/**
 * @file sw.js
 * @description 클레이 퍼즐 스튜디오 Phase 2 오프라인 PWA 서비스 워커.
 * 동일 오리진 GET 요청에 Cache-First 전략을 적용하고, 오프라인 폴백으로 `./index.html`을 제공합니다.
 */

var CACHE_NAME = 'clay-puzzle-studio-v7';
var PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './sw.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(PRECACHE_URLS).catch(function () {
        return Promise.all(PRECACHE_URLS.map(function (url) {
          return fetch(new Request(url, { cache: 'reload' })).then(function (response) {
            if (response && response.ok) {
              return cache.put(url, response);
            }
            return null;
          }).catch(function () {
            return null;
          });
        }));
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) {
          return caches.delete(key);
        }
        return null;
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (!request || request.method !== 'GET') {
    return;
  }

  var url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }

  if (url.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) {
        return cached;
      }

      return fetch(request).then(function (networkResponse) {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          var copy = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy).catch(function () {});
          }).catch(function () {});
        }
        return networkResponse;
      }).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true }).then(function (fallback) {
          if (fallback) {
            return fallback;
          }
          return caches.match('./', { ignoreSearch: true });
        });
      });
    })
  );
});

self.addEventListener('message', function (event) {
  if (!event.data) {
    return;
  }
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data.type === 'PING' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ type: 'PONG', cache: CACHE_NAME });
  }
});
