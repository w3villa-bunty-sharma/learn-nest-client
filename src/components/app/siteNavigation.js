import {
  BookOpen,
  CircleHelp,
  Compass,
  LayoutDashboard,
} from "lucide-react";

export const exploreLinks = [
  { label: "Home", href: "/", icon: LayoutDashboard },
  { label: "Courses", href: "/courses", icon: BookOpen },
  { label: "About Us", href: "/about", icon: Compass },
  { label: "Contact", href: "/contact", icon: CircleHelp },
];

export function isNavigationActive(pathname, href) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
