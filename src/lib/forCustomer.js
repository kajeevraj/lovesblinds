// "Order for a customer": an admin (at a customer's home, say) fills the cart in on the normal product pages and sends it with the
// customer's own details. Turned on from Admin > Orders > New order for a customer (it opens /order?for=customer), kept for the
// browser tab in sessionStorage until the admin sends the order or turns it off. The server checks the admin again (api/quote.js).
const KEY = 'lb-for-customer';
export function forCustomerOn(search = '') {
  try {
    const p = new URLSearchParams(search).get('for');
    if (p === 'customer') sessionStorage.setItem(KEY, '1');
    if (p === 'me') sessionStorage.removeItem(KEY);
    return sessionStorage.getItem(KEY) === '1';
  } catch { return false; }
}
export function forCustomerOff() { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } }
