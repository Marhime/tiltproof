import { SITE_NAME } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-night/60">
      <div className="mx-auto max-w-6xl space-y-2 px-4 py-8 text-xs leading-relaxed text-faint sm:px-6">
        <p>
          {SITE_NAME} was created under Riot Games&apos; &quot;Legal Jibber Jabber&quot; policy using assets owned by Riot Games.
          Riot Games does not endorse or sponsor this project.
        </p>
        <p>
          {SITE_NAME} est un projet de fan, ni approuvé ni sponsorisé par Riot Games. Données et images : Data Dragon (Riot
          Games) et CommunityDragon. Tes runs sont enregistrées dans ce navigateur.
        </p>
      </div>
    </footer>
  );
}
