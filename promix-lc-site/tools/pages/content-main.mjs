/**
 * The five pages of the main menu: Mașina, Servicii, Materiale, Proces, Contact.
 * Same rule as content.mjs: only confirmed facts. Lines such as
 * <!--block:specs--> are filled in by build-pages.mjs from site-config.js, the
 * process charts and the list of pages, so they never drift from the data.
 */
export function mainPages({ photo, materialModels, CS, SS, CHART_VERSION }) {
  return [
    /* ------------------------------------------------------------------ */
    {
      slug: 'masina-debitare-laser',
      group: 'main',
      crumb: 'Mașina',
      nav: 'Mașina',
      title: 'Mașina laser fiber HSG G6025X PRO | Promix LC',
      description: 'Tăiem pe o mașină laser fiber HSG G6025X PRO, pusă în funcțiune în 2026: masă dublă de schimb, control CNC HSG și monitorizare video a zonei de lucru.',
      kicker: 'Mașina',
      h1: 'HSG G6025X PRO, laser fiber pentru producție',
      lead: 'Toate piesele Promix LC se taie pe o mașină laser fiber HSG G6025X PRO, cu masă dublă de schimb, control CNC HSG și monitorizare video a zonei de lucru.',
      body: `
      <p>Mașina a fost pusă în funcțiune în 2026, în fabrica Promix LC din județul Neamț. Pe această pagină găsiți ce am verificat despre ea, ce înseamnă fiecare echipament pentru comanda dumneavoastră și imagini filmate în fabrică.</p>

      <h2>Specificații verificate</h2>
<!--block:specs-->
      <p class="table-note">Publicăm doar specificațiile verificate pe plăcuța mașinii și în documentația tehnică. Celelalte date tehnice apar aici după verificare.</p>

      <figure>
        <img src="/assets/media/machine-front-720.webp" srcset="/assets/media/machine-front-720.webp 720w, /assets/media/machine-front-1440.webp 1440w" sizes="(max-width: 1080px) calc(100vw - 36px), 780px" width="720" height="540" loading="lazy" decoding="async" alt="Mașina HSG G6025X PRO: cabina de tăiere închisă și postul de comandă cu ecrane">
        <figcaption>Mașina HSG G6025X PRO: cabina de tăiere închisă și postul de comandă cu ecrane. Imagine reală din fabrica Promix LC.</figcaption>
      </figure>

      <h2>Laser fiber: tăiere fără sculă</h2>
      <p>La o mașină laser fiber, fasciculul se formează în sursa laser și ajunge prin fibră optică până la capul de tăiere, unde este focalizat pe tablă. Metalul se topește pe o linie îngustă, iar gazul de asistare suflă materialul topit afară din tăietură: <strong>oxigen</strong> la oțel carbon, <strong>azot</strong> la inox.</p>
      <p>Tăierea se face fără contact și fără sculă. Nu există matrițe de executat, așa că o piesă nouă se poate tăia imediat după programare, fie că este o singură bucată, fie un lot întreg. Capul laser urmează conturul din desen: găuri, decupaje, colțuri și raze.</p>

      <h2>Masa dublă de schimb</h2>
      <p>Mașina are două mese de lucru. În timp ce pe una se taie, pe cealaltă se descarcă piesele gata tăiate și se așază tabla următoare. Când programul se termină, mesele își schimbă locul și tăierea continuă pe tabla nouă. Timpii morți dintre table se reduc la minimum, ceea ce contează mai ales la loturile care ocupă multe table.</p>
${photo('gallery-exchange', 800, 533, 'Masa de schimb și unitatea de filtrare a fumului')}

      <h2>Control CNC HSG și monitorizare video</h2>
      <p>Mașina este condusă de controlul CNC HSG. Pentru fiecare comandă pregătim programul de tăiere: contururile pieselor, ordinea tăierii, punctele de străpungere și așezarea pieselor pe tablă (nesting), astfel încât tabla să fie folosită cât mai bine.</p>
      <p>Zona de lucru este urmărită video de la postul de comandă, așa că operatorul vede tăierea pe ecran fără să deschidă cabina.</p>
      <figure class="figure-tall">
        <img src="/assets/media/gallery-control-560.webp" srcset="/assets/media/gallery-control-560.webp 560w, /assets/media/gallery-control-1100.webp 1100w" sizes="(max-width: 680px) calc(100vw - 36px), 420px" width="560" height="767" loading="lazy" decoding="async" alt="Postul de comandă: CNC HSG și monitorizare video a zonei de lucru">
        <figcaption>Postul de comandă: CNC HSG și monitorizare video a zonei de lucru. Imagine reală din fabrica Promix LC.</figcaption>
      </figure>

      <h2>Cabină închisă și filtrarea fumului</h2>
      <p>Zona de tăiere este închisă, cu portalul deasupra mesei. Fumul care se formează la tăiere este preluat de unitatea de filtrare, așezată lângă masa de schimb.</p>
${photo('gallery-cabin', 800, 533, 'Zona de tăiere închisă, cu portalul deasupra mesei')}

      <h2>Ce tăiem pe această mașină</h2>
      <ul>
        <li><strong>Oțel carbon</strong>, ${CS}, tăiat cu oxigen. Detalii în pagina <a href="/debitare-laser-otel/">debitare laser oțel carbon</a>.</li>
        <li><strong>Oțel inoxidabil</strong>, ${SS}, tăiat cu azot. Detalii în pagina <a href="/debitare-laser-inox/">debitare laser inox</a>.</li>
      </ul>
      <p>Grosimile provin din tabelele de proces ale producătorului (HSG, versiunea ${CHART_VERSION}). Lista completă este în pagina <a href="/materiale-grosimi-tabla/">materiale și grosimi</a>. După tăiere, piesele pot fi îndoite pe <a href="/indoire-tabla-abkant/">abkant</a>, în aceeași comandă.</p>

      <h2>Mașina în lucru</h2>
      <figure class="prose-video">
        <video controls playsinline preload="none" poster="/assets/media/showreel-poster.webp" width="1280" height="720" aria-label="Film de prezentare: mașina HSG G6025X PRO în lucru">
          <source src="/assets/media/showreel.mp4" type="video/mp4">
        </video>
        <figcaption>Montaj de 40 de secunde filmat la Promix LC, fără sonor: cabina de tăiere, masa de schimb și capul laser în timpul tăierii.</figcaption>
      </figure>

      <h2>De la desen la mașină</h2>
      <p>Încărcați fișierul DXF în configurator și vedeți pe loc lungimea de tăiere, numărul de străpungeri și prețul estimativ. Un specialist verifică apoi desenul și vă trimite oferta confirmată. Toți pașii sunt descriși în pagina <a href="/cum-lucram/">cum lucrăm</a>.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
    },

    /* ------------------------------------------------------------------ */
    {
      slug: 'servicii-debitare-laser',
      group: 'main',
      crumb: 'Servicii',
      nav: 'Servicii',
      pageType: 'CollectionPage',
      title: 'Servicii de debitare laser și îndoire tablă | Promix LC',
      description: 'Toate serviciile Promix LC: tăiere laser oțel carbon și inox, îndoire pe abkant, piese la comandă, prototipuri, producție de serie și repere pentru utilaje.',
      kicker: 'Servicii',
      h1: 'Servicii de debitare laser și îndoire',
      lead: 'De la o singură piesă la producție de serie, din materialul nostru sau din materialul furnizat de dumneavoastră, după desenul tehnic primit.',
      body: `
      <p>Fiecare serviciu de mai jos are pagina lui, cu detalii despre materiale, fișiere și ofertare. Toate pornesc de la același flux: încărcați desenul, vedeți prețul estimativ, iar un specialist confirmă oferta după analiza tehnică.</p>

      <h2>Tăiere, îndoire și producție</h2>
<!--block:cards:service-->

      <h2>Piese la comandă</h2>
      <p>Piesele pe care ni le cer cel mai des, fiecare cu pagina ei: ce trebuie să conțină desenul și la ce să fiți atenți când comandați.</p>
<!--block:cards:part-->

      <h2>Cum alegeți serviciul potrivit</h2>
      <ul>
        <li><strong>Aveți o singură piesă sau o serie zero?</strong> Vedeți <a href="/prototipuri-debitare-laser/">prototipurile</a>: nu există costuri de sculă, așa că o bucată unică se comandă la fel ca un lot.</li>
        <li><strong>Comandați aceleași repere periodic?</strong> La <a href="/productie-serie-piese-metalice/">producția de serie</a>, programele CAM rămân salvate pentru recomenzi.</li>
        <li><strong>Piesa are îndoiri?</strong> Trimiteți desfășurata în DXF și unghiurile; tăierea și <a href="/indoire-tabla-abkant/">îndoirea pe abkant</a> se fac în aceeași comandă.</li>
        <li><strong>Nu știți ce grosime să alegeți?</strong> Vedeți <a href="/materiale-grosimi-tabla/">materialele și grosimile</a> pe care le tăiem sau descrieți piesa în cerere.</li>
      </ul>

      <h2>Materialul: al dumneavoastră sau al nostru</h2>
${materialModels}

      <h2>Ghiduri</h2>
      <ul>
        <li><a href="/pret-debitare-laser/">Cum se calculează prețul debitării laser</a>: ce intră în preț și de ce nu lucrăm cu un preț pe metru.</li>
        <li><a href="/fisier-dxf-debitare-laser/">Cum pregătiți fișierul DXF</a> pentru prețul instant.</li>
        <li><a href="/intrebari-frecvente/">Întrebări frecvente</a> despre materiale, fișiere, ofertă și livrare.</li>
      </ul>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
    },

    /* ------------------------------------------------------------------ */
    {
      slug: 'materiale-grosimi-tabla',
      group: 'main',
      crumb: 'Materiale',
      nav: 'Materiale',
      title: 'Materiale și grosimi de tablă pentru debitare laser | Promix LC',
      description: `Oțel carbon ${CS}, tăiat cu oxigen, și inox ${SS}, tăiat cu azot. Grosimile vin din tabelele de proces HSG; restul trece prin analiză tehnică.`,
      kicker: 'Materiale și grosimi',
      h1: 'Materiale și grosimi pentru debitare laser',
      lead: 'Grosimile de mai jos provin din tabelele de proces ale mașinii. Prețul instant este disponibil pentru aceste combinații; orice altceva trece prin analiză tehnică.',
      body: `
      <p>Tăiem oțel carbon și oțel inoxidabil pe mașina laser fiber HSG G6025X PRO. Pentru fiecare material, gazul de asistare este ales după tabelele de proces ale producătorului, iar grosimile din tabel sunt cele pentru care configuratorul calculează prețul pe loc.</p>

      <h2>Grosimi validate</h2>
<!--block:materials-->
      <p class="table-note">Valori de referință din tabelele de proces HSG, versiunea ${CHART_VERSION}. Fezabilitatea fiecărei piese se confirmă la ofertare.</p>

      <h2>Oțel carbon, tăiat cu oxigen</h2>
      <p>Tabla neagră (S235, S355, DC01 și alte mărci uzuale) se taie cu <strong>oxigen</strong>, de la ${CS}. Oxigenul reacționează cu oțelul încălzit și ajută tăierea, mai ales pe grosimi mari. Muchia rămâne cu un strat subțire de oxid. Dacă piesele se vopsesc, se zincă sau se sudează și aveți cerințe de finisare, menționați-le în cerere.</p>
      <p>Detalii despre grosimi, muchie și ofertare găsiți în pagina <a href="/debitare-laser-otel/">debitare laser oțel carbon</a>.</p>

      <h2>Oțel inoxidabil, tăiat cu azot</h2>
      <p>Inoxul (304, 316 și alte mărci uzuale) se taie cu <strong>azot</strong>, de la ${SS}. Azotul este un gaz inert: nu reacționează cu metalul, ci doar împinge materialul topit afară din tăietură. Muchia rămâne fără strat de oxid, gata de sudură sau de montaj.</p>
      <p>Detalii în pagina <a href="/debitare-laser-inox/">debitare laser inox</a>.</p>
${photo('gallery-sparks', 800, 533, 'Tăiere în tablă, pe masa cu lamele')}

      <h2>De ce contează gazul în preț</h2>
      <p>Oxigenul și azotul se consumă diferit: tăierea cu azot consumă mult mai mult gaz decât tăierea cu oxigen. De aceea gazul se calculează separat pentru fiecare material și grosime, nu printr-un tarif unic pe metru. Vedeți <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>.</p>

      <h2>Alte grosimi și alte materiale</h2>
      <p>Pentru o grosime care nu apare în tabel sau pentru alt material, trimiteți desenul împreună cu o descriere. Un specialist analizează cererea și vă răspunde cu oferta. Nu calculăm prețuri instant în afara tabelelor de proces, pentru că parametrii de tăiere nu se extrapolează.</p>

      <h2>Ce să precizați despre material</h2>
      <ul>
        <li><strong>Marca</strong>, dacă piesa o cere (de exemplu S355 sau 316). Altfel lucrăm cu o marcă uzuală pentru materialul ales.</li>
        <li><strong>Grosimea</strong> tablei, în milimetri, pentru fiecare reper.</li>
        <li><strong>Starea suprafeței</strong>: folie de protecție, rugină sau calamină influențează tăierea. Viteza reală depinde de marca materialului, de starea suprafeței și de calitatea muchiei cerute.</li>
        <li><strong>Cine furnizează tabla</strong>: dumneavoastră sau Promix LC.</li>
      </ul>

      <h2>Materialul: al dumneavoastră sau al nostru</h2>
${materialModels}
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
    },

    /* ------------------------------------------------------------------ */
    {
      slug: 'cum-lucram',
      group: 'main',
      crumb: 'Cum lucrăm',
      nav: 'Proces',
      title: 'Cum lucrăm: de la desen la piesa tăiată laser | Promix LC',
      description: 'Cinci pași: trimiteți desenul, analiza tehnică, oferta confirmată de un specialist, producția pe mașina laser și livrarea sau ridicarea pieselor.',
      kicker: 'Cum lucrăm',
      h1: 'Cinci pași, de la desen la piesă',
      lead: 'Încărcați desenul și vedeți prețul estimativ pe loc. Un specialist Promix LC verifică fiecare cerere înainte de ofertă, iar piesele pleacă etichetate pe reper.',
      body: `
      <ol class="process-steps">
        <li><span class="n">01</span><div><h2>Trimiteți desenul</h2>
          <p>Încărcați fișierele în configuratorul online, fără cont. Pentru fișierele <strong>DXF</strong> vedeți pe loc lungimea de tăiere, numărul de străpungeri și prețul estimativ, în lei sau în euro, fără TVA și cu TVA. Fișierele DWG, STEP, PDF, AI, SVG și ZIP le primim pentru analiză tehnică, fără preț instant.</p>
          <p>Într-o cerere puteți încărca mai multe fișiere; limitele de mărime le vedeți în configurator. Pentru fiecare reper alegeți materialul, grosimea și cantitatea. Lista de repere, cu prețul estimativ, o puteți descărca în format CSV. Nu aveți desen? Trimiteți o cerere simplă, cu descrierea piesei. Cum pregătiți fișierul aflați din <a href="/fisier-dxf-debitare-laser/">ghidul DXF</a>.</p></div></li>
        <li><span class="n">02</span><div><h2>Analiză tehnică</h2>
          <p>Un specialist verifică geometria, toleranțele, materialul și posibilitatea de execuție. Dacă desenul are probleme (contururi deschise, linii duble, scară greșită) sau lipsesc informații, vă contactăm înainte de ofertă.</p></div></li>
        <li><span class="n">03</span><div><h2>Ofertă confirmată</h2>
          <p>Primiți oferta aprobată de un specialist: preț, termen și condiții tehnice. Prețul din calculator este estimativ; cel din ofertă este cel valabil. Debavurarea se poate cere ca opțiune. Pentru comenzile urgente există opțiunea „Urgent”, cu supliment, iar pentru comenzile foarte mici se aplică o valoare minimă de comandă. Ce intră în preț vedeți în pagina <a href="/pret-debitare-laser/">cum se calculează prețul</a>.</p></div></li>
        <li><span class="n">04</span><div><h2>Producție</h2>
          <p>Pregătim programul CAM, așezăm piesele pe tablă (nesting) și tăiem pe <a href="/masina-debitare-laser/">mașina laser fiber HSG G6025X PRO</a>, cu masă dublă de schimb. Unde ați cerut, piesele sunt îndoite pe abkant. Urmează controlul de calitate. Pentru comenzile recurente, programele rămân salvate.</p></div></li>
        <li><span class="n">05</span><div><h2>Livrare sau ridicare</h2>
          <p>Piesele sunt etichetate pe reper, gata de sudură sau de montaj. Le puteți ridica sau vi le putem livra; detaliile se stabilesc împreună cu oferta.</p></div></li>
      </ol>

      <h2>Ce completați în cerere</h2>
      <ul>
        <li><strong>Date de contact</strong>: firma, persoana de contact, e-mailul, telefonul și țara. Codul fiscal este opțional.</li>
        <li><strong>Data de livrare dorită</strong>, dacă aveți una.</li>
        <li><strong>Descrierea proiectului</strong>: la ce folosesc piesele, mărcile de material, toleranțele, ambalarea.</li>
        <li><strong>Cerințe speciale de finisare</strong> și alte comentarii.</li>
      </ul>
      <p>După trimitere, numărul cererii apare pe ecran. Păstrați-l: vă ajută când vorbiți cu noi despre comandă.</p>

      <h2>Material furnizat de client sau de Promix LC</h2>
${materialModels}

      <h2>Mai multe detalii</h2>
      <ul>
        <li><a href="/materiale-grosimi-tabla/">Materiale și grosimi</a> pe care le tăiem, cu gazul potrivit fiecăruia.</li>
        <li><a href="/intrebari-frecvente/">Întrebări frecvente</a> despre fișiere, prețuri, termene și livrare.</li>
        <li><a href="/contact/">Contact</a>, pentru proiecte complexe și comenzi recurente.</li>
      </ul>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
    },

    /* ------------------------------------------------------------------ */
    {
      slug: 'contact',
      group: 'main',
      crumb: 'Contact',
      nav: 'Contact',
      pageType: 'ContactPage',
      title: 'Contact Promix LC: debitare laser în județul Neamț',
      description: 'Cereți o ofertă de debitare laser: încărcați desenul în configuratorul online sau sunați-ne pentru proiecte complexe, comenzi recurente și acorduri-cadru.',
      kicker: 'Contact',
      h1: 'Contactați Promix LC',
      lead: 'Pentru o ofertă rapidă, încărcați desenul în configurator. Pentru proiecte complexe, comenzi recurente și acorduri-cadru, sunați-ne direct.',
      ctaTitle: 'Aveți desenul pregătit? Vedeți prețul acum.',
      body: `
      <p>Promix LC face debitare laser pentru oțel carbon și inox, în fabrica din județul Neamț. Ne puteți scrie prin configuratorul online, cu desenul atașat, sau ne puteți suna.</p>

      <h2>Date de contact</h2>
<!--block:contact-->

      <h2>Cerere de ofertă online</h2>
      <p>Cea mai rapidă cale către o ofertă este <a href="/#configurator">configuratorul</a>. Încărcați fișierele DXF, alegeți materialul, grosimea și cantitatea, vedeți prețul estimativ și trimiteți cererea, fără cont. După trimitere, numărul cererii apare pe ecran. Un specialist verifică desenele și vă trimite oferta confirmată, cu prețul, termenul și condițiile tehnice.</p>
      <p>Fișierele DWG, STEP, PDF, AI, SVG și ZIP le primim tot prin configurator, pentru analiză tehnică. Dacă nu aveți desen, trimiteți o cerere simplă, cu descrierea piesei.</p>

      <h2>Ce să includeți în cerere</h2>
      <ul>
        <li><strong>Desenul</strong>: DXF 2D, la scara 1:1, în milimetri, câte o piesă pe fișier. Vedeți <a href="/fisier-dxf-debitare-laser/">ghidul DXF</a>.</li>
        <li><strong>Materialul și grosimea</strong> fiecărui reper; marca, dacă piesa o cere.</li>
        <li><strong>Cantitatea</strong> pe reper.</li>
        <li><strong>Îndoirile</strong>, dacă există: desfășurata în DXF și unghiurile.</li>
        <li><strong>Cine furnizează tabla</strong>: dumneavoastră sau Promix LC.</li>
        <li><strong>Termenul dorit</strong> și cerințele de finisare.</li>
      </ul>

      <h2>Când e mai bine să sunați</h2>
      <ul>
        <li>Proiecte complexe, cu multe repere sau cu îndoiri.</li>
        <li>Comenzi recurente și acorduri-cadru.</li>
        <li>Comenzi urgente, ca să aflați repede ce se poate face.</li>
        <li>Când nu știți ce material sau ce grosime să alegeți.</li>
      </ul>

      <h2>Ce urmează după cerere</h2>
      <p>Fiecare cerere trece prin analiza tehnică: verificăm geometria, toleranțele, materialul și posibilitatea de execuție. Oferta o aprobă un specialist, iar producția pornește după confirmarea ei. Toți pașii sunt descriși în pagina <a href="/cum-lucram/">cum lucrăm</a>; despre fișiere, prețuri și livrare găsiți răspunsuri în <a href="/intrebari-frecvente/">întrebările frecvente</a>.</p>
      <p>Datele și fișierele trimise se folosesc exclusiv pentru analiza cererii și emiterea ofertei.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
    },
  ];
}
