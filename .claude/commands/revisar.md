---
description: Revisa as alterações atuais contra os padrões do projeto
---

Use o subagente `revisor` nas alterações atuais (`git diff` e `git diff --staged`; se estiverem vazios, o diff da branch contra `main`).

Mostre os achados por gravidade, com arquivo e linha, e pergunte se quero corrigir os que bloqueiam.
