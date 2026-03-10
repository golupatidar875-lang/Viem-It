import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./components/Home";
import Login from "./components/Login";
import Signup from "./components/Signup";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";
import PrivateRoute from "./components/PrivateRoute";
import ModeSelection from "./components/ModeSelection";
import LevelSelection from "./components/LevelSelection";
import GameBoard from "./components/GameBoard";
import Multiplayer from "./components/Multiplayer";
import Leaderboard from "./components/Leaderboard";

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Protected Routes */}
        <Route element={<PrivateRoute />}>
          <Route path="/game" element={<ModeSelection />} />
          <Route path="/game/multiplayer" element={<Multiplayer />} />
          <Route path="/game/level/:mode" element={<LevelSelection />} />
          <Route path="/game/play/:mode/:level" element={<GameBoard />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
