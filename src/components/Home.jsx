import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";

const Home = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace("#", "");
      const element = document.getElementById(id);
      if (element) {
        setTimeout(() => {
          element.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    } else if (location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [location]);
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section id="top" className="relative h-screen flex items-center justify-center text-center px-4 overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-30 bg-[url('https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=2071&auto=format&fit=crop')] bg-cover bg-center"></div>
        <div className="relative z-10 max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 bg-gradient-to-r from-gaming-primary to-gaming-secondary text-transparent bg-clip-text animate-pulse">
            Enter the Ultimate Gaming World
          </h1>
          <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Test your math skills, challenge your friends, and climb the leaderboard in the most exciting digit game arena.
          </p>
          <Link to="/login" className="btn-primary inline-block text-lg px-10 py-4">
            Play Now
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-black/50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16 text-gaming-primary">Game Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { title: "Multiplayer Mode", icon: "⚔️", desc: "Battle against friends in real-time." },
              { title: "Leaderboard System", icon: "🏆", desc: "Compete for the top spot globally." },
              { title: "Secure Login", icon: "🔒", desc: "Your progress is safe with us." },
              { title: "Real-Time Gameplay", icon: "⚡", desc: "Instant feedback and fast-paced action." }
            ].map((feature, idx) => (
              <div
                key={idx}
                className="card-container text-center hover:scale-105 transition-transform duration-300 animate-float"
              >
                <div className="text-5xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                <p className="text-gray-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-8 text-gaming-secondary">About Us</h2>
          <p className="text-lg text-gray-300 leading-relaxed">
            GameZone is a premier platform designed for math enthusiasts and gamers alike. We combine educational value with competitive fun, creating an environment where learning meets gaming. Our mission is to make numbers fun again through interactive challenges and community competition.
          </p>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 bg-black/50">
        <div className="max-w-lg mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12 text-gaming-primary">Contact Us</h2>
          <form className="space-y-6">
            <input type="text" placeholder="Your Name" className="input-field text-left" />
            <input type="email" placeholder="Your Email" className="input-field text-left" />
            <textarea placeholder="Your Message" rows="4" className="input-field text-left"></textarea>
            <button className="btn-primary w-full">Send Message</button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-gray-800 text-center text-gray-500">
        <div className="flex justify-center space-x-6 mb-4">
          <a href="#" className="hover:text-gaming-primary">Twitter</a>
          <a href="#" className="hover:text-gaming-primary">Instagram</a>
          <a href="#" className="hover:text-gaming-primary">Discord</a>
        </div>
        <p>&copy; 2024 GameZone. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Home;
