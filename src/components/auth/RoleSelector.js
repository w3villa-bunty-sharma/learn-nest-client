const ROLE_OPTIONS = [
  { value: "student", label: "Student", detail: "Learn and enroll in courses" },
  { value: "admin", label: "Admin", detail: "Manage the LearnNest platform" },
];

export default function RoleSelector({ value, onChange, label }) {
  return (
    <fieldset>
      <legend className="mb-2 block text-sm font-bold text-slate-700">{label}</legend>
      <div className="grid grid-cols-2 gap-3">
        {ROLE_OPTIONS.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`rounded-xl border px-4 py-3 text-left transition focus:outline-none focus:ring-2 focus:ring-indigo-300 ${
                selected
                  ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-200"
                  : "border-indigo-100 bg-white hover:border-indigo-300"
              }`}
            >
              <span className="block text-sm font-bold text-slate-800">{option.label}</span>
              <span className="mt-1 block text-xs text-slate-500">{option.detail}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
