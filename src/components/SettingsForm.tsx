"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { previewSound } from "@/lib/beep";
import {
  DEFAULT_SOUND_STYLE,
  SOUND_OPTIONS,
  type SoundId,
} from "@/lib/sounds";
import {
  DEFAULT_THEME,
  THEME_OPTIONS,
  type Theme,
} from "@/lib/theme";

type Prefs = {
  soundStyle: SoundId;
  uiTheme: Theme;
};

type SettingsFormProps = {
  initialPrefs?: Prefs;
};

function CollapsibleSection({
  title,
  helper,
  open,
  onToggle,
  children,
}: {
  title: string;
  helper?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-border last:border-b-0">
      <button
        type="button"
        className="flex w-full items-start justify-between gap-3 py-4 text-left"
        onClick={onToggle}
        aria-expanded={open}
      >
        <div className="min-w-0">
          <h2 className="heading-mecha text-base tracking-[0.1em]">{title}</h2>
          {helper ? (
            <p className="mt-1 text-sm text-muted">{helper}</p>
          ) : null}
        </div>
        <span className="badge shrink-0">{open ? "▾" : "▸"}</span>
      </button>
      {open ? <div className="pb-5">{children}</div> : null}
    </section>
  );
}

export function SettingsForm({
  initialPrefs = {
    soundStyle: DEFAULT_SOUND_STYLE,
    uiTheme: DEFAULT_THEME,
  },
}: SettingsFormProps) {
  const { theme, setTheme } = useTheme();
  const [soundStyle, setSoundStyle] = useState<SoundId>(
    initialPrefs.soundStyle
  );
  const [openTheme, setOpenTheme] = useState(false);
  const [openSound, setOpenSound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (initialPrefs.uiTheme && initialPrefs.uiTheme !== theme) {
      setTheme(initialPrefs.uiTheme);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrefs.uiTheme]);

  async function savePrefs(patch: Partial<Prefs>) {
    setSaving(true);
    setSaveError("");
    setSaveMessage("");
    try {
      const response = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await response.json();
      if (!response.ok) {
        setSaveError(data.error || "No se pudieron guardar las preferencias");
        return;
      }
      if (data.soundStyle) setSoundStyle(data.soundStyle);
      else if (data.shortBeepSound) setSoundStyle(data.shortBeepSound);
      if (data.uiTheme) setTheme(data.uiTheme);
      setSaveMessage("Preferencias guardadas en tu cuenta");
    } catch {
      setSaveError("Sin enlace al centro de mando");
    } finally {
      setSaving(false);
    }
  }

  function handleThemeChange(id: Theme) {
    setTheme(id);
    void savePrefs({ uiTheme: id });
  }

  function handleStyleChange(id: SoundId) {
    setSoundStyle(id);
    void savePrefs({ soundStyle: id });
  }

  return (
    <div className="mx-auto w-full max-w-3xl fade-in space-y-5">
      <div className="card p-5 sm:p-8">
        <div className="mb-2">
          <p className="eyebrow">Sistemas de la unidad</p>
          <h1 className="heading-mecha mt-2 text-2xl sm:text-3xl">
            Configuración
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Ajusta el tema de la interfaz y el estilo general de los pitidos.
          </p>
        </div>

        <CollapsibleSection
          title="Tema de la interfaz"
          helper="Colores de cabina, botones y acentos. Se guarda en tu cuenta."
          open={openTheme}
          onToggle={() => setOpenTheme((v) => !v)}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {THEME_OPTIONS.map((option) => {
              const selected = theme === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleThemeChange(option.id)}
                  className={`option-plate ${selected ? "is-active" : ""}`}
                  aria-pressed={selected}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex gap-1.5" aria-hidden>
                      {option.swatches.map((color) => (
                        <span
                          key={color}
                          className="h-5 w-5 border border-border"
                          style={{
                            background: color,
                            clipPath:
                              "polygon(4px 0, 100% 0, 100% calc(100% - 4px), calc(100% - 4px) 100%, 0 100%, 0 4px)",
                          }}
                        />
                      ))}
                    </div>
                    {selected ? (
                      <span className="badge">Activo</span>
                    ) : (
                      <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                        Elegir
                      </span>
                    )}
                  </div>
                  <p className="heading-mecha text-sm tracking-[0.06em]">
                    {option.title}
                  </p>
                  <p className="mt-1 text-xs text-muted sm:text-sm">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </CollapsibleSection>

        <CollapsibleSection
          title="Estilo de pitido"
          helper="Un solo estilo para todos los pitidos. El pitido corto suena en los últimos 3 s de cada fase; el largo (ascendente o descendente) se elige por fase al crear el protocolo."
          open={openSound}
          onToggle={() => setOpenSound((v) => !v)}
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {SOUND_OPTIONS.map((option) => {
              const selected = soundStyle === option.id;
              return (
                <div
                  key={option.id}
                  className={`option-plate flex flex-col gap-3 ${
                    selected ? "is-active" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="w-full text-left"
                    onClick={() => handleStyleChange(option.id)}
                    aria-pressed={selected}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="icon-plate h-9 w-9 text-sm" aria-hidden>
                        {option.icon}
                      </span>
                      {selected ? (
                        <span className="badge">Activo</span>
                      ) : (
                        <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted">
                          Elegir
                        </span>
                      )}
                    </div>
                    <p className="heading-mecha text-sm tracking-[0.08em]">
                      {option.title}
                    </p>
                    <p className="mt-1 text-xs text-muted sm:text-sm">
                      {option.description}
                    </p>
                  </button>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      className="btn btn-ghost py-2 text-[0.65rem]"
                      onClick={() => void previewSound(option.id, "short")}
                    >
                      Corto
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost py-2 text-[0.65rem]"
                      onClick={() => void previewSound(option.id, "ascending")}
                    >
                      ↑ Largo
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost py-2 text-[0.65rem]"
                      onClick={() =>
                        void previewSound(option.id, "descending")
                      }
                    >
                      ↓ Largo
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </CollapsibleSection>

        <div className="mt-4 min-h-[1.5rem]">
          {saving ? (
            <p className="text-xs uppercase tracking-[0.14em] text-muted">
              Guardando en tu cuenta…
            </p>
          ) : null}
          {saveMessage ? (
            <p className="text-xs uppercase tracking-[0.14em] text-success">
              {saveMessage}
            </p>
          ) : null}
          {saveError ? <div className="alert-error mt-2">{saveError}</div> : null}
        </div>
      </div>
    </div>
  );
}
