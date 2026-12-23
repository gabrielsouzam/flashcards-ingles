# Flashcards de inglês

App pessoal de flashcards para as palavras das aulas de inglês. As regras do projeto estão em `CLAUDE.md` e em `docs/`.

## Primeira vez

Na raiz do projeto, ative os comandos do Claude Code. A pasta `.claude` só pode ser criada por você, então ela veio em `docs/claude-code`:

```sh
mv docs/claude-code .claude
```

Precisa do Node 22.22 ou mais novo e do pnpm 10.

```sh
pnpm install
cp apps/web/.dev.vars.example apps/web/.dev.vars
pnpm --filter @flashcards/web db:migrate:local
USER_EMAIL=dev@local.test USER_NAME=Gabriel pnpm --filter @flashcards/web db:user:local
pnpm check
pnpm dev
```

Abra o endereço que aparecer no terminal. A tela Hoje deve mostrar "Tudo pronto, Gabriel.".

O `DEV_EMAIL` do `.dev.vars` precisa ser o mesmo e-mail do `db:user:local`. Ele só vale no `pnpm dev`.

## Desenvolver com o Claude Code

Abra o Claude Code nesta pasta e rode `/etapa 1`. Cada etapa de `docs/ROTEIRO.md` é uma sessão. `/revisar` confere as alterações contra os padrões do projeto.

## Publicar

Veja a etapa 8 de `docs/ROTEIRO.md`.
