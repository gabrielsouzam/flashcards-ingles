import { addDays, DAY_IN_MS, MINUTE_IN_MS, toLocalDate } from './dates';
import { CARD_KINDS } from './schemas/cards';
import type { CardKind, CardSchedule } from './schemas/cards';

export type QueueWord = { id: number } & Record<CardKind, CardSchedule | null>;

export type QueueItem = { wordId: number; kind: CardKind; isNew: boolean };

export type ReviewQueue = { items: QueueItem[]; newCount: number; reviewCount: number };

export type QueueInput = {
  /** Na ordem em que os cartões novos devem aparecer. */
  words: readonly QueueWord[];
  newCardsPerDay: number;
  now: Date;
  today: string;
};

type SeenCard = { wordId: number; kind: CardKind; schedule: CardSchedule };

/** Cartão em aprendizado que vence logo entra no fim da fila, para terminar na mesma sessão. */
const LEARN_AHEAD_IN_MS = 20 * MINUTE_IN_MS;

function isLearning({ schedule }: SeenCard): boolean {
  return schedule.state !== 'review';
}

function byDueDate(a: SeenCard, b: SeenCard): number {
  return Date.parse(a.schedule.dueAt) - Date.parse(b.schedule.dueAt);
}

/** Revisão vence no dia, a qualquer hora; aprendizado, no minuto. */
function isDue(card: SeenCard, now: Date, today: string): boolean {
  const timeLeft = Date.parse(card.schedule.dueAt) - now.getTime();
  if (isLearning(card)) return timeLeft <= LEARN_AHEAD_IN_MS;
  // O limite de um dia evita formatar a data de todos os cartões: o Worker tem pouco tempo de CPU.
  return (
    timeLeft <= 0 || (timeLeft < DAY_IN_MS && toLocalDate(new Date(card.schedule.dueAt)) === today)
  );
}

function getSeenCards(word: QueueWord): SeenCard[] {
  return CARD_KINDS.flatMap((kind) => {
    const schedule = word[kind];
    return schedule ? [{ wordId: word.id, kind, schedule }] : [];
  });
}

/**
 * O único cartão já visto que a palavra pode mostrar hoje, vencido ou não. O outro espera: um
 * entrega a resposta do outro. Tem preferência o já respondido hoje e, depois, o que está no meio
 * do aprendizado.
 */
function pickCardOfTheDay(cards: SeenCard[], now: Date, today: string): SeenCard | undefined {
  const sorted = cards.toSorted(byDueDate);
  return (
    sorted.find(({ schedule }) => schedule.lastReviewedOn === today) ??
    sorted.find(isLearning) ??
    sorted.find((card) => isDue(card, now, today))
  );
}

/** Tipo do próximo cartão novo da palavra. Produzir só entra depois do dia em que ela foi vista. */
function getNewKind(word: QueueWord, today: string): CardKind | null {
  if (!word.recognize) return 'recognize';
  return !word.produce && word.recognize.introducedOn < today ? 'produce' : null;
}

/** Ordem: aprendizado já vencido, revisões do dia, novos e aprendizado que vence logo. */
export function buildReviewQueue({ words, newCardsPerDay, now, today }: QueueInput): ReviewQueue {
  const dueCards: SeenCard[] = [];
  const newItems: Record<CardKind, QueueItem[]> = { recognize: [], produce: [] };
  let introducedToday = 0;

  for (const word of words) {
    const seenCards = getSeenCards(word);
    introducedToday += seenCards.filter(({ schedule }) => schedule.introducedOn === today).length;

    const card = pickCardOfTheDay(seenCards, now, today);
    if (card) {
      if (isDue(card, now, today)) dueCards.push(card);
      continue;
    }
    const kind = getNewKind(word, today);
    if (kind) newItems[kind].push({ wordId: word.id, kind, isNew: true });
  }

  const toItems = (cards: SeenCard[]): QueueItem[] =>
    cards.toSorted(byDueDate).map(({ wordId, kind }) => ({ wordId, kind, isNew: false }));
  const learning = dueCards.filter(isLearning);
  const isOnTime = ({ schedule }: SeenCard) => Date.parse(schedule.dueAt) <= now.getTime();

  // Produzir vem antes: termina uma palavra já começada antes de abrir outra.
  const newSlots = Math.max(0, newCardsPerDay - introducedToday);
  const selectedNew = [...newItems.produce, ...newItems.recognize].slice(0, newSlots);

  return {
    items: [
      ...toItems(learning.filter(isOnTime)),
      ...toItems(dueCards.filter((card) => !isLearning(card))),
      ...selectedNew,
      ...toItems(learning.filter((card) => !isOnTime(card))),
    ],
    newCount: selectedNew.length,
    reviewCount: dueCards.length,
  };
}

/**
 * Dia em que a fila volta a ter cartões, depois de respondida a de hoje; `null` se não há nada a
 * esperar.
 */
export function getNextReviewDate({
  words,
  newCardsPerDay,
  today,
}: Omit<QueueInput, 'now'>): string | null {
  const tomorrow = addDays(today, 1);
  const hasNewCards = words.some(({ recognize, produce }) => !recognize || !produce);
  if (hasNewCards && newCardsPerDay > 0) return tomorrow;

  const dueTimes = words.flatMap(getSeenCards).map(({ schedule }) => Date.parse(schedule.dueAt));
  if (dueTimes.length === 0) return null;
  const firstDueTime = dueTimes.reduce((first, time) => Math.min(first, time));
  const firstDueDate = toLocalDate(new Date(firstDueTime));
  return firstDueDate > tomorrow ? firstDueDate : tomorrow;
}
