"use client";

import { useTheme } from "@/components/ThemeProvider";
import type { Theme } from "@/lib/theme";

const OPTIONS: {
  value: Theme;
  title: string;
  description: string;
  icon: string;
}[] = [
  {
    value: "dark",
    title: "Modo nocturno",
    description:
      "Armadura mate negra, metal frío y contorno táctico. Esquema de combate predeterminado.",
    icon: "⬛",
  },
  {
    value: "light",
    title: "Modo diurno",
    description: "Kit industrial de operaciones diurnas en acero y gris técnico.",
    icon: "⬜",
  },
];

export function SettingsForm() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="mx-auto w-full max-w-2xl fade-in">
      <div className="card p-5 sm:p-8">
        <div className="mb-6">
          <p className="eyebrow">Sistemas de la unidad</p>
          <h1 className="heading-mecha mt-2 text-2xl sm:text-3xl">
            Configuración
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Ajusta el perfil visual de la cabina. El modo nocturno es el
            esquema táctico base.
          </p>
        </div>

        <section>
          <h2 className="heading-mecha mb-3 text-base tracking-[0.1em]">
            Apariencia de cabina
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {OPTIONS.map((option) => {
              const selected = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setTheme(option.value)}
                  className={`option-plate ${selected ? "is-active" : ""}`}
                  aria-pressed={selected}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="icon-plate h-10 w-10 text-base" aria-hidden>
                      {option.icon}
                    </span>
                    {selected ? (
                      <span className="badge">Activo</span>
                    ) : (
                      <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                        Seleccionar
                      </span>
                    )}
                  </div>
                  <p className="heading-mecha text-sm tracking-[0.08em]">
                    {option.title}
                  </p>
                  <p className="mt-1 text-sm text-muted">{option.description}</p>
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-xs uppercase tracking-[0.12em] text-muted">
            Preferencia grabada en este dispositivo · se aplica al instante
          </p>
        </section>
      </div>
    </div>
  );
}
