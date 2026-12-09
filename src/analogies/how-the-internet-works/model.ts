// The router the desk stands for: a routing table of three entries and a
// stream of parcels (packets) addressed to documentation-only networks
// (RFC 5737), so no real address is shown as fact.

export type Route = { prefix: string; port: 1 | 2 | 3 };

export const ROUTES: Route[] = [
  { prefix: "203.0.113", port: 1 },
  { prefix: "198.51.100", port: 2 },
  { prefix: "192.0.2", port: 3 },
];

export const PARCELS = [
  "198.51.100.7",
  "203.0.113.10",
  "192.0.2.44",
  "203.0.113.25",
  "192.0.2.8",
  "198.51.100.80",
];

/** Index of the table row that matches an address. */
export const rowOf = (address: string) =>
  ROUTES.findIndex((route) => address.startsWith(`${route.prefix}.`));

// One parcel's trip, in seconds from when it appears.
export const T = {
  in: 1.3, // conveyor to the reader
  read: 0.9, // reader looks up the table
  toShuttle: 0.9, // conveyor end onto the shuttle
  shift: 0.7, // shuttle slides to the matching lane
  out: 1.4, // down the lane into the port bin
  back: 0.6, // shuttle returns
  gap: 0.5,
};

export const READ_AT = T.in;
export const READ_DONE = T.in + T.read;
export const SHUTTLE_AT = READ_DONE + T.toShuttle;
export const SHIFT_DONE = SHUTTLE_AT + T.shift;
export const OUT_DONE = SHIFT_DONE + T.out;
export const CYCLE = OUT_DONE + T.back + T.gap;

export function readoutOf(index: number, t: number) {
  const address = PARCELS[index % PARCELS.length];
  const number = `#${(index % PARCELS.length) + 1}`;
  if (t < READ_AT) return `${number} · on its way to the reader`;
  const port = ROUTES[rowOf(address)].port;
  if (t < READ_DONE) return `${number} · ${address} → looking up`;
  return `${number} · ${address} → port ${port}`;
}
