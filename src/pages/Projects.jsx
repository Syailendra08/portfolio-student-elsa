import { useState, useEffect } from "react";
import { getProjects, getProjectStation, COOKING_CATEGORIES } from "../lib/supabase";
import { getCuisineMeta } from "../lib/cuisine";
import { DishCategoryIcon } from "../components/Icons";
import Footer from "../components/Footer";
import "./Projects.css";

const categories = ["All", ...COOKING_CATEGORIES];

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const MONTH_NAME_MAP = {
  january: "Jan", jan: "Jan", januari: "Jan",
  february: "Feb", feb: "Feb", februari: "Feb",
  march: "Mar", mar: "Mar", maret: "Mar",
  april: "Apr", apr: "Apr",
  may: "May", mei: "May",
  june: "Jun", jun: "Jun", juni: "Jun",
  july: "Jul", jul: "Jul", juli: "Jul",
  august: "Aug", aug: "Aug", agustus: "Aug",
  september: "Sep", sep: "Sep", sept: "Sep",
  october: "Oct", oct: "Oct", oktober: "Oct",
  november: "Nov", nov: "Nov",
  december: "Dec", dec: "Dec", desember: "Dec",
};

function formatEditorialDate(rawDate) {
  if (!rawDate) return "";
  const trimmed = String(rawDate).trim();

  // ISO format YYYY-MM-DD or YYYY-MM
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/);
  if (isoMatch) {
    const year = isoMatch[1];
    const monthIndex = Number(isoMatch[2]) - 1;
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${SHORT_MONTHS[monthIndex]} ${year}`;
    }
  }

  // Month name + year e.g. "March 2025"
  const textMatch = trimmed.match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (textMatch) {
    const abbr = MONTH_NAME_MAP[textMatch[1].toLowerCase()];
    if (abbr) return `${abbr} ${textMatch[2]}`;
  }

  return trimmed;
}

function getArchiveGridClass() {
  return "archive-grid archive-grid--4";
}

function buildPreviewLine(item) {
  if (item.description && String(item.description).trim()) {
    return String(item.description).trim();
  }
  if (Array.isArray(item.ingredients) && item.ingredients.length > 0) {
    const names = item.ingredients
      .slice(0, 4)
      .map((ing) => (typeof ing === "string" ? ing : ing?.name))
      .filter(Boolean);
    if (names.length > 0) return names.join(" · ");
  }
  return "";
}

function ProjectCard({ item, onSelect }) {
  const station = getProjectStation(item);
  const categoryLabel = item.category || station;
  const cuisineMeta = getCuisineMeta(item.cuisine);
  const hasDuration =
    item.minutes !== null && item.minutes !== undefined && item.minutes !== "";
  const editorialDate = formatEditorialDate(item.date);
  const previewLine = buildPreviewLine(item);

  const metaParts = [];
  if (categoryLabel) metaParts.push(categoryLabel.toUpperCase());
  if (categoryLabel.toLowerCase() !== station.toLowerCase()) {
    metaParts.push(station.toUpperCase());
  }
  if (hasDuration) metaParts.push(`${item.minutes} MIN`);
  if (editorialDate) metaParts.push(editorialDate.toUpperCase());

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(item.id);
    }
  };

  return (
    <article
      className="archive-card"
      onClick={() => onSelect(item.id)}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Lihat detail ${item.title}`}
    >
      <div className="archive-photo">
        {item.image ? (
          <img src={item.image} alt={item.title} loading="lazy" />
        ) : (
          <div className="archive-photo-placeholder">
            <DishCategoryIcon category={station} size={46} strokeWidth={1.25} />
          </div>
        )}
      </div>

      <div className="archive-card-body">
        {metaParts.length > 0 && (
          <div className="archive-meta-line">{metaParts.join(" · ")}</div>
        )}

        <div className="archive-title-row">
          <h2 className="archive-card-title">{item.title}</h2>
          {cuisineMeta?.flagUrl && (
            <img
              src={cuisineMeta.flagUrl}
              alt={cuisineMeta.country}
              title={cuisineMeta.label}
              className="archive-title-flag"
              loading="lazy"
            />
          )}
        </div>

        {previewLine && <p className="archive-tasting-note">{previewLine}</p>}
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

  const categoryCounts = categories.reduce((acc, cat) => {
    acc[cat] =
      cat === "All"
        ? projectsList.length
        : projectsList.filter((p) => getProjectStation(p) === cat).length;
    return acc;
  }, {});

  const filtered =
    activeFilter === "All"
      ? projectsList
      : projectsList.filter((p) => getProjectStation(p) === activeFilter);

  const handleOpenDetail = (id) => {
    if (onSelectProject) {
      onSelectProject(id);
    }
  };

  const gridClass = getArchiveGridClass();

  return (
    <div className="page-wrapper archive-page-wrapper">
      <div className="container archive-section">
        {/* ASYMMETRIC EDITORIAL HEADER + UNDERLINE TABS */}
        <header className="archive-header">
          <div className="archive-heading-group">
            <h1 className="archive-title">Kitchen Archive</h1>
          </div>

          <nav className="archive-tabs" aria-label="Filter kategori masakan">
            {categories.map((cat) => {
              const count = String(categoryCounts[cat] || 0).padStart(2, "0");
              return (
                <button
                  key={cat}
                  type="button"
                  className={`archive-tab ${activeFilter === cat ? "active" : ""}`}
                  onClick={() => setActiveFilter(cat)}
                >
                  <span>{cat}</span>
                  <span className="archive-tab-count">({count})</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* STATES / EDITORIAL GRID */}
        {loading ? (
          <div className="archive-state-box">Memuat katalog masakan...</div>
        ) : errorMsg ? (
          <div className="archive-state-box archive-state-box--error">{errorMsg}</div>
        ) : filtered.length === 0 ? (
          <div className="archive-state-box">
            {projectsList.length === 0
              ? "Belum ada hidangan yang dipublikasikan."
              : `Belum ada hidangan di kategori ${activeFilter}.`}
          </div>
        ) : (
          <div className={gridClass}>
            {filtered.map((item) => (
              <ProjectCard
                key={item.id}
                item={item}
                onSelect={handleOpenDetail}
              />
            ))}
          </div>
        )}
      </div>

      <Footer showAdminLink onNavigate={onNavigate} />
    </div>
  );
}
