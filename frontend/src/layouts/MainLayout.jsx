import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import DemoNotice from '../components/layout/DemoNotice';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';

export default function MainLayout() {
  const { pathname, hash } = useLocation();
  const { sessionEnded } = useAuth();
  const toast = useToast();
  const reduce = useReducedMotion();

  // New page: start at the top. A link to a section (/#categories) scrolls to it instead.
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0 });
      return;
    }
    const target = document.getElementById(hash.slice(1));
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, [pathname, hash, reduce]);

  useEffect(() => {
    if (sessionEnded) toast.info('Your session has ended. Please log in again.');
  }, [sessionEnded, toast]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-lime focus:px-4 focus:py-2 focus:font-semibold focus:text-ink"
      >
        Skip to content
      </a>
      <Navbar />
      {/* Page transition: each route fades and rises in. No exit animation, so nothing waits on it. */}
      <motion.main
        id="main"
        key={pathname}
        className="flex-1"
        initial={reduce ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <Outlet />
      </motion.main>
      <Footer />
      <DemoNotice />
    </div>
  );
}
