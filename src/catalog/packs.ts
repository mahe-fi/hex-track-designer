/** An item as sold: the maker's catalog number, a name for the parts list, and the pieces in one pack. */
export interface Pack {
  item: string;
  name: string;
  contents: { code: string; qty: number }[];
}

/** A layout system's packs by catalog number. */
export type PackTable = Readonly<Record<string, Pack>>;

/** A table of the given packs, by catalog number. */
export function packTable(defs: readonly Pack[]): PackTable {
  return Object.fromEntries(defs.map((d) => [d.item, d]));
}

/** The pack sold under this catalog number; throws for an item the table doesn't have. */
export function packIn(table: PackTable, item: string): Pack {
  const p = table[item];
  if (!p) throw new Error(`Unknown pack ${item}`);
  return p;
}
