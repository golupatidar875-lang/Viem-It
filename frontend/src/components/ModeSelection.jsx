import { useNavigate } from "react-router-dom";

const ModeSelection = () => {
  const navigate = useNavigate();

  const modes = [
    { id: "add", label: "Addition (+)", color: "bg-green-500" },
    { id: "sub", label: "Subtraction (-)", color: "bg-blue-500" },
    { id: "mul", label: "Multiplication (×)", color: "bg-purple-500" },
    { id: "div", label: "Division (÷)", color: "bg-red-500" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center pt-20">
      <div className="card-container text-center">
        <h2 className="text-3xl font-bold mb-8 text-gaming-primary">Select Mode</h2>
        <div className="grid grid-cols-1 gap-4">
          {modes.map((m) => (
            <button
              key={m.id}
              onClick={() => navigate(`/game/level/${m.id}`)}
              className="btn-primary w-full text-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400 hover:text-slate-950 hover:shadow-[0_10px_24px_rgba(34,211,238,0.35)]"
            >
              {m.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => navigate("/")}
          className="mt-8 text-gray-400 underline transition-colors duration-200 hover:text-cyan-200"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export default ModeSelection;
