import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { getProjectById, getProjectStation } from "../lib/supabase";
import { getCuisineMeta } from "../lib/cuisine";
import { DishCategoryIcon } from "../components/Icons";
import Footer from "../components/Footer";
import "./ProjectDetail.css";

function isPresent(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function getMetadataItems(item, station) {
  const items = [];

  if (isPresent(item.minutes)) {
    items.push({ label: "Total Time", value: `${item.minutes} min` });
  }
  if (isPresent(item.prep_time)) {
    items.push({ label: "Prep Time", value: `${item.prep_time} min` });
  }
  if (isPresent(item.cook_time)) {
    items.push({
      label: station === "Pastry" ? "Bake Time" : "Cook Time",
      value: `${item.cook_time} min`,
    });
  }
  if (isPresent(item.difficulty)) {
    items.push({ label: "Difficulty", value: item.difficulty });
  }
  if (isPresent(item.servings)) {
    items.push({
      label: "Servings",
      value: `${item.servings} ${Number(item.servings) === 1 ? "portion" : "portions"}`,
    });
  }

  return items;
}

function getCategoryAttributes(item, station) {
  const attrs = [];

  if (station === "Pastry") {
    if (isPresent(item.baking_temperature)) {
      attrs.push({ label: "Baking Temperature", value: `${item.baking_temperature}°C` });
    }
    if (isPresent(item.pastry_type)) {
      attrs.push({ label: "Pastry Type", value: item.pastry_type });
    }
    if (isPresent(item.texture)) {
      attrs.push({ label: "Texture", value: item.texture });
    }
    if (isPresent(item.cuisine)) {
      attrs.push({ label: "Cuisine", value: item.cuisine });
    }
  } else if (station === "Hot Kitchen") {
    if (isPresent(item.cooking_method)) {
      attrs.push({ label: "Cooking Method", value: item.cooking_method });
    }
    if (isPresent(item.spice_level)) {
      attrs.push({ label: "Spice Level", value: item.spice_level });
    }
    if (isPresent(item.cuisine)) {
      attrs.push({ label: "Cuisine", value: item.cuisine });
    }
  } else if (station === "Cold Kitchen") {
    if (isPresent(item.preparation_method)) {
      attrs.push({ label: "Preparation Method", value: item.preparation_method });
    }
    if (isPresent(item.serving_temperature)) {
      attrs.push({ label: "Serving Temperature", value: item.serving_temperature });
    }
    if (isPresent(item.cuisine)) {
      attrs.push({ label: "Cuisine", value: item.cuisine });
    }
  } else if (station === "Drinks") {
    if (isPresent(item.drink_type)) {
      attrs.push({ label: "Drink Type", value: item.drink_type });
    }
    if (isPresent(item.serving_temperature)) {
      attrs.push({ label: "Serving Temperature", value: item.serving_temperature });
    }
    if (isPresent(item.cuisine)) {
      attrs.push({ label: "Cuisine", value: item.cuisine });
    }
  }

  return attrs;
}

export default function ProjectDetail({ projectId, onBack }) {
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeImage, setActiveImage] = useState("");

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
      <div className="page-wrapper editorial-detail-wrapper">
        <div className="container editorial-state">
          <p className="editorial-state-text">Loading recipe...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (errorMsg || !project) {
    return (
      <div className="page-wrapper editorial-detail-wrapper">
        <div className="container editorial-state">
          <p className="editorial-state-text editorial-state-text--error">
            {errorMsg || "Recipe not found."}
          </p>
          <button type="button" className="editorial-back-btn" onClick={onBack}>
            <ArrowLeft size={15} strokeWidth={1.6} aria-hidden="true" />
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

  const metaItems = getMetadataItems(project, station);
  const categoryAttrs = getCategoryAttributes(project, station);
  const cuisineMeta = getCuisineMeta(project.cuisine);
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

  const hasSidebar = ingredients.length > 0 || equipment.length > 0;

  return (
    <div className="page-wrapper editorial-detail-wrapper">
      <article className="container editorial-container">
        {/* TOP BREADCRUMB */}
        <nav className="editorial-breadcrumb" aria-label="Breadcrumb">
          <button type="button" className="editorial-back-btn" onClick={onBack}>
            <ArrowLeft size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>Back to My Cooking</span>
          </button>
        </nav>

        {/* EDITORIAL HEADER + ORIGIN STAMP */}
        <header className="editorial-header-row">
          <div className="editorial-header">
            <div className="editorial-kicker-row">
              <span className="editorial-kicker">
                {station}
                {hasSubcategory ? ` — ${project.category}` : ""}
              </span>
              {isPresent(project.date) && (
                <span className="editorial-date">{project.date}</span>
              )}
            </div>

            <h1 className="editorial-title">{project.title}</h1>

            {isPresent(project.description) && (
              <p className="editorial-lead">{project.description}</p>
            )}

            {tagsList.length > 0 && (
              <div className="editorial-tags" aria-label="Recipe tags">
                {tagsList.map((tag, idx) => (
                  <span key={idx} className="editorial-tag">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {cuisineMeta && (
            <div className="editorial-origin-stamp" title={cuisineMeta.label}>
              {cuisineMeta.flagUrl && (
                <img
                  src={cuisineMeta.flagUrl}
                  alt={cuisineMeta.country}
                  className="editorial-origin-flag"
                />
              )}
              <span className="editorial-origin-code">
                {cuisineMeta.code || cuisineMeta.label}
              </span>
              {cuisineMeta.code && (
                <span className="editorial-origin-sub">{cuisineMeta.country}</span>
              )}
            </div>
          )}
        </header>

        {/* CLEAN METADATA SECTION */}
        {(metaItems.length > 0 || categoryAttrs.length > 0) && (
          <section className="editorial-meta-band" aria-label="Recipe details">
            {metaItems.length > 0 && (
              <dl className="editorial-meta-grid">
                {metaItems.map((item) => (
                  <div key={item.label} className="editorial-meta-cell">
                    <dt className="editorial-meta-label">{item.label}</dt>
                    <dd className="editorial-meta-value">{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {categoryAttrs.length > 0 && (
              <dl className="editorial-spec-grid">
                {categoryAttrs.map((attr) => (
                  <div key={attr.label} className="editorial-spec-cell">
                    <dt className="editorial-meta-label">{attr.label}</dt>
                    <dd className="editorial-spec-value">{attr.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )}

        {/* TWO-COLUMN EDITORIAL BODY: MAIN PHOTO + INSTRUCTIONS | STICKY INGREDIENTS & EQUIPMENT */}
        <div
          className={`editorial-body-grid ${
            !hasSidebar ? "editorial-body-grid--single" : ""
          }`}
        >
          {/* PRIMARY EDITORIAL COLUMN */}
          <div className="editorial-main">
            {/* PRIMARY RECIPE PHOTOGRAPHY */}
            <figure className="editorial-figure">
              <div className="editorial-photo-frame">
                {activeImage ? (
                  <img src={activeImage} alt={project.title} />
                ) : (
                  <div className="editorial-photo-placeholder">
                    <DishCategoryIcon category={station} size={64} strokeWidth={1.2} />
                  </div>
                )}
              </div>

              {allImages.length > 1 && (
                <div className="editorial-gallery" role="list" aria-label="Recipe gallery">
                  {allImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      className={`editorial-gallery-thumb ${
                        activeImage === imgUrl ? "active" : ""
                      }`}
                      onClick={() => setActiveImage(imgUrl)}
                      aria-label={`View photo ${idx + 1}`}
                      aria-pressed={activeImage === imgUrl}
                    >
                      <img src={imgUrl} alt={`${project.title} ${idx + 1}`} loading="lazy" />
                    </button>
                  ))}
                </div>
              )}
            </figure>

            {/* COOKING NOTES & INSTRUCTIONS */}
            {tips.length > 0 && (
              <section className="editorial-notes-section" aria-labelledby="notes-heading">
                <h2 id="notes-heading" className="editorial-section-heading">
                  Method &amp; Kitchen Notes
                </h2>
                <ol className="editorial-notes-list">
                  {tips.map((tip, idx) => (
                    <li key={idx} className="editorial-note-item">
                      <span className="editorial-note-num">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <p className="editorial-note-text">{tip}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          {/* STICKY INGREDIENTS & EQUIPMENT SIDE PANEL */}
          {hasSidebar && (
            <aside className="editorial-sidebar" aria-label="Ingredients and equipment">
              <div className="editorial-sticky-panel">
                {ingredients.length > 0 && (
                  <section className="editorial-panel-block" aria-labelledby="ingredients-heading">
                    <div className="editorial-panel-header">
                      <h2 id="ingredients-heading" className="editorial-panel-title">
                        Ingredients
                      </h2>
                      <span className="editorial-panel-count">{ingredients.length} items</span>
                    </div>

                    <ul className="editorial-ingredients-list">
                      {ingredients.map((ing, idx) => {
                        const name = typeof ing === "string" ? ing : ing.name;
                        const qty = typeof ing === "string" ? "" : ing.quantity;
                        const unit = typeof ing === "string" ? "" : ing.unit;
                        const measure = [qty, unit].filter((v) => isPresent(v)).join(" ");

                        return (
                          <li key={idx} className="editorial-ingredient-row">
                            <span className="editorial-ingredient-name">{name}</span>
                            {measure && (
                              <span className="editorial-ingredient-measure">{measure}</span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {equipment.length > 0 && (
                  <section className="editorial-panel-block" aria-labelledby="equipment-heading">
                    <div className="editorial-panel-header">
                      <h2 id="equipment-heading" className="editorial-panel-title">
                        Equipment
                      </h2>
                    </div>

                    <ul className="editorial-equipment-list">
                      {equipment.map((eq, idx) => (
                        <li key={idx} className="editorial-equipment-row">
                          {eq}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </aside>
          )}
        </div>
      </article>

      <Footer />
    </div>
  );
}
