import { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import About from "./pages/About";
import Skills from "./pages/Skills";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Contact from "./pages/Contact";
import Admin from "./pages/Admin";
import "./styles/global.css";

const pages = {
  home:     Home,
  about:    About,
  skills:   Skills,
  projects: Projects,
  contact:  Contact,
  admin:    Admin,
};

function parseHashRoute() {
  const hash = window.location.hash || "";
  if (hash === "#admin" || window.location.search.includes("admin")) {
    return { page: "admin", projectId: null };
  }
  const projectMatch = hash.match(/^#project\/(\d+)$/);
  if (projectMatch) {
    return { page: "project-detail", projectId: Number(projectMatch[1]) };
  }
  return { page: "home", projectId: null };
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "light";
  });

  const initialRoute = parseHashRoute();
  const [activePage, setActivePage] = useState(initialRoute.page);
  const [selectedProjectId, setSelectedProjectId] = useState(initialRoute.projectId);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash || "";
      if (hash === "#admin") {
        setActivePage("admin");
        setSelectedProjectId(null);
        return;
      }
      const projectMatch = hash.match(/^#project\/(\d+)$/);
      if (projectMatch) {
        setSelectedProjectId(Number(projectMatch[1]));
        setActivePage("project-detail");
        return;
      }
      if (!hash && activePage === "project-detail") {
        setActivePage("projects");
        setSelectedProjectId(null);
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [activePage]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function navigate(pageId) {
    setActivePage(pageId);
    setSelectedProjectId(null);
    window.location.hash = pageId === "admin" ? "admin" : "";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openProjectDetail(projectId) {
    setSelectedProjectId(projectId);
    setActivePage("project-detail");
    window.location.hash = `project/${projectId}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const PageComponent = pages[activePage] || Home;

  return (
    <>
      <Navbar 
        activePage={activePage} 
        onNavigate={navigate} 
        theme={theme} 
        onToggleTheme={toggleTheme} 
      />
      {activePage === "project-detail" ? (
        <ProjectDetail
          projectId={selectedProjectId}
          onBack={() => navigate("projects")}
        />
      ) : (
        <PageComponent
          onNavigate={navigate}
          onSelectProject={openProjectDetail}
        />
      )}
    </>
  );
}


