import { Heart, Lock } from "lucide-react";

export default function Footer({ showAdminLink = false, onNavigate }) {
  return (
    <footer className="site-footer">
      Developed with{" "}
      <span className="footer-heart" aria-label="love">
        <Heart size={13} strokeWidth={2} fill="currentColor" aria-hidden="true" />
      </span>{" "}
      by{" "}
      <a
        href="https://portofolio-react-syailendra.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Syailendra
      </a>{" "}
      &middot; All rights reserved &copy; 2025
      {showAdminLink && (
        <>
          {" "}
          &middot;{" "}
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              if (onNavigate) onNavigate("admin");
            }}
            className="footer-admin-link"
            title="Admin Panel"
          >
            <Lock size={12} strokeWidth={1.75} aria-hidden="true" />
            <span>Admin</span>
          </a>
        </>
      )}
    </footer>
  );
}
