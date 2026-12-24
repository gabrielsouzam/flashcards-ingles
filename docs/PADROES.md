# Padrões de código

Adaptados dos padrões do projeto LR Multimarcas, só com o que cabe num app deste tamanho.

## Nomes

| o quê               | padrão                               | exemplo             |
| ------------------- | ------------------------------------ | ------------------- |
| componente          | PascalCase, arquivo com o mesmo nome | `TodayScreen.tsx`   |
| hook                | `use` + PascalCase                   | `useRequest.ts`     |
| outros arquivos     | kebab-case                           | `lesson-parser.ts`  |
| função              | camelCase com verbo                  | `parseLesson`       |
| booleano            | `is`, `has`, `can`, `should`         | `isRevealed`        |
| constante de módulo | UPPER_SNAKE                          | `DEFAULT_TIME_ZONE` |
| pasta               | kebab-case                           | `features/words`    |
| tabela e coluna     | snake_case, tabela no plural         | `words.lesson_date` |
| teste               | ao lado do arquivo, `.test.ts(x)`    | `dates.test.ts`     |

Sem abreviações obscuras.

## Idioma e glossário

Código em inglês, incluindo arquivos, pastas, tabelas e chaves de JSON. Em português: textos da interface, rotas (`/importar`, `/api/palavras`), campos do TXT, comentários, descrições de teste, documentação e commits.

Termo novo entra aqui antes de entrar no código.

| português                 | inglês                               |
| ------------------------- | ------------------------------------ |
| palavra                   | word (o texto em inglês é `term`)    |
| tradução                  | translation                          |
| frase, frase em português | sentence, sentenceTranslation        |
| trecho marcado, lacuna    | target, gap                          |
| nota (dica)               | note                                 |
| linha solta               | strayLine                            |
| aula, data e tema da aula | lesson, lessonDate, lessonTopic      |
| cartão                    | card                                 |
| entender, produzir        | `recognize`, `produce`               |
| revisão, fila             | review, queue                        |
| Errei/Difícil/Bom/Fácil   | rating: `again`/`hard`/`good`/`easy` |
| resposta digitada         | answer                               |
| certo, quase, errado      | `correct`, `almost`, `wrong`         |
| pular                     | `skipped`                            |
| desfazer                  | undo                                 |
| sessão de revisão         | reviewSession                        |
| próxima revisão           | nextReviewOn                         |
| cartões novos por dia     | newCardsPerDay                       |
| vencimento, prazo         | dueAt, interval                      |
| agendamento               | schedule                             |
| dia de introdução         | introducedOn                         |
| aprendizado, reaprender   | `learning`, `relearning`             |
| importação, prévia        | import, preview                      |
| resposta gravada          | review, reviewedAt                   |
| título ou link            | source                               |
| ajustes                   | settings                             |
| backup, restaurar         | backup, restore                      |
| busca                     | search, query                        |
| repetida                  | duplicate                            |
| palavra a atualizar       | targetId, existingWordId             |
| hábito diário             | habit (`video`, `podcast`)           |
| dia cumprido, semana      | habitDay, habitWeek                  |
| hoje (tela)               | today                                |

## TypeScript

- Modo strict, sem `any` e sem `enum`. Dado externo entra como `unknown` e passa pelo Zod.
- O tipo nasce do schema (`z.infer`). Não declare a mesma forma duas vezes.
- `type` para props e uniões; `interface` para contratos, como os repositórios.
- Importe o arquivo direto. `index.ts` só na borda de um pacote ou feature.

## React

- Um componente por arquivo. Divida quando houver mais de uma responsabilidade ou passar de umas 150 linhas.
- Regra de negócio fora do JSX. Busca de dados num hook, não no componente de apresentação.
- Não use `useEffect` para derivar estado.
- Componente de `components/ui` aceita `className` e usa `cn()`; variações com `cva`.
- Lista com `key` estável.

## Testes

- Vitest em tudo; Testing Library para componentes.
- Regra do core começa pelo teste e cobre os casos de borda. A cobertura mínima do core é 90%.
- Teste o comportamento visível e busque por papel e nome (`getByRole('button', { name: 'Conferir' })`).
- Rota testada com `app.request`, com repositório falso. Repositório e serviço testados num D1 local em memória (`createTestDatabase`).
- Teste descreve a regra em português: `it('não conta cartão novo acima do limite')`.
- Não teste detalhe de implementação nem o que o TypeScript já garante.

## Comentários

- Só o porquê que o código não mostra. Sem repetir o que a linha faz, sem código comentado e sem citar etapa do roteiro.

## Git

- Uma branch por etapa (`feat/...`, `fix/...`, `chore/...`), saindo da `main`.
- Conventional Commits em português: `feat(review): fila do dia`.
- `pnpm check` verde antes do commit.

## Versões

As versões são fixas. Exceções ao "mais recente":

- **TypeScript 6.0**, não 7: o `typescript-eslint` só aceita versões abaixo de 6.1.
- **ESLint 9**, não 10: os plugins de React e acessibilidade usados aqui ainda pedem a 9.
- **pnpm 10**, Hono 4, Wrangler 4 e plugin da Cloudflare 1: as mesmas linhas do Carga.
