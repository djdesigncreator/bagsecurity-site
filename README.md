# bagsecurity-site

As páginas públicas do [Bag Security](https://bag-security.com).
Servidas por GitHub Pages. Só HTML, CSS e JavaScript — sem compilação.

O backend vive noutro repositório, `bagsecurity-proxy`, que é privado.

## Estrutura

| Endereço | Ficheiro | O que é |
|---|---|---|
| `/` | `index.html` | Landing |
| `/login.html` | `login.html` | Entrar, criar conta, recuperar password |
| `/dashboard/` | `dashboard/index.html` | A aplicação |
| `/admin/` | `admin/index.html` | Painel de administração |

Os nomes das pastas **não são arbitrários**:

- O login manda quem entra para `/dashboard` (`CFG.DEPOIS` no `login.html`).
- A app e o painel voltam para `../login.html`.

Mudar `dashboard/` de nome parte o login; mudar `login.html` de sítio
parte os dois. Se tiver mesmo de mudar, acerte os três sítios.

## O que não está aqui

Nenhum segredo. A chave do Supabase no `login.html` é a *publishable*,
pública por desenho. O painel de administração é protegido do lado do
servidor: abrir o HTML não dá acesso a nada sem uma conta com `is_admin`.

## PWA

`dashboard/` e `admin/` instalam-se no telemóvel. Cada um tem o seu
`manifest.json` e `sw.js`, com caminhos relativos — por isso as pastas
podem mudar de sítio sem partir a instalação.

O service worker guarda só a casca (HTML, manifesto, ícones). Dados
nunca: um painel a mostrar números de ontem como se fossem de agora
seria pior do que não abrir.

Ao publicar uma versão nova, suba o nome da cache (`CASCA`) no `sw.js`,
senão quem já instalou continua a ver a antiga.

## Domínio

O `CNAME` aponta para `bag-security.com`. O DNS está na Cloudflare.
