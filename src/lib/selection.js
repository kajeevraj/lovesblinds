// Browser entry point for order text (see selectionText.js).
// Picks saved before display names existed carry no displayName, and a pick saved under the other color-name setting carries the other name. useMissingNames() asks the database for the current names
// (one batched request, for picks in the order on screen) and the text helpers use them from then on; until the answer
// arrives, or if it fails, the pick shows its code, as it always did.
import { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import { setNameFallback } from "./selectionText.js";

const names = new Map();      // swatch id -> the name customers see (the switch's choice)
const asked = new Set();      // ids already requested
setNameFallback((swatchId) => names.get(swatchId));
// the catalog the page has already loaded knows the chosen names: remember them so the cart needs no second request for them
export const rememberNames = (list) => { for (const s of list) if (s?.id && s.displayName) names.set(s.id, s.displayName); };

export function useMissingNames(items) {
  const [, rerender] = useState(0);
  useEffect(() => {
    if (!supabase) return undefined;
    const ids = [...new Set(items.flatMap((it) => it.selection?.picks || [])
      .filter((p) => p.swatchId && !names.has(p.swatchId) && !asked.has(p.swatchId))
      .map((p) => p.swatchId))].slice(0, 200);
    if (!ids.length) return undefined;
    ids.forEach((id) => asked.add(id));
    let live = true;
    supabase.rpc("swatch_display_names", { ids }).then(({ data, error }) => {
      if (error) { ids.forEach((id) => asked.delete(id)); return; }       // try again next time
      for (const r of data || []) names.set(r.id, r.display_name);
      if (live) rerender((n) => n + 1);
    });
    return () => { live = false; };
  }, [items]);
}

export * from "./selectionText.js";
