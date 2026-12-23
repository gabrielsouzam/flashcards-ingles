import { Link, Route, Switch } from 'wouter';

import { AppShell } from '@/components/layout/AppShell';
import { Page } from '@/components/layout/Page';
import { ImportScreen } from '@/features/import';
import { TodayScreen } from '@/features/today';
import { WordsScreen } from '@/features/words';
import { PATHS } from '@/lib/paths';

export function App() {
  return (
    <AppShell>
      <Switch>
        <Route path={PATHS.today} component={TodayScreen} />
        <Route path={PATHS.words} component={WordsScreen} />
        <Route path={PATHS.import} component={ImportScreen} />
        <Route>
          <Page title="Página não encontrada">
            <Link
              href={PATHS.today}
              className="text-primary inline-flex min-h-11 items-center self-start font-bold underline"
            >
              Voltar para Hoje
            </Link>
          </Page>
        </Route>
      </Switch>
    </AppShell>
  );
}
