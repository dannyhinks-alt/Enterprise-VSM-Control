/** Authoritative sources cited across the KPI & Control Guide. */
export const CITE = {
  rs: 'Rother & Shook — Learning to See (Lean Enterprise Institute, 1999)',
  hs: 'Hopp & Spearman — Factory Physics (3rd ed., Waveland, 2008)',
  suri: 'Suri — Quick Response Manufacturing (1998) & The Practitioner\'s Guide to POLCA (2018)',
  toc: 'Goldratt & Cox — The Goal / Theory of Constraints (North River Press, 1984)',
  little: 'Little — A Proof for the Queuing Formula L = λW (Operations Research, 1961)',
  rein: 'Reinertsen — The Principles of Product Development Flow (Celeritas, 2009)',
  kingman: 'Kingman — The Single Server Queue in Heavy Traffic (1961)',
  smalley: 'Smalley — Creating Level Pull (Lean Enterprise Institute, 2004)',
} as const;

export interface KpiCard {
  id: string;
  group: string;
  title: string;
  what: string;
  formula: string;
  whenUse: string;
  whenNot: string;
  cites: string[];
}
