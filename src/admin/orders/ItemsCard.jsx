import { lineDetails } from '../../lib/lineDetails.js';
import { money, itemCount, totalText, sizeText, remoteText, unitPrice, qtyOf, uidOf } from './format.js';

// The items of one version of an order: one block per item, with its options as a short list instead of a long run of text.
export default function ItemsCard({ v, diff, promo }) {
  const lines = v.lines || [];
  const over16 = lines.some((l) => l.remote?.over16);
  const cost = v.cost_total;
  const net = (v.total || 0) - (promo?.discount || 0);
  const margin = net > 0 && cost > 0 && !v.by_email_count ? net - cost : null;
  return (
    <div className="adm-card">
      <h2 className="adm-h2">Items ({itemCount(lines)})</h2>
      {over16 && <p className="adm-error" role="alert">Over 16 motorized shades in one room: the 16 channel remote is not enough.</p>}
      <div className="adm-items-list">
        {lines.map((l, i) => {
          const d = diff?.lines.get(uidOf(l, i));
          const det = lineDetails(l, { internal: true });
          const unit = unitPrice(l), q = qtyOf(l);
          const where = [l.roomLabel, l.windowLabel].filter(Boolean).join(' · ');
          return (
            <section key={uidOf(l, i)} className={`adm-item${d ? ' is-changed' : ''}`} aria-label={`Item ${i + 1}`}>
              <header className="adm-item-head">
                <div>
                  <h3 className="adm-item-title">{i + 1}. {det.title}</h3>
                  <div className="adm-item-facts">
                    <span><b>{q}</b> {q === 1 ? 'blind' : 'blinds'}</span>
                    {sizeText(l) && <span>{sizeText(l)}</span>}
                    {where && <span>{where}</span>}
                  </div>
                </div>
                <div className="adm-item-money">
                  <div className="adm-item-price">{unit != null ? (q > 1 ? <>{money(unit)} <small>each</small></> : money(unit)) : 'Price by email'}{l.price?.manual && <span className="adm-tag">manual</span>}</div>
                  {unit != null && q > 1 && <div className="adm-small adm-muted">{money(unit * q)} for {q}</div>}
                  <div className="adm-small adm-muted">Our cost {l.cost?.unit != null ? `${money(l.cost.unit, 2)}${q > 1 ? ` each` : ''}` : '—'}{l.cost?.manual && <span className="adm-tag">manual</span>}</div>
                </div>
              </header>
              {det.rows.length > 0 && (
                <dl className="adm-spec">
                  {det.rows.map((r, k) => <div key={k}><dt>{r.label}</dt><dd>{r.value}{r.note && <small>{r.note}</small>}</dd></div>)}
                  {l.remote && <div><dt>Remote</dt><dd>{remoteText(l)}<small>{l.remote.count} motorized in this room</small></dd></div>}
                </dl>
              )}
              {!det.rows.length && l.remote && <p className="adm-small">Remote: {remoteText(l)}</p>}
              {l.adminNote && <p className="adm-small adm-note">Note: {l.adminNote}</p>}
              {d?.added && <p className="adm-small adm-delta">Added in this version</p>}
              {d?.changes && <p className="adm-small adm-delta">Changed: {d.changes.join('; ')}</p>}
            </section>
          );
        })}
      </div>
      <div className="adm-totals">
        {promo && <div><span>Promo code {promo.code}</span><strong>−{money(promo.discount)}</strong></div>}
        <div><span>Estimated total</span><strong>{totalText(net, v.by_email_count)}</strong></div>
        <div><span>Our cost</span><strong>{cost > 0 ? money(cost, 2) : '—'}</strong></div>
        {margin != null && <div><span>Margin (estimate)</span><strong>{money(margin, 2)} · {Math.round((margin / net) * 100)}%</strong></div>}
      </div>
      {cost == null && <p className="adm-muted adm-small">Orders sent before Dec 8 2026 did not save our cost. Edit the order to work it out.</p>}
    </div>
  );
}
