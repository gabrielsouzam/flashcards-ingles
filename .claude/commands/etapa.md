---
description: Executa uma etapa do roteiro (docs/ROTEIRO.md)
argument-hint: <número da etapa>
---

Execute a etapa $ARGUMENTS de `docs/ROTEIRO.md`.

1. Leia `CLAUDE.md`, a etapa no roteiro e os documentos de `docs/` ligados a ela. Se faltar uma etapa da qual ela depende, pare e me avise.
2. Apresente um plano: arquivos, dependências novas e decisões que são minhas. Espere minha aprovação.
3. Implemente seguindo `docs/PADROES.md`. Regra de negócio começa pelo teste, em `packages/core`.
4. Rode `pnpm check` e corrija até passar.
5. Use o subagente `revisor` no diff e corrija o que ele apontar em "Bloqueia".
6. Confira cada item do "Pronto quando" e marque a etapa como feita no roteiro.
7. Responda em poucas linhas: o que foi feito, o que eu devo conferir no navegador e o que ficou pendente. Commit só se eu pedir.
