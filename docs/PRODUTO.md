# Produto

Fonte: [escopo fechado](https://claude.ai/artifact/KMnmCTyjmTxkYgUGnx5nJv) e [protótipo aprovado](https://claude.ai/artifact/RZfJQd4TXTxqNySgUJDXJU), de 23/12/2026. O código do protótipo está em `docs/referencia/prototipo.dc.html`.

## Como é usado

1. Depois da aula, o Gabriel copia o prompt no app e o envia, com o PDF do professor e a lista de palavras, à IA que preferir.
2. A IA devolve um TXT. Ele cola ou escolhe o arquivo, confere a prévia e confirma.
3. Todo dia, a tela Hoje mostra os cartões pendentes e o checkbox de vídeo ou podcast.

## Primeira versão

- **Importar:** prévia com palavras novas, repetidas e linhas com erro. Para uma repetida, ele escolhe atualizar o cartão ou criar outro sentido. Reimportar não apaga o progresso. Se a palavra já tem mais de um sentido, a sugestão é atualizar só o de mesma tradução; sem ele, criar outro.
- **Prompt:** sempre à mão, com botão de copiar em todas as telas, menos durante a revisão.
- **Dois cartões por palavra:** entender (frase em inglês com o trecho marcado) e produzir (frase com lacuna e a tradução como dica).
- **Produzir pede resposta digitada**, com opção de pular. A comparação ignora maiúsculas, pontuação e espaços extras; um erro de uma letra em resposta com mais de três letras conta como "quase".
- **Revisão:** Errei, Difícil, Bom e Fácil, cada um com o próximo prazo, e a opção de desfazer a última resposta.
- **Agendamento:** FSRS com retenção de 90%. Até 10 cartões novos por dia, valor ajustável. Os dois cartões da mesma palavra aparecem em dias diferentes. Ordem da fila: aprendizado já vencido, revisões do dia, novos (produzir antes de palavras ainda não vistas) e aprendizado que vence em até 20 minutos.
- **Ouvir:** palavra e frase com a voz em inglês do aparelho (`speechSynthesis`).
- **Hábito:** "Consumi inglês hoje", com vídeo ou podcast e título ou link opcional. Zera à meia-noite. Mostra os dias cumpridos na semana, de segunda a domingo.
- **Palavras:** busca em inglês ou português, edição e exclusão com confirmação.
- **Ajustes e backup:** limite de cartões novos por dia (de 1 a 100) e backup em arquivo, com o progresso. A restauração só funciona sem nenhuma palavra na conta, para nunca apagar nada.

Depois: frases próprias, notificações, estatísticas e ajuste do algoritmo ao histórico.

Fora: gerar cartões por IA dentro do sistema, ler PDF e ter outros usuários.

## Formato do TXT

Exemplo completo em `docs/referencia/aula-2026-12-18.txt`.

```
aula: 2026-12-18
tema: Innovation

palavra: gathering
traducao: confraternização, reunião de pessoas
frase: We have a family *gathering* every Christmas.
frase_pt: Temos uma confraternização de família todo Natal.
nota: Vem do verbo gather (reunir, juntar).
```

- Uma palavra por bloco, separado por linha em branco. `aula` e `tema` valem para os blocos seguintes; uma `aula` nova não herda o `tema` da anterior.
- `nota` é opcional. Em cada palavra, `palavra`, `traducao`, `frase` e `frase_pt` são obrigatórios.
- A frase tem exatamente um trecho entre asteriscos, que vira a lacuna, e precisa de texto fora dele.
- O leitor tolera acento e maiúscula no nome do campo, cerca de código (` ``` `), negrito, numeração ou título em volta do campo e `---` entre os blocos, porque as IAs costumam acrescentar isso.
- Linha em branco entre os campos de uma palavra é aceita. Um bloco sem `palavra` aparece como erro e não altera a palavra anterior.
- Linha que não foi entendida volta com o número dela, para a prévia. Isso inclui data inválida em `aula`; nesse caso, as palavras seguintes ficam sem data.
- O texto do prompt está em `packages/core/src/lesson-prompt.ts`.
