import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Report from "./pages/Report";
import Optimize from "./pages/Optimize";

function PrivateRoute({ children }: { children: JSX.Element }) {
  return localStorage.getItem("token") ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
      <Route path="/report/:id" element={<PrivateRoute><Report /></PrivateRoute>} />
      <Route path="/optimize" element={<PrivateRoute><Optimize /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}
