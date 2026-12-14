import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Lang = "de" | "en";

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: <T extends ReactNode>(de: T, en: T) => T;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "de",
  setLang: () => {},
  t: (de) => de,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>("en");
  // Keep the document language in sync so browsers hyphenate and read copy correctly
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const t = <T extends ReactNode>(de: T, en: T): T => (lang === "de" ? de : en);
  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLang = () => useContext(LanguageContext);
