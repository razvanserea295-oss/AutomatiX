/**
 * Service and part pages added after the first seven. Same rules as
 * content.mjs: only confirmed facts. Tokens expanded by content.mjs:
 * {{CS_RANGE}} {{SS_RANGE}} {{CS_LIST}} {{SS_LIST}}, and {{photo:NAME}} on a
 * line of its own (gallery-cutting, gallery-sparks, gallery-cabin,
 * gallery-exchange).
 */
export const MORE = [
  /* ------------------------------------------------------------------ */
  {
    slug: 'prototipuri-debitare-laser',
    group: 'service',
    crumb: 'Prototipuri tăiate laser',
    title: 'Prototip piesă metalică tăiată laser | Promix LC',
    description: 'Prototip de piesă metalică din oțel carbon sau inox, tăiat laser după DXF: bucăți unice și serii zero, fără costuri de sculă. Preț estimativ pe loc.',
    kicker: 'Bucăți unice · serii zero · fără costuri de sculă',
    h1: 'Prototip de piesă metalică tăiat laser, chiar și într-o singură bucată',
    lead: 'Tăiem prototipuri din tablă de oțel carbon și inox după desenul dumneavoastră, de la o bucată pentru test la o serie zero pentru validarea designului. Laserul nu cere scule sau matrițe dedicate.',
    cta: 'Încarcă desenul prototipului',
    service: { name: 'Prototipuri tăiate laser', type: 'Execuție prototipuri și serii zero din tablă, tăiate laser' },
    body: `
      <p>Un <strong>prototip de piesă metalică</strong> are un rol precis: să vă arate, înainte de serie, dacă piesa se montează și funcționează așa cum a fost proiectată. Debitarea laser se potrivește bine acestui rol, pentru că programul de tăiere se generează direct din desen, iar o singură bucată se execută la fel ca un lot întreg. Încărcați fișierul DXF al prototipului și aflați imediat prețul estimativ.</p>

      <h2>Când merită un prototip tăiat laser</h2>
      <ul class="checks">
      <li><strong>Verificarea montajului:</strong> găurile de prindere, decupajele și conturul se confruntă, pe o piesă reală, cu celelalte repere ale ansamblului.</li>
      <li><strong>Serie zero:</strong> câteva bucăți pentru probe, pentru prezentare sau pentru primul utilaj, înainte de lansarea seriei.</li>
      <li><strong>Piese îndoite:</strong> desfășurata și îndoirile se verifică pe o singură piesă, înainte să comandați zeci de bucăți.</li>
      <li><strong>Cercetare-dezvoltare:</strong> variante succesive ale aceleiași piese, comparate în teste.</li>
      <li><strong>Un reper unicat:</strong> o piesă de înlocuire sau de adaptare, atunci când aveți desenul ei.</li>
      </ul>

      <h2>Fără costuri de sculă</h2>
      <p>La ștanțare sau la ambutisare, fiecare formă nouă cere o sculă proprie, iar costul ei se recuperează doar pe serii mari. La debitarea laser nu există scule sau matrițe dedicate: forma piesei vine din fișier. Dacă mutați o gaură sau schimbați un contur, se modifică doar programul de tăiere. De aceea laserul este o alegere firească pentru prototipuri și serii zero.</p>

      <h2>Ce trimiteți pentru un prototip de piesă metalică</h2>
      <ol>
      <li><strong>Desenul 2D în format DXF</strong>, la scara 1:1, în milimetri, câte o piesă pe fișier. Din el primiți prețul estimativ instant. Pașii de pregătire sunt în <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</li>
      <li><strong>Materialul și grosimea piesei de serie.</strong> Le puteți include în numele fișierului, de exemplu <code>placa-test_S355_8mm.dxf</code>, iar calculatorul le precompletează în listă.</li>
      <li><strong>Cantitatea:</strong> o bucată sau câteva, dacă aveți nevoie de rezerve pentru teste distructive ori pentru mai multe montaje.</li>
      <li><strong>Scopul prototipului</strong>, scris în <em>Descrierea proiectului</em>: montaj, cote critice, aspect. Astfel, la analiza tehnică se ține cont de ce contează pentru dumneavoastră.</li>
      </ol>
      <p>Dacă aveți doar modelul 3D sau un desen PDF cotat, trimiteți-l ca atare: fișierele STEP, DWG sau PDF intră la analiză tehnică, fără preț instant, iar specialistul vă spune ce mai este necesar pentru ofertă. Ca model de fișier pregătit corect, descărcați <a href="/samples/suport-S235_6mm.dxf">exemplul de suport din S235 de 6 mm</a>.</p>

      {{photo:gallery-cutting}}

      <h2>Prototipul, din materialul seriei</h2>
      <p>Faceți prototipul din același material și în aceeași grosime ca piesa de serie. Tabla neagră tăiată cu oxigen are pe muchie un strat subțire de oxid, iar inoxul tăiat cu azot rămâne cu muchia fără oxidare. Diferența contează dacă testați sudarea, vopsirea sau aspectul piesei. La fel, o piesă îndoită se comportă altfel în altă grosime sau din altă marcă de oțel.</p>
      <p>Prețul instant este disponibil pentru oțel carbon ({{CS_RANGE}}) și pentru inox ({{SS_RANGE}}), în grosimile din tabelele de proces. Detalii pe paginile <a href="/debitare-laser-otel/">debitare laser oțel carbon</a> și <a href="/debitare-laser-inox/">debitare laser inox</a>. Pentru altă grosime, trimiteți desenul cu o descriere; un specialist vă răspunde după analiza tehnică.</p>

      <h2>Variante succesive ale desenului</h2>
      <p>Rareori un prototip rămâne neschimbat după primul test. Când modificați desenul, încărcați noul fișier DXF și vedeți imediat estimarea actualizată, așa că puteți compara variantele înainte de a trimite cererea.</p>
      <ul>
      <li><strong>Marcați revizia în numele fișierului</strong>, de exemplu <code>consola-revB_S235_6mm.dxf</code>. Numele fișierului devine numele reperului din listă, așa că varianta se recunoaște ușor în cerere și în ofertă.</li>
      <li><strong>Notați la <em>Observații</em> ce s-a schimbat</strong> față de varianta anterioară: o gaură mutată, o grosime nouă, un contur modificat.</li>
      <li><strong>Testați mai multe variante în aceeași cerere.</strong> Piesele din același material și de aceeași grosime împart o singură pregătire a mașinii.</li>
      </ul>

      <h2>Ce influențează prețul unui prototip</h2>
      <p>La o singură bucată, programarea CAM și pregătirea mașinii nu se împart la mai multe piese, așa că ponderea lor în preț este mai mare decât la serie. Pentru comenzile foarte mici se aplică și o valoare minimă de comandă; când toate pozițiile au preț instant, ajustarea apare direct în calculator. Celelalte elemente țin de piesă: lungimea de tăiere, numărul de contururi, fiecare cu străpungerea lui, grosimea, care schimbă viteza de tăiere, și materialul, dacă tabla o asigură Promix LC. Vedeți <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>.</p>
      <div class="callout"><p>Dacă știți că veți avea nevoie de două sau trei bucăți pentru teste, comandați-le împreună: programarea și pregătirea se împart la mai multe piese, iar toate bucățile se taie după același program.</p></div>

      <h2>Prototipuri îndoite pe abkant</h2>
      <p>Suporții, consolele și carcasele din tablă se îndoaie după tăiere. Încărcați desfășurata în DXF, bifați <em>Îndoire pe abkant</em> la piesa respectivă și descrieți la <em>Observații</em> unghiurile, cotele și direcția îndoirilor. Îndoirea nu intră în prețul instant: se ofertează după analiza desenului, iar limitele de lungime, grosime și rază se confirmă pentru fiecare piesă. Un prototip îndoit vă arată pe o piesă reală dacă desfășurata duce la cotele finale dorite. Detalii la <a href="/indoire-tabla-abkant/">îndoire tablă pe abkant</a>.</p>

      <h2>De la prototip la serie</h2>
      <p>După validare, același fișier devine baza seriei. Programul CAM rămâne salvat: dacă desenul nu se mai modifică, la lotul următor schimbați doar cantitatea din cerere. Despre loturi, nesting și comenzi repetate citiți la <a href="/productie-serie-piese-metalice/">producție de serie</a>, iar pentru repere care intră în ansambluri mai mari, la <a href="/repere-metalice-utilaje-echipamente/">repere metalice pentru utilaje</a>.</p>

      <h2>Cum comandați prototipul</h2>
      <p>Încărcați desenul în <a href="/#configurator">configurator</a>, verificați materialul, grosimea și cantitatea, apoi completați datele de contact. Nu aveți nevoie de cont, iar numărul cererii apare pe ecran. Un specialist Promix LC analizează desenul și vă trimite oferta confirmată, cu prețul, termenul și condițiile tehnice.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desenul prototipului</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'productie-serie-piese-metalice',
    group: 'service',
    crumb: 'Producție de serie',
    title: 'Producție de serie piese din tablă, tăiate laser | Promix LC',
    description: 'Producție de serie pentru piese din tablă de oțel carbon și inox: loturi mici, medii și mari, cu nesting și programe CAM păstrate pentru comenzi repetate.',
    kicker: 'Loturi mici, medii și mari · comenzi recurente',
    h1: 'Producție de serie pentru piese din tablă tăiate laser',
    lead: 'Tăiem laser loturi mici, medii și mari de piese din oțel carbon și inox, cu nesting pe tablă și cu programe CAM păstrate după prima execuție, pentru comenzile care se repetă.',
    cta: 'Încarcă reperele lotului',
    service: { name: 'Producție de serie piese din tablă', type: 'Debitare laser în serie și comenzi recurente de piese metalice' },
    body: `
      <p>În <strong>producția de serie a pieselor din tablă</strong> contează costul pe bucată și repetabilitatea de la un lot la altul. La Promix LC, reperele se taie pe mașina laser fiber HSG G6025X PRO, cu masă dublă de schimb, din <a href="/debitare-laser-otel/">oțel carbon</a> sau din <a href="/debitare-laser-inox/">inox</a>. Încărcați desenele, completați cantitatea fiecărui reper și vedeți pe loc prețul estimativ pe bucată și totalul comenzii.</p>

      <h2>Cum scade prețul pe bucată în producția de serie</h2>
      <p>Unele costuri apar o singură dată pe reper sau pe comandă, altele se repetă la fiecare bucată. Diferența dintre ele explică de ce, la un lot mai mare, piesa costă mai puțin:</p>
      <div class="table-wrap">
      <table class="mat-table">
      <thead><tr><th>Element</th><th>Cum se comportă la serie</th></tr></thead>
      <tbody>
      <tr><td>Programare CAM</td><td>Se face o dată pentru fiecare reper și se împarte la toate bucățile lui</td></tr>
      <tr><td>Pregătirea mașinii</td><td>O dată pentru fiecare combinație de material și grosime din comandă</td></tr>
      <tr><td>Tăiere și gaz de asistare</td><td>Se repetă la fiecare bucată, după lungimea de tăiere și grosime</td></tr>
      <tr><td>Străpungeri</td><td>Câte una pe contur, înmulțită cu numărul de bucăți</td></tr>
      <tr><td>Material</td><td>Dacă tabla o asigură Promix LC, se plătește pe bucată; prin nesting, piesele se așază strâns pe tablă</td></tr>
      </tbody>
      </table>
      </div>
      <p class="table-note">Estimarea din calculator ține cont de cantitate; prețul lotului îl confirmă un specialist în oferta finală.</p>
      <p>La serie, orice detaliu din desen se multiplică. Patru găuri care nu sunt necesare înseamnă, la un lot de 500 de bucăți, 2.000 de străpungeri în plus. Merită revizuit desenul înainte de lansarea seriei: contururile inutile, grosimea aleasă, reperele care pot fi grupate pe aceeași tablă. Structura completă a prețului este explicată pe pagina despre <a href="/pret-debitare-laser/">prețul debitării laser</a>.</p>

      <h2>Nesting și masa dublă de schimb</h2>
      <p>La programarea CAM, piesele se așază pe tablă prin <strong>nesting</strong>, cât mai strâns, ca să rămână puțin material nefolosit. Pe aceeași tablă pot intra și repere diferite, dacă au același material și aceeași grosime, așa că merită să le trimiteți în aceeași cerere.</p>
      <p>Mașina lucrează cu două mese: pe una se taie, pe cealaltă se pregătește tabla următoare. Pe loturile mari, asta reduce timpii morți dintre table. Zona de lucru este urmărită cu o cameră, iar lotul trece prin control de calitate înainte de livrare. Mașina și zona de tăiere le puteți vedea în <a href="/#fabrica">imaginile din fabrică</a>.</p>

      {{photo:gallery-exchange}}

      <h2>Cum comandați o serie: ce trimiteți</h2>
      <ul class="checks">
      <li><strong>Un fișier DXF pentru fiecare reper</strong>, cu cantitatea completată pe linia lui. Nu trimiteți o tablă deja așezată într-un singur fișier: calculatorul o tratează ca o singură poziție, cu material pentru tot desenul, iar nestingul se face oricum la programare. Cum pregătiți fișierele: <a href="/fisier-dxf-debitare-laser/">ghidul DXF</a>.</li>
      <li><strong>Materialul, marca și grosimea</strong> fiecărui reper. Marca exactă o scrieți în câmpul <em>Marcă</em>, de exemplu S355J2 sau 1.4301.</li>
      <li><strong>Codurile reperelor din documentația dumneavoastră</strong>, folosite ca nume de fișier. Ele devin numele pozițiilor din listă, iar piesele, etichetate pe reper, se regăsesc ușor la recepție.</li>
      <li><strong>Îndoirile</strong>, pentru reperele care trec pe <a href="/indoire-tabla-abkant/">abkant</a>: încărcați desfășurata, bifați opțiunea pe linie, completați numărul de îndoiri pe bucată și descrieți îndoirile la <em>Observații</em>.</li>
      <li><strong>Cerințele lotului</strong> în <em>Descrierea proiectului</em>: ambalarea, gruparea pe repere și orice alt detaliu de livrare. Data dorită o alegeți în câmpul <em>Termen de livrare dorit</em>.</li>
      </ul>
      <p>Lista de piese se poate exporta în CSV, cu reperul, materialul, grosimea, cantitatea, lungimea de tăiere, străpungerile, masa pe bucată și estimarea de preț. O puteți păstra ca evidență internă sau o puteți compara cu lista de materiale a produsului.</p>

      <h2>Comenzi recurente: programele rămân salvate</h2>
      <p>Pentru piesele comandate periodic, programele CAM rămân salvate după prima execuție. La comanda următoare încărcați aceleași fișiere și menționați în <em>Descrierea proiectului</em> numărul cererii anterioare, de forma PLC-…, afișat la trimitere. Dacă între timp un desen s-a modificat, spuneți explicit care reper are revizie nouă, ca piesa să fie tăiată după versiunea corectă.</p>

      <h2>Acorduri-cadru pentru necesar planificat</h2>
      <p>Dacă aveți un necesar constant, de exemplu aceleași repere în fiecare lună sau pe durata unui proiect, putem discuta direct comenzi recurente și un acord-cadru. Trimiteți lista reperelor cu cantitățile estimate pe perioada respectivă sau sunați-ne, iar condițiile le stabilim împreună.</p>

      <h2>Materialul lotului și opțiunile comenzii</h2>
      <p>Pentru o serie puteți furniza tabla dumneavoastră, adusă sau trimisă la fabrică; în acest caz, oferta cuprinde programarea, pregătirea mașinii, tăierea și recepția materialului. Dacă lăsați materialul în grija Promix LC, tabla apare în ofertă separat de tăiere. Alegerea se face o singură dată, pentru toată comanda, la <em>Materialul este furnizat de</em>. Tot pentru întreaga comandă, deasupra listei de piese, se activează debavurarea și regimul urgent, cu supliment.</p>
      <div class="callout"><p>Estimarea vă ajută să comparați cantități și variante. Pentru lot, prețul, termenul și condițiile tehnice le primiți în oferta confirmată de un specialist Promix LC, după analiza desenelor.</p></div>
      <p>Porniți de la un model nou? Începeți cu un <a href="/prototipuri-debitare-laser/">prototip sau o serie zero</a>. Pentru repere de utilaje, structuri și echipamente, vedeți <a href="/repere-metalice-utilaje-echipamente/">repere metalice pentru utilaje</a>.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă reperele lotului</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'repere-metalice-utilaje-echipamente',
    group: 'service',
    crumb: 'Repere pentru utilaje',
    title: 'Repere metalice pentru utilaje și echipamente | Promix LC',
    description: 'Repere metalice pentru utilaje, structuri și echipamente: plăci, flanșe, gusee, suporți și capace din oțel carbon sau inox, tăiate laser după desen.',
    kicker: 'Fabricație industrială · oțel carbon · inox',
    h1: 'Repere metalice pentru utilaje, structuri și echipamente',
    lead: 'Tăiem laser și îndoim pe abkant repere din tablă pentru utilaje, structuri metalice și echipamente industriale, după desenele dumneavoastră, cu trasabilitatea materialului și a comenzii.',
    cta: 'Încarcă reperele utilajului',
    service: { name: 'Repere metalice pentru utilaje și echipamente', type: 'Fabricație industrială de repere din tablă tăiate laser' },
    body: `
      <p>Executăm <strong>repere metalice pentru utilaje</strong>, structuri și echipamente industriale: plăci de montaj, suporți, capace, rigidizări, flanșe, protecții perforate. Le tăiem laser din oțel carbon sau inox, după desenele dumneavoastră, iar reperele care au nevoie de îndoire trec pe abkant în aceeași comandă. Încărcați fișierele DXF ale reperelor și vedeți pentru fiecare lungimea de tăiere, străpungerile, gabaritul și prețul estimativ.</p>

      <h2>Tipuri de repere metalice pentru utilaje</h2>
      <ul class="checks">
      <li><a href="/placi-de-baza-ancoraj/">Plăci de bază și plăci de ancoraj</a> pentru fixarea utilajelor, a stâlpilor și a cadrelor</li>
      <li><a href="/flanse-taiate-laser/">Flanșe plane</a> pentru racorduri, tubulaturi și transmisii</li>
      <li><a href="/gusee-rigidizari-metalice/">Gusee și rigidizări</a> pentru cadre, șasiuri și console</li>
      <li><a href="/suporti-console-metalice/">Suporți și console</a> pentru motoare, senzori, cilindri și trasee de cabluri</li>
      <li><a href="/discuri-roti-capace-metalice/">Capace, discuri, rondele și roți plane</a></li>
      <li><a href="/tabla-perforata-la-comanda/">Panouri perforate</a> pentru protecții și grile de ventilare</li>
      <li>Carcase și profile din tablă, <a href="/indoire-tabla-abkant/">îndoite pe abkant</a> după tăiere</li>
      </ul>

      <h2>Exemple de repere pe domenii</h2>
      <div class="table-wrap">
      <table class="mat-table">
      <thead><tr><th>Domeniu</th><th>Repere uzuale</th></tr></thead>
      <tbody>
      <tr><td>Construcții metalice</td><td>Plăci de bază, gusee, plăci de îmbinare</td></tr>
      <tr><td>Utilaje și echipamente</td><td>Plăci de montaj, suporți, capace, flanșe</td></tr>
      <tr><td>Automatizări industriale</td><td>Suporți pentru senzori și actuatori, plăci de montaj, capace din inox</td></tr>
      <tr><td>Agricultură</td><td>Console, plăci de prindere, rigidizări</td></tr>
      <tr><td>Energie</td><td>Flanșe, plăci de ancoraj, suporți</td></tr>
      <tr><td>Transport și remorci</td><td>Console, gusee, plăci de prindere</td></tr>
      <tr><td>Arhitectură și mobilier metalic</td><td>Panouri perforate, piese vizibile din inox</td></tr>
      </tbody>
      </table>
      </div>
      <p class="table-note">Exemple orientative. Fezabilitatea fiecărui reper se confirmă la analiza tehnică.</p>

      <h2>Oțel carbon sau inox pentru reperele de utilaj</h2>
      <div class="table-wrap">
      <table class="mat-table">
      <thead><tr><th>Material</th><th>Grosimi</th><th>Gaz</th><th>Muchia după tăiere</th></tr></thead>
      <tbody>
      <tr><td>Oțel carbon S235, S355 și alte mărci uzuale</td><td>{{CS_LIST}}</td><td>Oxigen (O₂)</td><td>Strat subțire de oxid</td></tr>
      <tr><td>Inox 304 (1.4301), 316 și alte mărci uzuale</td><td>{{SS_LIST}}</td><td>Azot (N₂)</td><td>Fără oxidare, gata de sudură sau de montaj</td></tr>
      </tbody>
      </table>
      </div>
      <p class="table-note">Grosimile provin din tabelele de proces HSG, versiunea 25.03 V2.0. Pentru alte grosimi sau materiale, trimiteți desenul la analiză tehnică.</p>
      <ul>
      <li><strong>Oțelul carbon</strong> se folosește de obicei pentru cadre, plăci și suporți care primesc ulterior o protecție anticorozivă. S355 are limita de curgere mai mare decât S235; alegerea mărcii îi revine proiectantului, pe baza calculului.</li>
      <li><strong>Inoxul</strong> se alege pentru repere expuse umidității, pentru capace și piese vizibile și acolo unde muchia trebuie să fie curată la sudură. Marca 316 se folosește de regulă în medii mai agresive decât 304, de exemplu în prezența clorurilor.</li>
      </ul>
      <p>Detalii pe paginile <a href="/debitare-laser-otel/">debitare laser oțel carbon</a> și <a href="/debitare-laser-inox/">debitare laser inox</a>.</p>

      <h2>Cum trimiteți reperele unui ansamblu</h2>
      <ol>
      <li><strong>Extrageți fiecare reper din tablă</strong> într-un DXF separat, la scara 1:1. Nu încărcați desenul de ansamblu: un fișier cu mai multe piese este tratat ca o singură poziție.</li>
      <li><strong>Denumiți fișierele cu codurile din documentația utilajului</strong>, plus materialul și grosimea, de exemplu <code>R12-placa-motor_S355_10mm.dxf</code>. Numele fișierului devine numele reperului în listă.</li>
      <li><strong>Calculați cantitatea:</strong> numărul de bucăți pe utilaj înmulțit cu numărul de utilaje, plus rezervele de care aveți nevoie.</li>
      <li><strong>Pentru reperele îndoite</strong>, încărcați desfășurata, bifați îndoirea pe abkant și descrieți la <em>Observații</em> unghiurile și cotele.</li>
      <li><strong>Treceți cotele critice și toleranțele</strong> în desen sau în <em>Descrierea proiectului</em>; se verifică la analiza tehnică, înainte de ofertă.</li>
      </ol>
      <p>Aveți doar modelul 3D al ansamblului? Trimiteți fișierul STEP sau un PDF cotat, împreună cu lista reperelor: intră la analiză tehnică, fără preț instant, iar specialistul vă spune ce mai este necesar pentru ofertă. Pregătirea fișierelor este explicată în <a href="/fisier-dxf-debitare-laser/">ghidul DXF</a>.</p>

      {{photo:gallery-cabin}}

      <h2>Trasabilitatea materialului și a comenzii</h2>
      <p>La reperele de utilaj contează să știți din ce material este fiecare piesă și din ce comandă provine. Fiecare cerere primește un număr de forma PLC-…, afișat pe ecran. Marca materialului se trece pe fiecare poziție din listă, în câmpul <em>Marcă</em>, și se verifică la analiza tehnică. Piesele vin etichetate pe reper, așa că se identifică ușor la montaj. Cerințele privind documentele materialului le scrieți în <em>Descrierea proiectului</em>, ca să fie clarificate înainte de ofertă.</p>

      <h2>Material, preț și opțiuni</h2>
      <p>Tabla o puteți furniza dumneavoastră sau o asigură Promix LC; în al doilea caz, materialul apare separat în ofertă. Prețul estimativ se formează din timpul de tăiere, străpungeri, gaz, programare și pregătirea mașinii, care se face o dată pentru fiecare material și grosime din comandă. De aceea merită să trimiteți toate reperele unui utilaj în aceeași cerere. Detalii la <a href="/pret-debitare-laser/">cum se calculează prețul</a>.</p>

      <h2>De la prima bucată la producția curentă</h2>
      <p>Pentru un utilaj nou, începeți cu un <a href="/prototipuri-debitare-laser/">prototip sau o serie zero</a>, fără costuri de sculă. După validare, reperele trec în <a href="/productie-serie-piese-metalice/">producție de serie</a>, cu programele CAM salvate pentru comenzile repetate. Pentru un necesar recurent sau un acord-cadru, discutăm direct condițiile.</p>
      <p>Cererea se trimite din <a href="/#configurator">configurator</a>, fără cont: încărcați reperele, alegeți opțiunile comenzii (debavurare, urgent) și completați datele de contact. Oferta confirmată, cu prețul, termenul și condițiile tehnice, o primiți de la un specialist Promix LC, după analiza desenelor.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă reperele utilajului</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'flanse-taiate-laser',
    group: 'part',
    crumb: 'Flanșe tăiate laser',
    title: 'Flanșe tăiate laser la comandă, oțel și inox | Promix LC',
    description: 'Flanșe plane din oțel carbon sau inox, tăiate laser după desenul dumneavoastră: contur, gaură centrală și găuri de prindere. Preț estimativ instant din DXF.',
    kicker: 'Oțel carbon · inox · găuri pe cerc · după desen',
    h1: 'Flanșe tăiate laser, executate după desenul dumneavoastră',
    lead: 'Tăiem flanșe plane din tablă de oțel carbon și inox: conturul exterior, gaura centrală și găurile de prindere, toate din același program de tăiere. De la o flanșă de probă la loturi de serie.',
    cta: 'Încarcă desenul flanșei',
    service: { name: 'Flanșe tăiate laser', type: 'Tăiere laser flanșe plane din tablă de oțel și inox' },
    body: `
      <p>O flanșă plană pare o piesă simplă, dar trebuie să se potrivească cu piesa-pereche: același diametru al cercului de găuri, același număr de găuri, aceeași gaură centrală. La <strong>flanșele tăiate laser</strong>, toate aceste contururi se taie după fișierul DXF, fără găurire separată și fără scule dedicate, așa că puteți comanda și o singură bucată, nu doar loturi. Încărcați desenul în <a href="/#configurator">configurator</a> și aflați imediat lungimea de tăiere, câte găuri a recunoscut calculatorul și prețul estimativ.</p>

      <h2>Ce flanșe tăiem</h2>
      <ul class="checks">
      <li>Flanșe rotunde plane, cu gaură centrală și găuri pe cerc</li>
      <li>Flanșe oarbe, fără gaură centrală, doar cu găurile de prindere</li>
      <li>Flanșe pătrate sau dreptunghiulare, de exemplu pentru capete de țeavă rectangulară sau pentru prinderea unui motor ori a unui reductor</li>
      <li>Flanșe cu contur special: urechi de prindere, degajări, găuri ovale pentru reglaj</li>
      <li>Perechi flanșă–contraflanșă, cu aceeași dispunere a găurilor</li>
      <li>Flanșe din tablă subțire de inox, pentru tubulaturi și racorduri</li>
      </ul>
      <p>Discurile pline, rondelele și capacele fără rol de îmbinare le găsiți la <a href="/discuri-roti-capace-metalice/">discuri, roți și capace metalice</a>.</p>

      <h2>Material și grosime pentru flanșe la comandă</h2>
      <div class="table-wrap">
      <table class="mat-table">
      <thead><tr><th>Material</th><th>Grosimi (mm)</th><th>Gaz</th><th>Când îl alegeți</th></tr></thead>
      <tbody>
      <tr><td>Oțel carbon S235, S355 și alte mărci uzuale</td><td>{{CS_LIST}}</td><td>Oxigen</td><td>Structuri, utilaje și îmbinări uzuale</td></tr>
      <tr><td>Inox 304 (1.4301), 316 și alte mărci uzuale</td><td>{{SS_LIST}}</td><td>Azot</td><td>Medii umede sau agresive, piese vizibile, muchie fără oxid</td></tr>
      </tbody>
      </table>
      </div>
      <p class="table-note">Grosimile provin din tabelele de proces HSG (v25.03 V2.0). Posibilitatea de execuție a fiecărei flanșe se confirmă la ofertare.</p>
      <p>Grosimea flanșei o stabilește proiectul sau flanșa cu care se împerechează; noi tăiem după desen. Inoxul 316 conține molibden și rezistă mai bine decât 304 în prezența clorurilor. Scrieți marca exactă, de exemplu S355J2 sau 316L, în câmpul <em>Marcă</em> al poziției. Pentru o grosime care nu este în listă, alegeți „altă grosime”: poziția trece la analiză tehnică și primiți răspunsul unui specialist. Detalii despre muchia obținută găsiți la <a href="/debitare-laser-otel/">debitare laser oțel carbon</a> și <a href="/debitare-laser-inox/">debitare laser inox</a>.</p>

      <h2>Cum desenați flanșa în DXF</h2>
      <ul>
      <li><strong>Doar contururile care se taie.</strong> Conturul exterior, gaura centrală și găurile de prindere, la scara 1:1, în milimetri.</li>
      <li><strong>Ștergeți cercul de găuri și axele.</strong> Cercul pe care se află centrele găurilor și axele de simetrie sunt linii vizibile, deci ar fi tratate ca tăieturi. Un cerc de găuri uitat în desen apare de obicei ca avertisment „mai multe piese în fișier”, iar axele, ca „contururi deschise”. Dacă doriți să le păstrați, mutați-le pe un layer oprit sau înghețat, pe care calculatorul îl ignoră.</li>
      <li><strong>Verificați numerele din listă.</strong> La o flanșă cu gaură centrală, calculatorul numără ca găuri atât găurile de prindere, cât și gaura centrală, iar străpungerile sunt cu una mai multe decât găurile, pentru conturul exterior. Dacă numerele nu corespund, desenul are linii în plus sau contururi lipsă.</li>
      <li><strong>O flanșă pe fișier.</strong> Fiecare dimensiune de flanșă are fișierul ei; cantitatea o completați în listă.</li>
      <li><strong>Numele fișierului precompletează materialul și grosimea.</strong> De exemplu <code>flansa_S235_10mm.dxf</code> sau <code>flansa-316-8mm.dxf</code>.</li>
      </ul>
      <p>Pentru un exemplu gata pregătit, descărcați <a href="/samples/flansa-DN100_10mm.dxf">flanșa de 10 mm</a> și comparați-o cu desenul dumneavoastră. Regulile generale sunt în <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</p>
      {{photo:gallery-cutting}}

      <h2>Ce trimiteți împreună cu desenul</h2>
      <ul class="checks">
      <li>Materialul, marca, grosimea și cantitatea pentru fiecare tip de flanșă.</li>
      <li>Dacă flanșa se montează pe o flanșă sau pe un echipament existent, comparați în desen diametrul cercului de găuri, numărul și diametrul găurilor cu cele ale piesei-pereche.</li>
      <li>Toleranțele și cerințele de montaj, trecute în desen sau la <em>Observații</em>. Specialistul le verifică înainte de a trimite oferta.</li>
      <li>Un PDF cotat al flanșei, dacă îl aveți, încărcat alături de DXF.</li>
      </ul>

      <h2>Ce influențează prețul unei flanșe</h2>
      <p>La o flanșă, lungimea de tăiere vine din trei surse: conturul exterior, gaura centrală și găurile de prindere. Fiecare este un contur separat, deci o străpungere separată: o flanșă cu gaură centrală și opt găuri de prindere înseamnă zece străpungeri pe bucată.</p>
      <ul>
      <li><strong>Grosimea.</strong> Conform tabelelor de proces, oțelul carbon de 40 mm se taie de peste zece ori mai încet decât cel de 3 mm, iar în tabla groasă fiecare străpungere durează mai mult.</li>
      <li><strong>Numărul de găuri.</strong> Două flanșe de același diametru pot avea prețuri diferite dacă una are patru găuri, iar cealaltă douăsprezece.</li>
      <li><strong>Cantitatea.</strong> Programarea CAM și pregătirea mașinii se împart la toate flanșele din lot. Flanșele de același material și aceeași grosime, trimise în aceeași cerere, au o singură pregătire.</li>
      <li><strong>Materialul.</strong> Îl puteți aduce dumneavoastră sau îl furnizăm noi; în al doilea caz apare separat în ofertă.</li>
      </ul>
      <p>Toate elementele de cost sunt explicate la <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>.</p>

      <h2>Cum comandați flanșele</h2>
      <p>Încărcați câte un DXF pentru fiecare tip de flanșă, verificați materialul, grosimea și numărul de găuri, completați cantitatea și trimiteți cererea, fără cont. Numărul cererii apare pe ecran, iar oferta confirmată, cu prețul, termenul și condițiile tehnice, o trimite un specialist după ce verifică desenele. Debavurarea o puteți cere din opțiunile comenzii, iar flanșele vin etichetate pe reper. Pentru o flanșă de probă vedeți <a href="/prototipuri-debitare-laser/">prototipuri</a>, iar pentru loturi repetate, <a href="/productie-serie-piese-metalice/">producția de serie</a>, unde programul de tăiere rămâne salvat. Alte piese pentru utilaje și structuri găsiți la <a href="/repere-metalice-utilaje-echipamente/">repere metalice pentru utilaje</a> și la <a href="/piese-metalice-la-comanda/">piese metalice la comandă</a>.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desenul flanșei</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'placi-de-baza-ancoraj',
    group: 'part',
    crumb: 'Plăci de bază și ancoraj',
    title: 'Plăci de bază și plăci de ancoraj tăiate laser | Promix LC',
    description: 'Plăci de bază, plăci de ancoraj și tălpi de stâlp din oțel S235, S355 sau inox, tăiate laser cu găurile pentru buloane. Preț estimativ pe loc, din DXF.',
    kicker: 'Tălpi de stâlp · plăci de ancoraj · S235 · S355',
    h1: 'Plăci de bază și tălpi de stâlp, tăiate laser după desen',
    lead: 'Tăiem plăci de bază, plăci de ancoraj și tălpi de stâlp din tablă de oțel carbon sau inox, cu găurile pentru buloane tăiate direct cu laserul. De la o placă la loturi pentru o structură întreagă.',
    cta: 'Încarcă desenul plăcii',
    service: { name: 'Plăci de bază și de ancoraj tăiate laser', type: 'Tăiere laser plăci de bază, plăci de ancoraj și tălpi de stâlp' },
    body: `
      <p><strong>Plăcile de bază</strong> (tălpile de stâlp) transmit eforturile din stâlp la fundație, de care se prind cu buloane de ancoraj. <strong>Plăcile de ancoraj</strong> asigură prinderea unei structuri, a unui utilaj sau a unei console pe beton ori pe un element existent. Ambele sunt de obicei piese din tablă groasă, cu mai multe găuri care trebuie să corespundă pozițiilor buloanelor. Laserul taie conturul și toate găurile din același program, după fișierul DXF pe care îl încărcați în <a href="/#configurator">configurator</a>, unde vedeți imediat și prețul estimativ.</p>

      <h2>Ce plăci tăiem</h2>
      <ul class="checks">
      <li>Tălpi de stâlp pentru hale, copertine, platforme și alte construcții metalice</li>
      <li>Plăci de bază pentru utilaje, echipamente și cadre</li>
      <li>Plăci de ancoraj pentru prinderi pe beton sau pe structuri existente</li>
      <li>Plăci de capăt pentru îmbinări cu șuruburi între grinzi și stâlpi</li>
      <li>Șaibe plate groase, pătrate sau rotunde, pentru buloanele de ancoraj</li>
      <li>Plăci de bază pentru stâlpi de împrejmuire, de iluminat sau de semnalizare</li>
      </ul>

      <h2>Detalii tăiate odată cu placa</h2>
      <ul>
      <li><strong>Găuri rotunde</strong> pentru buloane de ancoraj sau șuruburi.</li>
      <li><strong>Găuri ovale (alungite)</strong>, care permit reglajul la montaj, utile când buloanele sunt deja turnate în fundație.</li>
      <li><strong>Colțuri rotunjite sau teșite</strong>, pentru manipulare mai sigură și pentru aspect.</li>
      <li><strong>Gaură centrală</strong>, acolo unde proiectul o cere, de exemplu pentru turnarea mortarului sub placă sau pentru aerisire.</li>
      <li><strong>Decupaje</strong> pentru trecerea cablurilor sau a țevilor.</li>
      </ul>
      <p>Fiecare gaură sau decupaj este un contur, deci o străpungere. La plăcile groase, găurile cu diametrul apropiat de grosimea tablei sau mai mic decât aceasta se verifică la analiza tehnică; semnalați-le în cerere.</p>

      <h2>Oțel carbon sau inox pentru plăcile de bază</h2>
      <div class="table-wrap">
      <table class="mat-table">
      <thead><tr><th>Material</th><th>Grosimi (mm)</th><th>Gaz</th><th>Muchia după tăiere</th></tr></thead>
      <tbody>
      <tr><td>Oțel carbon S235, S355 și alte mărci uzuale</td><td>{{CS_LIST}}</td><td>Oxigen</td><td>Strat subțire de oxid</td></tr>
      <tr><td>Inox 304, 316 și alte mărci uzuale</td><td>{{SS_LIST}}</td><td>Azot</td><td>Fără oxidare</td></tr>
      </tbody>
      </table>
      </div>
      <p class="table-note">Valori din tabelele de proces ale producătorului mașinii (HSG v25.03 V2.0). Execuția fiecărei plăci se confirmă la ofertare.</p>
      <p>Majoritatea plăcilor de bază se fac din oțel carbon, în marca cerută de proiectul structurii, de obicei S235 sau S355. Scrieți simbolul complet al mărcii (de exemplu S355J2) în câmpul <em>Marcă</em> din lista de piese. Dacă proiectul indică încă OL37 sau OL52, precizați marca actuală pe care o doriți. Inoxul se alege pentru plăcile care rămân expuse umezelii sau care fac parte dintr-o structură ori dintr-un echipament din inox. Mai multe despre fiecare material: <a href="/debitare-laser-otel/">oțel carbon</a> și <a href="/debitare-laser-inox/">inox</a>. Cerințele pentru muchie și suprafață, legate de operațiile care urmează după tăiere, le treceți la <em>Cerințe speciale de finisare</em>.</p>
      {{photo:gallery-sparks}}

      <h2>Ce ne trimiteți pentru ofertă</h2>
      <ol>
      <li><strong>Un DXF pentru fiecare tip de placă</strong>, la 1:1, în milimetri: conturul și toate găurile, fără axe, chenar sau cote descompuse în linii. Un nume ca <code>placa-baza_S355_20mm.dxf</code> precompletează materialul și grosimea.</li>
      <li><strong>Materialul cu marca exactă, grosimea și numărul de bucăți</strong> din fiecare placă. Plăcile care diferă doar prin poziția găurilor sunt repere diferite, fiecare cu fișierul ei.</li>
      <li><strong>Desenul de ansamblu sau un PDF cotat</strong>, dacă îl aveți, ca referință la analiza tehnică.</li>
      <li><strong>Cerințele de montaj</strong> la <em>Observații</em>. Dacă buloanele sunt deja turnate, verificați pe teren cotele dintre ele înainte de a trimite desenul.</li>
      </ol>
      <p>După încărcare, în lista de piese vedeți gabaritul, lungimea de tăiere, străpungerile și numărul de găuri. Pentru pozițiile cu preț instant apare și masa estimată pe bucată, utilă la manipulare și transport. Regulile pentru fișier sunt în <a href="/fisier-dxf-debitare-laser/">ghidul DXF</a>.</p>

      <h2>Ce influențează prețul plăcilor de bază</h2>
      <ul>
      <li><strong>Grosimea.</strong> Tabla groasă se taie mult mai încet, iar fiecare străpungere durează mai mult. O placă de 25 mm costă vizibil mai mult decât una de 12 mm cu același contur.</li>
      <li><strong>Numărul de găuri.</strong> O talpă cu patru găuri are cinci contururi, deci cinci străpungeri; una cu opt găuri și o gaură centrală are zece.</li>
      <li><strong>Materialul.</strong> Dacă tabla o furnizăm noi, la plăcile groase ea are o pondere mare în ofertă. Dacă o aveți deja, o puteți aduce: facturăm atunci programarea, tăierea, pregătirea și recepția materialului.</li>
      <li><strong>Cantitatea și gruparea.</strong> Programarea și pregătirea mașinii se împart la tot lotul, iar plăcile de același material și aceeași grosime din aceeași cerere au o singură pregătire.</li>
      </ul>
      <p>Mai multe detalii la <a href="/pret-debitare-laser/">cum se calculează prețul</a>.</p>

      <h2>Tălpi, gusee și flanșe în aceeași cerere</h2>
      <p>O talpă de stâlp rareori vine singură: de obicei are și <a href="/gusee-rigidizari-metalice/">gusee și rigidizări</a>, iar structura are <a href="/suporti-console-metalice/">suporți și console</a> sau <a href="/flanse-taiate-laser/">flanșe</a> de îmbinare. Trimiteți-le în aceeași cerere: le analizăm împreună, iar cele cu același material și aceeași grosime se taie la aceeași pregătire a mașinii. Pentru structuri și utilaje vedeți și <a href="/repere-metalice-utilaje-echipamente/">repere metalice pentru utilaje</a>.</p>

      <h2>Cum comandați plăcile de bază</h2>
      <p>Încărcați fișierele în configurator, verificați materialul, grosimea și cantitatea pentru fiecare poziție, apoi trimiteți cererea; nu aveți nevoie de cont. Numărul cererii apare pe ecran, iar după analiza desenelor un specialist vă trimite oferta confirmată: preț, termen și condiții tehnice. Fiecare placă vine etichetată cu reperul ei, ceea ce ajută la montaj când stâlpii au tălpi diferite. Pentru aceeași structură comandată în mai multe etape, programele CAM rămân salvate; vedeți <a href="/productie-serie-piese-metalice/">producția de serie</a>.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desenul plăcii</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'gusee-rigidizari-metalice',
    group: 'part',
    crumb: 'Gusee și rigidizări',
    title: 'Gusee și rigidizări metalice tăiate laser | Promix LC',
    description: 'Gusee, nervuri și rigidizări din oțel carbon sau inox, tăiate laser după desen, cu decupaj de colț și găuri. De la o bucată la serie, preț estimativ din DXF.',
    kicker: 'Gusee · nervuri · rigidizări · oțel și inox',
    h1: 'Gusee și rigidizări din tablă, tăiate laser la comandă',
    lead: 'Tăiem gusee triunghiulare sau trapezoidale, nervuri și plăci de rigidizare pentru construcții metalice, cadre și utilaje, cu decupajele și găurile din desen. Toate bucățile unui reper se taie din același program.',
    cta: 'Încarcă desenul guseului',
    service: { name: 'Gusee și rigidizări tăiate laser', type: 'Tăiere laser gusee, nervuri și rigidizări din tablă' },
    body: `
      <p><strong>Guseul</strong> este placa, de obicei triunghiulară, care rigidizează îmbinarea dintre două elemente: stâlp și placă de bază, grindă și stâlp, consolă și placă de prindere. <strong>Rigidizările</strong> și nervurile împiedică deformarea locală a unei table sau a inimii unui profil acolo unde apar forțe concentrate. Sunt piese mici, dar numeroase: o structură sau un cadru de utilaj poate avea zeci de gusee de câteva tipuri. Pentru <strong>gusee tăiate laser</strong>, încărcați în <a href="/#configurator">configurator</a> câte un fișier DXF pentru fiecare model de guseu și aflați imediat prețul estimativ al întregului lot.</p>

      <h2>Gusee și rigidizări metalice pe care le tăiem</h2>
      <ul class="checks">
      <li>Gusee triunghiulare pentru tălpi de stâlp și noduri de cadru</li>
      <li>Gusee trapezoidale sau cu latura curbă</li>
      <li>Rigidizări de inimă pentru grinzi și profile, cu colțurile decupate</li>
      <li>Gusee de prindere pentru contravântuiri, cu găuri pentru șuruburi</li>
      <li>Nervuri pentru console, suporți și cadre de utilaje</li>
      <li>Rigidizări în L sau U, tăiate și apoi <a href="/indoire-tabla-abkant/">îndoite pe abkant</a></li>
      </ul>

      <h2>Detalii de desen specifice guseelor</h2>
      <ul>
      <li><strong>Decupajul de colț.</strong> Guseul așezat în unghiul dintre două table sau pe un profil laminat are de obicei colțul interior decupat sau tăiat oblic, ca să nu stea pe cordonul de sudură existent ori pe raza de racordare a profilului. Desenați decupajul direct în DXF: face parte din conturul exterior, deci nu adaugă o străpungere.</li>
      <li><strong>Găuri de prindere și de ușurare.</strong> Fiecare gaură este un contur separat și o străpungere în plus. Păstrați doar găurile cerute de proiect.</li>
      <li><strong>Variante stânga și dreapta.</strong> Un guseu plan, întors pe cealaltă față, devine imaginea sa în oglindă. Dacă cele două variante diferă doar prin oglindire, ajunge un singur fișier, cu cantitatea totală. Excepția este inoxul cu o față vizibilă (periat sau cu folie de protecție), unde contează care față rămâne la vedere; atunci trimiteți ambele variante.</li>
      <li><strong>Un tip de guseu pe fișier.</strong> Dacă desenați toate guseele într-un singur DXF, calculatorul afișează avertismentul „mai multe piese în fișier”, iar estimarea se face pentru tot desenul ca o singură poziție. Separați-le și completați cantitatea pentru fiecare.</li>
      <li><strong>Nume de fișier cu materialul și grosimea</strong>, de exemplu <code>guseu_S235_10mm.dxf</code> sau <code>nervura-304-4mm.dxf</code>.</li>
      </ul>
      <p>Cum arată un fișier pregătit corect vedeți în exemplul nostru, <a href="/samples/suport-S235_6mm.dxf">suportul din S235 de 6 mm</a>; regulile complete sunt în <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</p>

      <h2>Materialul și grosimea guseelor</h2>
      <ul>
      <li><strong>Oțel carbon</strong> S235, S355 și alte mărci uzuale, tăiat cu oxigen: {{CS_LIST}}.</li>
      <li><strong>Inox</strong> 304, 316 și alte mărci uzuale, tăiat cu azot: {{SS_LIST}}.</li>
      </ul>
      <p class="table-note">Grosimile sunt preluate din tabelele de proces HSG, versiunea 25.03 V2.0; fezabilitatea fiecărui guseu o confirmăm la ofertare.</p>
      <p>Grosimea și marca guseului le preluăm din desen, așa cum le-a stabilit proiectantul structurii sau al utilajului. La o structură din inox, guseele se fac de regulă tot din inox, ca să nu combinați materiale diferite în aceeași îmbinare. La oțelul carbon, muchia tăiată cu oxigen are un strat subțire de oxid, iar inoxul tăiat cu azot are muchia fără oxidare. Dacă aveți cerințe speciale pentru muchii, scrieți-le în câmpul <em>Cerințe speciale de finisare</em>; specialistul le verifică înainte de ofertă. Despre cele două procese găsiți mai multe pe paginile de <a href="/debitare-laser-otel/">oțel carbon</a> și <a href="/debitare-laser-inox/">inox</a>.</p>
      {{photo:gallery-exchange}}

      <h2>Ce influențează prețul guseelor</h2>
      <ul>
      <li><strong>Costurile fixe cântăresc mai mult la piesele mici.</strong> Un guseu se taie repede, așa că programarea CAM, pregătirea mașinii și valoarea minimă de comandă au o pondere mare la cantități mici. Trimiteți toate guseele proiectului în aceeași cerere.</li>
      <li><strong>Gruparea pe material și grosime.</strong> Reperele cu același material și aceeași grosime împart pregătirea mașinii, care se face o singură dată pe grupă.</li>
      <li><strong>Grosimea.</strong> Rigidizările din tablă groasă se taie mult mai încet decât cele subțiri.</li>
      <li><strong>Numărul de contururi.</strong> Un triunghi simplu are o singură străpungere; fiecare gaură adaugă una.</li>
      </ul>
      <p>Dacă tabla o furnizăm noi, estimarea socotește materialul după gabaritul fiecărei piese, adică după dreptunghiul în care se încadrează guseul, cu un adaos pentru deșeu; așezarea efectivă pe tablă (nesting-ul) se face la programarea CAM. Vedeți și <a href="/pret-debitare-laser/">cum se calculează prețul</a>.</p>

      <h2>Gusee împreună cu plăcile și suporții</h2>
      <p>Guseele se comandă de obicei odată cu piesele pe care le rigidizează: <a href="/placi-de-baza-ancoraj/">plăci de bază</a>, <a href="/suporti-console-metalice/">suporți și console</a> sau <a href="/flanse-taiate-laser/">flanșe</a>. Pentru cadre și echipamente vedeți <a href="/repere-metalice-utilaje-echipamente/">repere metalice pentru utilaje</a>, iar pentru comenzi repetate, <a href="/productie-serie-piese-metalice/">producția de serie</a>, unde programele CAM rămân salvate. Toate tipurile de piese sunt la <a href="/piese-metalice-la-comanda/">piese metalice la comandă</a>.</p>

      <h2>Cum comandați guseele</h2>
      <p>Încărcați fișierele în configurator și verificați că fiecare poziție are o singură piesă, cu materialul, grosimea și cantitatea corecte. Pentru rigidizările îndoite, încărcați desfășurata, bifați <em>Îndoire pe abkant</em> și descrieți îndoirile la <em>Observații</em>; îndoirea nu intră în estimarea automată, ci se ofertează după analiza desenului. Cererea se trimite fără cont și primește un număr, afișat pe ecran. Un specialist Promix LC analizează apoi desenele și revine cu oferta confirmată, care cuprinde prețul, termenul de execuție și condițiile tehnice. Guseele vin etichetate pe reper, ceea ce contează când pe același șantier ajung mai multe tipuri asemănătoare.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desenul guseului</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'suporti-console-metalice',
    group: 'part',
    crumb: 'Suporți și console',
    title: 'Suporți și console metalice tăiate laser | Promix LC',
    description: 'Suporți metalici și console din oțel carbon sau inox, tăiate laser după DXF și, la nevoie, îndoite pe abkant în aceeași comandă. Preț estimativ online.',
    kicker: 'Plani sau îndoiți · oțel carbon · inox',
    h1: 'Suporți și console metalice la comandă, din tablă tăiată laser',
    lead: 'Executăm suporți metalici și console după desenul dumneavoastră: plăcuțe plane cu găuri de prindere și găuri alungite sau piese îndoite pe abkant în L, U ori Z, din oțel carbon sau inox.',
    cta: 'Încarcă desenul suportului',
    service: { name: 'Suporți și console metalice la comandă', type: 'Execuție suporți și console metalice din tablă, prin tăiere laser și îndoire' },
    body: `
      <p>Aproape orice utilaj sau structură metalică are nevoie de <strong>suporți și console</strong>: piese care fixează pe cadru un motor, un senzor, un cilindru, un jgheab pentru cabluri sau o conductă. La Promix LC, suporții metalici se taie cu laserul din tablă de <a href="/debitare-laser-otel/">oțel carbon</a> sau de <a href="/debitare-laser-inox/">inox</a>, după fișierul dumneavoastră, cu conturul, găurile de prindere și găurile alungite în același program de tăiere, iar consolele se îndoaie apoi pe abkant.</p>

      <h2>Suporți metalici plani și console îndoite</h2>
      <p>Un <strong>suport plan</strong> este o plăcuță cu contur și găuri: se taie direct din tablă și, pentru grosimile din tabelul de proces, primește preț estimativ instant din DXF. O <strong>consolă îndoită</strong>, în L, U sau Z, pornește de la desfășurată: laserul taie forma plană, apoi piesa trece pe <a href="/indoire-tabla-abkant/">abkant</a>, la unghiurile din desen. La aceste piese vedeți pe loc prețul tăierii, iar îndoirea apare în oferta confirmată, după analiza desenului; tot atunci se confirmă ce se poate îndoi la fiecare reper.</p>
      <p>Rigidizările și plăcile de prindere ale aceluiași ansamblu le puteți include în aceeași cerere: vedeți <a href="/gusee-rigidizari-metalice/">gusee și rigidizări</a> și <a href="/placi-de-baza-ancoraj/">plăci de bază și de ancoraj</a>.</p>
      {{photo:gallery-cabin}}

      <h2>Ce informații trimiteți pentru un suport metalic</h2>
      <ul class="checks">
      <li><strong>Fișierul DXF</strong> al piesei plane sau, la consolele îndoite, desfășurata, la scara 1:1, în milimetri.</li>
      <li><strong>Materialul, marca și grosimea</strong>, de exemplu S235JR, S355 sau inox 304.</li>
      <li><strong>Cantitatea pe fiecare reper.</strong> La consolele îndoite, varianta stânga și cea dreapta, în oglindă, sunt repere diferite: trimiteți-le separat.</li>
      <li>Pentru piesele îndoite: <strong>unghiul, cotele și direcția</strong> fiecărei îndoiri, la <em>Observații</em>, plus desenul piesei finite (PDF, STEP sau DWG), dacă îl aveți.</li>
      <li><strong>Cotele și toleranțele importante pentru montaj</strong>, de exemplu distanța dintre găurile care se suprapun cu cele din cadru, trecute în desen.</li>
      <li>O mențiune în câmpul <em>Cerințe speciale de finisare</em>, dacă piesa se vopsește ulterior, la dumneavoastră sau la alt furnizor.</li>
      </ul>

      <h2>Cum desenați consola în DXF</h2>
      <p>Pe lângă regulile din <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>, la suporți și console contează și:</p>
      <ul>
      <li><strong>Găurile alungite</strong>, folosite pentru reglaj, se desenează ca un contur închis: două arce și două linii sau o polilinie închisă.</li>
      <li><strong>Nu lăsați liniile de îndoire pe un strat vizibil.</strong> Calculatorul le-ar citi ca tăiere: fiecare ar deveni un contur deschis, cu o străpungere și o lungime de tăiere în plus. Puneți-le pe un strat oprit sau descrieți îndoirile la <em>Observații</em>.</li>
      <li><strong>Țineți găurile departe de linia de îndoire.</strong> O gaură prea apropiată se poate ovaliza; dacă poziția ei este impusă de montaj, scrieți acest lucru în cerere, ca să o verificăm înainte de ofertă.</li>
      <li><strong>Un singur suport pe fișier</strong>, cu materialul și grosimea în nume, de exemplu <code>consola_S235_6mm.dxf</code>, ca materialul și grosimea să fie precompletate.</li>
      </ul>
      <p>Descărcați <a href="/samples/suport-S235_6mm.dxf">exemplul de suport din S235, de 6 mm</a>, o plăcuță cu patru găuri de prindere, o gaură centrală și o gaură alungită, și încărcați-l în configurator ca să vedeți ce citește calculatorul.</p>

      <h2>Oțel carbon sau inox pentru suporți</h2>
      <div class="table-wrap">
      <table class="mat-table">
      <thead><tr><th>Material</th><th>Grosimi (mm)</th><th>Gaz</th><th>Potrivit pentru</th></tr></thead>
      <tbody>
      <tr><td>Oțel carbon S235, S355</td><td>{{CS_LIST}}</td><td>Oxigen (O₂)</td><td>suporți pentru utilaje, structuri, remorci și echipamente agricole, de regulă vopsiți ulterior</td></tr>
      <tr><td>Inox 304, 316</td><td>{{SS_LIST}}</td><td>Azot (N₂)</td><td>console expuse la umiditate, piese vizibile, montaj fără curățarea muchiei</td></tr>
      </tbody>
      </table>
      </div>
      <p class="table-note">Grosimi din tabelele de proces HSG (v25.03 V2.0); fezabilitatea fiecărui suport, plan sau îndoit, se confirmă la ofertare.</p>
      <p>La oțel carbon, muchia are un strat subțire de oxid, iar la inox rămâne fără oxidare. Grosimea o alegeți după sarcina suportului; tabla mai subțire se taie mai repede și se îndoaie mai ușor.</p>

      <h2>Ce influențează prețul unui suport</h2>
      <ul>
      <li><strong>Găurile și găurile alungite.</strong> Fiecare contur are propria străpungere, deci un suport cu multe găuri mici costă mai mult decât unul cu aceeași lungime totală de tăiere, dar cu mai puține contururi.</li>
      <li><strong>Grosimea.</strong> Pe tabla groasă viteza de tăiere scade mult.</li>
      <li><strong>Cantitatea și gruparea.</strong> Programarea CAM și pregătirea mașinii se împart la numărul de bucăți, iar pregătirea se face o dată pentru fiecare material și grosime: grupați în aceeași comandă suporții din același material și de aceeași grosime.</li>
      <li><strong>Îndoirea</strong> se ofertează separat, în funcție de numărul de îndoiri, de dimensiuni și de cantitate.</li>
      </ul>
      <p>Detaliile sunt pe pagina <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>.</p>

      <h2>De la primul suport la serie</h2>
      <p>Un suport nou se poate testa mai întâi ca <a href="/prototipuri-debitare-laser/">prototip</a>, fără costuri de sculă. Dacă după montajul de probă mutați o gaură, încărcați din nou fișierul și vedeți estimarea actualizată. Pentru suporții care se repetă de la un utilaj la altul, programele CAM rămân salvate, iar comenzile recurente le puteți discuta direct cu noi (vedeți <a href="/productie-serie-piese-metalice/">producție de serie</a>). Piesele vin etichetate pe reper, ca să știți ce suport merge pe ce poziție. Alte piese de acest fel: <a href="/repere-metalice-utilaje-echipamente/">repere metalice pentru utilaje și echipamente</a>.</p>

      <h2>Cum comandați suporții</h2>
      <p>Pentru fiecare suport încărcați în <a href="/#configurator">configurator</a> un DXF separat, apoi alegeți materialul, grosimea și cantitatea. La consolele îndoite bifați <em>Îndoire pe abkant</em>; numărul de îndoiri pe bucată este opțional. Precizați cine furnizează materialul, dumneavoastră sau Promix LC, și trimiteți cererea; nu aveți nevoie de cont. După analiza desenelor, un specialist vă trimite oferta confirmată, cu prețul și termenul.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desenul suportului</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'discuri-roti-capace-metalice',
    group: 'part',
    crumb: 'Discuri, roți și capace',
    title: 'Discuri, roți și capace metalice tăiate laser | Promix LC',
    description: 'Discuri, rondele, inele, roți dințate plane și capace din oțel carbon sau inox, tăiate laser după DXF. Preț estimativ online și ofertă confirmată.',
    kicker: 'Discuri · rondele · roți dințate · capace',
    h1: 'Discuri metalice, rondele, roți dințate și capace la comandă',
    lead: 'Tăiem cu laserul piese rotunde și piese de închidere din oțel carbon și inox: discuri pline sau cu gaură, inele, rondele de dimensiuni nestandard, roți dințate plane și capace, după conturul din fișierul dumneavoastră.',
    cta: 'Încarcă desenul discului',
    service: { name: 'Discuri, roți și capace metalice la comandă', type: 'Tăiere laser discuri, rondele, roți dințate plane și capace din tablă' },
    body: `
      <p>Un <strong>disc metalic tăiat laser</strong> pornește de la un cerc, dar rareori rămâne doar atât: are o gaură centrală, găuri de prindere, un canal de pană sau un profil dințat. Laserul taie toate aceste contururi în același program, fără scule sau matrițe dedicate, așa că un disc cu diametru nestandard sau o roată dințată plană se programează și se taie ca orice altă piesă. Lucrăm din <a href="/debitare-laser-otel/">oțel carbon</a> și din <a href="/debitare-laser-inox/">inox</a>, după desenul dumneavoastră.</p>

      <h2>Ce discuri, roți și capace metalice tăiem</h2>
      <h3>Discuri și rondele metalice la comandă</h3>
      <p>Discuri pline, discuri cu gaură centrală, inele, rondele (șaibe) cu diametre care nu se găsesc în standarde, distanțiere plane și discuri de capăt pentru tamburi sau role. O rondelă se desenează simplu, din două cercuri concentrice: conturul exterior și gaura.</p>
      <h3>Roți dințate plane</h3>
      <p>Laserul urmează profilul dinților așa cum este desenat, deci DXF-ul trebuie să conțină <strong>profilul complet al fiecărui dinte</strong>, nu doar cercul de divizare și numărul de dinți. Generatoarele de roți dințate din programele CAD exportă adesea profilul ca spline sau ca polilinie cu multe segmente; calculatorul le citește pe amândouă. Verificați doar ca profilul să formeze un contur închis, fără avertismentul „contururi deschise”. Gaura pentru arbore și canalul de pană formează împreună un singur contur interior: desenați-le ca un contur închis, cu arcul de cerc întrerupt în dreptul canalului, nu ca un cerc și un dreptunghi suprapuse. Dacă roata are cerințe de precizie, treceți-le în desen: le verificăm la analiza tehnică, înainte de ofertă.</p>
      <h3>Capace metalice</h3>
      <p>Capace de vizitare, plăci de închidere pentru carcase și utilaje, capace rotunde sau dreptunghiulare cu găuri de prindere pe contur. Un capac dreptunghiular cu margini îndoite se taie mai întâi plan, apoi se îndoaie pe <a href="/indoire-tabla-abkant/">abkant</a>: încărcați desfășurata, bifați îndoirea în listă și treceți la <em>Observații</em> unghiul și înălțimea marginilor. Pentru capacele cu fante sau găuri de ventilație, vedeți și <a href="/tabla-perforata-la-comanda/">tablă perforată la comandă</a>.</p>
      {{photo:gallery-cutting}}

      <h2>Cum desenați un disc sau o roată în DXF</h2>
      <ul>
      <li><strong>Ștergeți axele și marcajele de centru.</strong> Pe desenele de discuri apar aproape mereu axe de simetrie. Calculatorul ignoră cotele și textele, dar orice linie vizibilă este considerată tăiere, așa că axele se șterg sau se mută pe un strat oprit.</li>
      <li><strong>Desenați cercurile ca cercuri</strong> ori de câte ori programul CAD permite, nu ca zeci de segmente scurte: conturul rămâne curat și ușor de verificat.</li>
      <li><strong>Un disc tăiat din interiorul unui inel se trimite separat.</strong> Dacă îl desenați în același fișier, în gaura inelului, calculatorul îl numără ca a doua piesă și afișează avertismentul „mai multe piese în fișier”. Faceți un fișier pentru inel și unul pentru disc; așezarea pieselor pe tablă se stabilește la programarea CAM.</li>
      <li><strong>Găurile pe cerc</strong> se desenează în poziția lor reală. Dacă le-ați multiplicat cu o matrice polară, verificați dacă numărul de găuri afișat în listă este cel corect.</li>
      <li><strong>Numele fișierului</strong> poate precompleta materialul și grosimea, de exemplu <code>disc_S355_12mm.dxf</code> sau <code>capac-inox-2mm.dxf</code>.</li>
      </ul>
      <p>Regulile generale, de la scara 1:1 la contururile închise, sunt în <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</p>

      <h2>Material: oțel carbon sau inox</h2>
      <p>Pentru discuri de capăt, roți și capace de utilaje se folosește de obicei oțelul carbon S235 sau S355, tăiat cu oxigen, în grosimi de {{CS_RANGE}}; muchia are un strat subțire de oxid. Inoxul 304 sau 316 se taie cu azot, în grosimi de {{SS_RANGE}}, iar muchia rămâne fără oxidare. Alegeți inoxul pentru capacele vizibile și pentru piesele expuse la umiditate. La rondelele și distanțierele subțiri, comparați cele două game: la inox, lista de grosimi începe mai jos. Pentru o grosime care nu este în listă, trimiteți desenul la analiză tehnică.</p>

      <h2>Ce influențează prețul pieselor rotunde</h2>
      <ul>
      <li><strong>Materialul se estimează pe gabarit.</strong> Când materialul îl furnizăm noi, estimarea îl calculează pe dreptunghiul care încadrează piesa, cu un adaos pentru pierderi; la un disc, acesta este pătratul cu latura egală cu diametrul. Dacă aveți deja tabla, o puteți aduce: în estimare apare atunci recepția materialului, nu prețul tablei.</li>
      <li><strong>Dinții lungesc tăierea.</strong> O roată dințată are un contur mult mai lung decât un disc de același diametru, deci timpul de tăiere crește.</li>
      <li><strong>Fiecare gaură este o străpungere:</strong> gaura centrală, găurile de prindere și decupajele de ușurare se adună.</li>
      <li><strong>Grosimea și cantitatea.</strong> Discurile groase se taie mult mai încet, iar programarea și pregătirea mașinii se împart la numărul de bucăți.</li>
      </ul>
      <p>Vedeți <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>. Pentru discurile cu găuri pe cerc folosite la îmbinarea țevilor, consultați pagina <a href="/flanse-taiate-laser/">flanșe tăiate laser</a>.</p>

      <h2>Cum comandați</h2>
      <p>Încărcați în <a href="/#configurator">configurator</a> fiecare disc, roată sau capac în fișierul lui și verificați în listă gabaritul și numărul de găuri: la un disc, gabaritul afișat trebuie să fie egal cu diametrul, pe ambele direcții; altfel, unitățile fișierului nu sunt cele corecte. Alegeți materialul și grosimea, completați cantitatea și marca, bifați îndoirea acolo unde este cazul și trimiteți cererea. Prețul afișat este estimativ; oferta confirmată, cu prețul și termenul, vine după ce un specialist Promix LC analizează desenele. Pentru o singură bucată de probă, vedeți <a href="/prototipuri-debitare-laser/">prototipuri</a>, iar pentru loturi care se repetă, <a href="/productie-serie-piese-metalice/">producție de serie</a>. Alte tipuri de repere sunt pe pagina <a href="/piese-metalice-la-comanda/">piese metalice la comandă</a>.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desenul discului</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'tabla-perforata-la-comanda',
    group: 'part',
    crumb: 'Tablă perforată',
    title: 'Tablă perforată la comandă, tăiată laser | Promix LC',
    description: 'Tablă perforată la comandă din oțel carbon sau inox: forma, pasul și zonele de găuri le alegeți dumneavoastră. Tăiere laser după DXF, preț estimativ online.',
    kicker: 'Panouri perforate · model propriu · oțel și inox',
    h1: 'Tablă perforată la comandă, după modelul dumneavoastră',
    lead: 'Tăiem cu laserul panouri perforate din oțel carbon și inox, cu găurile, fantele și zonele fără perforație acolo unde le-ați desenat, împreună cu conturul și găurile de prindere ale panoului.',
    cta: 'Încarcă modelul de perforare',
    service: { name: 'Tablă perforată la comandă', type: 'Perforare și tăiere laser a panourilor din tablă, după modelul clientului' },
    body: `
      <p>Tabla perforată din comerț vine în modele și formate standard. Când aveți nevoie de altă formă a găurilor, de alt pas, de o ramă fără găuri sau de decupaje pentru montaj, soluția este <strong>tabla perforată la comandă</strong>, tăiată cu laserul după fișierul dumneavoastră. Conturul panoului, perforația și găurile de prindere se taie în același program, din <a href="/debitare-laser-otel/">oțel carbon</a> sau din <a href="/debitare-laser-inox/">inox</a>, iar panoul se poate îndoi apoi pe <a href="/indoire-tabla-abkant/">abkant</a>, dacă desenul o cere.</p>

      <h2>Panouri perforate pentru utilaje, ventilație și arhitectură</h2>
      <ul class="checks">
      <li>apărători și protecții pentru utilaje, prin care se vede zona de lucru și circulă aerul</li>
      <li>panouri de ventilație pentru carcase, dulapuri și echipamente</li>
      <li>site și grătare pentru utilaje agricole</li>
      <li>panouri decorative pentru fațade, garduri, mobilier metalic și amenajări</li>
      <li>capace și uși perforate pentru echipamente industriale</li>
      </ul>
      <p>Forma găurilor o alegeți dumneavoastră: rotunde, pătrate, hexagonale, fante alungite sau un model decorativ, chiar un logo decupat. Găurile pot fi așezate în rânduri drepte sau decalate, pe toată suprafața ori doar în anumite zone. Pentru protecții și carcase, vedeți și <a href="/repere-metalice-utilaje-echipamente/">repere metalice pentru utilaje și echipamente</a>.</p>

      <h2>Cum desenați modelul de perforare în DXF</h2>
      <ul>
      <li><strong>Desenați fiecare gaură ca geometrie închisă</strong>: cerc sau polilinie închisă. Hașurile nu sunt citite de calculator, așa că un model desenat ca hașură nu apare ca perforație.</li>
      <li><strong>Puteți folosi blocuri.</strong> Calculatorul citește blocurile, inclusiv pe cele imbricate, deci o gaură definită ca bloc și multiplicată într-o matrice apare de câte ori a fost inserată. Ce stă pe straturi oprite sau înghețate este ignorat.</li>
      <li><strong>Transformați textele și logo-urile în contururi</strong> (polilinii sau spline): entitățile de tip text sunt ignorate. Insulele din interiorul literelor, de exemplu la O, A sau B, cad la tăiere dacă nu le legați de panou prin punți.</li>
      <li><strong>Verificați numărul de găuri.</strong> După încărcare, lista afișează câte găuri și câte străpungeri a găsit calculatorul. Dacă numărul este mai mic decât în model, verificați dacă unele găuri sunt pe un strat oprit, sunt desenate ca hașură sau nu sunt închise.</li>
      <li><strong>Lăsați o ramă fără găuri</strong> pe marginea panoului, pentru rigiditate și pentru găurile de prindere, și țineți perforația departe de liniile de îndoire.</li>
      <li><strong>Nu micșorați excesiv puntea dintre găuri.</strong> Un model foarte des, mai ales în tablă subțire, acumulează căldură și poate deforma panoul. Îl verificăm la analiza tehnică, înainte de ofertă.</li>
      <li><strong>Găurile cu diametrul mai mic decât grosimea tablei</strong> le semnalați în cerere; se verifică la analiza tehnică.</li>
      <li><strong>Un panou pe fișier.</strong> Dacă numele conține materialul și grosimea, de pildă <code>panou-inox-2mm.dxf</code>, acestea se precompletează.</li>
      </ul>
      <p>Dacă la un model foarte des apare avertismentul „fișier prea complex”, estimarea nu cuprinde tot panoul; trimiteți cererea, iar prețul se stabilește la analiza tehnică. Restul regulilor sunt în <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</p>
      {{photo:gallery-exchange}}

      <h2>De ce numărul de găuri contează în preț</h2>
      <p>La un panou perforat, <strong>numărul de străpungeri</strong> cântărește mult în preț: fiecare gaură este un contur separat, cu propria străpungere și cu deplasarea capului laser până la următoarea. Un panou cu mii de găuri mici poate costa mai mult decât unul cu fante mai mari care lasă aceeași suprafață deschisă. În plus:</p>
      <ul>
      <li><strong>Grosimea contează de două ori:</strong> pe tabla groasă durează mai mult și tăierea, și fiecare străpungere.</li>
      <li><strong>Materialul se estimează pe gabaritul panoului.</strong> Când îl furnizăm noi, se calculează pe dreptunghiul care încadrează panoul, cu un adaos pentru pierderi, nu pe suprafața rămasă după perforare. Masa afișată în listă ține însă cont de găuri, fiind calculată din suprafața netă.</li>
      <li><strong>Gazul se calculează separat:</strong> oxigen la oțel carbon, azot la inox.</li>
      <li><strong>Cantitatea împarte costurile fixe:</strong> programarea CAM și pregătirea mașinii nu se repetă pentru fiecare panou identic din lot.</li>
      </ul>
      <p>Pentru două variante de model, încărcați ambele fișiere și comparați timpul estimat pe bucată și prețul din listă. Vedeți și <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>.</p>

      <h2>Oțel carbon sau inox pentru panouri perforate</h2>
      <div class="table-wrap">
      <table class="mat-table">
      <thead><tr><th>Material</th><th>Grosimi</th><th>Gaz</th><th>Recomandat pentru</th></tr></thead>
      <tbody>
      <tr><td>Oțel carbon S235, S355 și alte mărci uzuale</td><td>{{CS_RANGE}}</td><td>Oxigen (O₂)</td><td>apărători, site și grătare robuste, panouri care se vopsesc ulterior</td></tr>
      <tr><td>Inox 304, 316</td><td>{{SS_RANGE}}</td><td>Azot (N₂)</td><td>panouri vizibile, decorative sau expuse la umiditate; muchia găurilor rămâne fără oxidare</td></tr>
      </tbody>
      </table>
      </div>
      <p class="table-note">Lista completă a grosimilor este pe paginile de <a href="/debitare-laser-otel/">oțel carbon</a> și de <a href="/debitare-laser-inox/">inox</a>; fezabilitatea fiecărui model se confirmă la ofertare.</p>
      <p>La inox, gama începe de la o grosime mai mică decât la oțel carbon, lucru util pentru panourile subțiri, decorative sau de ventilație. Dacă panoul de oțel se vopsește la dumneavoastră sau la alt furnizor, menționați acest lucru la <em>Cerințe speciale de finisare</em>. Pentru panourile atinse des cu mâna puteți cere <strong>debavurarea</strong>, din opțiunile comenzii; ea se aplică întregii comenzi.</p>

      <h2>Cum comandați un panou perforat</h2>
      <p>Încărcați DXF-ul panoului în <a href="/#configurator">configurator</a>, verificați gabaritul și numărul de găuri, apoi alegeți materialul, grosimea și cantitatea. Dacă panoul are margini îndoite, cum sunt casetele, ușile sau carcasele, încărcați desfășurata, bifați <em>Îndoire pe abkant</em> și treceți la <em>Observații</em> unghiurile și cotele marginilor. Un model decorativ salvat ca PDF, AI sau SVG îl puteți trimite la analiză tehnică; prețul instant se calculează numai din DXF. După trimitere, numărul cererii apare pe ecran; oferta confirmată vine de la un specialist Promix LC, după analiza desenelor. Un panou de probă se poate executa mai întâi ca <a href="/prototipuri-debitare-laser/">prototip</a>, înainte de lot; alte repere găsiți la <a href="/piese-metalice-la-comanda/">piese metalice la comandă</a>.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă modelul de perforare</a></p>
`,
  },

];
