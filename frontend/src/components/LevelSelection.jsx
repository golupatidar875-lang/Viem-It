import { useNavigate, useParams } from "react-router-dom";

const LevelSelection = () => {
  const navigate = useNavigate();
  const { mode } = useParams();

  const levels = [
    { id: "easy", label: "Easy" },
    { id: "medium", label: "Medium" },
    { id: "hard", label: "Hard" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center pt-20">
      <div className="card-container text-center">
        <h2 className="text-3xl font-bold mb-8 text-gaming-primary capitalize">
          {mode} Mode - Select Level
        </h2>
        <div className="grid grid-cols-1 gap-4">
          {levels.map((l) => (
            <button
              key={l.id}
              onClick={() => navigate(`/game/play/${mode}/${l.id}`)}
              className="btn-primary w-full text-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-cyan-400 hover:text-slate-950 hover:shadow-[0_10px_24px_rgba(34,211,238,0.35)]"
            >
              {l.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => navigate("/game")}
          className="mt-8 text-gray-400 underline transition-colors duration-200 hover:text-cyan-200"
        >
          Back to Modes
        </button>
      </div>
    </div>
  );
};

export default LevelSelection;
