// Protocol desk timing and state model for Lesson 2 (HTTP and protocols).
// Drives the TCP three-way handshake latches, TLS wax-seal press,
// HTTP/2 multiplexed vs HTTP/1.1 single-file chutes, and UDP open bypass.

export type HttpMode = "h2" | "h1";

export const LATCHES = ["SYN", "SYN-ACK", "ACK"] as const;
export const CHANNELS = ["CSS", "JS", "IMG"] as const;

export const T = {
  tcp: 2.1,
  tlsIn: 0.85,
  tlsStamp: 0.95,
  tlsOut: 0.8,
  httpH2: 2.1,
  httpH1: 3.1,
  udp: 1.0,
  gap: 0.5,
} as const;

export const TCP_END = T.tcp;
export const TLS_IN_END = TCP_END + T.tlsIn;
export const TLS_STAMP_END = TLS_IN_END + T.tlsStamp;
export const TLS_OUT_END = TLS_STAMP_END + T.tlsOut;

export function httpDuration(mode: HttpMode) {
  return mode === "h2" ? T.httpH2 : T.httpH1;
}

export function httpEnd(mode: HttpMode) {
  return TLS_OUT_END + httpDuration(mode);
}

export function udpEnd(mode: HttpMode) {
  return httpEnd(mode) + T.udp;
}

export function cycleDuration(mode: HttpMode) {
  return udpEnd(mode) + T.gap;
}

/** Time stamps (in seconds) where each clickable stage begins. */
export function stageStarts(mode: HttpMode): [number, number, number, number] {
  return [0, TCP_END, TLS_OUT_END, httpEnd(mode)];
}

/** Advance to the next stage, toggling between HTTP/2 and HTTP/1.1 at wrap. */
export function nextStage(mode: HttpMode, t: number): { mode: HttpMode; t: number } {
  const starts = stageStarts(mode);
  const next = starts.find((s) => s > t + 0.08);
  if (next !== undefined) return { mode, t: next };
  return { mode: mode === "h2" ? "h1" : "h2", t: 0 };
}

export function readoutOf(mode: HttpMode, t: number): string {
  if (t < TCP_END) {
    if (t < 0.7) return "TCP 1/3 · SYN latch down";
    if (t < 1.4) return "TCP 2/3 · SYN-ACK latch down";
    return "TCP 3/3 · ACK latched, line open";
  }
  if (t < TLS_IN_END) return "TLS · slip entering seal press";
  if (t < TLS_STAMP_END) return "TLS · stamping raised wax seal";
  if (t < TLS_OUT_END) return "TLS · sealed slip to manifold";
  const hEnd = httpEnd(mode);
  if (t < hEnd) {
    if (mode === "h2") return "HTTP/2 · CSS, JS, IMG in parallel";
    const frac = (t - TLS_OUT_END) / T.httpH1;
    const active = frac < 0.34 ? "CSS" : frac < 0.67 ? "JS" : "IMG";
    return `HTTP/1.1 · single lane (${active})`;
  }
  if (t < udpEnd(mode)) return "UDP · open chute, no handshake";
  return mode === "h2"
    ? "HTTP/2 cycle complete"
    : "HTTP/1.1 cycle complete";
}
