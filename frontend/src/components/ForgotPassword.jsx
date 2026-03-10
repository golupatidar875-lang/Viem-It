import { useState } from "react";
import { Link } from "react-router-dom";
import { getReadableApiError, requestJson } from "../utils/apiClient";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [resetUrl, setResetUrl] = useState("");

  const isValidEmail = (value = "") => /\S+@\S+\.\S+/.test(value);
  const emailValid = isValidEmail(email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "loading", message: "" });

    try {
      const data = await requestJson("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      setResetUrl(data?.resetUrl || "");
      setStatus({
        type: "success",
        message:
          "If an account exists, you will receive a password reset email shortly.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        message: getReadableApiError(err, "Unable to send reset email."),
      });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center pt-20 px-4">
      <div className="card-container max-w-md">
        <h2 className="text-3xl font-bold text-center mb-6 text-gaming-primary">
          Reset Password
        </h2>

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

        {resetUrl && (
          <div className="rounded-lg border border-cyan-400/60 bg-slate-900/80 p-4 mb-6 text-sm text-cyan-200">
            <p className="font-semibold">Reset Link (dev only):</p>
            <a href={resetUrl} className="break-all text-cyan-100 hover:text-cyan-50" target="_blank" rel="noreferrer">
              {resetUrl}
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">Email Address</label>
            <input
              type="email"
              className="input-field text-left"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            {!emailValid && email && (
              <p className="mt-2 text-xs text-red-200">Please enter a valid email.</p>
            )}
          </div>

          <button
            type="submit"
            className="w-full btn-primary"
            disabled={status.type === "loading" || !emailValid}
          >
            {status.type === "loading" ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <p className="mt-6 text-center text-gray-400 text-sm">
          Remembered your password?{" "}
          <Link to="/login" className="text-gaming-primary hover:text-gaming-secondary font-bold">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
