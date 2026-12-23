import { describe, expect, it } from 'vitest';

import sampleLesson from '../../../docs/referencia/aula-2026-12-18.txt?raw';

import { parseLesson } from './lesson-parser';

const GATHERING = `palavra: gathering
traducao: confraternização
frase: We have a family *gathering* every Christmas.
frase_pt: Temos uma confraternização todo Natal.`;

const SPREAD = `palavra: spread
traducao: espalhar-se
frase: The news *spread* quickly.
frase_pt: A notícia se espalhou.`;

const SENTENCE_ERROR = 'a frase precisa de exatamente um trecho entre *asteriscos*';

function getTerms(text: string): string[] {
  return parseLesson(text).words.map(({ term }) => term);
}

describe('parseLesson', () => {
  it('lê o arquivo de exemplo: 6 palavras, sem erro', () => {
    const { words, strayLines } = parseLesson(sampleLesson);

    expect(strayLines).toEqual([]);
    expect(words).toHaveLength(6);
    expect(words.flatMap(({ errors }) => errors)).toEqual([]);
    expect(words[0]).toEqual({
      term: 'gathering',
      translation: 'confraternização, reunião de pessoas',
      sentence: 'We have a family *gathering* every Christmas.',
      sentenceTranslation: 'Temos uma confraternização de família todo Natal.',
      note: 'Vem do verbo gather (reunir, juntar).',
      lessonDate: '2026-12-18',
      lessonTopic: 'Innovation',
      line: 4,
      errors: [],
    });
  });

  it('não encontra nada num texto vazio', () => {
    expect(parseLesson('')).toEqual({ words: [], strayLines: [] });
  });

  describe('validação', () => {
    it.each(['traducao', 'frase', 'frase_pt'])('avisa que falta o campo %s', (name) => {
      const text = GATHERING.replace(new RegExp(`^${name}:.*\\n?`, 'm'), '');
      expect(parseLesson(text).words[0]?.errors).toEqual([`falta o campo ${name}`]);
    });

    it('trata campo sem valor como faltando', () => {
      const text = GATHERING.replace('confraternização\n', '\n');
      expect(parseLesson(text).words[0]?.errors).toEqual(['falta o campo traducao']);
    });

    it('nota é opcional', () => {
      expect(parseLesson(GATHERING).words[0]).toMatchObject({ note: '', errors: [] });
    });

    it.each([
      ['dois trechos marcados', 'We *have* a family *gathering*.'],
      ['nenhum trecho marcado', 'We have a family gathering.'],
    ])('recusa frase com %s', (_case, sentence) => {
      const text = GATHERING.replace(/^frase:.*$/m, `frase: ${sentence}`);
      expect(parseLesson(text).words[0]?.errors).toEqual([SENTENCE_ERROR]);
    });
  });

  it('recusa frase toda marcada, que não deixaria contexto no cartão', () => {
    const text = GATHERING.replace(/^frase:.*$/m, 'frase: **We have a gathering.**');
    expect(parseLesson(text).words[0]?.errors).toEqual([
      'a frase precisa de texto além do trecho entre *asteriscos*',
    ]);
  });

  describe('blocos', () => {
    it('bloco sem palavra vira erro e não altera a palavra anterior', () => {
      const text = `${GATHERING}\n\n${SPREAD.replace('palavra: spread\n', '')}`;
      const { words } = parseLesson(text);

      expect(words).toHaveLength(2);
      expect(words[0]).toMatchObject({ translation: 'confraternização', errors: [] });
      expect(words[1]).toMatchObject({ line: 6, errors: ['falta o campo palavra'] });
    });

    it('primeiro bloco sem palavra não se mistura com o seguinte', () => {
      const text = `${GATHERING.replace('palavra: gathering\n', '')}\n\n${SPREAD}`;
      const { words } = parseLesson(text);

      expect(words.map(({ errors }) => errors)).toEqual([['falta o campo palavra'], []]);
    });

    it('separa as palavras mesmo sem linha em branco entre elas', () => {
      expect(getTerms(`${GATHERING}\n${SPREAD}`)).toEqual(['gathering', 'spread']);
    });

    it('aceita linha em branco entre os campos da mesma palavra', () => {
      const { words } = parseLesson(GATHERING.replaceAll('\n', '\n\n'));
      expect(words).toHaveLength(1);
      expect(words[0]?.errors).toEqual([]);
    });

    it('campo repetido no mesmo bloco vira linha solta e vale o primeiro', () => {
      const { words, strayLines } = parseLesson(`${GATHERING}\ntraducao: outra`);
      expect(words[0]?.translation).toBe('confraternização');
      expect(strayLines).toEqual([{ line: 5, text: 'traducao: outra' }]);
    });
  });

  describe('blocos com texto que a IA acrescenta', () => {
    const ORPHAN = `Segunda palavra\n${SPREAD.replace('palavra: spread\n', '')}\nnota: do spread`;

    it('linha solta no começo de um bloco não passa a nota para a palavra anterior', () => {
      const { words } = parseLesson(`${GATHERING}\n\n${ORPHAN}`);
      expect(words).toMatchObject([
        { term: 'gathering', note: '', errors: [] },
        { note: 'do spread', errors: ['falta o campo palavra'] },
      ]);
    });

    it.each([
      ['título', '\n\n## Outra\n'],
      ['separador', '\n---\n'],
      ['tema', '\ntema: Travel\n'],
      ['aula', '\naula: 2026-12-21\n'],
    ])('%s entre blocos não junta duas palavras', (_case, divider) => {
      const { words } = parseLesson(`${ORPHAN}${divider}${GATHERING}`);
      expect(words).toMatchObject([
        { translation: 'espalhar-se', errors: ['falta o campo palavra'] },
        { term: 'gathering', translation: 'confraternização', note: '', errors: [] },
      ]);
    });

    it('separador entre blocos não é linha solta', () => {
      const { strayLines } = parseLesson(`${GATHERING}\n\n---\n\n${SPREAD}`);
      expect(strayLines).toEqual([]);
    });

    it.each(['1. palavra', '2) **palavra**', '### Palavra 2'])('entende "%s:"', (label) => {
      const text = GATHERING.replace('palavra', label);
      expect(parseLesson(text)).toEqual(parseLesson(GATHERING));
    });
  });

  describe('aula e tema', () => {
    it('valem para os blocos seguintes, até mudarem', () => {
      const text = `aula: 2026-12-18\ntema: Innovation\n\n${GATHERING}\n\naula: 2026-12-21\ntema: Travel\n\n${SPREAD}`;
      expect(parseLesson(text).words).toMatchObject([
        { lessonDate: '2026-12-18', lessonTopic: 'Innovation' },
        { lessonDate: '2026-12-21', lessonTopic: 'Travel' },
      ]);
    });

    it('aula nova sem tema não herda o tema da anterior', () => {
      const { words } = parseLesson(
        `tema: Innovation\n${GATHERING}\n\naula: 2026-12-21\n${SPREAD}`,
      );
      expect(words.map(({ lessonTopic }) => lessonTopic)).toEqual(['Innovation', '']);
    });

    it('aceita tema antes de aula', () => {
      const { words } = parseLesson(`tema: Travel\naula: 2026-12-21\n\n${GATHERING}`);
      expect(words[0]).toMatchObject({ lessonDate: '2026-12-21', lessonTopic: 'Travel' });
    });

    it('sem aula, a palavra fica sem data', () => {
      expect(parseLesson(GATHERING).words[0]).toMatchObject({ lessonDate: null, lessonTopic: '' });
    });

    it.each(['18/12/2026', '2026-02-30'])('data inválida (%s) não herda a anterior', (date) => {
      const { words, strayLines } = parseLesson(
        `aula: 2026-12-18\n\naula: ${date}\n\n${GATHERING}`,
      );
      expect(words[0]?.lessonDate).toBeNull();
      expect(strayLines).toEqual([{ line: 3, text: `aula: ${date}` }]);
    });
  });

  describe('tolerância ao formato das IAs', () => {
    it('aceita acento, maiúscula e espaço no nome do campo', () => {
      const text = GATHERING.replace('traducao', 'Tradução')
        .replace('frase_pt', 'Frase PT')
        .replace('palavra', 'PALAVRA');
      expect(parseLesson(text)).toEqual(parseLesson(GATHERING));
    });

    it('aceita acento separado da letra, como em arquivos do macOS', () => {
      const text = GATHERING.replace('traducao', 'tradução').normalize('NFD');
      expect(parseLesson(text)).toEqual(parseLesson(GATHERING));
    });

    it('ignora cerca de código, BOM e fim de linha do Windows', () => {
      const text = `\uFEFF\`\`\`text\n${GATHERING}\n\`\`\``.replaceAll('\n', '\r\n');
      const { words, strayLines } = parseLesson(text);
      expect(strayLines).toEqual([]);
      expect(words[0]).toMatchObject({ term: 'gathering', errors: [] });
    });

    it.each([
      ['no nome', '**$1**:'],
      ['no nome com os dois-pontos', '**$1:**'],
      ['no nome, em lista', '- **$1:**'],
    ])('aceita negrito %s', (_case, replacement) => {
      const text = GATHERING.replace(/^(\w+):/gm, replacement);
      expect(parseLesson(text)).toEqual(parseLesson(GATHERING));
    });

    it('aceita negrito na linha inteira e no trecho marcado', () => {
      const text = GATHERING.replace('palavra: gathering', '**palavra: gathering**').replace(
        '*gathering*',
        '**gathering**',
      );
      expect(parseLesson(text)).toEqual(parseLesson(GATHERING));
    });

    it('tira asteriscos de campos que não têm trecho marcado', () => {
      const text = GATHERING.replace('palavra: gathering', '*palavra:* gathering')
        .replace('traducao: confraternização', 'traducao: *confraternização*')
        .replace('uma confraternização', 'uma *confraternização*');
      expect(parseLesson(text)).toEqual(parseLesson(GATHERING));
    });

    it('desfaz os escapes de Markdown', () => {
      const text = GATHERING.replace('*gathering*', '\\*gathering\\*').replace(
        'frase_pt',
        'frase\\_pt',
      );
      expect(parseLesson(text)).toEqual(parseLesson(GATHERING));
    });

    it('aproveita o conteúdo na mesma linha da cerca de código', () => {
      const { words, strayLines } = parseLesson(`\`\`\`aula: 2026-12-18\n\n${GATHERING}\`\`\``);
      expect(strayLines).toEqual([]);
      expect(words[0]).toMatchObject({
        lessonDate: '2026-12-18',
        sentenceTranslation: 'Temos uma confraternização todo Natal.',
      });
    });

    it('mantém dois-pontos dentro do valor', () => {
      const { words } = parseLesson(`${GATHERING}\nnota: Atenção: é substantivo.`);
      expect(words[0]?.note).toBe('Atenção: é substantivo.');
    });
  });

  it('devolve as linhas soltas com o número da linha', () => {
    const { words, strayLines } = parseLesson(
      `Aqui está o arquivo:\n\n${GATHERING}\nexemplo: outro\n\nBons estudos!`,
    );
    expect(words).toHaveLength(1);
    expect(strayLines).toEqual([
      { line: 1, text: 'Aqui está o arquivo:' },
      { line: 7, text: 'exemplo: outro' },
      { line: 9, text: 'Bons estudos!' },
    ]);
  });
});
