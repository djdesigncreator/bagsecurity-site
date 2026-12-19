/* Service worker do painel.

   Guarda só a casca — HTML, manifesto e ícones. Os dados nunca
   são guardados: um painel de administração que mostrasse
   números de ontem como se fossem de agora era pior do que não
   abrir de todo. */

const CASCA = 'bs-admin-v1';
const FICHEIROS = ['./', './index.html', './manifest.json', './icone-192.png', './icone-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CASCA)
      .then(function (c) { return c.addAll(FICHEIROS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.filter(function (n) { return n !== CASCA; })
        .map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const pedido = e.request;

  /* Tudo o que vai ao container passa directo. Sem rede, falha
     — e é isso que deve acontecer. */
  if (pedido.method !== 'GET' || pedido.url.indexOf('/admin-') !== -1 ||
      pedido.url.indexOf('onrender.com') !== -1 ||
      pedido.url.indexOf('supabase.co') !== -1) {
    return;
  }

  /* A casca: da rede primeiro, do guardado se a rede faltar. */
  e.respondWith(
    fetch(pedido).then(function (resposta) {
      if (resposta && resposta.ok && pedido.url.startsWith(self.location.origin)) {
        const copia = resposta.clone();
        caches.open(CASCA).then(function (c) { c.put(pedido, copia); });
      }
      return resposta;
    }).catch(function () {
      return caches.match(pedido).then(function (achado) {
        return achado || caches.match('./index.html');
      });
    })
  );
});
