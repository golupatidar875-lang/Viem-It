import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState } from "react";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("token");
  const [isOpen, setIsOpen] = useState(false);
  const closeMobileMenu = () => setIsOpen(false);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    closeMobileMenu();
    navigate("/login");
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const scrollToSection = (id) => {
    if (location.pathname !== "/") {
      navigate("/#" + id);
    } else {
      // Just update the hash if we're already on home
      navigate("#" + id);
      const element = document.getElementById(id);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <nav className="fixed w-full top-0 left-0 z-50 bg-black/80 backdrop-blur-md border-b border-gaming-primary/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
            <button onClick={() => scrollToSection("top")} className="flex-shrink-0 cursor-pointer outline-none">
            <span className="text-2xl font-bold bg-gradient-to-r from-gaming-primary to-gaming-secondary text-transparent bg-clip-text animate-pulse">
              GameZone
            </span>
          </button>

          {/* Desktop Menu */}
          <div className="hidden lg:flex items-center space-x-8">
            <button
              onClick={() => scrollToSection("top")}
              className={`nav-link bg-transparent border-none p-0 ${isActive("/") ? "active" : ""}`}
            >
              Home
            </button>
            <button
              onClick={() => scrollToSection("about")}
              className={`nav-link ${isActive("/") ? "" : ""}`}
            >
              About Us
            </button>
            <button
              onClick={() => scrollToSection("features")}
              className="nav-link"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection("contact")}
              className="nav-link"
            >
              Contact
            </button>

            {token ? (
              <>
                <Link
                  to="/game"
                  className={`nav-link ${isActive("/game") ? "active" : ""}`}
                >
                  Play Game
                </Link>
                <Link
                  to="/game/multiplayer"
                  className={`nav-link ${isActive("/game/multiplayer") ? "active" : ""}`}
                >
                  Multiplayer
                </Link>
                <Link
                  to="/leaderboard"
                  className={`nav-link ${isActive("/leaderboard") ? "active" : ""}`}
                >
                  Leaderboard
                </Link>
                <button
                  onClick={logout}
                  className="ml-4 nav-link text-red-500 hover:text-red-400"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex items-center space-x-4">
                <Link
                  to="/login"
                  className="px-5 py-2 rounded-md text-sm font-bold text-black bg-gaming-primary hover:bg-gaming-secondary transition-all"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="px-5 py-2 rounded-md text-sm font-bold text-gaming-primary border border-gaming-primary hover:bg-gaming-primary hover:text-black transition-all"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-300 hover:text-white focus:outline-none">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {isOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isOpen && (
        <div className="lg:hidden bg-black/95 backdrop-blur-xl border-t border-gray-800">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 text-center">
            <button onClick={() => { closeMobileMenu(); scrollToSection("top"); }} className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-gray-700 w-full">Home</button>
            <button onClick={() => { closeMobileMenu(); scrollToSection("about"); }} className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-gray-700 w-full">About Us</button>
            <button onClick={() => { closeMobileMenu(); scrollToSection("features"); }} className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-gray-700 w-full">Features</button>
            <button onClick={() => { closeMobileMenu(); scrollToSection("contact"); }} className="block px-3 py-2 rounded-md text-base font-medium text-gray-300 hover:text-white hover:bg-gray-700 w-full">Contact</button>

            {token ? (
              <>
                <Link to="/game" onClick={closeMobileMenu} className="block px-3 py-2 rounded-md text-base font-medium text-gaming-primary w-full">Play Game</Link>
                <Link to="/game/multiplayer" onClick={closeMobileMenu} className="block px-3 py-2 rounded-md text-base font-medium text-gaming-primary w-full">Multiplayer</Link>
                <Link to="/leaderboard" onClick={closeMobileMenu} className="block px-3 py-2 rounded-md text-base font-medium text-gaming-secondary w-full">Leaderboard</Link>
                <button onClick={logout} className="block px-3 py-2 rounded-md text-base font-medium text-red-500 hover:bg-gray-700 w-full">Logout</button>
              </>
            ) : (
              <div className="flex flex-col gap-2 mt-4 px-4">
                <Link to="/login" onClick={closeMobileMenu} className="btn-primary w-full">Login</Link>
                <Link to="/signup" onClick={closeMobileMenu} className="btn-secondary w-full">Sign Up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
