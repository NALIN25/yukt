import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Megaphone, Sparkles, CheckCircle, FileText,
  BookOpen, LogOut, Flame, Menu, X, ChevronRight, Zap
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import NotificationCenter from '@/components/NotificationCenter';

const navItems = [
  { path: '/dashboard', label: 'Home', icon: LayoutDashboard, exact: true },
  { path: '/dashboard/campaigns', label: 'Campaigns', icon: Megaphone },
  { path: '/dashboard/contracts', label: 'Contracts', icon: FileText },
  { path: '/dashboard/ai-brief', label: 'AI Brief', icon: Sparkles },
  { path: '/dashboard/masala-ai', label: 'Masala AI', icon: Flame },
  { path: '/dashboard/approvals', label: 'Approvals', icon: CheckCircle },
  { path: '/dashboard/guide', label: 'Guide', icon: BookOpen },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const roleLabel = profile?.role === 'brand' ? 'Brand' : 'Creator';
  const roleEmoji = profile?.role === 'brand' ? '🏢' : '🎬';
  const roleColor = profile?.role === 'brand' ? 'chip-primary' : 'chip-teal';

  const isActive = (item: typeof navItems[0]) => {
    if (item.exact) return location.pathname === item.path;
    return location.pathname.startsWith(item.path);
  };

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden">
      {/* Background glows */}
      <div className="fixed inset-0 pointer-events-none">
        <div style={{ background: 'radial-gradient(ellipse 80% 40% at 50% -5%, hsl(25 95% 58% / 0.1), transparent 60%)' }} className="absolute inset-0" />
        <div style={{ background: 'radial-gradient(ellipse 40% 60% at 100% 60%, hsl(172 80% 46% / 0.06), transparent 60%)' }} className="absolute inset-0" />
      </div>

      {/* Top Header */}
      <header className="sticky top-0 z-50 border-b border-border/40" style={{ background: 'hsl(220 18% 5% / 0.92)', backdropFilter: 'blur(24px)' }}>
        <div className="container flex items-center justify-between h-14 md:h-16 gap-4">
          {/* Logo */}
          <Link to="/dashboard" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-xl gradient-border flex items-center justify-center" style={{ background: 'hsl(var(--card))' }}>
              <span className="gradient-text font-heading font-bold text-base">Y</span>
            </div>
            <span className="font-heading font-bold text-lg hidden sm:block tracking-tight">Yukt</span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-0.5 flex-1 justify-center max-w-2xl">
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-lg border border-primary/25"
                      style={{ background: 'hsl(25 95% 58% / 0.12)' }}
                      transition={{ type: 'spring', duration: 0.35 }}
                    />
                  )}
                  <item.icon className="w-3.5 h-3.5 relative z-10 flex-shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                  {item.label === 'Masala AI' && (
                    <span className="relative z-10 flex items-center justify-center w-3.5 h-3.5 rounded-full text-[8px] font-bold" style={{ background: 'hsl(var(--primary))', color: 'white' }}>AI</span>
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <NotificationCenter />

            <span className={`hidden sm:inline-flex ${roleColor}`}>
              {roleEmoji} {roleLabel}
            </span>

            <button
              onClick={signOut}
              className="hidden md:flex p-2 rounded-xl hover:bg-secondary/60 transition-colors text-muted-foreground hover:text-foreground"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl hover:bg-secondary/60 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-t border-border/40"
            >
              <div className="container py-3 flex flex-col gap-1 pb-4">
                {navItems.map((item) => {
                  const active = isActive(item);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                      }`}
                      style={active ? { background: 'hsl(25 95% 58% / 0.12)', border: '1px solid hsl(25 95% 58% / 0.2)' } : {}}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="w-4 h-4" />
                        {item.label}
                      </div>
                      {active && <ChevronRight className="w-3.5 h-3.5 text-primary" />}
                    </Link>
                  );
                })}
                <div className="mt-2 pt-2 border-t border-border/40">
                  <button
                    onClick={() => { setMobileMenuOpen(false); signOut(); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="container py-6 md:py-8 relative z-10 pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="bottom-nav safe-area-pb">
        <div className="flex items-center justify-around px-2 py-2">
          {navItems.slice(0, 5).map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex flex-col items-center gap-1 px-2 py-1.5 rounded-xl transition-all ${
                  active ? 'text-primary' : 'text-muted-foreground'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="bottom-nav-active"
                    className="absolute inset-0 rounded-xl"
                    style={{ background: 'hsl(25 95% 58% / 0.12)' }}
                  />
                )}
                <item.icon className="w-5 h-5 relative" />
                <span className="text-[9px] font-medium relative">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
