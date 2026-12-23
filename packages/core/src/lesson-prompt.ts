const PROMPT = `Vou enviar o material da minha aula de inglês e a lista das palavras que me geraram dúvida. Crie um bloco para cada palavra da lista e ignore as demais. Sou brasileiro.

Responda somente com texto puro, neste formato:

aula: AAAA-MM-DD
tema: tema da aula

palavra: palavra ou expressão em inglês
traducao: tradução em português para o sentido usado na aula
frase: frase em inglês com o trecho estudado entre *asteriscos*
frase_pt: tradução natural da frase
nota: dica curta, falso cognato ou diferença de uso (opcional)

Regras:
- Separe os blocos com uma linha em branco.
- Use uma frase curta, de 6 a 12 palavras, com vocabulário simples.
- A frase deve deixar claro o sentido da palavra.
- Marque exatamente um trecho por frase.
- Se a aula trouxer uma frase com a palavra, use essa frase.
- Se o sentido usado na aula não estiver claro, pergunte antes.

Minhas palavras com dúvida: `;

const EMPTY_LIST_PLACEHOLDER = '[escreva aqui]';

export function buildLessonPrompt(wordList = ''): string {
  return PROMPT + (wordList.trim() || EMPTY_LIST_PLACEHOLDER);
}
