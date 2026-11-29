import { useState } from 'react';
import './App.css';
import { WorkoutView } from './components/WorkoutView';
import { WorkoutHistory } from './components/WorkoutHistory';
import { NotesView } from './components/NotesView';
import { LibraryView } from './components/LibraryView';
import { PlanView } from './components/PlanView';
import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { BottomNav } from './components/BottomNav';
import { Login } from './components/Login';
import { ResetPassword } from './components/ResetPassword';
import { Button } from '@/components/ui/button';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { WorkoutProvider } from '@/hooks/WorkoutProvider';
import { SettingsProvider } from '@/hooks/SettingsProvider';
import { ScheduleProvider } from '@/hooks/ScheduleProvider';
import { PlansProvider } from '@/hooks/PlansProvider';
import { PWAUpdater } from '@/components/PWAUpdater';

// Whether login is REQUIRED to use the app. Off by default so the app keeps working
// while multi-user is being built; flip to 'true' in .env.local when ready to enforce.
const REQUIRE_AUTH = import.meta.env.VITE_REQUIRE_AUTH === 'true';

// ── Workout screen: Today + History sub-tabs ──
const WORKOUT_SUBTABS = [
  { id: 'today', label: 'Today' },
  { id: 'history', label: 'History' },
  { id: 'notes', label: 'Notes' },
];

function WorkoutScreen({ sub, onSub }) {
  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        {WORKOUT_SUBTABS.map(({ id, label }) => (
          <Button
            key={id}
            type="button"
            variant={sub === id ? 'default' : 'outline'}
            size="sm"
            onClick={() => onSub(id)}
            aria-pressed={sub === id}
          >
            {label}
          </Button>
        ))}
      </div>
      {sub === 'today' && <WorkoutView />}
      {sub === 'history' && <WorkoutHistory />}
      {sub === 'notes' && <NotesView />}
    </>
  );
}

const TITLES = {
  library: 'Library',
  workout: 'Workout',
  plan: 'Plan',
  progress: 'Progress',
  settings: 'Settings',
};

function MainApp() {
  const [screen, setScreen] = useState('workout');
  const [workoutSub, setWorkoutSub] = useState('today');

  // Tapping the Workout nav button always returns to the Today sub-tab — whether
  // coming from another screen or already on Workout (e.g. viewing History).
  const handleNav = (id) => {
    if (id === 'workout') setWorkoutSub('today');
    setScreen(id);
  };

  return (
    <WorkoutProvider>
      <ScheduleProvider>
        <PlansProvider>
          {/* App shell: pin to the viewport with position:fixed inset-0 (NOT a height
              unit). In iOS standalone, 100dvh/100vh/% all under-report the height and
              leave the bottom nav floating above the home indicator; a fixed inset-0
              element always covers the full screen (the ICB). Document can't scroll
              (body overflow:hidden), so only <main> scrolls. Top inset clears the
              status bar; the nav carries the bottom inset. */}
          <div
            className="fixed inset-0 flex flex-col"
            style={{ paddingTop: 'env(safe-area-inset-top)' }}
          >
            <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="mx-auto max-w-md p-4">
                <h1 className="mb-4 text-xl font-semibold">{TITLES[screen]}</h1>
                {screen === 'workout' && (
                  <WorkoutScreen sub={workoutSub} onSub={setWorkoutSub} />
                )}
                {screen === 'library' && <LibraryView />}
                {screen === 'plan' && <PlanView />}
                {screen === 'progress' && <ProgressView />}
                {screen === 'settings' && <SettingsView />}
              </div>
            </main>
            <BottomNav active={screen} onChange={handleNav} />
          </div>
        </PlansProvider>
      </ScheduleProvider>
    </WorkoutProvider>
  );
}

// Gate: when REQUIRE_AUTH is on, show Login until there's a session.
function Gate() {
  const { user, loading, recovery } = useAuth();

  // A password-reset link always takes priority: let the user set a new password
  // regardless of the REQUIRE_AUTH flag.
  if (recovery) {
    return <ResetPassword />;
  }

  if (REQUIRE_AUTH) {
    if (loading) {
      return <p className="p-4 text-sm text-muted-foreground">Loading…</p>;
    }
    if (!user) {
      return <Login />;
    }
  }
  return <MainApp />;
}

function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <Gate />
        <PWAUpdater />
      </SettingsProvider>
    </AuthProvider>
  );
}

export default App;
