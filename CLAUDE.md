# Flashcards de inglês

App pessoal do Gabriel para praticar as palavras que geram dúvida nas aulas de inglês. Ele importa um TXT gerado fora do sistema por uma IA, revisa os cartões com repetição espaçada (FSRS) e marca todo dia se consumiu um vídeo ou podcast em inglês. Funciona no celular e no computador, com progresso sincronizado e custo zero.

Estado atual: a base, as regras (leitura do TXT, agendamento e fila, em `packages/core`), o banco com a API de palavras, a navegação, a tela Importar, a revisão, a tela Hoje, a edição de palavras, os ajustes, o backup e o hábito diário. Falta publicar. As funcionalidades entram pelas etapas de `docs/ROTEIRO.md`, uma por sessão (`/etapa N`).

## Estrutura

```
apps/web/              um único Worker da Cloudflare: interface e API no mesmo deploy
  src/client/          React
    features/<nome>/   telas, componentes e hooks de uma área (today, review, import, words, settings)
    components/ui/     componentes genéricos, sem regra do domínio
    lib/               cliente da API e utilitários
  src/worker/          Hono, em /api/*
    routes/            uma rota por recurso, fina
    services/          junta repositório e regras do core, quando a rota não basta
    auth/              login
    db/                schema, migrações e repositórios
packages/core/         regras de negócio e contratos Zod, TypeScript puro
packages/config/       tsconfig, ESLint e Prettier
docs/                  produto, arquitetura, design, padrões e roteiro
```

## Comandos

```
pnpm dev                                         sobe interface e API
pnpm check                                       formatação, tipos, lint, testes e build
pnpm test | pnpm lint | pnpm typecheck           cada verificação separada
pnpm format                                      formata tudo
pnpm --filter @flashcards/web db:generate --name <nome>   gera uma migração a partir do schema
pnpm --filter @flashcards/web db:migrate:local   aplica as migrações no banco local
```

## Leia antes de mexer

- `docs/PRODUTO.md`: escopo, regras e formato do TXT
- `docs/ARQUITETURA.md`: camadas, dados, login e decisões pendentes
- `docs/DESIGN-SYSTEM.md`: tokens e componentes
- `docs/PADROES.md`: nomes, glossário, testes e commits

## Regras que valem sempre

1. Regra de negócio fica em `packages/core`, como função pura com teste. Componente e rota só chamam.
2. Código em inglês, inclusive nomes de arquivo, seguindo o glossário de `docs/PADROES.md`. Ficam em português os textos da interface, as rotas, os campos do TXT, os comentários, as descrições de teste, a documentação e os commits.
3. Antes de criar um componente ou função, procure um parecido em `components/ui`, `lib` ou `packages/core`. Reaproveite quando a regra for a mesma, e não crie abstração para um uso só.
4. Nenhuma IA roda no sistema, e nada nele pode ter custo. A pronúncia usa a voz do aparelho.
5. "Hoje" é sempre `toLocalDate(new Date())`. O Worker roda em UTC: não use `getDate()` nem `getDay()`.
6. Toda consulta a dados do usuário filtra por `user_id`.
7. Dependência nova precisa de justificativa. Confira a versão com `pnpm view` e não troque de major sem pedir.
8. Não leia nem mostre `.dev.vars`. Publicar, migrar o banco remoto e enviar para o GitHub só com pedido explícito.
9. Ao terminar, rode `pnpm check` e atualize o documento em `docs/` que ficou desatualizado.
