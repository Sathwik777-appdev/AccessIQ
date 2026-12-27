import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Route, Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider, useAuth } from './context/AuthContext';

// Public website — small, loaded eagerly
import { SiteLayout } from './site/components/SiteLayout';
import { Home } from './site/pages/Home';
import { Platform } from './site/pages/Platform';
import { Standards } from './site/pages/Standards';
import { Contact } from './site/pages/Contact';
import { AccessibilityStatement } from './site/pages/AccessibilityStatement';
import { NotFound } from './site/pages/NotFound';
import { ScanResults } from './site/pages/ScanResults';
import { TransitionRoutes } from './site/components/TransitionRoutes';

// Authenticated application — split so visitors never download charts or 3D
const Login = lazy(() => import('./pages/Login'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Layout = lazy(() => import('./components/Layout'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const SiteList = lazy(() => import('./pages/SiteList'));
const SiteDetail = lazy(() => import('./pages/SiteDetail'));
const ComparisonView = lazy(() => import('./pages/ComparisonView'));
const ExecutiveReport = lazy(() => import('./pages/ExecutiveReport'));
const Remediations = lazy(() => import('./pages/Remediations'));
const AppShell = lazy(() => import('./workspace/components/AppShell'));
const WsOverview = lazy(() => import('./workspace/pages/Overview'));
const WsNewScan = lazy(() => import('./workspace/pages/NewScan'));
const WsIssues = lazy(() => import('./workspace/pages/Issues'));
const WsPages = lazy(() => import('./workspace/pages/Pages'));
const WsPageDetail = lazy(() => import('./workspace/pages/PageDetail'));
const WsReports = lazy(() => import('./workspace/pages/Reports'));
const WsHistory = lazy(() => import('./workspace/pages/History'));
const ExecutiveBrief = lazy(() => import('./pages/ExecutiveBrief').then((m) => ({ default: m.ExecutiveBrief })));

const AppLoading: React.FC<{ label: string }> = ({ label }) => (
  <div className="min-h-screen bg-[#f4f6fb] flex flex-col items-center justify-center gap-3" role="status">
    <Loader2 className="h-7 w-7 animate-spin text-primary-600" aria-hidden="true" />
    <p className="text-xs font-semibold text-slate-500">{label}</p>
  </div>
);

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AppLoading label="Verifying authorized session..." />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <Router>
          <Suspense fallback={<AppLoading label="Loading..." />}>
            <TransitionRoutes>
              {/* Public website */}
              <Route element={<SiteLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/platform" element={<Platform />} />
                <Route path="/standards" element={<Standards />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/accessibility" element={<AccessibilityStatement />} />
                <Route path="/scan" element={<ScanResults />} />
                <Route path="*" element={<NotFound />} />
              </Route>

              <Route path="/login" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Workspace (sample data until the crawler service is connected) */}
              <Route path="/app" element={<AppShell />}>
                <Route index element={<WsOverview />} />
                <Route path="scan" element={<WsNewScan />} />
                <Route path="issues" element={<WsIssues />} />
                <Route path="pages" element={<WsPages />} />
                <Route path="pages/:pageId" element={<WsPageDetail />} />
                <Route path="reports" element={<WsReports />} />
                <Route path="history" element={<WsHistory />} />
              </Route>

              {/* Authenticated application */}
              <Route
                element={
                  <RequireAuth>
                    <Layout />
                  </RequireAuth>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/sites" element={<SiteList />} />
                <Route path="/sites/:id" element={<SiteDetail />} />
                <Route path="/sites/:id/report" element={<ExecutiveReport />} />
                <Route path="/remediations" element={<Remediations />} />
                <Route path="/compare" element={<ComparisonView />} />
                <Route path="/compare/:beforeId/:afterId" element={<ComparisonView />} />
                <Route path="/executive-brief" element={<ExecutiveBrief />} />
              </Route>
            </TransitionRoutes>
          </Suspense>
        </Router>
      </LanguageProvider>
    </AuthProvider>
  );
}

export default App;
