import { Link, Route, Switch } from 'wouter';

import { AppShell } from '@/components/layout/AppShell';
import { Page } from '@/components/layout/Page';
import { SessionExpiredNotice } from '@/components/SessionExpiredNotice';
import { ImportScreen } from '@/features/import';
import { ReviewScreen } from '@/features/review';
import { SettingsScreen } from '@/features/settings';
import { TodayScreen } from '@/features/today';
import { WordsScreen } from '@/features/words';
import { PATHS } from '@/lib/paths';

export function App() {
  return (
    <>
      <SessionExpiredNotice />
      <Switch>
        {/* Fora da moldura: durante a revisão, a navegação some. */}
        <Route path={PATHS.review} component={ReviewScreen} />
        <Route>
          <AppShell>
            <Switch>
              <Route path={PATHS.today} component={TodayScreen} />
              <Route path={PATHS.words} component={WordsScreen} />
              <Route path={PATHS.import} component={ImportScreen} />
              <Route path={PATHS.settings} component={SettingsScreen} />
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
        </Route>
      </Switch>
    </>
  );
}
