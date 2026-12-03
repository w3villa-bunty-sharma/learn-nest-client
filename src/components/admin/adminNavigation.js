import { BookOpen, GraduationCap, LayoutDashboard, Users } from "lucide-react";

export const adminNavLinks = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/admin/students", icon: Users },
  { label: "Enrollments", href: "/admin/enrollments", icon: GraduationCap },
  { label: "Courses", href: "/admin/courses", icon: BookOpen },
];
