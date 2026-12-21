/* Service worker do Bag Security — raiz do site.

   Vive aqui, e não dentro de /dashboard/, por uma razão
   prática: o âmbito de um service worker é a pasta onde ele
   está. Com ele em /dashboard/, tudo o resto do site — o
   login, o pagamento, uma partilha — ficava de fora, e o
   Chrome acendia a barra de endereço dentro da aplicação
   instalada para avisar que tinha saído da app. Na raiz, o
   âmbito é o site inteiro e a barra desaparece.

   Guarda só a casca: HTML, manifesto e ícones. Nunca guarda
   respostas da API. Um painel que mostrasse os ficheiros de
   ontem como se fossem de agora seria pior do que não abrir. */

const CASCA = 'bs-casca-v3';

const FICHEIROS = [
  '/',
  '/login',
  '/dashboard/',
  '/manifest.json',
  '/dashboard/icone-192.png',
  '/dashboard/icone-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CASCA)
      /* Um falhado não pode deitar abaixo a instalação toda —
         addAll é tudo-ou-nada, por isso vão um a um. */
      .then(function (c) {
        return Promise.all(FICHEIROS.map(function (f) {
          return c.add(f).catch(function () {});
        }));
      })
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

  /* Tudo o que vai ao container ou ao Supabase passa directo.
     Sem rede, falha — e é isso que deve acontecer. */
  if (pedido.method !== 'GET' ||
      pedido.url.indexOf('onrender.com') !== -1 ||
      pedido.url.indexOf('supabase.co') !== -1 ||
      pedido.url.indexOf('b-cdn.net') !== -1 ||
      pedido.url.indexOf('/admin') !== -1) {
    return;
  }

  if (!pedido.url.startsWith(self.location.origin)) return;

  /* Da rede primeiro, do guardado se a rede faltar.

     As páginas vão com cache:'reload' de propósito. Sem isso,
     o fetch aqui dentro serve-se do cache HTTP do browser —
     e o alojamento manda guardar durante dez minutos. O
     efeito é feio: uma correcção publicada demora a chegar e,
     pior, o service worker volta a arquivar a versão velha,
     prolongando-a. Os ficheiros fixos podem usar o cache à
     vontade; o HTML, não. */
  const aPagina = pedido.mode === 'navigate' || pedido.destination === 'document';

  e.respondWith(
    fetch(aPagina ? new Request(pedido.url, {
      cache: 'reload', credentials: 'same-origin', redirect: 'follow'
    }) : pedido).then(function (resposta) {
      if (resposta && resposta.ok && resposta.type === 'basic') {
        const copia = resposta.clone();
        caches.open(CASCA).then(function (c) { c.put(pedido, copia); });
      }
      return resposta;
    }).catch(function () {
      return caches.match(pedido).then(function (achado) {
        if (achado) return achado;
        /* Navegação sem rede e sem cópia: devolve a página de
           entrada, que é melhor do que o dinossauro. */
        if (pedido.mode === 'navigate') return caches.match('/dashboard/');
        return Response.error();
      });
    })
  );
});

/* ---------- notificações ----------
   O corpo vem cifrado do servidor e chega aqui já aberto pelo
   browser. Se vier estragado ou vazio, mostramos algo neutro
   em vez de rebentar — uma notificação em branco é melhor do
   que um erro silencioso que o utilizador nunca vê. */

self.addEventListener('push', function (e) {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (erro) { d = {}; }

  const titulo = d.titulo || 'Bag Security';
  const opcoes = {
    body:    d.texto || '',
    icon:    '/dashboard/icone-192.png',
    badge:   '/dashboard/icone-192.png',
    tag:     d.marca || 'bs',
    renotify: !!d.marca,
    data:    { url: d.url || '/dashboard/' },
    lang:    'pt-MZ'
  };

  e.waitUntil(self.registration.showNotification(titulo, opcoes));
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  const destino = (e.notification.data && e.notification.data.url) || '/dashboard/';

  /* Se a app já estiver aberta, salta para ela em vez de abrir
     uma segunda janela. */
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(function (janelas) {
        for (let i = 0; i < janelas.length; i++) {
          const j = janelas[i];
          if (j.url.indexOf(self.location.origin) === 0 && 'focus' in j) {
            if ('navigate' in j) { j.navigate(destino).catch(function () {}); }
            return j.focus();
          }
        }
        if (self.clients.openWindow) return self.clients.openWindow(destino);
      })
  );
});
