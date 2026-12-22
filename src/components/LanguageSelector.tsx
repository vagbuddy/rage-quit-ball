import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import "./LanguageSelector.css";

const languages = [
  { code: "en", label: "EN" },
  { code: "ee", label: "EE" },
  { code: "ru", label: "RU" },
];

export default function LanguageSelector() {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  const current =
    languages.find((l) => i18n.language.startsWith(l.code)) || languages[0];

  return (
    <div className="lang-selector" ref={ref}>
      <button
        type="button"
        className="lang-selector__button"
        aria-label={t("settings.language")}
        onClick={() => setOpen((v) => !v)}
      >
        {current.label}
      </button>
      {open && (
        <div className="lang-selector__dropdown">
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              className="lang-selector__option"
              onClick={() => {
                void i18n.changeLanguage(lang.code);
                setOpen(false);
              }}
              aria-label={lang.code}
            >
              {lang.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
