import { useEffect, useRef, useState } from "react";
import { Maximize2, X } from "lucide-react";
import { skills, certificates as fallbackCertificates } from "../data/cookingData";
import { getCertificates } from "../lib/supabase";
import { CertIcon, SkillIcon } from "../components/Icons";
import Footer from "../components/Footer";
import "./Skills.css";

export default function Skills() {
  const barsRef = useRef([]);
  const [certsList, setCertsList] = useState(fallbackCertificates);
  const [selectedCert, setSelectedCert] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      barsRef.current.forEach((el) => {
        if (el) el.style.width = el.dataset.level + "%";
      });
    }, 80);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    async function loadCerts() {
      const data = await getCertificates();
      if (data && data.length > 0) {
        setCertsList(data);
      }
    }
    loadCerts();
  }, []);

  useEffect(() => {
    if (!selectedCert) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedCert(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCert]);

  return (
    <div className="page-wrapper">
      <div className="container skills-section">
        <div className="section-label">Skills & Certificates</div>
        <h1 className="section-title">
          What I bring to<br />the <em>kitchen</em>
        </h1>
        <p className="section-sub">Honed through years of study, practice, and a genuine love for food.</p>

        <div className="section-label" style={{ marginBottom: 24 }}>Technical Skills</div>
        <div className="skills-grid">
          {skills.map((s, i) => (
            <div className="skill-item" key={s.name}>
              <div className="skill-top">
                <div className="skill-name">
                  <span className="skill-icon">
                    <SkillIcon icon={s.icon} name={s.name} />
                  </span>
                  {s.name}
                </div>
                <div className="skill-pct">{s.level}%</div>
              </div>
              <div className="skill-bar">
                <div
                  className="skill-fill"
                  data-level={s.level}
                  ref={(el) => (barsRef.current[i] = el)}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="section-label" style={{ marginTop: 60, marginBottom: 24 }}>
          Certificates & Achievements
        </div>
        <div className="certs-grid">
          {certsList.map((c) => {
            const hasImage = Boolean(c.image);
            return (
              <div
                className={`cert-card ${hasImage ? "cert-card--clickable" : ""}`}
                key={c.id || c.title}
                onClick={hasImage ? () => setSelectedCert(c) : undefined}
                onKeyDown={
                  hasImage
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedCert(c);
                        }
                      }
                    : undefined
                }
                role={hasImage ? "button" : undefined}
                tabIndex={hasImage ? 0 : undefined}
                aria-label={hasImage ? `Lihat sertifikat ${c.title}` : undefined}
              >
                {hasImage ? (
                  <div className="cert-thumb">
                    <img src={c.image} alt={c.title} loading="lazy" />
                    <span className="cert-zoom-badge" aria-hidden="true">
                      <Maximize2 size={14} strokeWidth={1.75} />
                    </span>
                  </div>
                ) : (
                  <div className="cert-icon">
                    <CertIcon icon={c.icon} />
                  </div>
                )}
                <div className="cert-title">{c.title}</div>
                <div className="cert-issuer">{c.issuer}</div>
                <span className="cert-year">{c.year}</span>
              </div>
            );
          })}
        </div>
      </div>

      {selectedCert && (
        <div
          className="cert-modal-backdrop"
          onClick={() => setSelectedCert(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedCert.title}
        >
          <div className="cert-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="cert-modal-close"
              onClick={() => setSelectedCert(null)}
              aria-label="Tutup pratinjau sertifikat"
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className="cert-modal-media">
              <img src={selectedCert.image} alt={selectedCert.title} />
            </div>
            <div className="cert-modal-caption">
              <div className="cert-modal-title">{selectedCert.title}</div>
              <div className="cert-modal-meta">
                {selectedCert.issuer}
                {selectedCert.year ? ` · ${selectedCert.year}` : ""}
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
