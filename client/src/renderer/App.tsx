import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { AuthGate } from './auth/AuthGate';
import { ConnectionGate } from './ConnectionGate';
import { ContractorsPage } from './contractors/ContractorsPage';
import { CostsPage } from './costs/CostsPage';
import { DocumentsPage } from './documents/DocumentsPage';
import { AppLayout } from './layout/AppLayout';
import { OverviewPage } from './overview/OverviewPage';
import { SettingsPage } from './pages/SettingsPage';
import { TaskPage } from './planning/TaskPage';
import { TasksPage } from './planning/TasksPage';
import { ProjectPage } from './projects/ProjectPage';
import { ProjectsPage } from './projects/ProjectsPage';
import { RequireProject } from './projects/RequireProject';

export function App() {
  return (
    <ConnectionGate>
      <AuthGate>
        <HashRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="projects" element={<ProjectsPage />} />
              <Route path="projects/:id" element={<ProjectPage />} />
              <Route
                path="tasks"
                element={<RequireProject>{(project) => <TasksPage project={project} />}</RequireProject>}
              />
              <Route
                path="tasks/:taskId"
                element={<RequireProject>{(project) => <TaskPage project={project} />}</RequireProject>}
              />
              <Route path="contractors" element={<ContractorsPage />} />
              <Route
                path="costs"
                element={<RequireProject>{(project) => <CostsPage project={project} />}</RequireProject>}
              />
              <Route
                path="documents"
                element={
                  <RequireProject>{(project) => <DocumentsPage project={project} />}</RequireProject>
                }
              />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </AuthGate>
    </ConnectionGate>
  );
}
