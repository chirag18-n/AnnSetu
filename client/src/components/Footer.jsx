import { Link } from 'react-router-dom';
import { ExternalLink, Github, HandHeart, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const TEAM_MEMBERS = [
  { name: 'Piyush Gupta', initials: 'PG' },
  { name: 'Toshib Khan', initials: 'TK' },
  { name: 'Chirag Katariya', initials: 'CK' },
];

export function Footer() {
  const { user } = useAuth();

  const donateRoute =
    user?.role === 'donor' || user?.role === 'coordinator'
      ? '/donor/create'
      : '/register?role=donor';

  const volunteerRoute =
    user?.role === 'volunteer' || user?.role === 'coordinator'
      ? '/volunteer/available'
      : '/register?role=volunteer';

  return (
    <footer className="border-t border-white/10 bg-[#164B35] text-[#F5F1E6]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Section 1: Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9A23B] text-[#164B35] shadow-sm">
                <HandHeart className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-xl font-bold tracking-tight text-white">
                  AnnSetu
                </p>
                <p className="text-xs font-semibold text-[#E9A23B]">
                  No Food Wasted. No One Forgotten.
                </p>
              </div>
            </Link>
            <p className="text-xs leading-relaxed text-[#F5F1E6]/80">
              A community-powered platform connecting surplus food with communities that need it.
            </p>
          </div>

          {/* Section 2: Quick Links */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#E9A23B]">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F1E6]/85">
              <li>
                <Link to="/" className="transition hover:text-[#E9A23B]">
                  Home
                </Link>
              </li>
              <li>
                <Link to={donateRoute} className="transition hover:text-[#E9A23B]">
                  Donate Food
                </Link>
              </li>
              <li>
                <Link to={volunteerRoute} className="transition hover:text-[#E9A23B]">
                  Become a Volunteer
                </Link>
              </li>
              <li>
                <Link to="/community" className="transition hover:text-[#E9A23B]">
                  Explore Community Map
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition hover:text-[#E9A23B]">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Section 3: Our Inspiration */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#E9A23B]">
              Our Inspiration
            </h3>
            <p className="text-sm font-semibold text-white">Inspired by Robin Hood Army</p>
            <p className="text-xs leading-relaxed text-[#F5F1E6]/80">
              AnnSetu draws inspiration from Robin Hood Army&apos;s community-led approach to
              reducing food waste and fighting hunger.
            </p>
            <a
              href="https://robinhoodarmy.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E9A23B] transition hover:underline"
            >
              Visit robinhoodarmy.com
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <p className="border-t border-white/10 pt-2.5 text-[11px] leading-relaxed text-[#F5F1E6]/65">
              AnnSetu is an independent hackathon project and is not officially affiliated with
              Robin Hood Army.
            </p>
          </div>

          {/* Section 4: Meet the Team */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#E9A23B]">
                Meet the Team
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E9A23B]/40 bg-[#E9A23B]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#E9A23B]">
                <Sparkles className="h-2.5 w-2.5" />
                Hackathon Project 2026
              </span>
            </div>
            <p className="text-xs text-[#F5F1E6]/80">Built with love and purpose by Team D</p>
            <ul className="space-y-2">
              {TEAM_MEMBERS.map((member) => (
                <li key={member.name} className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E9A23B]/40 bg-white/10 text-[11px] font-bold text-[#E9A23B]">
                    {member.initials}
                  </span>
                  <span className="text-sm font-medium text-[#F5F1E6]">{member.name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Footer Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/15 pt-6 text-xs text-[#F5F1E6]/80 sm:flex-row">
          <p className="font-medium">&copy; 2026 AnnSetu | Built by Team D</p>
          <p className="text-center font-medium">
            Made with ❤️ for a hunger-free tomorrow.
          </p>
          <a
            href="https://github.com/chirag18-n/AnnSetu"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-semibold text-[#F5F1E6] transition hover:border-[#E9A23B]/60 hover:text-[#E9A23B]"
            aria-label="AnnSetu GitHub Repository"
          >
            <Github className="h-4 w-4" />
            <span>GitHub</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
