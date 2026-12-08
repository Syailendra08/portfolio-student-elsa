// ============================================================
//  COOKING PORTFOLIO DATA
//  Edit this file to update your portfolio content
// ============================================================

import avatarImage from '../images/avatar.jpeg';
export const profile = {
  name: "Elsa Prima",
  tagline: "Culinary Arts Student & Passionate Home Chef",
  subtitle: "Turning ingredients into stories, one plate at a time.",
  bio: `Hi! I'm Elsa Prima Ayunda, a first-year Culinary Arts student with a deep love for food that tells a story. I believe cooking is a language — every dish speaks of culture, memory, and creativity. From the delicate folds of pastry dough to the bold heat of a wok, I explore every corner of the kitchen with curiosity and heart.`,
  bioExtra: `Currently studying at SMK Baranangsiang Bogor, I specialise in Pastry & Baking but love experimenting across all culinary disciplines. When I'm not in the kitchen, you'll find me food-journaling, visiting local markets, or testing my grandmother's recipes with a modern twist.`,
  avatar: avatarImage, // e.g. "/images/avatar.jpg"
  location: "Bogor, West Java, Indonesia",
  email: "elsaprimaayundasayang@gmail.com",
  instagram: "@els.acherie",
  linkedin: "",
};

export const skills = [
  { name: "Pastry & Baking", level: 92, icon: "pastry" },
  { name: "Hot Kitchen", level: 85, icon: "hot-kitchen" },
  { name: "Cold Kitchen", level: 78, icon: "cold-kitchen" },
  { name: "Beverage Crafting", level: 80, icon: "beverage" },
  { name: "Plating & Presentation", level: 90, icon: "plating" },
  { name: "Recipe Development", level: 88, icon: "recipe" },
  { name: "Food Photography", level: 75, icon: "photography" },
  { name: "Nutrition Basics", level: 70, icon: "nutrition" },
  { name: "Mandarin", level: 20, icon: "https://flagicons.lipis.dev/flags/4x3/cn.svg" },
  { name: "English", level: 80, icon: "https://flagicons.lipis.dev/flags/4x3/gb.svg" },
];

// image: path to your certificate photo e.g. "/images/certs/servsafe.jpg" or imported image
// Leave image as "" to show icon placeholder
export const certificates = [
  { title: "ServSafe Food Handler Certification", issuer: "National Restaurant Association", year: "2024", icon: "award", image: "" },
  { title: "Le Cordon Bleu — Patisserie Fundamentals", issuer: "Le Cordon Bleu Online", year: "2023", icon: "medal", image: "" },
  { title: "Barista Level 1 — SCA Foundation", issuer: "Specialty Coffee Association", year: "2023", icon: "coffee", image: "" },
  { title: "Basic Hygiene & Food Safety", issuer: "BPOM Indonesia", year: "2022", icon: "shield", image: "" },
  { title: "Asian Cuisine Masterclass", issuer: "Yummy Corp Academy", year: "2024", icon: "soup", image: "" },
];

// CATEGORIES: "Pastry" | "Hot Kitchen" | "Cold Kitchen" | "Drinks"
// image: path to your photo e.g. "/images/dishes/croissant.jpg"
// Leave image as "" to show category icon placeholder
export const cookingProjects = [];
