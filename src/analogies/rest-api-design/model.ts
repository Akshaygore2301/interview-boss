// The kitchen pass that stands for a REST API: three menu resources,
// four standard HTTP method stamps, four status semaphore lamps, and a
// serving tray that shows safe, idempotent, and non-idempotent outcomes.

export type Method = "GET" | "POST" | "PUT" | "DELETE";
export type Resource = "/books" | "/books/1" | "/books/99";
export type StatusCode = 200 | 201 | 404 | 400;

export const RESOURCES: readonly Resource[] = [
  "/books",
  "/books/1",
  "/books/99",
];

export const METHODS: readonly Method[] = ["GET", "POST", "PUT", "DELETE"];

export const STATUS_CODES: readonly StatusCode[] = [200, 201, 404, 400];

export interface Order {
  method: Method;
  resource: Resource;
  status: StatusCode;
  bowlsBefore: number;
  bowlsAfter: number;
  note: string;
}

export const ORDERS: readonly Order[] = [
  {
    method: "GET",
    resource: "/books/1",
    status: 200,
    bowlsBefore: 0,
    bowlsAfter: 0,
    note: "safe · tray unchanged",
  },
  {
    method: "POST",
    resource: "/books",
    status: 201,
    bowlsBefore: 0,
    bowlsAfter: 1,
    note: "created · bowl 1",
  },
  {
    method: "POST",
    resource: "/books",
    status: 201,
    bowlsBefore: 1,
    bowlsAfter: 2,
    note: "not idempotent · bowl 2",
  },
  {
    method: "DELETE",
    resource: "/books/1",
    status: 200,
    bowlsBefore: 2,
    bowlsAfter: 0,
    note: "idempotent · tray clears",
  },
  {
    method: "GET",
    resource: "/books/99",
    status: 404,
    bowlsBefore: 0,
    bowlsAfter: 0,
    note: "not found",
  },
];

export const orderAt = (index: number): Order =>
  ORDERS[((index % ORDERS.length) + ORDERS.length) % ORDERS.length];

export const resourceIndex = (resource: Resource) =>
  RESOURCES.indexOf(resource);

export const methodIndex = (method: Method) => METHODS.indexOf(method);

export const statusIndex = (status: StatusCode) => STATUS_CODES.indexOf(status);

// One order's cycle in seconds.
export const T = {
  toStamp: 0.7, // ticket carriage slides under the active method plunger
  stamp: 0.85, // plunger presses down onto the ticket and lifts
  toWindow: 1.0, // stamped ticket rides the pass rail to the kitchen window
  serve: 0.85, // kitchen lights the status lamp and updates the dish tray
  back: 0.9, // status puck returns along the pass rail
  hold: 0.8, // brief pause before the next order
};

export const STAMP_AT = T.toStamp;
export const STAMP_DONE = STAMP_AT + T.stamp;
export const WINDOW_AT = STAMP_DONE + T.toWindow;
export const SERVE_DONE = WINDOW_AT + T.serve;
export const BACK_DONE = SERVE_DONE + T.back;
export const CYCLE = BACK_DONE + T.hold;

export function readoutOf(index: number, t: number): string {
  const order = orderAt(index);
  const req = `${order.method} ${order.resource}`;
  if (t < STAMP_DONE) return `${req} · stamping method`;
  if (t < WINDOW_AT) return `${req} · sliding to kitchen`;
  return `${req} → ${order.status} · ${order.note}`;
}
