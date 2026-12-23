import { isValidDate } from './dates';
import { splitSentence } from './sentence';

export type ParsedWord = {
  term: string;
  translation: string;
  sentence: string;
  sentenceTranslation: string;
  note: string;
  lessonDate: string | null;
  lessonTopic: string;
  /** Linha do TXT em que a palavra começa, a partir de 1. */
  line: number;
  errors: string[];
};

export type StrayLine = { line: number; text: string };

export type ParsedLesson = { words: ParsedWord[]; strayLines: StrayLine[] };

type Field = { name: string; value: string };

type WordKey = 'term' | 'translation' | 'sentence' | 'sentenceTranslation' | 'note';

type WordBlock = {
  line: number;
  lessonDate: string | null;
  lessonTopic: string;
  values: Map<WordKey, string>;
};

const WORD_KEYS = new Map<string, WordKey>([
  ['palavra', 'term'],
  ['traducao', 'translation'],
  ['frase', 'sentence'],
  ['frase_pt', 'sentenceTranslation'],
  ['nota', 'note'],
]);

const OPTIONAL_KEYS: readonly WordKey[] = ['note'];

/** Aceita lista, título, numeração e negrito em volta do nome: `1. **Tradução:** valor`. */
const FIELD_PATTERN = /^(?:[-*#>\s]|\d+[.)])*([\p{L}_ ]+?)(?:\s+\d+)?\**\s*:\s*(.*)$/u;
const FENCE_PATTERN = /^`{3,}\w*$/;
const SEPARATOR_PATTERN = /^[-*_=]{3,}$/;

function normalizeFieldName(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, '_');
}

function readField(text: string): Field | null {
  const [, name, value] = FIELD_PATTERN.exec(text) ?? [];
  if (name === undefined || value === undefined) return null;
  return { name: normalizeFieldName(name), value: value.replace(/^\*+\s+/, '') };
}

function stripEmphasis(value: string): string {
  return value.replace(/\*/g, '').trim();
}

/** Na frase, o negrito é o trecho marcado. */
function boldToTarget(sentence: string): string {
  return sentence.replace(/\*{2,}/g, '*').trim();
}

/** Tira as crases e os escapes de Markdown que sobram quando a IA formata a resposta. */
function stripMarkdown(line: string): string {
  return line.replace(/^`{3,}\s*|\s*`{3,}$/g, '').replace(/\\([*_])/g, '$1');
}

function findSentenceError(sentence: string): string | null {
  const parts = splitSentence(sentence);
  if (!parts) return 'a frase precisa de exatamente um trecho entre *asteriscos*';
  if (!/\p{L}/u.test(parts.before + parts.after)) {
    return 'a frase precisa de texto além do trecho entre *asteriscos*';
  }
  return null;
}

function findErrors(values: WordBlock['values']): string[] {
  const errors = [...WORD_KEYS]
    .filter(([, key]) => !OPTIONAL_KEYS.includes(key) && !values.get(key))
    .map(([name]) => `falta o campo ${name}`);

  const sentence = values.get('sentence');
  const sentenceError = sentence ? findSentenceError(sentence) : null;
  if (sentenceError) errors.push(sentenceError);
  return errors;
}

function toParsedWord({ values, ...block }: WordBlock): ParsedWord {
  return {
    ...block,
    term: values.get('term') ?? '',
    translation: values.get('translation') ?? '',
    sentence: values.get('sentence') ?? '',
    sentenceTranslation: values.get('sentenceTranslation') ?? '',
    note: values.get('note') ?? '',
    errors: findErrors(values),
  };
}

/** Lê o TXT da aula. Nada é descartado em silêncio: o que não foi entendido volta em `strayLines`. */
export function parseLesson(text: string): ParsedLesson {
  const blocks: WordBlock[] = [];
  const strayLines: StrayLine[] = [];
  let lessonDate: string | null = null;
  let lessonTopic = '';
  // Vazio no começo e depois de `aula` ou `tema`, que sempre encerram a palavra anterior.
  let current: WordBlock | null = null;
  let isAfterGap = false;

  function findBlockFor(key: WordKey, line: number): WordBlock | null {
    const isRepeated = current?.values.has(key) ?? false;

    // Só o campo repetido (ou `palavra`) abre outra palavra depois de uma linha em branco:
    // algumas IAs deixam linhas em branco entre os campos da mesma palavra.
    const isNewWord = isAfterGap ? isRepeated || key === 'term' : isRepeated && key === 'term';
    if (current && !isNewWord) return isRepeated ? null : current;

    const block: WordBlock = { line, lessonDate, lessonTopic, values: new Map() };
    blocks.push(block);
    current = block;
    return block;
  }

  /** Devolve `false` quando a linha não pôde ser aproveitada. */
  function applyField({ name, value }: Field, line: number): boolean {
    if (name === 'aula') {
      const date = stripEmphasis(value);
      // Palavra lida desde o último `tema`: ele era da aula anterior.
      if (current) lessonTopic = '';
      current = null;
      lessonDate = isValidDate(date) ? date : null;
      return lessonDate !== null;
    }
    if (name === 'tema') {
      lessonTopic = stripEmphasis(value);
      current = null;
      return true;
    }
    const key = WORD_KEYS.get(name);
    const block = key && findBlockFor(key, line);
    if (!block) return false;
    block.values.set(key, key === 'sentence' ? boldToTarget(value) : stripEmphasis(value));
    isAfterGap = false;
    return true;
  }

  // NFC: um TXT salvo no macOS pode trazer letra e acento separados.
  const lines = text.normalize('NFC').split(/\r\n|\r|\n/);
  for (const [index, rawLine] of lines.entries()) {
    const content = rawLine.trim();
    if (!content || SEPARATOR_PATTERN.test(content)) {
      isAfterGap = true;
      continue;
    }
    if (FENCE_PATTERN.test(content)) continue;

    const line = index + 1;
    const field = readField(stripMarkdown(content));
    if (!field || !applyField(field, line)) strayLines.push({ line, text: content });
  }

  return { words: blocks.map(toParsedWord), strayLines };
}
