# Roteiro

Cada etapa é uma sessão do Claude Code (`/etapa N`). Marque como feita ao terminar.

`docs/referencia/logica.js` tem as regras já escritas e testadas num protótipo de código, em JavaScript e em português. Use-o como referência de comportamento: reescreva em TypeScript, com os nomes do glossário e testes.

| etapa                         | depende de | estado |
| ----------------------------- | ---------- | ------ |
| 1. Leitura do TXT e resposta  | -          | [x]    |
| 2. Agendamento e fila         | -          | [x]    |
| 3. Banco e API de palavras    | 1, 2       | [x]    |
| 4. Navegação e tela Importar  | 3          | [x]    |
| 5. Revisão e tela Hoje        | 4          | [x]    |
| 6. Palavras, ajustes e backup | 4          | [x]    |
| 7. Hábito diário              | 5          | [ ]    |
| 8. Publicação                 | 5, 6, 7    | [ ]    |

## 1. Leitura do TXT e resposta

Em `packages/core`: ler e validar o TXT, separar a frase em volta do trecho marcado, conferir a resposta digitada e montar o prompt.

Pronto quando:

- `docs/referencia/aula-2026-12-18.txt` gera 6 palavras sem erro.
- Há teste para campo faltando, dois trechos marcados, campo com acento, cerca de código e linha solta (com o número da linha).
- Há teste para resposta certa, quase e errada.

## 2. Agendamento e fila

Em `packages/core`: agendar com `ts-fsrs` (instalar a 5.4.1, licença MIT, a mesma testada na referência), montar a fila do dia e escrever o prazo em português ("3 dias", "1 mês").

Pronto quando:

- A fila respeita 10 novos por dia e nunca mostra os dois cartões da mesma palavra no mesmo dia.
- Há teste para a virada do dia às 21h e à meia-noite de Fortaleza.
- `now` e `today` chegam por parâmetro.

## 3. Banco e API de palavras

Schema, migração, repositórios e rotas de importar, listar, editar e excluir palavras.

Pronto quando:

- Reimportar uma palavra com "atualizar" mantém o progresso.
- A importação é atômica: ou grava tudo, ou nada.
- Dado de outro usuário responde 404.

## 4. Navegação e tela Importar

Moldura com as três telas (Hoje, Palavras, Importar), rotas em português e botão de copiar o prompt. Tela Importar com colar, escolher arquivo, prévia e confirmação.

Pronto quando:

- O prompt pode ser copiado de qualquer tela, menos na revisão.
- A prévia separa novas, repetidas e com erro.
- Funciona em 375 px e 1280 px.

## 5. Revisão e tela Hoje

Leia o cartão do banco com `CardScheduleSchema`: um `dueAt` inválido faria o cartão sumir da fila.

API da fila, resposta e desfazer. Tela de revisão com os dois tipos de cartão, áudio e as quatro notas. Tela Hoje com os cartões pendentes.

Pronto quando:

- Uma revisão inteira funciona só com o teclado.
- Desfazer devolve o cartão ao estado anterior.
- Sem voz em inglês no aparelho, a tela avisa e a revisão continua.

## 6. Palavras, ajustes e backup

A tela Palavras já lista as palavras. Faltam busca, edição, exclusão com confirmação, limite de cartões novos e backup em JSON, com restauração.

Pronto quando:

- Um backup baixado pode ser restaurado num banco vazio, com o progresso.

## 7. Hábito diário

Checkbox, tipo, título ou link e a semana, na tela Hoje. A tabela `habit_days` já existe e já entra no backup.

Pronto quando:

- O checkbox zera à meia-noite de Fortaleza e o histórico da semana continua.

## 8. Publicação

Meça o tempo de CPU do backup no Worker publicado: o plano gratuito limita a 10 ms por requisição, e 3.000 respostas já custam uns 13 ms de leitura e validação num Mac. Se passar, reduza o arquivo; o `previousSchedule` de cada resposta é a maior parte.

Antes, decida o login (`docs/ARQUITETURA.md`, "Decisões pendentes"). Os comandos com `remote` e o deploy só rodam com aprovação do Gabriel.

1. Entre com `pnpm --filter @flashcards/web exec wrangler login`.
2. Crie o banco com `pnpm --filter @flashcards/web exec wrangler d1 create flashcards` e copie o `database_id` para `apps/web/wrangler.json`.
3. Rode `db:migrate:remote` e `db:user:remote` com o e-mail real.
4. Publique com `pnpm --filter @flashcards/web run deploy`. Sem o Access configurado, a API responde 401.
5. No painel da Cloudflare, em Workers & Pages, abra o Worker, vá em Settings > Domains & Routes e ative o Cloudflare Access. Libere só o seu e-mail.
6. Copie o domínio do time e o AUD para `ACCESS_TEAM_DOMAIN` e `ACCESS_AUD`, em `apps/web/wrangler.json`, e publique de novo.

Pronto quando:

- Entrar com o e-mail liberado abre o app no celular e no computador, com o mesmo progresso.
- Um e-mail não liberado não entra.
- O manifest tem ícones e o app pode ser instalado na tela inicial.
