# App Store submission

Everything App Store Connect asks for, ready to paste. Keep it in sync with the
app and `site/personvern/`. Store text is Norwegian (primary) and English.

## App information

| Field | Value |
|---|---|
| Name | Heimvis |
| Bundle ID | `no.heimvis.app` |
| SKU | `heimvis-ios` |
| Primary language | Norwegian (Bokmål) |
| Category | Lifestyle (primary), Productivity (secondary) |
| Privacy policy URL | https://heimvis.no/personvern/ |
| Support URL | https://heimvis.no/support/ |
| Marketing URL | https://heimvis.no/ |
| Copyright | 2026 Bendik Wise |
| Price | Free, no in-app purchases |
| Devices | iPhone only (`supportsTablet: false`), so no iPad screenshots |
| Export compliance | `ITSAppUsesNonExemptEncryption = false` in `app.json` (HTTPS only), so no question per build |
| DSA trader status | Not a trader (declared) |

## Store text

### Norsk (bokmål)

- **Undertittel** (30): `Appen for bokollektivet`
- **Kampanjetekst** (170): `Oppslag, avstemninger, felles handleliste, kalender og vaskeliste. Alt kollektivet trenger på ett sted.`
- **Nøkkelord** (100, komma uten mellomrom): `kollektiv,bofellesskap,vaskeliste,handleliste,husstand,romkamerat,leilighet,student,kalender`
- **Beskrivelse**:

```
Heimvis samler alt i bokollektivet på ett sted, så det blir mindre mas i gruppechatten.

OPPSLAGSTAVLE
Del beskjeder med hele huset. Kommenter, reager og fest det viktigste øverst.

AVSTEMNINGER
Bestem ting sammen, med anonym avstemning når det trengs.

HANDLELISTE
Én felles liste som oppdateres for alle mens du står i butikken.

KALENDER
Fester, besøk og dugnad, så alle vet hva som skjer.

VASKELISTE
Oppgaver som går på rundgang. Huk av når det er gjort.

TRYGT FRA BUNNEN AV
• Bare medlemmene i husstanden ser innholdet. Tilgangen håndheves i databasen.
• Dataene lagres i EU.
• Ingen reklame, ingen sporing, ingen salg av data.
• Logg inn med engangskode på e-post, uten passord.
• Last ned eller slett dataene dine når du vil.

Inviter de andre med en lenke eller en kode, så er dere i gang.
```

### English

- **Subtitle**: `For shared flats and houses`
- **Promotional text**: `Notices, polls, a shared shopping list, calendar and chore rota. Everything your shared home needs, in one place.`
- **Keywords**: `flatmates,roommates,chores,shopping list,household,house share,shared flat,student,polls,calendar`
- **Description**:

```
Heimvis brings everything in a shared home together, so there is less noise in the group chat.

NOTICE BOARD
Share messages with the whole house. Comment, react and pin what matters.

POLLS
Decide things together, anonymously when needed.

SHOPPING LIST
One shared list that updates for everyone while you are in the shop.

CALENDAR
Parties, visitors and cleaning days, so everyone knows what is going on.

CHORES
Tasks that rotate between housemates. Tick them off when done.

PRIVATE BY DESIGN
• Only members of your household see its content. Access is enforced in the database.
• Data is stored in the EU.
• No ads, no tracking, no selling of data.
• Sign in with a one-time code by email, no password.
• Download or delete your data at any time.

Invite the others with a link or a code and you are set.
```

## App Privacy ("nutrition label")

Tracking: **No**. Nothing is used for tracking, nothing is shared with data brokers or advertisers.

Data collected, all **linked to the user**, all for **App Functionality** only:

| Apple category | Data type | What it is |
|---|---|---|
| Contact Info | Email Address | Sign-in |
| Contact Info | Name | Display name shown to housemates |
| User Content | Photos or Videos | Optional profile picture |
| User Content | Other User Content | Posts, comments, reactions, votes, lists, events, chores, reports |
| Identifiers | User ID | Account id |

Not collected: location, contacts, browsing/search history, purchases, usage data, diagnostics (no analytics or crash reporting yet; update this when Sentry is added), health, financial info, sensitive info.

## Age rating

Answer the questionnaire truthfully: no violence, sexual content, profanity, drugs, gambling, horror or medical content. **User-generated content: Yes** (posts and comments shared within a household). No unrestricted web access. Apple derives the rating; if it comes out lower than **13+**, use the option to set a higher rating so it matches the terms (13+).

## App Review

### Review account

Reviewers cannot receive the one-time code by email, so one account signs in with a password (`src/constants/review.ts`). Set it up once in the **production** Supabase project:

1. Authentication → Users → Add user → Create new user: email `appreview@heimvis.no`, a random password of at least 20 characters (password manager), **Auto Confirm User** on.
2. Sign in on a TestFlight build with that account, set the name "App Review", create a household "Demo-kollektivet" and add a little content in each tab (a post with a comment, a poll, a shopping list, an event, a chore).
3. For report and block to be testable, a second demo account must be a member: sign in on another device or in Expo Go with a second address you own, join with an invite code, and write a post. That account uses a normal code.
4. After approval, rotate the password (or delete the account and its household).

### Notes for the reviewer (paste into "Notes")

```
Sign-in normally uses a one-time code sent by email. For review, use the demo account below: enter the email, tap "Send one-time code", and a password field appears instead.

Email: appreview@heimvis.no
Password: <password>

The account is a member of "Demo-kollektivet", which has sample content in every tab.

User-generated content (guideline 1.2):
- Report a post or comment by someone else: tap "…" on it → "Rapporter".
- Block a housemate: the same menu → "Blokker <name>". Their content is hidden immediately; unblock in Settings → "Blokkerte beboere".
- Household admins see reports in Settings → "Rapportert innhold". We handle reports within 24 hours at support@heimvis.no.

Account deletion (guideline 5.1.1(v)): Settings → Privacy → type SLETT → "Slett konto".

The app is in Norwegian and follows the device language (Norwegian or English).
```

Check the menu labels in the build before pasting; they come from `src/i18n/nb.ts`.

## Screenshots

Required: 6.9" iPhone, 1320 × 2868 portrait (Apple scales them for smaller phones). 3 to 10 images. Suggested set, one per tab plus the home screen: Hjem, Oppslag, Avstemninger, Handleliste, Kalender, Vaskeliste. Use the demo household so no real names appear.
