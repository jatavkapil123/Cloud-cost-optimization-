import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, signup } from "../api/client";

export default function Login() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const fn = mode === "login" ? login : signup;
      const { token } = await fn(email, password);
      localStorage.setItem("token", token);
      navigate("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0f0f] bg-grid flex items-center justify-center px-4">
      {/* Logo */}
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2 mb-10 justify-center">
          <span className="w-3 h-3 rounded-sm bg-teal-400" />
          <span className="font-bold text-white text-xl tracking-tight">CloudDetect</span>
        </div>

        <div className="bg-[#111818] border border-white/8 rounded-2xl p-8">
          {/* Hero text */}
          <div className="mb-8">
            <p className="text-xs text-teal-400 font-medium tracking-widest uppercase mb-3">— Cloud Cost Intelligence</p>
            <h1 className="text-3xl font-bold text-white leading-tight">
              Stop paying for cloud<br />resources nobody is <span className="text-teal-400">using.</span>
            </h1>
            <p className="text-gray-500 text-sm mt-3 leading-relaxed">
              AI-powered cost analysis for Azure, AWS & GCP — detect waste, resize resources, and save money.
            </p>
          </div>

          {/* Tab toggle */}
          <div className="flex mb-6 bg-black/30 border border-white/8 rounded-xl p-1">
            {(["login", "signup"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                  mode === m ? "bg-teal-500 text-black" : "text-gray-500 hover:text-white"
                }`}
              >
                {m === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Email</label>
              <input
                type="email" placeholder="you@company.com" value={email}
                onChange={(e) => setEmail(e.target.value)} required
                className="w-full bg-black/30 border border-white/8 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 transition placeholder-gray-600"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1.5 block">Password</label>
              <input
                type="password" placeholder="••••••••" value={password}
                onChange={(e) => setPassword(e.target.value)} required
                className="w-full bg-black/30 border border-white/8 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/30 transition placeholder-gray-600"
              />
            </div>
            {error && (
              <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>
            )}
            <button
              type="submit"
              className="w-full bg-teal-500 hover:bg-teal-400 text-black font-semibold py-3 rounded-xl transition glow-teal mt-2"
            >
              {mode === "login" ? "Sign In →" : "Create Account →"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
