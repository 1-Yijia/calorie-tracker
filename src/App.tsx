import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BottomNav } from "./components/BottomNav";
import { isOnboarded } from "./lib/storage";
import Onboarding from "./screens/Onboarding";
import Home from "./screens/Home";
import LogSlot from "./screens/LogSlot";
import Summary from "./screens/Summary";
import Trends from "./screens/Trends";
import Foods from "./screens/Foods";
import EditLimits from "./screens/EditLimits";

function RequireOnboard({ children }: { children: React.ReactNode }) {
  if (!isOnboarded()) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

export default function App() {
  const { pathname } = useLocation();
  const showNav = pathname !== "/onboarding" && isOnboarded();

  return (
    <>
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route
          path="/"
          element={
            <RequireOnboard>
              <Home />
            </RequireOnboard>
          }
        />
        <Route
          path="/log/:slot"
          element={
            <RequireOnboard>
              <LogSlot />
            </RequireOnboard>
          }
        />
        <Route
          path="/summary"
          element={
            <RequireOnboard>
              <Summary />
            </RequireOnboard>
          }
        />
        <Route
          path="/trends"
          element={
            <RequireOnboard>
              <Trends />
            </RequireOnboard>
          }
        />
        <Route
          path="/foods"
          element={
            <RequireOnboard>
              <Foods />
            </RequireOnboard>
          }
        />
        <Route
          path="/limits"
          element={
            <RequireOnboard>
              <EditLimits />
            </RequireOnboard>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showNav && <BottomNav />}
    </>
  );
}
