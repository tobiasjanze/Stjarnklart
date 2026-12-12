# Stjärnklart

Responsiv webbplats för Cecilia, publicerad med GitHub Pages och kopplad till det separata Supabase-projektet Stjärnklart.

## Supabase – engångsinställning

1. Öppna Supabase-projektet Stjärnklart: `https://daimfxuhwloqatpmzpwf.supabase.co`. Kontrollera att det inte är BRF-projektet.
2. Öppna **SQL Editor** och kör hela `supabase/schema.sql`.
3. Öppna **Project Settings → API** och kopiera projektets **publishable key** (eller äldre anon/public key). Använd aldrig secret eller service_role key.
4. Öppna `supabase-config.js` i GitHub och ersätt texten `KListra_IN_SUPABASE_PUBLISHABLE_ELLER_ANON_KEY_HÄR` med den publika nyckeln. Spara filen.
5. Öppna **Authentication → Sign In / Providers** och se till att publik sign-up är avstängd. Administratörskonton ska skapas manuellt.


## Skapa första administratören

1. I Supabase: **Authentication → Users → Add user**. Skapa Cecilias konto med hennes e-postadress och ett starkt lösenord. Skicka inte lösenordet till någon.
2. Kopiera användarens UUID från Auth → Users.
3. Kör i SQL Editor (ersätt e-postadressen):
   
   ```sql
   insert into public.admin_users (user_id)
   select id from auth.users
   where lower(email) = lower('CECILIAS_EPOST_HÄR')
   on conflict (user_id) do nothing;
   ```

Endast användare som finns i `admin_users` kan läsa bokningsförfrågningar. Det går att lägga till fler administratörer genom samma steg.

## Administration

- Diskret länk **Administratör** finns i sidfoten på hemsidan.
- Administrationssidan: `https://tobiasjanze.github.io/Stjarnklart/admin.html`.
- Inloggning sker med Supabase Auth. Sessionen sparas säkert av Supabase-klienten och kan avslutas med Logga ut.
- Administratören kan läsa förfrågningar och ändra status: Ny, Läst, Besvarad eller Avslutad.
- Både Cecilia och Tobias kan ha administratörsbehörighet genom varsin användare i Supabase Auth och varsin rad i `admin_users`.
- Det finns ingen publik funktion för glömt lösenord. Konton och lösenordsbyten hanteras av projektägaren via Supabase Dashboard. Konton skapas endast manuellt av projektägaren.

## Säkerhet

- RLS är aktiverat på både boknings- och admin-tabeller.
- Besökare kan endast skicka förfrågningar, aldrig läsa dem.
- Adminbehörighet kontrolleras på serversidan via `is_stjarnklart_admin()` och RLS – inte bara genom att dölja en sida.
- Lägg aldrig en service_role/secret key i GitHub eller i webbläsarkod.
