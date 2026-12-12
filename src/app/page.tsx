// Página provisória: mostra os tokens do tema até as telas do totem existirem.
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-linear-to-br from-brand-800 via-brand-600 to-brand-500 p-8">
      <section className="w-full max-w-xl rounded-card bg-white p-10 shadow-xl">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-600">
          Seja bem-vindo
        </p>
        <h1 className="mt-3 text-4xl font-extrabold text-brand-800">Totem Igreja</h1>
        <p className="mt-4 text-lg text-muted">
          Base do projeto pronta. As telas do totem e o painel administrativo vêm a seguir.
        </p>
        <div className="mt-8 flex gap-4">
          <span className="inline-flex min-h-touch items-center rounded-touch bg-brand-500 px-8 text-lg font-bold text-white">
            Sou visitante
          </span>
          <span className="inline-flex min-h-touch items-center rounded-touch bg-accent-300 px-8 text-lg font-bold text-brand-900">
            Dízimos e ofertas
          </span>
        </div>
      </section>
    </main>
  );
}
