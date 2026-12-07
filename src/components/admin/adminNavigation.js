
import {
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  Users,
  ClipboardList,
  CreditCard,
} from "lucide-react";

export const adminNavLinks = [
  { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/admin/students", icon: Users },
  { label: "Enrollments", href: "/admin/enrollments", icon: GraduationCap },
  { label: "Courses", href: "/admin/courses", icon: BookOpen },
  { label: "Test Series", href: "/admin/test-series", icon: ClipboardList },
  {label: "Subscription Plans",href: "/admin/subscription-plans",icon: CreditCard},
];
