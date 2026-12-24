# Arquitetura

## Camadas

```
src/client  --HTTP-->  src/worker  -->  D1
     \                    /
      `-> packages/core <-'
```

- **`packages/core`**: regras e schemas Zod dos contratos da API. Não importa React, Hono, Node nem Drizzle. Data atual e aleatoriedade chegam por parâmetro.
- **`src/worker`**: a rota valida a entrada com o schema, chama o repositório e o core, e responde. Quando a rota junta várias consultas com regras do core, isso fica num serviço (`services`), como a revisão. Só os repositórios (`db/repositories`) consultam o banco. Toda resposta de erro é `{ message }` em português, pronta para a tela.
- **`src/client`**: `App` -> `features` -> `components` e `lib` -> `@flashcards/core`. Uma feature não importa de outra; de fora dela, só se usa o `index.ts`. Toda chamada à API passa por `request` (`lib/api/client.ts`), que valida a resposta; `useRequest` busca o dado de uma tela e `useAction` cuida de uma gravação (uma por vez, com o erro). As rotas usam `wouter`, e os caminhos ficam em `lib/paths.ts`.

O lint verifica essas regras (`apps/web/eslint.config.js`), e `eslint.config.test.ts` testa o lint. Feature nova entra na lista `FEATURES`.

Interface e API ficam no mesmo Worker de propósito: um deploy, um domínio e uma regra de login. O client nunca importa do worker, porque os tipos do navegador e do Worker entram em conflito; o que é comum vai para o core.

## Datas

- Datas do domínio são texto `YYYY-MM-DD` no fuso de Fortaleza. Instantes são texto em UTC.
- `docs/referencia/logica.js` usa a data local do navegador. No Worker isso daria UTC, e o dia viraria às 21h. Por isso a fila e o agendamento, em `packages/core`, recebem `now` e `today` por parâmetro.
- O `ts-fsrs` também conta os dias em UTC. `scheduler.ts` corrige isso com as datas locais do cartão; não chame a biblioteca direto. Aprendizado que atravessa a meia-noite conta como a mesma sessão.

## Dados

Além de `users`, em `src/worker/db/schema.ts`:

| tabela       | guarda                                                                                                                                                |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `words`      | palavra, tradução, frase, tradução da frase, nota, data e tema da aula                                                                                |
| `cards`      | um por palavra e tipo (`recognize`, `produce`): estado do FSRS, vencimento, dia de introdução e da última revisão (`CardSchedule`, em `scheduler.ts`) |
| `reviews`    | cada resposta, com o estado anterior do cartão, para desfazer e para estatísticas futuras                                                             |
| `habit_days` | um por usuário e data: tipo (`video`, `podcast`) e título ou link                                                                                     |
| `settings`   | cartões novos por dia                                                                                                                                 |

`words`, `habit_days` e `settings` têm `user_id`. O dono de `cards` e `reviews` é o da palavra: consulte sempre junto com `words`. A linha de `cards` nasce na primeira resposta. Excluir a palavra exclui os dois.

O plano gratuito do D1 aceita 100 parâmetros por comando e 50 consultas por requisição (um `batch` conta como uma); o que precisa ser atômico vai num `batch`.

A mesma palavra pode existir duas vezes, com sentidos diferentes: não crie índice único por palavra.

## Rotas de palavras

| rota                          | faz                                                   |
| ----------------------------- | ----------------------------------------------------- |
| `GET /api/palavras`           | lista, com o vencimento de cada cartão                |
| `POST /api/palavras/importar` | cria ou, com `existingWordId`, atualiza; tudo ou nada |
| `PUT /api/palavras/:id`       | edita o conteúdo                                      |
| `DELETE /api/palavras/:id`    | exclui                                                |

## Rotas da revisão

| rota                                | faz                                                                    |
| ----------------------------------- | ---------------------------------------------------------------------- |
| `GET /api/revisao`                  | próximo cartão, com o prazo de cada nota, e quantos faltam             |
| `POST /api/revisao/respostas`       | grava a nota e devolve a sessão atualizada                             |
| `DELETE /api/revisao/respostas/:id` | desfaz, se for a última resposta do cartão, e devolve a sessão com ele |

A fila é montada de novo a cada pedido; a tela não guarda uma cópia. A resposta leva o `reps` do cartão mostrado: se ele já mudou em outra aba, a API responde 409 e a tela recarrega; repetir a mesma nota só confirma a que foi gravada. A checagem vem antes da gravação, fora da transação: duas abas no mesmo instante ainda poderiam gravar duas respostas.

## Rotas do hábito

| rota                               | faz                                             |
| ---------------------------------- | ----------------------------------------------- |
| `GET /api/habito`                  | o dia atual e os dias cumpridos na semana       |
| `PUT` e `DELETE /api/habito/:data` | marca, muda ou desmarca hoje e devolve a semana |

A data vai na URL para uma tela aberta desde ontem não marcar o dia errado: se ela não for hoje, a API responde 409. No client, `useDailyRefresh` busca de novo ao voltar à página e quando o dia vira.

## Rotas de ajustes e backup

| rota                         | faz                                                             |
| ---------------------------- | --------------------------------------------------------------- |
| `GET` e `PUT /api/ajustes`   | cartões novos por dia, de 1 a 100                               |
| `GET /api/backup`            | tudo do usuário: palavras, cartões, respostas, hábito e ajustes |
| `POST /api/backup/restaurar` | grava o arquivo, tudo ou nada; 409 se a conta já tiver palavras |

O arquivo segue `BackupSchema` e não leva ids nem o usuário. Dado novo do usuário precisa entrar no schema, na leitura e na restauração (`repositories/backup.ts`); se o formato antigo deixar de servir, suba o `version`. As linhas vão em JSON, 500 por comando, para caber nos limites do D1.

## Login

A base segue o que o Carga já faz: Cloudflare Access na frente do Worker, com código enviado por e-mail. O Access manda um JWT em `Cf-Access-Jwt-Assertion`; o Worker o valida e procura o e-mail em `users`.

- Só `/api/saude` é aberta. Rotas novas entram depois do `authenticate` em `src/worker/app.ts`.
- 401: sem token, token inválido ou Access não configurado. 403: e-mail sem usuário.
- No `pnpm dev` não existe Access, e o usuário é o `DEV_EMAIL`. Todo build desliga esse atalho (`__DEV_LOGIN__`, no `vite.config.ts`).

## Decisões pendentes

| decisão | na base                                  | alternativa                                                                                  |
| ------- | ---------------------------------------- | -------------------------------------------------------------------------------------------- |
| Login   | Cloudflare Access com código por e-mail  | Login com Google. Dá para ligar o Google como provedor no próprio Access, sem mudar o código |
| Banco   | D1, o mesmo tipo de banco do Carga       | Nenhuma em avaliação                                                                         |
| GitHub  | Só a verificação automática em `.github` | Falta criar o repositório                                                                    |

Com o Access, a tela de login é a da Cloudflare. A tela de entrar do protótipo, com e-mail e senha, não seria construída.
