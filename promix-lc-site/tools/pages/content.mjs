/**
 * Text of the Romanian service and guide pages. build-pages.mjs turns each
 * entry into public/<slug>/index.html.
 *
 * RULE: write only what the business has confirmed (see site-config.js and the
 * process charts in cut-params.js). No laser power, bed size, tolerances, lead
 * times, prices, certifications, addresses, towns served or reviews until they
 * are verified. Thickness lists are read from the process charts, never typed.
 */
import { CUT_PARAMS, CHART_VERSION } from '../../public/assets/js/cut-params.js';
import { MORE } from './content-more.mjs';
import { mainPages } from './content-main.mjs';

export const SITE_URL = 'https://debitare-laser-neamt.ro/';

const thicknesses = (m) => CUT_PARAMS[m].map(r => r.thickness);
const range = (m) => { const t = thicknesses(m); return `${t[0]}–${t[t.length - 1]} mm`; };
const list = (m) => `${thicknesses(m).join(', ')} mm`;

const CS = range('carbon_steel');
const SS = range('stainless_steel');

const photo = (name, w, h, alt) => `
      <figure>
        <img src="/assets/media/${name}-${w}.webp" srcset="/assets/media/${name}-${w}.webp ${w}w, /assets/media/${name}-${w * 2}.webp ${w * 2}w" sizes="(max-width: 1080px) calc(100vw - 36px), 780px" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${alt}">
        <figcaption>${alt}. Imagine reală din fabrica Promix LC.</figcaption>
      </figure>`;

const orderSteps = `
      <ol>
        <li><strong>Trimiteți desenul.</strong> DXF pentru preț instant sau DWG, STEP, PDF pentru analiză tehnică, împreună cu materialul, grosimea și cantitatea.</li>
        <li><strong>Analiză tehnică.</strong> Verificăm geometria, toleranțele, materialul și posibilitatea de execuție.</li>
        <li><strong>Ofertă confirmată.</strong> Primiți oferta aprobată de un specialist: preț, termen, condiții tehnice.</li>
        <li><strong>Producție.</strong> Programare CAM, nesting (așezarea pieselor pe tablă), tăiere pe masa dublă, control de calitate.</li>
        <li><strong>Livrare sau ridicare.</strong> Piese etichetate pe reper, îndoite pe abkant acolo unde ați cerut.</li>
      </ol>`;

const materialModels = `
      <ul>
        <li><strong>Materialul dumneavoastră.</strong> Aduceți sau trimiteți tablele; facturăm programarea, pregătirea mașinii, tăierea și recepția materialului.</li>
        <li><strong>Materialul Promix LC.</strong> Trimiteți doar desenul; materialul apare separat în ofertă, distinct de serviciul de tăiere.</li>
      </ul>`;

const chartNote = `Grosimi din tabelele de proces ale producătorului (HSG, versiunea ${CHART_VERSION}). Fezabilitatea fiecărei piese se confirmă la ofertare.`;

