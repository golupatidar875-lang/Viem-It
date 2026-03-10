import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getReadableApiError, requestJson } from "../utils/apiClient";

const queryParam = (search, name) => {
  const params = new URLSearchParams(search);
  return params.get(name);
};

const isStrongPassword = (password = "") => {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()\[\]{};:"'\\|,.<>\/?`~_+-=]).{8,}$/.test(
    password
  );
};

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

const ResetPassword = () => {
  const location = useLocation();
  const token = queryParam(location.search, "token");
  const missingToken = !token;

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState({ type: "idle", message: "" });

  const passwordStrength = getPasswordStrength(password);
  const passwordsMatch = password && confirm && password === confirm;
  const canSubmit = passwordsMatch && passwordStrength.score >= 4;


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (missingToken) return;

    if (!password || !confirm) {
      setStatus({ type: "error", message: "Please enter and confirm your new password." });
      return;
    }

    if (!isStrongPassword(password)) {
      setStatus({
        type: "error",
        message:
          "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol.",
      });
      return;
    }

    if (password !== confirm) {
      setStatus({ type: "error", message: "Passwords do not match." });
      return;
    }

    setStatus({ type: "loading", message: "" });

    try {
      await requestJson("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      setStatus({ type: "success", message: "Your password was reset successfully. You can now log in." });
    } catch (err) {
      setStatus({ type: "error", message: getReadableApiError(err, "Unable to reset password.") });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center pt-20 px-4">
      <div className="card-container max-w-md">
        <h2 className="text-3xl font-bold text-center mb-6 text-gaming-primary">
          Set New Password
        </h2>

        {missingToken && (
          <div className="rounded-lg p-4 mb-6 text-sm bg-red-500/15 border border-red-500 text-red-200">
            Reset token is missing. Please use the link from your email.
          </div>
        )}

        {status.message && (
          <div
            className={`rounded-lg p-4 mb-6 text-sm ${
              status.type === "success"
                ? "bg-emerald-500/15 border border-emerald-400 text-emerald-100"
                : "bg-red-500/15 border border-red-500 text-red-200"
            }`}
          >
            {status.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">New Password</label>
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

          <div>
            <label className="block text-gray-400 text-sm mb-2">Confirm Password</label>
            <input
              type="password"
              className="input-field text-left"
              placeholder="••••••••"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
            {confirm && !passwordsMatch && (
              <p className="mt-2 text-xs text-red-200">Passwords do not match.</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full btn-primary"
            disabled={status.type === "loading" || !token || !canSubmit}
          >
            {status.type === "loading" ? "Resetting..." : "Reset Password"}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-400 text-sm">
          Return to {" "}
          <Link to="/login" className="text-gaming-primary hover:text-gaming-secondary font-bold">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;
