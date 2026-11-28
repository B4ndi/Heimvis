import * as Linking from 'expo-linking';

import { Button, Screen, Txt } from '@/components/ui';

// Keep in sync with site/personvern/index.html (the published version, which
// App Store Connect links to). Norwegian only, like the published policy.
export const PRIVACY_URL = 'https://heimvis.no/personvern/';
const UPDATED = '28. november 2026';

const SECTIONS: [string, string][] = [
  [
    'Hvem er behandlingsansvarlig?',
    'Heimvis drives av Bendik Wise som privatperson, som er behandlingsansvarlig. Kontakt: support@heimvis.no. Spørsmål om personvern kan rettes hit.',
  ],
  [
    'Hvilke opplysninger lagrer vi?',
    'E-postadresse (for innlogging), visningsnavn, eventuelt profilbilde, og innholdet du selv legger inn i husstanden: oppslag, kommentarer, reaksjoner, stemmer, handlelister, hendelser og oppgaver, samt rapporter du sender og hvem du har blokkert. I tillegg lagres tekniske logger (blant annet IP-adresse og tidspunkt for innlogging) for å holde tjenesten sikker. Vi lagrer ikke passord, posisjon, kontakter eller annen informasjon fra telefonen.',
  ],
  [
    'Hvorfor?',
    'Opplysningene brukes kun for å levere tjenesten til deg og husstanden din (GDPR art. 6 nr. 1 b). Tekniske logger brukes for å oppdage og stoppe misbruk (art. 6 nr. 1 f, berettiget interesse). Vi selger ikke data, viser ikke reklame og bruker ikke sporings- eller analyseverktøy.',
  ],
  [
    'Hvem ser dataene?',
    'Kun aktive medlemmer av husstanden din ser innholdet i husstanden. I anonyme avstemninger ser ingen andre hva du har stemt. Tilgangen håndheves i databasen, ikke bare i appen.',
  ],
  [
    'Databehandlere',
    'Vi bruker disse leverandørene, som bare behandler data på våre vegne: Supabase (database, innlogging og bildelagring; dataene lagres i EU), Resend (sender innloggingskoder på e-post), Expo (leverer appoppdateringer; telefonen sender IP-adresse og appversjon når den ser etter oppdateringer), Cloudflare (driver nettsiden og videresender e-post til support@ og security@) og Google (e-post til support@ og security@ leses i Gmail). Leverandørene er amerikanske selskaper. Overføring til eller tilgang fra USA skjer på grunnlag av EU–US Data Privacy Framework der leverandøren er sertifisert, og ellers EUs standardkontraktsklausuler. Apple distribuerer appen gjennom App Store og er selv ansvarlig for det de behandler der.',
  ],
  [
    'Hvor lagres dataene?',
    'Hos Supabase i et datasenter i EU/EØS. All trafikk er kryptert (TLS), og innloggingsøkten er kryptert på telefonen din.',
  ],
  [
    'Hvor lenge?',
    'Til du sletter kontoen. Avkryssede handlevarer, fullførte oppgaver og behandlede rapporter slettes automatisk etter 12 måneder, logger etter 24 måneder. E-post til support@heimvis.no slettes når saken er avsluttet.',
  ],
  [
    'Aldersgrense',
    'Du må være minst 13 år for å bruke Heimvis.',
  ],
  [
    'Dine rettigheter',
    'Du kan når som helst laste ned dataene dine og slette kontoen i appen under Innstillinger → Personvern. Du har også rett til innsyn, retting, begrensning og å protestere, og kan kontakte oss på support@heimvis.no. Du kan klage til Datatilsynet (datatilsynet.no).',
  ],
  [
    'Endringer',
    'Vesentlige endringer varsles i appen. Siste versjon ligger alltid på heimvis.no/personvern.',
  ],
];

export default function Privacy() {
  return (
    <Screen edges={['bottom']}>
      <Txt variant="title">Personvernerklæring</Txt>
      <Txt variant="small">{`Sist oppdatert: ${UPDATED}`}</Txt>
      {SECTIONS.map(([h, b]) => (
        <Txt key={h}>
          <Txt variant="heading">{`${h}\n`}</Txt>
          {b}
        </Txt>
      ))}
      <Button title="heimvis.no/personvern" small variant="ghost" onPress={() => Linking.openURL(PRIVACY_URL)} />
    </Screen>
  );
}
