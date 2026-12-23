/** Textos da interface que mais de uma tela usa. */

/** "1 palavra", "2 palavras". */
export function formatCount(count: number, singular: string, plural: string): string {
  return `${String(count)} ${count === 1 ? singular : plural}`;
}

type Lesson = { lessonDate: string | null; lessonTopic: string };

/** "Aula de 18/12, Innovation". */
export function formatLesson({ lessonDate, lessonTopic }: Lesson): string {
  const [, month, day] = lessonDate?.split('-') ?? [];
  const label = month && day ? `Aula de ${day}/${month}` : 'Aula sem data';
  return lessonTopic ? `${label}, ${lessonTopic}` : label;
}
