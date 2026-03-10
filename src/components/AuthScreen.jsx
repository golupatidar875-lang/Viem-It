import { useState } from "react";

const API = "http://localhost:5000/api";

export default function AuthScreen({ onLogin, onGuest }) {
  const tab = "login";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Fill in all fields");
      return;
    }

    setError("");

    try {
      const res = await fetch(`${API}/${tab}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();

      if (!res.ok) setError(data.message);
      else onLogin({ username, token: data.token });

    } catch {
      setError("Server not running");
    }
  };

  return (
    <div className="card">
      <div className="title">Fun Digit</div>

      <input
        placeholder="Username"
        value={username}
        onChange={(e)=>setUsername(e.target.value)}
      />

      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e)=>setPassword(e.target.value)}
      />

      <div>{error}</div>

      <button onClick={submit}>
        {tab==="login"?"Login":"Signup"}
      </button>

      <button onClick={onGuest}>Guest</button>
    </div>
  );
}
