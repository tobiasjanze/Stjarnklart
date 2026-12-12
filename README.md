# Stjärnklart

En statisk, responsiv webbplats för Cecilia, publicerad via GitHub Pages och kopplad till ett separat Supabase-projekt.

## Struktur
- `index.html`: webbplats
- `styles.css`: utseende
- `app.js`: formulär och Supabase-klient
- `supabase/schema.sql`: databasens startstruktur

## Supabase
1. I det separata Supabase-projektet Stjärnklart, öppna SQL Editor.
2. Kör innehållet i `supabase/schema.sql`.
3. Hämta projektets URL och publishable/anon key.
4. Lägg projektets URL och publishable/anon-nyckel i konstanterna `STJARNKLART_SUPABASE_URL` och `STJARNKLART_SUPABASE_KEY` i `app.js`.
5. Använd aldrig service_role-nyckeln i den publicerade webbplatsen.

## GitHub Pages
Webbplatsen är byggd utan build-steg och kan publiceras direkt från repositoryt. GitHub Pages kräver att publiceringsinställningarna aktiveras. På GitHub Free är Pages normalt tillgängligt för publika repositories; repositoryt är nu privat och behöver därför göras publikt (om du använder Free) innan publicering, efter att du godkänt att koden blir offentlig.

## Säkerhet
RLS är aktiverat på kontakt-tabellen. Den publika policyn tillåter enbart insert med enkla valideringsgränser. Besökare kan inte läsa kontaktförfrågningar. Administrativ åtkomst byggs separat.
