import { useNavigate, useLocation } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  const links = [
    { label: "Analyzer", path: "/app" },
    { label: "Optimizer", path: "/optimize" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-white/5 bg-[#0a0f0f]/80 backdrop-blur-md">
      <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate("/")}>
        <span className="w-2.5 h-2.5 rounded-sm bg-teal-400 inline-block" />
        <span className="font-bold text-white text-lg tracking-tight">CloudDetect</span>
      </div>
      <div className="flex items-center gap-8">
        {links.map((l) => (
          <button key={l.path} onClick={() => navigate(l.path)}
            className={`text-sm transition ${location.pathname === l.path ? "text-white font-medium" : "text-gray-400 hover:text-white"}`}>
            {l.label}
          </button>
        ))}
      </div>
      <button onClick={() => { localStorage.removeItem("token"); navigate("/login"); }}
        className="text-sm border border-teal-500 text-teal-400 hover:bg-teal-500 hover:text-black px-4 py-1.5 rounded-lg font-medium transition">
        Sign Out
      </button>
    </nav>
  );
}
