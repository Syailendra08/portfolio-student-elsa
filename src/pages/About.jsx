import { ChefHat, GraduationCap } from "lucide-react";
import { profile } from "../data/cookingData";
import { ContactIcon } from "../components/Icons";
import Footer from "../components/Footer";
import "./About.css";

export default function About() {
  return (
    <div className="page-wrapper">
      <div className="container about-section">
        <div className="section-label">About Me</div>
        <h1 className="section-title">
          The chef behind<br />the <em>apron</em>
        </h1>

        <div className="about-grid">
          {/* Avatar */}
          <div className="about-avatar-wrap">
            <div className="about-avatar">
              {profile.avatar
                ? <img src={profile.avatar} alt={profile.name} />
                : <ChefHat size={64} strokeWidth={1.25} aria-hidden="true" />}
            </div>
            <div className="about-badge">
              <div className="about-badge-icon">
                <GraduationCap size={22} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="about-badge-text">
                <div className="about-badge-title">1st Year Student</div>
                <div className="about-badge-sub">Culinary, SMK Baranangsiang</div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="about-content">
            <div className="section-label">My Story</div>
            <h2>A <em>passionate</em> cook with a curious palate</h2>
            <p>{profile.bio}</p>
            <p>{profile.bioExtra}</p>
            <div className="about-info">
              <div className="about-info-item">
                <span className="about-info-label">
                  <ContactIcon type="location" size={13} />
                  <span>Location</span>
                </span>
                <span className="about-info-val">{profile.location}</span>
              </div>
              <div className="about-info-item">
                <span className="about-info-label">
                  <ContactIcon type="email" size={13} />
                  <span>Email</span>
                </span>
                <span className="about-info-val">{profile.email}</span>
              </div>
              <div className="about-info-item">
                <span className="about-info-label">
                  <ContactIcon type="instagram" size={13} />
                  <span>Instagram</span>
                </span>
                <span className="about-info-val">{profile.instagram}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
