# Design system

O visual vem do protótipo aprovado (`docs/referencia/prototipo.dc.html`): azul de caneta para ações e marca-texto para o trecho estudado. Só existe tema claro.

## Tokens

Definidos no `@theme` de `apps/web/src/client/styles/globals.css` e usados como classes do Tailwind (`bg-primary`, `text-fg-muted`). Não escreva cor solta no componente.

| token                                      | uso                                                  |
| ------------------------------------------ | ---------------------------------------------------- |
| `bg`, `surface`, `surface-hover`           | fundo da página, painéis e hover de botão secundário |
| `border`, `border-subtle`, `border-strong` | painéis, divisórias de lista e campos                |
| `fg`, `fg-muted`                           | texto principal e secundário                         |
| `primary`, `on-primary`                    | ação principal e texto sobre ela                     |
| `chrome`, `chrome-hover`, `chrome-active`  | barra de navegação                                   |
| `highlight-recognize`, `highlight-produce` | marca-texto amarelo (entender) e verde (produzir)    |
| `success`, `danger`                        | resposta certa e erro                                |

Fonte: Atkinson Hyperlegible Next. Texto base de 17 px. Raio de 12 px em botões (`rounded-xl`) e 20 px em painéis.

## Layout

- O corte é a variante `desktop:`, a partir de 761 px.
- Até 760 px: cabeçalho com o botão de copiar o prompt e navegação embaixo.
- Acima disso: barra lateral azul de 248 px, com navegação e o botão do prompt.
- Durante a revisão, a navegação some.

## Componentes

Em `components/ui`: `Button` (`primary`, `outline`, `danger`, `highlight`), `TextField` (campo de uma linha com rótulo e erro), `ButtonLink` (navegação com aparência de botão) e `ErrorMessage` (com "Tentar de novo" opcional). Em `components`: `CopyPromptButton`, `SessionExpiredNotice` (login vencido) e `MarkedSentence` (frase com o trecho em marca-texto ou uma lacuna). Em `components/layout`: `AppShell` (moldura) e `Page` (título e margens de uma tela).

Classes próprias, em `globals.css`: `panel`, `field`, `mark` (marca-texto), `mark-drawn` (o traço aparece riscado) e `chrome` (barras azuis). Ao criar um componente compartilhado, inclua-o aqui. Um componente nasce na feature e sobe para `components/ui` quando uma segunda feature precisar dele.

## Acessibilidade

- Alvo de toque de pelo menos 44 px e foco visível.
- `button` para ação e `a` para navegação. `aria-label` em botão só com ícone.
- Texto em inglês com `lang="en"`, para o leitor de tela pronunciar certo.
- Certo e errado nunca só pela cor.
- Lista com `role="list"`, porque o Tailwind tira os marcadores.
- A revisão funciona só com o teclado: Enter mostra a resposta, o foco vai para a nota sugerida e as teclas de 1 a 4 dão a nota.
- Exclusão pede confirmação na própria tela, com o foco em Cancelar.
- Respeite `prefers-reduced-motion`.
