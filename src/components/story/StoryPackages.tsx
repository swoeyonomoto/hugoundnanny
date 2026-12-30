import { useLang } from "@/contexts/LanguageContext";

/** The three packages. "New on top" names only what the smaller package does not have. */
export default function StoryPackages({ onChoose }: { onChoose: (name: string) => void }) {
  const { t } = useLang();
  return (
    <section className="s-pack" id="story-packages">
      <div className="s-head"><span className="s-lab">{t("Pakete", "Packages")}</span><h2>{t("Immer ", "Always ")}<em>{t("eins plus eins", "one plus one")}</em></h2>
      <p className="s-intro">{t("Film und Foto gehören zusammen. Deshalb kommen wir immer mit beidem.", "Film and photo belong together. So we always bring both.")}</p></div>
      <div className="s-cards">
        <article className="s-card">
          <span className="s-top">I.</span><h3>{t("Der Tag", "The day")}</h3>
          <div className="s-one">1+1</div><p className="s-onel">{t("1 Filmer:in + 1 Fotograf:in", "1 cinematographer + 1 photographer")}</p>
          <h4 className="s-kick">{t("Das bekommt ihr", "What you get")}</h4>
          <ul className="s-inc">
            <li>{t("Ein Tag, bis zu 10 Stunden", "One day, up to 10 hours")}</li>
            <li>{t("Highlight-Film, 7-10 Minuten", "Highlight film, 7-10 minutes")}</li>
            <li>{t("Online-Galerie mit allen bearbeiteten Fotos", "Online gallery with every edited photo")}</li>
            <li>{t("Sneak Peeks vorab", "Sneak peeks first")}</li>
          </ul>
          <a className="s-btn s-k" href="#story-date" onClick={() => onChoose("The day")}>{t("Termin anfragen", "Check your date")}</a>
        </article>
        <article className="s-card s-dark">
          <span className="s-top">{t("so arbeiten wir am liebsten", "how we love to work")}</span><h3>{t("Die ganze Geschichte", "The whole story")}</h3>
          <div className="s-one">2+1</div><p className="s-onel">{t("2 Filmer:innen + 1 Fotograf:in", "2 cinematographers + 1 photographer")}</p>
          <h4 className="s-kick">{t("Neu dazu", "New on top")}</h4>
          <ul className="s-plus">
            <li>{t("Zweite Person an der Filmkamera", "A second cinematographer")}</li>
            <li>{t("Ein zweiter Tag, 4 Stunden", "A second day, 4 hours")}</li>
            <li>{t("Worte von Familie und Freunden im Film", "Words from friends and family in your film")}</li>
            <li>{t("Drohnenaufnahmen", "Drone footage")}</li>
            <li>{t("1 Social Reel", "1 social reel")}</li>
          </ul>
          <h4 className="s-kick">{t("Plus alles aus „Der Tag“", "Plus everything from The day")}</h4>
          <ul className="s-inc">
            <li>{t("Euer Hochzeitstag, bis zu 10 Stunden", "Your wedding day, up to 10 hours")}</li>
            <li>{t("Highlight-Film, 7-10 Minuten", "Highlight film, 7-10 minutes")}</li>
            <li>{t("Online-Galerie mit allen bearbeiteten Fotos", "Online gallery with every edited photo")}</li>
            <li>{t("Sneak Peeks vorab", "Sneak peeks first")}</li>
          </ul>
          <a className="s-btn" href="#story-date" onClick={() => onChoose("The whole story")}>{t("Termin anfragen", "Check your date")}</a>
        </article>
        <article className="s-card">
          <span className="s-top">III.</span><h3>{t("Das Wochenende", "The weekend")}</h3>
          <div className="s-one">2+2</div><p className="s-onel">{t("2 Filmer:innen + 2 Fotograf:innen", "2 cinematographers + 2 photographers")}</p>
          <h4 className="s-kick">{t("Neu dazu", "New on top")}</h4>
          <ul className="s-plus">
            <li>{t("Doku-Edit, 30 Minuten", "Documentary edit, 30 minutes")}</li>
            <li>{t("Ein dritter Tag, 4 Stunden", "A third day, 4 hours")}</li>
            <li>{t("Paarshooting an einem eigenen Tag", "Couple shoot on a separate day")}</li>
            <li>{t("Zweite Person an der Fotokamera", "A second photographer")}</li>
            <li>{t("2 Social Reels statt 1", "2 social reels instead of 1")}</li>
          </ul>
          <h4 className="s-kick">{t("Plus alles aus „Die ganze Geschichte“", "Plus everything from The whole story")}</h4>
          <ul className="s-inc">
            <li>{t("Euer Hochzeitstag, bis zu 10 Stunden, und ein zweiter Tag", "Your wedding day, up to 10 hours, and a second day")}</li>
            <li>{t("Worte von Familie und Freunden im Film", "Words from friends and family in your film")}</li>
            <li>{t("Drohnenaufnahmen", "Drone footage")}</li>
            <li>{t("Highlight-Film, 7-10 Minuten", "Highlight film, 7-10 minutes")}</li>
            <li>{t("Online-Galerie mit allen bearbeiteten Fotos", "Online gallery with every edited photo")}</li>
            <li>{t("Sneak Peeks vorab", "Sneak peeks first")}</li>
          </ul>
          <a className="s-btn s-k" href="#story-date" onClick={() => onChoose("The weekend")}>{t("Termin anfragen", "Check your date")}</a>
        </article>
      </div>
      <div className="s-adds">
        <h3>{t("Dazu, wenn ihr mögt", "Add if you like")}</h3>
        <div>
          <article><h4>{t("Mehr Stunden", "More hours")}</h4><p>{t("Wenn die Party länger geht als geplant.", "For when the party outlasts the plan.")}</p></article>
          <article><h4>{t("Mehr Social Reels", "More social reels")}</h4><p>{t("Kurze Hochkant-Filme, fertig zum Teilen.", "Short vertical films, ready to share.")}</p></article>
          <article><h4>Content Creator</h4><p>{t("Eine Person mit iPhone, nur für TikTok und Instagram.", "One person with an iPhone, just for TikTok and Instagram.")}</p></article>
          <article><h4>{t("Euer eigener Plan", "Your own plan")}</h4><p><a href="/film-guide">{t("Stellt euren Film in 5 Minuten selbst zusammen.", "Build your film and see your estimate in 5 minutes.")}</a></p></article>
        </div>
      </div>
    </section>
  );
}
