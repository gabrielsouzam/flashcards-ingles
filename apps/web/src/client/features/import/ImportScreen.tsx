import { Page } from '@/components/layout/Page';
import { ErrorMessage } from '@/components/ui/ErrorMessage';

import { ImportPreview } from './ImportPreview';
import { ImportResultPanel } from './ImportResultPanel';
import { LessonForm } from './LessonForm';
import { PromptPanel } from './PromptPanel';
import { useLessonImport } from './useLessonImport';

export function ImportScreen() {
  const lesson = useLessonImport();
  const isImporting = lesson.activity === 'importing';

  return (
    <Page title="Importar uma aula">
      <div className="desktop:grid-cols-2 grid grid-cols-1 items-start gap-8">
        <PromptPanel />
        <LessonForm
          text={lesson.text}
          isLoading={lesson.activity === 'loading-preview'}
          isLocked={isImporting}
          onTextChange={lesson.changeText}
          onFileSelect={(file) => void lesson.openFile(file)}
          onSubmit={() => void lesson.showPreview()}
        />
      </div>
      {lesson.preview && (
        <ImportPreview
          preview={lesson.preview}
          isImporting={isImporting}
          onTargetChange={lesson.changeTarget}
          onConfirm={() => void lesson.confirmImport()}
        />
      )}
      {lesson.error && <ErrorMessage message={lesson.error} />}
      {lesson.result && <ImportResultPanel result={lesson.result} />}
    </Page>
  );
}
