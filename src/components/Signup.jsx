import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { getReadableApiError, requestJson } from "../utils/apiClient";

const isValidEmail = (email = "") => /\S+@\S+\.\S+/.test(email);
const isStrongPassword = (password = "") =>
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()\[\]{};:"'\\|,.<>\/?`~_+-=]).{8,}$/.test(
    password
  );
const getPasswordStrength = (password = "") => {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[!@#$%^&*()_+\-[\]{};:'"\\|,.<>\/?]/.test(password)) score += 1;

  const label =
    score <= 2 ? "Weak" : score === 3 ? "Fair" : score === 4 ? "Good" : "Strong";
  const percent = (score / 5) * 100;
  return { score, label, percent };
};
const Signup = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const navigate = useNavigate();

  const emailValid = isValidEmail(email);
  const passwordStrength = getPasswordStrength(password);
  const isFormValid =
    username.trim() &&
    emailValid &&
    email === confirmEmail &&
    passwordStrength.score >= 4;

  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!username.trim()) {
      setError("Please provide a username.");
      return;
    }

    if (!isValidEmail(email)) {
      setError("Please provide a valid email address.");
      return;
    }

    if (email !== confirmEmail) {
      setError("Email addresses must match.");
      return;
    }

    if (!isStrongPassword(password)) {
      setError(
        "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol."
      );
      return;
    }

    try {
      const data = await requestJson("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      setSuccessMessage("Account created! Redirecting to the game...");

      setTimeout(() => {
        navigate("/game");
      }, 800);
    } catch (err) {
      setError(getReadableApiError(err, "Unable to sign up right now. Please try again."));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center pt-20 px-4">
      <div className="card-container">
        <h2 className="text-3xl font-bold text-center mb-8 bg-gradient-to-r from-gaming-primary to-gaming-secondary text-transparent bg-clip-text">
          Create Your Account
        </h2>

        {error && (
          <div className="bg-red-500/20 border border-red-500 text-red-200 p-3 rounded-lg mb-6 text-center text-sm">
            {error}
          </div>
        )}
        {successMessage && (
          <div className="bg-emerald-500/15 border border-emerald-400 text-emerald-100 p-3 rounded-lg mb-6 text-center text-sm">
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">Username</label>
            <input
              type="text"
              className="input-field text-left"
              placeholder="ProGamer123"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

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
              <p className="mt-2 text-xs text-red-200">Please enter a valid email.</p>
            )}
          </div>

          <div>
            <label className="block text-gray-400 text-sm mb-2">Confirm Email</label>
            <input
              type="email"
              className="input-field text-left"
              placeholder="gamer@example.com"
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              required
            />
            {confirmEmail && email !== confirmEmail && (
              <p className="mt-2 text-xs text-red-200">Email addresses must match.</p>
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
            {password && (
              <div className="mt-2">
                <div className="h-2 w-full rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      passwordStrength.score < 3
                        ? "bg-red-500"
                        : passwordStrength.score === 3
                        ? "bg-yellow-400"
                        : "bg-emerald-400"
                    }`}
                    style={{ width: `${passwordStrength.percent}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  Strength: <span className="font-semibold text-white">{passwordStrength.label}</span>
                </p>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full btn-primary mt-6"
            disabled={!isFormValid}
          >
            Sign Up
          </button>
        </form>

        <p className="mt-6 text-center text-gray-400 text-sm">
          Already have an account?{" "}
          <Link to="/login" className="text-gaming-primary hover:text-gaming-secondary font-bold">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;
