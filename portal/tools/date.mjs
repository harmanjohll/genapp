/* For a test only: this program believes that it is another moment, and its clock runs on from there. No file of the app is changed.
     NODE_OPTIONS="--import=/workspace/move/date.mjs" PRETEND=2027-01-12T10:05:00+08:00 npm run dev
   Never use it for a build, and never for the published app. */
const Real = Date, start = Real.now(), from = Real.parse(process.env.PRETEND ?? ''), now = () => Number.isNaN(from) ? Real.now() : from + Real.now() - start;
globalThis.Date = new Proxy(Real, { construct: (t, a, n) => Reflect.construct(t, a.length ? a : [now()], n), apply: () => new Real(now()).toString(), get: (t, k) => k === 'now' ? now : Reflect.get(t, k) });
