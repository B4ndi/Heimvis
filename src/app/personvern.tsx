import { Screen, Txt } from '@/components/ui';

// Hold i synk med site/personvern/index.html (https://heimvis.no/personvern/).
const SECTIONS: [string, string][] = [
  [
    'Hvem er behandlingsansvarlig?',
    'Heimvis drives av Bendik Wise som privatperson, som er behandlingsansvarlig. Kontakt: support@heimvis.no. Spørsmål om personvern kan rettes hit.',
  ],
  [
    'Hvilke opplysninger lagrer vi?',
    'E-postadresse (for innlogging), visningsnavn, eventuelt profilbilde, og innholdet du selv legger inn i husstanden: oppslag, kommentarer, stemmer, handlelister, hendelser, oppgaver og eventuelt husstandens adresse, samt rapporter du sender og hvem du har blokkert. Vi lagrer ikke passord, posisjon, kontakter eller annen informasjon fra telefonen.',
  ],
  [
    'Hvorfor?',
    'Opplysningene brukes kun for å levere tjenesten til deg og husstanden din (GDPR art. 6 nr. 1 b). Vi selger ikke data, viser ikke reklame og bruker ikke sporingsverktøy.',
  ],
  [
    'Hvem ser dataene?',
    'Kun aktive medlemmer av husstanden din ser innholdet i husstanden. I anonyme avstemninger ser ingen andre hva du har stemt. Tilgangen håndheves i databasen, ikke bare i appen.',
  ],
  [
    'Databehandlere',
    'Supabase (database, innlogging, innloggingskoder på e-post og profilbilder, i EU/EØS), Expo (appoppdateringer: ser IP-adresse og app-/enhetsversjon, ikke innholdet ditt), Cloudflare (nettsiden og videresending av e-post til support@heimvis.no) og Google (vår e-postinnboks). Dette er amerikanske selskaper. Eventuell overføring til USA skjer med EU-kommisjonens standardkontraktsklausuler eller EU–US Data Privacy Framework som grunnlag.',
  ],
  [
    'Kollektivruter',
    'Når du trykker «Kollektivrute» på en hendelse, sender serveren vår stedet for hendelsen, adressen du reiser fra og tidspunktet til Entur AS (den nasjonale reiseplanleggeren, Norge) for å finne reiser. Entur får ikke vite hvem du er eller IP-adressen din, og vi lagrer ikke søket. Vi bruker ikke posisjonen til telefonen.',
  ],
  [
    'Hvor lagres dataene?',
    'Hos Supabase i et datasenter i EU/EØS. All trafikk er kryptert (TLS), og innloggingsøkten er kryptert på telefonen din.',
  ],
  [
    'Hvor lenge?',
    'Til du sletter kontoen. Avkryssede handlevarer, fullførte oppgaver og behandlede rapporter slettes automatisk etter 12 måneder, logger etter 24 måneder.',
  ],
  ['Aldersgrense', 'Du må være minst 13 år for å bruke Heimvis.'],
  [
    'Dine rettigheter',
    'Du kan når som helst laste ned dataene dine og slette kontoen under Innstillinger → Personvern. Du kan også klage til Datatilsynet (datatilsynet.no).',
  ],
];

export default function Privacy() {
  return (
    <Screen edges={['bottom']}>
      <Txt variant="title">Personvernerklæring</Txt>
      {SECTIONS.map(([h, b]) => (
        <Txt key={h}>
          <Txt variant="heading">{`${h}\n`}</Txt>
          {b}
        </Txt>
      ))}
    </Screen>
  );
}