const BASE = [
  /* ------------------------------------------------------------------ */
  {
    slug: 'debitare-laser-otel',
    group: 'service',
    crumb: 'Debitare laser oțel carbon',
    title: `Debitare laser oțel carbon (tablă neagră) ${CS} | Promix LC`,
    description: `Tăiere laser CNC pentru tablă de oțel carbon S235, S355, de la ${CS.replace('–', ' la ')}, cu oxigen. Piese după desen, din materialul nostru sau al dumneavoastră.`,
    kicker: 'Tablă neagră · S235 · S355 · DC01',
    h1: `Debitare laser oțel carbon, de la ${CS.replace('–', ' la ')}`,
    lead: 'Tăiere laser CNC pentru piese din tablă de oțel carbon, pe o mașină laser fiber HSG G6025X PRO, cu oxigen ca gaz de asistare. Lucrăm după desenul dumneavoastră, din materialul nostru sau din cel pe care ni-l aduceți.',
    service: { name: 'Debitare laser oțel carbon', type: 'Tăiere laser tablă de oțel carbon' },
    body: `
      <p>Oțelul carbon, numit adesea și <strong>tablă neagră</strong>, este materialul cel mai frecvent tăiat cu laserul. Din el se fac plăci de bază, flanșe, gusee, console, capace sau repere pentru utilaje. La Promix LC îl tăiem după <a href="/fisier-dxf-debitare-laser/">fișierele DXF</a> pe care le încărcați în configuratorul online. Vedeți pe loc lungimea de tăiere, numărul de străpungeri și prețul estimativ.</p>

      <h2>Grosimi și gaz de asistare</h2>
      <div class="table-wrap">
        <table class="mat-table">
          <thead><tr><th>Material</th><th>Grosimi (mm)</th><th>Gaz</th></tr></thead>
          <tbody>
            <tr><td>Oțel carbon S235, S355 și alte mărci uzuale</td><td>${list('carbon_steel')}</td><td>Oxigen (O₂)</td></tr>
          </tbody>
        </table>
      </div>
      <p class="table-note">${chartNote}</p>
      <p>Prețul instant este disponibil pentru grosimile din tabel. Pentru altă grosime trimiteți desenul cu o descriere, iar un specialist vă răspunde cu oferta după analiza tehnică. Marca exactă a oțelului o scrieți în câmpul <em>Marcă</em> din lista de piese; o verificăm odată cu desenul. Tabla DC01, laminată la rece, are preț instant doar la 3 mm; grosimile mai mici trec la analiza tehnică.</p>
      <p>Mărcile vechi românești au echivalent în standardele actuale: OL37 corespunde, în linii mari, lui S235, iar OL52 lui S355. Dacă desenul are încă notația veche, nu este o problemă; precizați însă marca actuală dorită (de exemplu S235JR).</p>
${photo('gallery-sparks', 800, 533, 'Tăiere în tablă, pe masa cu lamele')}

      <h2>De ce se taie oțelul carbon cu oxigen</h2>
      <p>La oțelul carbon, oxigenul nu doar suflă metalul topit din tăietură, ci și reacționează cu fierul, adăugând căldură în zona de tăiere. Așa se pot tăia table groase. Muchia rezultată este dreaptă și curată, cu un strat subțire de oxid la suprafață.</p>
      <p>Dacă piesele vor fi vopsite sau zincate ulterior, la dumneavoastră sau la alt furnizor, ori au cerințe speciale la sudură, scrieți aceste detalii în câmpul <em>Cerințe speciale de finisare</em> din formular, ca să ținem cont de ele la analiza tehnică, înainte de ofertă.</p>

      <h2>Tablă groasă de oțel, până la 40 mm</h2>
      <p>La oțel carbon, tabelele de proces ale mașinii merg până la ${CS.split('–')[1]}. Pe tabla groasă viteza scade mult: la 40 mm mașina taie de 10 până la 17 ori mai încet decât la 3 mm, așa că timpul de tăiere și prețul cresc. Calculatorul folosește viteza din tabel pentru fiecare grosime, iar fezabilitatea pieselor groase se confirmă la ofertare. Plăcile de bază și flanșele groase sunt piesele tipice pentru aceste grosimi.</p>

      <h2>Ce piese tăiem din tablă neagră</h2>
      <ul class="checks">
        <li>Plăci de bază și plăci de ancoraj pentru stâlpi și structuri metalice</li>
        <li>Flanșe cu găuri pe cerc, după desen</li>
        <li>Gusee și rigidizări pentru construcții metalice</li>
        <li>Suporți și console, inclusiv <a href="/indoire-tabla-abkant/">îndoite pe abkant</a></li>
        <li>Capace, discuri și roți dințate plane</li>
        <li>Panouri perforate și piese cu multe decupaje</li>
        <li>Repere pentru utilaje, remorci, echipamente agricole și automatizări</li>
      </ul>
      <p>Mai multe exemple găsiți pe pagina <a href="/piese-metalice-la-comanda/">Piese metalice la comandă</a>.</p>

      <h2>Cum se formează prețul</h2>
      <p>Nu lucrăm cu un preț fix pe metru. Calculatorul pornește de la geometria din DXF. Lungimea de tăiere și viteza din tabelul de proces dau timpul de tăiere. Fiecare contur înseamnă o străpungere. La acestea se adaugă oxigenul, programarea CAM și pregătirea mașinii pentru materialul și grosimea respective. Materialul, dacă îl furnizăm noi, apare separat. Vedeți în detaliu <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>.</p>

      <h2>Material: al nostru sau al dumneavoastră</h2>
${materialModels}

      <h2>Cum comandați</h2>
${orderSteps}
      <p>Nu este nevoie de cont. După trimitere, numărul cererii apare pe ecran.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'debitare-laser-inox',
    group: 'service',
    crumb: 'Debitare laser inox',
    title: `Debitare laser tablă inox ${SS}, cu azot | Promix LC`,
    description: `Tăiere laser pentru tablă inox 304 și 316, de la ${SS.replace('–', ' la ')}, cu azot: muchii fără oxidare, gata de sudură sau montaj. Preț estimativ din fișierul DXF.`,
    kicker: 'Tablă inox · AISI 304 · 316 · azot',
    h1: `Debitare laser inox, de la ${SS.replace('–', ' la ')}`,
    lead: 'Tăiere laser CNC pentru tablă inox, cu azot ca gaz de asistare, pe mașina laser fiber HSG G6025X PRO. Muchiile rămân fără oxidare, gata de sudură sau de montaj.',
    service: { name: 'Debitare laser inox', type: 'Tăiere laser tablă din oțel inoxidabil' },
    body: `
      <p>Oțelul inoxidabil se alege pentru rezistența la coroziune și pentru aspect, așa că și calitatea muchiei tăiate contează. La Promix LC, inoxul se taie cu <strong>azot</strong>. Încărcați desenul în format DXF și vedeți imediat prețul estimativ pentru grosimea aleasă.</p>

      <h2>Grosimi de inox</h2>
      <div class="table-wrap">
        <table class="mat-table">
          <thead><tr><th>Material</th><th>Grosimi (mm)</th><th>Gaz</th></tr></thead>
          <tbody>
            <tr><td>Oțel inoxidabil 304 (1.4301), 316 și alte mărci uzuale</td><td>${list('stainless_steel')}</td><td>Azot (N₂)</td></tr>
          </tbody>
        </table>
      </div>
      <p class="table-note">${chartNote}</p>
      <p>Pentru grosimile din tabel primiți preț instant din fișierul DXF. Pentru alte grosimi trimiteți cererea cu desenul: o analizăm tehnic și vă răspundem cu oferta. Marca exactă (de exemplu 304, cunoscut în comerț și ca „inox alimentar”, 304L sau 316L) o scrieți în câmpul <em>Marcă</em> din lista de piese.</p>

      <h2>De ce azot la inox</h2>
      <p>Azotul este un gaz inert: nu reacționează cu metalul, ci doar împinge materialul topit afară din tăietură. Muchia rămâne <strong>fără strat de oxid</strong>, deschisă la culoare. Asta înseamnă:</p>
      <ul class="checks">
        <li>piese gata de sudură, fără curățarea oxidului de pe muchie;</li>
        <li>aspect curat pentru piesele vizibile, de exemplu capace, panouri sau elemente de mobilier metalic;</li>
        <li>risc mai mic de coroziune pe muchie, lucru important la piesele expuse la umiditate.</li>
      </ul>
      <p>Tăierea cu azot consumă mai mult gaz decât tăierea cu oxigen. De aceea calculăm gazul separat pentru fiecare material, nu printr-un tarif unic pe metru.</p>
${photo('gallery-cutting', 800, 533, 'Capul laser HSG în timpul tăierii')}

      <h2>Ce piese tăiem din inox</h2>
      <ul class="checks">
        <li>Capace, plăci și flanșe</li>
        <li>Suporți și console, cu <a href="/indoire-tabla-abkant/">îndoire pe abkant</a> în aceeași comandă</li>
        <li>Panouri perforate și decorative</li>
        <li>Repere pentru utilaje, echipamente și automatizări industriale</li>
        <li>Elemente pentru arhitectură și mobilier metalic</li>
        <li>Prototipuri și serii zero pentru validarea designului</li>
      </ul>
      <p>Mai multe exemple găsiți pe pagina <a href="/piese-metalice-la-comanda/">Piese metalice la comandă</a>.</p>

      <h2>Tablă subțire și tablă groasă</h2>
      <p>Pe tablele subțiri de inox viteza de tăiere este mare. Pe măsură ce grosimea crește, viteza scade mult, iar asta se vede în timpul de tăiere și în preț. Calculatorul folosește viteza din tabelul de proces pentru fiecare grosime, deci estimarea include automat această diferență.</p>
      <p>Dacă aspectul contează (inox periat, cu folie de protecție, fețe vizibile), scrieți detaliile în formular, la <em>Cerințe speciale de finisare</em>.</p>

      <h2>Preț și material</h2>
      <p>Prețul se formează din timpul de tăiere, numărul de străpungeri, consumul de azot, programarea CAM și pregătirea mașinii. Vedeți <a href="/pret-debitare-laser/">cum se calculează prețul</a>.</p>
${materialModels}

      <h2>Cum comandați</h2>
${orderSteps}
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'indoire-tabla-abkant',
    group: 'service',
    crumb: 'Îndoire tablă pe abkant',
    title: 'Îndoire tablă pe abkant, după tăierea laser | Promix LC',
    description: 'Piese tăiate laser și apoi îndoite pe abkant, în aceeași comandă: console, suporți, carcase, profile din tablă. Trimiteți desfășurata în DXF și unghiurile.',
    kicker: 'Tăiere laser + îndoire',
    h1: 'Îndoire tablă pe abkant, în aceeași comandă cu tăierea laser',
    lead: 'După tăierea laser, piesele pot fi îndoite tot la noi, pe abkant: console, suporți, carcase, profile din tablă. Îndoirea se ofertează după ce analizăm desenul.',
    cta: 'Încarcă desfășurata în DXF',
    service: { name: 'Îndoire tablă pe abkant', type: 'Îndoire tablă pe presă abkant' },
    body: `
      <p>Multe piese din tablă nu rămân plane: un suport în L, o consolă în U, o carcasă sau un profil. Laserul taie mai întâi <strong>desfășurata</strong>, adică forma plană a piesei, cu toate găurile și decupajele. Apoi piesa se îndoaie pe <strong>abkant</strong> (presa de îndoit tablă) la unghiurile din desen. Totul se face la un singur furnizor și într-o singură comandă.</p>

      <h2>Ce piese îndoim</h2>
      <ul class="checks">
        <li>Console și suporți metalici, în L, U sau Z</li>
        <li>Carcase și capace din tablă</li>
        <li>Profile din tablă la comandă</li>
        <li>Repere îndoite pentru utilaje, echipamente și structuri</li>
      </ul>
      <p>Piesele pot fi din <a href="/debitare-laser-otel/">oțel carbon</a> sau din <a href="/debitare-laser-inox/">inox</a>. Lungimea de îndoire, grosimea și raza care se pot realiza se confirmă la analiza tehnică, pentru fiecare piesă.</p>

      <h2>Cum trimiteți o piesă îndoită</h2>
      <ol>
        <li><strong>Încărcați desfășurata în format DXF</strong>, la scara 1:1, în milimetri. Din ea calculăm tăierea laser.</li>
        <li>În lista de piese bifați <strong>Îndoire pe abkant</strong> și, opțional, completați numărul de îndoiri pe bucată.</li>
        <li>La <em>Observații</em> descrieți îndoirile: unghiul, cotele și direcția fiecăreia.</li>
        <li>Dacă aveți modelul 3D sau un desen cotat al piesei finite, încărcați-l și pe acesta (STEP, PDF sau DWG). Aceste fișiere intră la analiză tehnică, alături de DXF.</li>
      </ol>
      <p>Nu aveți desfășurata? Trimiteți desenul piesei finite (STEP sau PDF cu cote). Specialistul care analizează cererea vă spune de ce mai este nevoie pentru ofertă.</p>

      <h2>Cum se ofertează îndoirea</h2>
      <p>Calculatorul vă arată pe loc prețul estimativ al <strong>tăierii laser</strong> din DXF. Îndoirea nu se calculează automat. În listă apare cu mențiunea „la ofertă”, iar prețul ei se stabilește după analiza desenului, pentru că depinde de numărul de îndoiri, de dimensiuni, de grosime și de cantitate.</p>
      <div class="callout"><p>Prețul tăierii îl vedeți imediat. Prețul îndoirii îl primiți în oferta confirmată de un specialist Promix LC, împreună cu termenul.</p></div>

      <h2>Sfaturi pentru desenul pieselor îndoite</h2>
      <ul>
        <li><strong>Precizați dacă cotele sunt exterioare sau interioare.</strong> Diferența dintre ele este de una sau două grosimi de tablă.</li>
        <li><strong>Indicați raza interioară</strong> dacă este importantă pentru montaj; altfel spuneți-ne că nu contează.</li>
        <li><strong>Găurile foarte apropiate de linia de îndoire se pot deforma.</strong> Dacă nu le puteți muta, menționați-le, ca să le verificăm înainte de ofertă.</li>
        <li><strong>Marcați direcția îndoirii</strong> (în sus sau în jos) când piesa nu este simetrică.</li>
        <li><strong>Laturile foarte scurte</strong> pot fi greu de îndoit. Le verificăm la analiza tehnică și vă spunem dacă trebuie modificate.</li>
      </ul>
      <p>Mai multe detalii despre fișiere găsiți în <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</p>

      <h2>Pașii comenzii</h2>
      <p>După trimitere urmează analiza tehnică, oferta confirmată cu prețul îndoirii și termenul, apoi tăierea, îndoirea și livrarea sau ridicarea pieselor, etichetate pe reper.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desfășurata în DXF</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'piese-metalice-la-comanda',
    group: 'service',
    crumb: 'Piese metalice la comandă',
    title: 'Piese metalice la comandă, tăiate laser după desen | Promix LC',
    description: 'Flanșe, plăci de bază, gusee, suporți, discuri și tablă perforată din oțel sau inox, tăiate laser după desenul dumneavoastră. De la o bucată la serie.',
    kicker: 'Prototipuri · serii · comenzi recurente',
    h1: 'Piese metalice la comandă, executate după desen',
    lead: 'Din tablă de oțel carbon și inox, tăiem cu laserul piesele de care aveți nevoie și le îndoim pe abkant acolo unde este cazul. De la un singur prototip la producție de serie.',
    service: { name: 'Piese metalice la comandă', type: 'Execuție piese metalice din tablă, tăiate laser după desen' },
    body: `
      <p>Tăierea laser nu are nevoie de scule sau matrițe speciale, așa că o piesă unică se execută la fel de simplu ca una de serie. Trimiteți desenul, alegeți materialul, grosimea și cantitatea, și vedeți pe loc prețul estimativ. Oferta finală o confirmă un specialist Promix LC.</p>

      <h2>Tipuri de piese</h2>
      <h3>Flanșe</h3>
      <p>Flanșe plane cu găuri pe cerc, decupaj central și contur după desen, din <a href="/debitare-laser-otel/">oțel carbon</a> sau <a href="/debitare-laser-inox/">inox</a>.</p>
      <h3>Plăci de bază și plăci de ancoraj</h3>
      <p>Tălpi de stâlp, plăci de bază pentru utilaje și structuri, cu găurile de prindere tăiate direct cu laserul.</p>
      <h3>Gusee și rigidizări</h3>
      <p>Piese de rigidizare pentru construcții metalice, cadre și console, în grosimile din tabelul de proces.</p>
      <h3>Suporți și console</h3>
      <p>Suporți metalici plani sau îndoiți; cei îndoiți trec după tăiere pe <a href="/indoire-tabla-abkant/">abkant</a>, în aceeași comandă.</p>
      <h3>Capace, discuri și roți</h3>
      <p>Capace, rondele, discuri și roți dințate plane, cu contur exact după fișierul primit.</p>
      <h3>Panouri și tablă perforată</h3>
      <p>Tablă perforată după modelul dumneavoastră, pentru utilaje, protecții sau elemente decorative. Fiecare gaură înseamnă o străpungere, așa că numărul de găuri contează în preț. Calculatorul le numără automat din DXF.</p>
${photo('gallery-exchange', 800, 533, 'Masa de schimb și unitatea de filtrare a fumului')}

      <h2 id="prototipuri">Prototipuri</h2>
      <p>Bucăți unice și serii zero pentru validarea designului, fără costuri de sculă. Dacă desenul se schimbă după primul test, trimiteți fișierul nou și vedeți imediat prețul estimativ actualizat.</p>

      <h2 id="productie-de-serie">Producție de serie și comenzi recurente</h2>
      <p>Executăm loturi mici, medii și mari. Piesele se așază pe tablă prin nesting, iar masa dublă de schimb permite pregătirea tablei următoare în timp ce mașina taie. Programele CAM rămân salvate, așa că o comandă repetată pornește rapid.</p>

      <h2>Pentru industrii precum</h2>
      <ul class="checks">
        <li>Construcții metalice</li>
        <li>Utilaje și echipamente</li>
        <li>Automatizări industriale</li>
        <li>Agricultură</li>
        <li>Energie</li>
        <li>Transport și remorci</li>
        <li>Arhitectură și mobilier metalic</li>
        <li>Prototipare și cercetare-dezvoltare</li>
      </ul>

      <h2>Opțiuni la comandă</h2>
      <ul>
        <li><strong>Material furnizat de client sau de Promix LC.</strong> Materialul nostru apare separat în ofertă.</li>
        <li><strong>Debavurare.</strong> O activați din opțiunile comenzii, deasupra listei de piese.</li>
        <li><strong>Urgent.</strong> Opțiune cu supliment, tot din opțiunile comenzii.</li>
        <li><strong>Îndoire pe abkant.</strong> O bifați la piesa respectivă; se ofertează după analiza desenului.</li>
      </ul>
      <p>Piesele vin etichetate pe reper, ca să le regăsiți ușor la montaj.</p>

      <h2>Cum comandați</h2>
${orderSteps}
      <p>Nu aveți încă un desen? În configurator puteți trimite și o cerere simplă, cu descrierea piesei.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă desenul și vezi prețul</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'pret-debitare-laser',
    group: 'guide',
    crumb: 'Preț debitare laser',
    footer: 'Cum se calculează prețul',
    title: 'Preț debitare laser: cum se calculează | Promix LC',
    description: 'Prețul tăierii laser nu se dă pe metru: contează timpul de tăiere, străpungerile, gazul, programarea și materialul. Calculați online prețul estimativ din DXF.',
    kicker: 'Preț estimativ instant din DXF',
    h1: 'Cât costă debitarea laser și cum se calculează prețul',
    lead: 'Prețul unei piese tăiate laser depinde de geometrie, de material și de grosime. Calculatorul nostru online îl estimează din fișierul DXF, iar un specialist confirmă oferta finală.',
    service: null,
    body: `
      <p>„Cât costă metrul de tăiere laser?” este o întrebare frecventă. Răspunsul cinstit este că <strong>nu există un preț corect pe metru</strong>. Doi metri de tăiere pot costa foarte diferit, în funcție de material, de grosime și de numărul de găuri. Iată cum calculăm noi prețul și cum îl vedeți pe loc pentru piesa dumneavoastră.</p>

      <h2>De ce nu avem un tarif fix pe metru liniar</h2>
      <ul>
        <li><strong>Grosimea schimbă viteza.</strong> Conform tabelelor de proces, la 40 mm mașina taie oțelul carbon de 10 până la 17 ori mai încet decât la 3 mm, iar la inox diferența este și mai mare. Același metru durează deci mult mai mult.</li>
        <li><strong>Fiecare contur are o străpungere.</strong> O piesă cu multe găuri mici costă mai mult decât una cu un contur lung și simplu, chiar dacă lungimea totală este aceeași.</li>
        <li><strong>Gazul diferă.</strong> Oțelul carbon se taie cu oxigen, inoxul cu azot, la un consum mult mai mare. Fiecare gaz se calculează separat.</li>
        <li><strong>Pregătirea se împarte la cantitate.</strong> Programarea și pregătirea mașinii se fac o dată pentru un lot. La 100 de bucăți, partea care revine unei piese este mult mai mică decât la o singură bucată.</li>
      </ul>

      <h2>Ce intră în preț</h2>
      <p>Pentru fiecare piesă din fișierul DXF, calculatorul pornește de la geometria reală și de la tabelul de proces al mașinii, pentru materialul și grosimea alese:</p>
      <div class="table-wrap">
        <table class="mat-table">
          <thead><tr><th>Element</th><th>Cum se calculează</th></tr></thead>
          <tbody>
            <tr><td>Tăiere laser</td><td>Timpul mașinii: lungimea de tăiere împărțită la viteza din tabelul de proces, plus un adaos pentru accelerări, deplasările între contururi și schimbul tablelor</td></tr>
            <tr><td>Străpungeri</td><td>Câte una pentru fiecare contur (contur exterior și fiecare gaură sau decupaj)</td></tr>
            <tr><td>Gaz de asistare</td><td>Oxigen sau azot, după material, calculat separat din timpul de tăiere și de străpungere</td></tr>
            <tr><td>Programare CAM</td><td>Pregătirea programului de tăiere</td></tr>
            <tr><td>Pregătire mașină</td><td>O dată pentru fiecare combinație de material și grosime din comandă</td></tr>
            <tr><td>Material</td><td>Dacă îl furnizăm noi: apare separat de tăiere. Dacă îl aduceți: nu plătiți tabla, ci recepția ei (preluare și verificare), o dată pe comandă</td></tr>
            <tr><td>Opțiuni</td><td>Debavurare, urgență; îndoirea pe abkant se ofertează separat</td></tr>
            <tr><td>Comandă minimă</td><td>Comenzile foarte mici se completează până la valoarea minimă; ajustarea apare în calculator când toate pozițiile au preț instant</td></tr>
          </tbody>
        </table>
      </div>
      <p class="table-note">Prețul se poate afișa în lei sau în euro, fără TVA și cu TVA.</p>

      <h2>Cum puteți reduce costul</h2>
      <ul class="checks">
        <li><strong>Grupați într-o comandă piesele de același material și de aceeași grosime</strong>: mașina se pregătește o dată pentru toate.</li>
        <li><strong>Comandați mai multe bucăți deodată</strong>, dacă le veți folosi: programarea și pregătirea se împart la mai multe piese.</li>
        <li><strong>Evitați găurile și detaliile care nu sunt necesare.</strong> Fiecare contur în plus înseamnă o străpungere în plus.</li>
        <li><strong>Alegeți grosimea de care piesa are nevoie, nu una mai mare.</strong> Tabla mai subțire se taie mai repede.</li>
        <li><strong>Trimiteți un DXF curat</strong>, cu contururi închise și fără linii duble, ca estimarea să fie calculată din geometria reală și să evitați întrebări suplimentare la analiza tehnică. Vedeți <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</li>
        <li><strong>Aduceți materialul</strong>, dacă îl aveți deja: nu mai plătiți tabla, ci doar programarea, pregătirea mașinii, tăierea și recepția ei.</li>
      </ul>

      <h2>Preț estimativ și ofertă confirmată</h2>
      <p>Prețul din calculator este <strong>estimativ</strong>, calculat automat din geometria DXF și din parametrii de proces. După ce trimiteți cererea, un specialist Promix LC analizează desenele (geometrie, toleranțe, material, posibilitate de execuție) și vă trimite oferta confirmată, cu prețul, termenul și condițiile tehnice. Nicio comandă nu intră în producție fără această confirmare.</p>

      <h2>Ce nu se calculează automat</h2>
      <ul>
        <li>fișierele DWG, STEP, PDF, AI, SVG sau ZIP, care intră la analiză tehnică;</li>
        <li><a href="/indoire-tabla-abkant/">îndoirea pe abkant</a>;</li>
        <li>grosimile și materialele care nu sunt în tabelele de proces pentru <a href="/debitare-laser-otel/">oțel carbon</a> și <a href="/debitare-laser-inox/">inox</a>.</li>
      </ul>
      <p>Pentru acestea primiți oferta după analiză. Fișierele le puteți trimite tot prin configurator.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Calculează prețul piesei</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'fisier-dxf-debitare-laser',
    group: 'guide',
    crumb: 'Ghid fișier DXF',
    title: 'Fișier DXF pentru debitare laser: cum îl pregătiți | Promix LC',
    description: 'Ghid practic pentru fișierul DXF: scară 1:1 în mm, contururi închise, fără chenar și linii duble, o piesă pe fișier. Aflați și ce formate acceptăm.',
    kicker: 'Ghid pentru desenatori și ingineri',
    h1: 'Cum pregătiți fișierul DXF pentru tăierea laser',
    lead: 'Un fișier DXF curat înseamnă o estimare calculată din geometria reală și mai puține întrebări înainte de producție. Iată ce citește calculatorul nostru și cum să vă pregătiți desenul.',
    service: null,
    body: `
      <h2>Lista de verificare</h2>
      <ul class="checks">
        <li>Desen <strong>2D, la scara 1:1, în milimetri</strong>.</li>
        <li><strong>Contururi închise</strong>, fără goluri între linii.</li>
        <li><strong>O singură piesă pe fișier.</strong> Cantitatea o completați în lista de piese.</li>
        <li><strong>Fără chenar, indicator sau linii ajutătoare.</strong> Orice linie vizibilă din desen este considerată contur de tăiere.</li>
        <li><strong>Fără linii duble</strong> suprapuse.</li>
        <li>Salvat ca <strong>DXF text (ASCII)</strong>, nu binar.</li>
        <li>Numele fișierului cu <strong>materialul și grosimea</strong>, de exemplu <code>flansa-S235-10mm.dxf</code> sau <code>capac-inox-3mm.dxf</code>.</li>
      </ul>

      <h2>Scara și unitățile de măsură</h2>
      <p>Desenați piesa la dimensiunea reală. Calculatorul citește unitățile din fișier (variabila <code>$INSUNITS</code>). Dacă fișierul nu are unități, calculatorul lucrează în milimetri și afișează avertismentul „fără unități → mm”. După încărcare, verificați gabaritul afișat în listă: dacă o placă de 200 mm apare de 20 sau de 2000 mm, unitățile nu sunt corecte. Dacă fișierul nu are unități sau are alte unități decât milimetri, puteți alege unitatea (mm, cm sau inch) direct în listă, la piesa respectivă. Dacă fișierul declară milimetri, dar piesa a fost desenată în altă unitate, corectați desenul și încărcați-l din nou.</p>
      <p>Păstrați în desen cotele finale ale piesei, fără să compensați lățimea tăieturii laser: compensarea o face programul de tăiere.</p>

      <h2>Contururi închise</h2>
      <p>Laserul urmează conturul piesei. Dacă între două linii rămâne un gol mai mare de 0,05 mm, conturul este considerat deschis și primiți un avertisment. Calculatorul leagă singur liniile ale căror capete se ating. Dacă apare avertismentul, închideți golul în programul CAD (prelungiți sau scurtați liniile până se întâlnesc), apoi încărcați din nou fișierul.</p>

      <h2>Ce citește calculatorul</h2>
      <ul>
        <li><strong>Entități citite:</strong> linii, arce, cercuri, polilinii (și cele cu segmente de arc), spline, elipse și blocuri, inclusiv blocuri imbricate.</li>
        <li><strong>Ignorate:</strong> textele, hașurile și cotele, precum și tot ce se află pe straturile (layer-ele) oprite sau înghețate.</li>
        <li><strong>DXF binar:</strong> nu este citit; fișierul trece la analiză manuală.</li>
        <li><strong>Obiecte 3D</strong>, cum ar fi rețelele de polilinii, sunt ignorate, cu avertisment. Restul geometriei se calculează, așa că verificați dacă piesa apare completă.</li>
        <li><strong>Liniile, arcele și cercurile identice suprapuse</strong> se elimină automat. Poliliniile dublate și elementele suprapuse parțial rămân: ștergeți-le din desen.</li>
      </ul>
      <p>Din geometrie, calculatorul determină lungimea de tăiere, numărul de străpungeri (contururi), gabaritul, găurile și suprafața netă. Pe baza lor calculează prețul estimativ.</p>

      <h2>O piesă pe fișier</h2>
      <p>Dacă un fișier conține mai multe piese separate, primiți avertismentul „mai multe piese în fișier”. Fișierul este tratat ca o singură poziție, iar estimarea, inclusiv materialul, se face pentru tot desenul. Pentru un preț corect pe bucată, salvați fiecare piesă în fișierul ei și completați cantitatea în listă. Piesele cu materiale sau grosimi diferite trebuie oricum separate.</p>

      <h2>Numele fișierului completează materialul</h2>
      <p>Calculatorul citește numele fișierului și precompletează materialul și grosimea:</p>
      <ul>
        <li><code>inox</code>, <code>304</code>, <code>316</code>, <code>1.4301</code> → oțel inoxidabil;</li>
        <li><code>S235</code>, <code>S355</code>, <code>DC01</code>, <code>otel</code> → oțel carbon;</li>
        <li><code>10mm</code> sau <code>t10</code> → grosime 10 mm.</li>
      </ul>
      <p>Separați codurile numerice prin cratimă sau spațiu (<code>capac-304-3mm.dxf</code>, nu <code>capac_304_3mm.dxf</code>) și scrieți <code>otel</code> fără diacritice. Grosimea se preia doar dacă există în tabelul de proces al materialului. Valorile precompletate se pot schimba oricând în listă.</p>

      <h2>Piese îndoite</h2>
      <p>Pentru piesele care se îndoaie pe abkant, încărcați <strong>desfășurata</strong> (forma plană) în DXF. Bifați îndoirea în listă și descrieți la <em>Observații</em> unghiurile și cotele. Detalii găsiți pe pagina <a href="/indoire-tabla-abkant/">Îndoire tablă pe abkant</a>.</p>

      <h2>Găuri mici în tablă groasă</h2>
      <p>Diametrul minim al unei găuri tăiate cu laserul depinde de grosimea tablei. Dacă desenul are găuri mai mici decât grosimea materialului, menționați-le în descriere: le verificăm la analiza tehnică înainte de ofertă.</p>

      <h2>Alte formate</h2>
      <p>Acceptăm și <strong>DWG, STEP/STP, PDF, AI, SVG și arhive ZIP</strong>. Acestea nu primesc preț instant: le preia un specialist pentru analiză tehnică și vă trimite oferta. Pentru calculul automat al prețului aveți nevoie de DXF, pe care îl puteți exporta din aproape orice program CAD (AutoCAD, SolidWorks, Inventor, Fusion 360, LibreCAD, QCAD). La piesele din tablă desenate 3D, exportați desfășurata (flat pattern).</p>

      <h2>Încercați cu un exemplu</h2>
      <p>Vreți să vedeți cum arată un fișier potrivit? Descărcați exemplele noastre, <a href="/samples/flansa-DN100_10mm.dxf">o flanșă de 10 mm</a> și <a href="/samples/suport-S235_6mm.dxf">un suport din S235 de 6 mm</a>. Le puteți încărca și direct din configurator, cu butonul „Încearcă cu un exemplu DXF”.</p>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă fișierul DXF</a></p>
`,
  },

  /* ------------------------------------------------------------------ */
  {
    slug: 'intrebari-frecvente',
    group: 'guide',
    crumb: 'Întrebări frecvente',
    title: 'Întrebări frecvente despre debitarea laser | Promix LC',
    description: 'Răspunsuri despre debitarea laser la Promix LC: materiale și grosimi, fișiere acceptate, preț estimativ, material propriu, îndoire pe abkant, comandă și ofertă.',
    kicker: 'Răspunsuri scurte',
    h1: 'Întrebări frecvente despre debitarea laser',
    lead: 'Pe scurt, despre materiale, fișiere, preț și comandă. Dacă nu găsiți răspunsul aici, sunați-ne sau trimiteți cererea din configurator.',
    service: null,
    body: `
      <div class="faq">
      <h2>Materiale și grosimi</h2>
      <h3>Ce materiale tăiați cu laserul?</h3>
      <p>Oțel carbon (tablă neagră) de la ${CS.replace('–', ' la ')}, tăiat cu oxigen, și oțel inoxidabil de la ${SS.replace('–', ' la ')}, tăiat cu azot. Detalii pe paginile <a href="/debitare-laser-otel/">debitare laser oțel</a> și <a href="/debitare-laser-inox/">debitare laser inox</a>.</p>
      <h3>Ce mărci de oțel și de inox tăiați?</h3>
      <p>La oțel carbon: S235, S355, DC01. La inox: 304, 316. Tăiem și alte mărci uzuale; pentru o marcă anume, scrieți-o în cerere.</p>
      <h3>Care este grosimea maximă?</h3>
      <p>40 mm, atât la oțel carbon, cât și la inox, conform tabelelor de proces ale producătorului mașinii (HSG, v${CHART_VERSION}). Fezabilitatea fiecărei piese se confirmă la ofertare.</p>
      <h3>Puteți tăia și alte materiale sau alte grosimi?</h3>
      <p>Prețul instant există doar pentru combinațiile de material și grosime din tabelele de proces. Pentru orice altceva, trimiteți cererea cu desenul. O analizăm tehnic și vă răspundem.</p>
      <h3>Pot aduce materialul meu?</h3>
      <p>Da. Aduceți sau trimiteți tablele, iar noi facturăm programarea, pregătirea mașinii, tăierea și recepția materialului. Puteți alege și materialul furnizat de Promix LC; acesta apare separat în ofertă.</p>
      <h3>Cum arată muchia după tăiere?</h3>
      <p>La inox, tăiat cu azot, muchia rămâne fără oxidare, gata de sudură sau de montaj. La oțel carbon, tăiat cu oxigen, muchia are un strat subțire de oxid. Dacă piesele se vopsesc sau au cerințe speciale de finisare, menționați acest lucru în formular. Debavurarea se poate cere ca opțiune.</p>

      <h2>Fișiere și desene</h2>
      <h3>Ce fișiere acceptați?</h3>
      <p>DXF pentru preț estimativ instant. DWG, STEP/STP, PDF, AI, SVG și ZIP le acceptăm pentru analiză tehnică, fără preț instant.</p>
      <h3>Cum trebuie să arate fișierul DXF?</h3>
      <p>2D, la scara 1:1, în milimetri, cu contururi închise, fără chenar și fără linii duble, câte o piesă pe fișier. Toate detaliile sunt în <a href="/fisier-dxf-debitare-laser/">ghidul pentru fișierul DXF</a>.</p>
      <h3>Nu am desen tehnic. Pot comanda?</h3>
      <p>Da. În configurator puteți trimite o cerere simplă, cu descrierea piesei, fără fișier. Un specialist o analizează și vă răspunde.</p>
      <h3>Trebuie să îmi fac cont?</h3>
      <p>Nu. Încărcați fișierele, completați datele de contact și trimiteți cererea. Numărul ei apare pe ecran după trimitere.</p>
      <h3>Ce se întâmplă cu fișierele mele?</h3>
      <p>Fișierele și datele trimise se folosesc exclusiv pentru analiza cererii și emiterea ofertei. Verificăm tipul și conținutul fiecărui fișier primit.</p>
      <h3>Cum transmit toleranțele și cerințele speciale?</h3>
      <p>Treceți-le în desen sau în descrierea proiectului din formular. Toleranțele, materialul și posibilitatea de execuție se verifică la analiza tehnică, înainte de ofertă.</p>

      <h2>Preț și ofertă</h2>
      <h3>Cât costă debitarea laser pe metru?</h3>
      <p>Nu lucrăm cu un preț pe metru, pentru că nu ar fi corect: costul depinde de grosime, de numărul de contururi, de gaz, de cantitate și de material. Vedeți <a href="/pret-debitare-laser/">cum se calculează prețul debitării laser</a>.</p>
      <h3>Prețul din calculator este final?</h3>
      <p>Nu, este estimativ. După trimitere, un specialist Promix LC analizează desenele și vă trimite oferta confirmată, cu prețul, termenul și condițiile tehnice.</p>
      <h3>Pot comanda o singură piesă?</h3>
      <p>Da. Executăm și bucăți unice sau prototipuri, fără costuri de sculă. Pentru comenzile foarte mici se aplică o valoare minimă de comandă; când toate pozițiile au preț instant, ajustarea apare în calculator.</p>
      <h3>În ce monedă văd prețul?</h3>
      <p>În lei sau în euro, la alegere, fără TVA și cu TVA.</p>
      <h3>Cât costă îndoirea pe abkant?</h3>
      <p>Îndoirea se ofertează după analiza desenului, pentru că depinde de piesă. Calculatorul vă arată pe loc prețul tăierii. Vedeți pagina <a href="/indoire-tabla-abkant/">Îndoire tablă pe abkant</a>.</p>

      <h2>Comandă și livrare</h2>
      <h3>Cum comand?</h3>
      <p>Încărcați desenele în configurator, alegeți materialul, grosimea și cantitatea, vedeți prețul estimativ și trimiteți cererea. Urmează analiza tehnică, oferta confirmată, producția și livrarea sau ridicarea pieselor.</p>
      <h3>Care este termenul de execuție?</h3>
      <p>Termenul apare în oferta confirmată și depinde de comandă. În formular puteți indica termenul dorit. Pentru comenzile urgente există opțiunea „Urgent”, cu supliment.</p>
      <h3>Faceți și producție de serie?</h3>
      <p>Da: loturi mici, medii și mari. Pentru comenzile recurente, programele de tăiere rămân salvate. Vedeți pagina <a href="/piese-metalice-la-comanda/">Piese metalice la comandă</a>.</p>
      <h3>Cum primesc piesele?</h3>
      <p>Piesele sunt etichetate pe reper. Le puteți ridica sau vi le putem livra; detaliile se stabilesc împreună cu oferta.</p>
      <h3>Cu ce mașină lucrați?</h3>
      <p>Cu o mașină laser fiber HSG G6025X PRO, pusă în funcțiune în 2026, cu masă dublă de schimb, control CNC HSG și monitorizare video a zonei de lucru. Masa dublă permite pregătirea tablei următoare în timp ce mașina taie. Vedeți <a href="/#fabrica">imagini din fabrică</a>.</p>
      </div>
      <p class="inline-cta"><a href="/#configurator" class="btn btn-primary">Încarcă DXF și vezi prețul</a></p>
`,
  },
];

/* ---------- pages written in content-more.mjs, with tokens ---------- */
const PHOTO_ALT = {
  'gallery-cutting': 'Capul laser HSG în timpul tăierii',
  'gallery-sparks': 'Tăiere în tablă, pe masa cu lamele',
  'gallery-cabin': 'Zona de tăiere închisă, cu portalul deasupra mesei',
  'gallery-exchange': 'Masa de schimb și unitatea de filtrare a fumului',
};
const TOKENS = {
  CS_RANGE: CS, SS_RANGE: SS, CS_LIST: list('carbon_steel'), SS_LIST: list('stainless_steel'),
};
function expand(text, slug) {
  const out = text
    .replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => {
      if (!(k in TOKENS)) throw new Error(`${slug}: unknown token ${m}`);
      return TOKENS[k];
    })
    .replace(/^[ \t]*\{\{photo:([a-z-]+)\}\}[ \t]*$/gm, (m, name) => {
      if (!PHOTO_ALT[name]) throw new Error(`${slug}: unknown photo ${name}`);
      return photo(name, 800, 533, PHOTO_ALT[name]).replace(/^\n/, '');
    });
  if (out.includes('{{')) throw new Error(`${slug}: unexpanded token`);
  return out;
}
const more = MORE.map(p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === 'string' ? expand(v, p.slug) : v])));

/* ---------- the main menu's pages (content-main.mjs) ---------- */
const main = mainPages({ photo, materialModels, CS, SS, CHART_VERSION });

/** Order of the pages in the footer, the side panel and the sitemap. */
const GROUP_ORDER = ['main', 'service', 'part', 'guide'];
export const PAGES = GROUP_ORDER.flatMap(g => [...main, ...BASE, ...more].filter(p => p.group === g));
export const HUB = 'piese-metalice-la-comanda';
export const SERVICES = 'servicii-debitare-laser';

