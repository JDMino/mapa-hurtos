export function AdminHomePage() {
  return (
    <section className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-800">
      <h1 className="text-xl font-semibold">Panel listo</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        La sesión y el MFA están activos. Las herramientas de moderación, reportes, bajas,
        configuración y auditoría se agregan en los próximos pasos (F8.6 en adelante).
      </p>
    </section>
  )
}
