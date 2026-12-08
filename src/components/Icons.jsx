import {
  AtSign,
  Award,
  BookOpen,
  Briefcase,
  Camera,
  Coffee,
  Croissant,
  CupSoda,
  Flame,
  Mail,
  MapPin,
  Medal,
  Palette,
  Salad,
  ShieldCheck,
  Soup,
  Sprout,
  UtensilsCrossed,
} from "lucide-react";

const SKILL_ICON_MAP = {
  pastry: Croissant,
  "hot-kitchen": Flame,
  "cold-kitchen": Salad,
  beverage: CupSoda,
  plating: Palette,
  recipe: BookOpen,
  photography: Camera,
  nutrition: Sprout,
};

const CERT_ICON_MAP = {
  award: Award,
  medal: Medal,
  coffee: Coffee,
  shield: ShieldCheck,
  soup: Soup,
};

const DISH_CATEGORY_ICON_MAP = {
  Pastry: Croissant,
  "Hot Kitchen": Flame,
  "Cold Kitchen": Salad,
  Drinks: CupSoda,
};

const CONTACT_ICON_MAP = {
  email: Mail,
  instagram: AtSign,
  location: MapPin,
  linkedin: Briefcase,
};

export function SkillIcon({ icon, name, size = 18, strokeWidth = 1.75 }) {
  if (typeof icon === "string" && icon.startsWith("http")) {
    return (
      <img
        src={icon}
        alt={name}
        className="skill-flag-icon"
      />
    );
  }

  const IconComponent = SKILL_ICON_MAP[icon] || UtensilsCrossed;
  return <IconComponent size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export function CertIcon({ icon, size = 24, strokeWidth = 1.75 }) {
  const IconComponent = CERT_ICON_MAP[icon] || Award;
  return <IconComponent size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export function DishCategoryIcon({ category, size = 40, strokeWidth = 1.5 }) {
  const IconComponent = DISH_CATEGORY_ICON_MAP[category] || UtensilsCrossed;
  return <IconComponent size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export function ContactIcon({ type, size = 18, strokeWidth = 1.75 }) {
  const IconComponent = CONTACT_ICON_MAP[type] || Mail;
  return <IconComponent size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}
