import { useState, useEffect } from "react";
import { Calendar, Clock } from "lucide-react";
import { getProjects, getProjectStation, COOKING_CATEGORIES } from "../lib/supabase";
import { DishCategoryIcon } from "../components/Icons";
import Footer from "../components/Footer";
import "./Projects.css";

const categories = ["All", ...COOKING_CATEGORIES];

function ProjectCard({ item, onSelect }) {
  const tagsList = Array.isArray(item.tags) ? item.tags : [];
  const station = getProjectStation(item);
  const categoryLabel = item.category || station;
  const hasDuration = item.minutes !== null && item.minutes !== undefined && item.minutes !== "";

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(item.id);
    }
  };

  return (
    <article
      className="project-card project-card--catalog"
      onClick={() => onSelect(item.id)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Lihat detail ${item.title}`}
    >
      <div className="project-img">
        {item.image
          ? <img src={item.image} alt={item.title} loading="lazy" />
          : (
            <span style={{ position: "relative", zIndex: 1, display: "inline-flex" }}>
              <DishCategoryIcon category={station} size={48} strokeWidth={1.35} />
            </span>
          )}
        <span className="project-cat-badge">{categoryLabel}</span>
      </div>

      <div className="project-body project-body--compact">
        <h2 className="project-title">{item.title}</h2>

        {tagsList.length > 0 && (
          <div className="project-tags">
            {tagsList.map((t, idx) => (
              <span className="tag" key={idx}>{t}</span>
            ))}
          </div>
        )}

        {(hasDuration || item.date) && (
          <div className="project-meta-row">
            {hasDuration && (
              <span className="project-meta-item">
                <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.minutes} min</span>
              </span>
            )}
            {item.date && (
              <span className="project-meta-item">
                <Calendar size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>{item.date}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default function Projects({ onNavigate, onSelectProject }) {
  const [projectsList, setProjectsList] = useState([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoading(true);
      setErrorMsg("");
      try {
        const data = await getProjects();
        if (active) {
          setProjectsList(data);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || "Gagal memuat data masakan.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const filtered = activeFilter === "All"
    ? projectsList
    : projectsList.filter((p) => getProjectStation(p) === activeFilter);

  const handleOpenDetail = (id) => {
    if (onSelectProject) {
      onSelectProject(id);
    }
  };

  return (
    <div className="page-wrapper">
      <div className="container projects-section">
        <div className="section-label">My Cooking</div>
        <h1 className="section-title">
          All of my<br /><em>creations</em>
        </h1>
        <p className="section-sub">Browse by station or select a dish to inspect its full culinary profile.</p>

        {/* Filter bar */}
        <div className="filter-bar">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`filter-btn ${activeFilter === cat ? "active" : ""}`}
              onClick={() => setActiveFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* States */}
        {loading ? (
          <div className="projects-state-box">Memuat katalog masakan...</div>
        ) : errorMsg ? (
          <div className="projects-state-box projects-state-box--error">{errorMsg}</div>
        ) : filtered.length === 0 ? (
          <div className="projects-state-box">
            {projectsList.length === 0
              ? "Belum ada hidangan yang dipublikasikan."
              : `Belum ada hidangan di kategori ${activeFilter}.`}
          </div>
        ) : (
          <div className="projects-grid">
            {filtered.map((item) => (
              <ProjectCard
                key={item.id}
                item={item}
                onSelect={handleOpenDetail}
              />
            ))}
          </div>
        )}

        {!loading && !errorMsg && (
          <p className="projects-count">
            Showing {filtered.length} of {projectsList.length} dishes
          </p>
        )}
      </div>

      <Footer showAdminLink onNavigate={onNavigate} />
    </div>
  );
}
