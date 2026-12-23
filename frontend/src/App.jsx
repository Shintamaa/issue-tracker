
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ProjectBoard from "./pages/ProjectBoard";
import MainLayout from "./components/MainLayout";
import Notification from "./components/Notification";
import TeamManagement from "./pages/TeamManagement";

function Placeholder({ title }) {
  return <h2>{title}</h2>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Notification />

      <Routes>
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<MainLayout />}>
          <Route path="/board" element={<ProjectBoard />} />

          <Route
            path="/sprints"
            element={<Placeholder title="Sprint Management" />}
          />

          <Route
            path="/reports"
            element={<Placeholder title="Reports" />}
          />

          <Route path="/team" element={<TeamManagement />} />

          <Route
            path="/settings"
            element={<Placeholder title="Settings" />}
          />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
