/**
 * Optional e-mail notifications (nodemailer). If SMTP_HOST is not set or
 * nodemailer is not installed, orders are still stored and the server logs
 * that no e-mail was sent.
 *
 *  - staff notification → NOTIFY_TO (new order request, summary + files attached up to a cap)
 *  - customer acknowledgement → automatic, contains NO price commitment
 *    (commercial quotations are always sent by a person after review)
 */
const MAT = {
  ro: { carbon_steel: 'Oțel carbon', stainless_steel: 'Oțel inoxidabil', aluminium: 'Aluminiu', other: 'Alt material' },
  en: { carbon_steel: 'Carbon steel', stainless_steel: 'Stainless steel', aluminium: 'Aluminium', other: 'Other material' },
};

let transportPromise = null;
async function transport(env) {
  if (!env.SMTP_HOST) return null;
  if (!transportPromise) {
    transportPromise = import('nodemailer').then(m => (m.default || m).createTransport({
      host: env.SMTP_HOST,
      port: Number(env.SMTP_PORT || 587),
      secure: env.SMTP_SECURE === '1' || Number(env.SMTP_PORT) === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })).catch(err => { console.warn('[mail] nodemailer unavailable:', err.message); return null; });
  }
  return transportPromise;
}

const money = (n) => `${Number(n || 0).toFixed(2)} RON`;

/** "1 îndoire/buc", "3 îndoiri/buc", "20 de îndoiri/buc"; EN "1 bend/pc", "3 bends/pc". */
export function bendsText(n, lang) {
  if (lang === 'en') return `${n} ${n === 1 ? 'bend' : 'bends'}/pc`;
  return `${n} ${n === 1 ? 'îndoire' : `${n >= 20 ? 'de ' : ''}îndoiri`}/buc`;
}

function bomText(record, lang) {
  return record.bom.map((l, i) => {
    const est = record.estimate.lines.find(e => e.id === l.id);
    const price = est?.status === 'priced' ? `${money(est.unitPrice)}/buc · ${money(est.lineTotal)}` : (lang === 'en' ? 'manual review' : 'analiză manuală');
    const bend = l.bending ? (lang === 'en'
      ? ` + press brake bending${l.bends ? ` (${bendsText(l.bends, 'en')})` : ''}, quoted separately`
      : ` + îndoire pe abkant${l.bends ? ` (${bendsText(l.bends, 'ro')})` : ''}, ofertată separat`) : '';
    return `${i + 1}. ${l.name} — ${MAT[lang][l.material] || l.material}${l.grade ? ' ' + l.grade : ''}, ${l.thickness ?? '?'} mm × ${l.qty} — ${price}${bend}`;
  }).join('\n');
}

export async function sendOrderEmails(env, record, absFiles) {
  const t = await transport(env);
  if (!t) { console.log(`[mail] SMTP not configured — order ${record.number} stored without e-mail`); return { sent: false }; }
  const from = env.MAIL_FROM || env.SMTP_USER;
  const c = record.customer;
  const est = record.estimate;
  const results = { staff: false, customer: false };

  if (env.NOTIFY_TO) {
    const cap = Number(env.ATTACH_MAX_MB || 20) * 1024 * 1024;
    let total = 0;
    const attachments = [];
    for (const f of absFiles) { if (total + f.size <= cap) { attachments.push({ filename: f.original, path: f.path }); total += f.size; } }
    const text = [
      `Cerere nouă de comandă: ${record.number}`,
      ``,
      `Firmă: ${c.company}`, `Contact: ${c.contact}`, `E-mail: ${c.email}`, `Telefon: ${c.phone}`, `Țară: ${c.country}`, `CUI/VAT: ${c.vat || '-'}`,
      `Material furnizat de: ${record.options.supply === 'promix' ? 'Promix LC' : 'client'}`,
      `Debavurare: ${record.options.deburring ? 'da' : 'nu'} · Urgent: ${record.options.urgent ? 'da' : 'nu'}`,
      `Termen dorit: ${c.deliveryDate || '-'}`,
      ``, `Proiect: ${c.project || '-'}`, `Finisare: ${c.finishing || '-'}`, `Observații: ${c.notes || '-'}`,
      ``, `BOM:`, bomText(record, 'ro'),
      ``, `Estimare automată (server, tarife ${est.demoTariffs ? 'DEMONSTRATIVE' : 'configurate'}): ${money(est.totals.net)} fără TVA · status ${est.status}`,
      `Fișiere: ${record.files.length} (${attachments.length} atașate)`,
      ``, `IMPORTANT: estimarea nu este o ofertă. Verificați desenele și trimiteți oferta aprobată.`,
    ].join('\n');
    try {
      await t.sendMail({ from, to: env.NOTIFY_TO, replyTo: c.email, subject: `[Promix LC] Cerere ${record.number} — ${c.company}`, text, attachments });
      results.staff = true;
    } catch (e) { console.error('[mail] staff notification failed:', e.message); }
  }

  const en = record.lang === 'en';
  const ack = en ? [
    `Hello ${c.contact},`, ``,
    `Thank you — we have received your order request ${record.number} (${record.bom.length || record.files.length} item(s), ${record.files.length} file(s)).`,
    `A Promix LC specialist will review the drawings and send you a confirmed quotation. The price shown on the website is an automatic estimate and is not binding until confirmed.`,
    ``, bomText(record, 'en'), ``, `Kind regards,`, `Promix LC — Laser Cutting`,
  ] : [
    `Bună ziua ${c.contact},`, ``,
    `Vă mulțumim — am primit cererea dumneavoastră ${record.number} (${record.bom.length || record.files.length} poziții, ${record.files.length} fișiere).`,
    `Un specialist Promix LC va analiza desenele și vă va trimite oferta confirmată. Prețul afișat pe site este o estimare automată și nu este angajant până la confirmare.`,
    ``, bomText(record, 'ro'), ``, `Cu stimă,`, `Promix LC — Laser Cutting`,
  ];
  try {
    await t.sendMail({ from, to: c.email, subject: en ? `Promix LC — request ${record.number} received` : `Promix LC — cererea ${record.number} a fost primită`, text: ack.join('\n') });
    results.customer = true;
  } catch (e) { console.error('[mail] customer acknowledgement failed:', e.message); }
  return { sent: true, ...results };
}
