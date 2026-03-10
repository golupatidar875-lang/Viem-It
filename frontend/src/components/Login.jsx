import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { getReadableApiError, requestJson } from "../utils/apiClient";

const isValidEmail = (email = "") => /\S+@\S+\.\S+/.test(email);

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const emailValid = isValidEmail(email);
  const canSubmit = emailValid && password.length > 0;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      console.log("Sending login request...", { email });
      const data = await requestJson("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      console.log("Login Response Data:", data);

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate("/game");
    } catch (err) {
      setError(getReadableApiError(err, "Unable to login right now. Please try again."));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center pt-20 px-4">
      <div className="card-container">
        <h2 className="text-3xl font-bold text-center mb-8 bg-gradient-to-r from-gaming-primary to-gaming-secondary text-transparent bg-clip-text">
          Welcome Back
        </h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 p-3 rounded-lg mb-6 text-center text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-gray-400 text-sm mb-2">Email Address</label>
            <input
              type="email"
              className="input-field text-left"
              placeholder="gamer@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {!emailValid && email && (
              <p className="mt-2 text-xs text-red-200">Please enter a valid email address.</p>
            )}
          </div>

          <div>
            <label className="block text-gray-400 text-sm mb-2">Password</label>
            <input
              type="password"
              className="input-field text-left"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {!password && (
              <p className="mt-2 text-xs text-red-200">Please enter your password.</p>
            )}
          </div>

          <button type="submit" className="w-full btn-primary mt-4" disabled={!canSubmit}>
            Start Game
          </button>
        </form>

        <p className="mt-6 text-center text-gray-400 text-sm">
          <Link to="/forgot-password" className="text-gaming-primary hover:text-gaming-secondary font-bold">
            Forgot Password?
          </Link>
        </p>
        <p className="mt-4 text-center text-gray-400 text-sm">
          New player?{" "}
          <Link to="/signup" className="text-gaming-primary hover:text-gaming-secondary font-bold">
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
