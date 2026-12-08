import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Flame,
  Gauge,
  Globe,
  SlidersHorizontal,
  Thermometer,
  Timer,
  Users,
  Utensils,
} from "lucide-react";
import { getProjectById, getProjectStation } from "../lib/supabase";
import { DishCategoryIcon } from "../components/Icons";
import Footer from "../components/Footer";
import "./ProjectDetail.css";

function isPresent(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function getHeroStats(item, station) {
  const stats = [];

  if (isPresent(item.minutes)) {
    stats.push({
      key: "minutes",
      label: "Total",
      value: `${item.minutes}m`,
      icon: Clock,
    });
  }
  if (isPresent(item.prep_time)) {
    stats.push({
      key: "prep_time",
      label: "Prep",
      value: `${item.prep_time}m`,
      icon: Timer,
    });
  }
  if (isPresent(item.cook_time)) {
    stats.push({
      key: "cook_time",
      label: station === "Pastry" ? "Bake" : "Cook",
      value: `${item.cook_time}m`,
      icon: Flame,
    });
  }
  if (isPresent(item.difficulty)) {
    stats.push({
      key: "difficulty",
      label: "Level",
      value: item.difficulty,
      icon: Gauge,
    });
  }
  if (isPresent(item.servings)) {
    stats.push({
      key: "servings",
      label: "Servings",
      value: `${item.servings}`,
      icon: Users,
    });
  }

  return stats;
}

function getCategoryAttributes(item, station) {
  const attrs = [];

  if (station === "Pastry") {
    if (isPresent(item.baking_temperature)) {
      attrs.push({ label: "Baking Temp", value: `${item.baking_temperature}°C`, icon: Thermometer });
    }
    if (isPresent(item.pastry_type)) {
      attrs.push({ label: "Pastry Type", value: item.pastry_type, icon: SlidersHorizontal });
    }
    if (isPresent(item.texture)) {
      attrs.push({ label: "Texture", value: item.texture, icon: SlidersHorizontal });
    }
  } else if (station === "Hot Kitchen") {
    if (isPresent(item.cooking_method)) {
      attrs.push({ label: "Method", value: item.cooking_method, icon: Flame });
    }
    if (isPresent(item.spice_level)) {
      attrs.push({ label: "Spice", value: item.spice_level, icon: SlidersHorizontal });
    }
    if (isPresent(item.cuisine)) {
      attrs.push({ label: "Cuisine", value: item.cuisine, icon: Globe });
    }
  } else if (station === "Cold Kitchen") {
    if (isPresent(item.preparation_method)) {
      attrs.push({ label: "Prep Method", value: item.preparation_method, icon: SlidersHorizontal });
    }
    if (isPresent(item.serving_temperature)) {
      attrs.push({ label: "Serving Temp", value: item.serving_temperature, icon: Thermometer });
    }
    if (isPresent(item.cuisine)) {
      attrs.push({ label: "Cuisine", value: item.cuisine, icon: Globe });
    }
  } else if (station === "Drinks") {
    if (isPresent(item.drink_type)) {
      attrs.push({ label: "Drink Type", value: item.drink_type, icon: SlidersHorizontal });
    }
    if (isPresent(item.serving_temperature)) {
      attrs.push({ label: "Serving Temp", value: item.serving_temperature, icon: Thermometer });
    }
    if (isPresent(item.cuisine)) {
      attrs.push({ label: "Cuisine", value: item.cuisine, icon: Globe });
    }
  }

  return attrs;
}

export default function ProjectDetail({ projectId, onBack }) {
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeImage, setActiveImage] = useState("");
  const [activeTab, setActiveTab] = useState("ingredients");

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      if (!projectId) {
        setLoading(false);
        setErrorMsg("ID masakan tidak ditemukan.");
        return;
      }

      setLoading(true);
      setErrorMsg("");
      try {
        const data = await getProjectById(projectId);
        if (!active) return;
        if (!data) {
          setErrorMsg("Hidangan tidak ditemukan.");
          setProject(null);
        } else {
          setProject(data);
          const gallery = Array.isArray(data.gallery_images)
            ? data.gallery_images.filter(Boolean)
            : [];
          setActiveImage(data.image || gallery[0] || "");

          const hasIng = Array.isArray(data.ingredients) && data.ingredients.length > 0;
          const hasEq = Array.isArray(data.equipment) && data.equipment.length > 0;
          const hasTips = Array.isArray(data.tips)
            ? data.tips.length > 0
            : isPresent(data.tips);

          if (hasIng) setActiveTab("ingredients");
          else if (hasEq) setActiveTab("equipment");
          else if (hasTips) setActiveTab("tips");
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err.message || "Gagal memuat detail hidangan.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [projectId]);

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="container detail-state-wrap">
          <p className="detail-state-text">Memuat detail hidangan...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (errorMsg || !project) {
    return (
      <div className="page-wrapper">
        <div className="container detail-state-wrap">
          <p className="detail-state-text detail-state-text--error">
            {errorMsg || "Hidangan tidak ditemukan."}
          </p>
          <button type="button" className="btn-outline" onClick={onBack}>
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Back to My Cooking</span>
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const station = getProjectStation(project);
  const hasSubcategory = isPresent(project.category) && project.category !== station;
  const tagsList = Array.isArray(project.tags) ? project.tags.filter(Boolean) : [];
  const rawGallery = Array.isArray(project.gallery_images)
    ? project.gallery_images.filter(Boolean)
    : [];
  const allImages = Array.from(
    new Set([project.image, ...rawGallery].filter(Boolean))
  );
  const heroStats = getHeroStats(project, station);
  const categoryAttrs = getCategoryAttributes(project, station);
  const ingredients = Array.isArray(project.ingredients)
    ? project.ingredients.filter((ing) =>
        typeof ing === "string" ? Boolean(ing.trim()) : Boolean(ing?.name?.trim())
      )
    : [];
  const equipment = Array.isArray(project.equipment)
    ? project.equipment.filter((eq) => isPresent(eq))
    : [];
  const tips = Array.isArray(project.tips)
    ? project.tips.filter((tip) => isPresent(tip))
    : isPresent(project.tips)
      ? [project.tips]
      : [];

  const availableTabs = [
    ingredients.length > 0 && { id: "ingredients", label: "Ingredients", count: ingredients.length },
    equipment.length > 0 && { id: "equipment", label: "Equipment", count: equipment.length },
    tips.length > 0 && { id: "tips", label: "Tips", count: tips.length },
  ].filter(Boolean);

  const resolvedTab = availableTabs.some((t) => t.id === activeTab)
    ? activeTab
    : availableTabs[0]?.id || "";

  const hasRightPanel =
    heroStats.length > 0 || categoryAttrs.length > 0 || availableTabs.length > 0;

  return (
    <div className="page-wrapper">
      <div className="container hud-detail-page">
        {/* 3-COLUMN HUD: LEFT INFO | CENTER HORIZONTAL IMAGE | RIGHT HUD INSPECTOR */}
        <div className={`hud-grid ${!hasRightPanel ? "hud-grid--no-right" : ""}`}>
          {/* LEFT SIDEBAR: BREADCRUMB, CATEGORY, TITLE, DESC, TAGS, DATE */}
          <aside className="hud-left-sidebar">
            <button type="button" className="hud-back-btn" onClick={onBack}>
              <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Back to My Cooking</span>
            </button>

            <div className="section-label hud-category-label">
              {station}
              {hasSubcategory ? ` · ${project.category}` : ""}
            </div>

            <h1 className="hud-title">{project.title}</h1>

            {isPresent(project.description) && (
              <p className="hud-description">{project.description}</p>
            )}

            {tagsList.length > 0 && (
              <div className="hud-tags">
                {tagsList.map((tag, idx) => (
                  <span key={idx} className="hud-tag">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {(isPresent(project.date) || (station === "Pastry" && isPresent(project.cuisine))) && (
              <div className="hud-meta-strip">
                {isPresent(project.date) && (
                  <span className="hud-meta-item">
                    <Calendar size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>{project.date}</span>
                  </span>
                )}
                {station === "Pastry" && isPresent(project.cuisine) && (
                  <span className="hud-meta-item">
                    <Globe size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>{project.cuisine}</span>
                  </span>
                )}
              </div>
            )}
          </aside>

          {/* CENTER STAGE: BIG HORIZONTAL FOOD IMAGE + SUBTLE GALLERY */}
          <div className="hud-center-stage">
            <div className="hud-photo-wrap">
              {activeImage ? (
                <img src={activeImage} alt={project.title} />
              ) : (
                <div className="hud-photo-placeholder">
                  <DishCategoryIcon category={station} size={68} strokeWidth={1.25} />
                </div>
              )}
            </div>

            {allImages.length > 1 && (
              <div className="hud-gallery-bar" role="list" aria-label="Galeri foto hidangan">
                {allImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    className={`hud-gallery-thumb ${activeImage === imgUrl ? "active" : ""}`}
                    onClick={() => setActiveImage(imgUrl)}
                    aria-label={`Tampilkan foto ${idx + 1}`}
                    aria-pressed={activeImage === imgUrl}
                  >
                    <img src={imgUrl} alt={`${project.title} ${idx + 1}`} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR: COMPACT HUD STATS + ATTRIBUTES + SWITCHABLE TABS */}
          {hasRightPanel && (
            <aside className="hud-inspector" aria-label="Informasi dan statistik hidangan">
              {heroStats.length > 0 && (
                <div className="hud-stats-bar">
                  {heroStats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div key={stat.key} className="hud-stat-cell">
                        <span className="hud-stat-label">
                          <Icon size={12} strokeWidth={1.75} aria-hidden="true" />
                          <span>{stat.label}</span>
                        </span>
                        <span className="hud-stat-val">{stat.value}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {categoryAttrs.length > 0 && (
                <div className="hud-attrs-strip">
                  {categoryAttrs.map((attr) => {
                    const Icon = attr.icon;
                    return (
                      <div key={attr.label} className="hud-attr-cell">
                        <span className="hud-attr-label">
                          <Icon size={12} strokeWidth={1.75} aria-hidden="true" />
                          <span>{attr.label}</span>
                        </span>
                        <span className="hud-attr-val">{attr.value}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {availableTabs.length > 0 && (
                <div className="hud-tabs-box">
                  <div className="hud-tab-list" role="tablist" aria-label="Detail resep">
                    {availableTabs.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={resolvedTab === tab.id}
                        className={`hud-tab-btn ${resolvedTab === tab.id ? "active" : ""}`}
                        onClick={() => setActiveTab(tab.id)}
                      >
                        <span>{tab.label}</span>
                        <span className="hud-tab-count">{tab.count}</span>
                      </button>
                    ))}
                  </div>

                  <div className="hud-tab-panel" role="tabpanel">
                    {resolvedTab === "ingredients" && (
                      <ul className="hud-ingredients-list">
                        {ingredients.map((ing, idx) => {
                          const name = typeof ing === "string" ? ing : ing.name;
                          const qty = typeof ing === "string" ? "" : ing.quantity;
                          const unit = typeof ing === "string" ? "" : ing.unit;
                          const measure = [qty, unit].filter((v) => isPresent(v)).join(" ");
                          return (
                            <li key={idx} className="hud-ingredient-row">
                              <span className="hud-ingredient-name">{name}</span>
                              {measure && (
                                <span className="hud-ingredient-measure">{measure}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {resolvedTab === "equipment" && (
                      <ul className="hud-equipment-list">
                        {equipment.map((eq, idx) => (
                          <li key={idx} className="hud-equipment-row">
                            <Utensils size={14} strokeWidth={1.75} className="hud-row-icon" aria-hidden="true" />
                            <span>{eq}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {resolvedTab === "tips" && (
                      <ul className="hud-tips-list">
                        {tips.map((tip, idx) => (
                          <li key={idx} className="hud-tip-row">
                            <Check size={14} strokeWidth={1.75} className="hud-row-icon" aria-hidden="true" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
}
