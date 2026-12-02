/* Sports Desk: date helpers and the demo dataset.
   Everything here is made up apart from public venue and association names.
   In Spaceship, replace buildSeed() with the real tables; the shapes are documented in README.md. */

const D = {
  parse(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); },
  iso(dt) { return dt.toISOString().slice(0, 10); },
  add(iso, n) { const t = D.parse(iso); t.setUTCDate(t.getUTCDate() + n); return D.iso(t); },
  dow(iso) { return D.parse(iso).getUTCDay(); },            // 0 Sun .. 6 Sat
  diff(a, b) { return Math.round((D.parse(b) - D.parse(a)) / 864e5); }, // days from a to b
  monday(iso) { const w = D.dow(iso); return D.add(iso, w === 0 ? -6 : 1 - w); },
  range(a, b) { const out = []; for (let d = a; d <= b; d = D.add(d, 1)) out.push(d); return out; },
  MON: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  MONTH: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  DAY: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  fmt(iso, withDay) {
    if (!iso) return '';
    const t = D.parse(iso);
    const s = `${t.getUTCDate()} ${D.MON[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
    return withDay ? `${D.DAY[t.getUTCDay()]} ${s}` : s;
  },
  short(iso) { const t = D.parse(iso); return `${t.getUTCDate()} ${D.MON[t.getUTCMonth()]}`; },
  span(a, b) {
    if (!b || a === b) return D.fmt(a);
    const A = D.parse(a), B = D.parse(b);
    if (A.getUTCFullYear() === B.getUTCFullYear()) return `${D.short(a)} to ${D.fmt(b)}`;
    return `${D.fmt(a)} to ${D.fmt(b)}`;
  },
};

function buildSeed() {
  let s = 20270222;
  const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  let n = 0; const id = p => p + (++n).toString(36);

  /* ---------- reference data ---------- */
  const schools = [
    { id: 'ags', name: 'Ashgrove Secondary School', short: 'Ashgrove' },
    { id: 'kvs', name: 'Kallang Vale Secondary School', short: 'Kallang Vale' },
    { id: 'srs', name: 'Serangoon Ridge Secondary School', short: 'Serangoon Ridge' },
    { id: 'tcs', name: 'Tampines Crest Secondary School', short: 'Tampines Crest' },
    { id: 'bgs', name: 'Bishan Grove Secondary School', short: 'Bishan Grove' },
    { id: 'mbs', name: 'Marine Bay Secondary School', short: 'Marine Bay' },
  ];
  // Sport order fixes each sport's colour slot; never reorder, only append.
  const sports = [
    { id: 'wp', name: 'Water Polo', short: 'WP', format: 'team' },
    { id: 'hk', name: 'Hockey', short: 'HKY', format: 'team' },
    { id: 'cn', name: 'Canoeing', short: 'CAN', format: 'individual' },
    { id: 'at', name: 'Athletics', short: 'ATH', format: 'individual' },
    { id: 'bd', name: 'Badminton', short: 'BAD', format: 'team' },
    { id: 'fb', name: 'Floorball', short: 'FLB', format: 'team' },
    { id: 'nb', name: 'Netball', short: 'NET', format: 'team' },
  ];

  /* ---------- contacts ---------- */
  const people = [];
  const person = (o) => { const p = { id: id('p'), phone: `+65 ${8000 + Math.floor(rnd() * 1999)} ${1000 + Math.floor(rnd() * 8999)}`, ...o }; p.email = p.email || p.name.toLowerCase().replace(/^(mr|ms|mdm|dr|mrs) /, '').replace(/[^a-z ]/g, '').trim().replace(/ +/g, '.') + '@example.org'; people.push(p); return p; };
  const coach = {
    wp: person({ role: 'coach', name: 'Daniel Koh', title: 'Head Coach, Water Polo', org: 'AquaPro Coaching (vendor)', sport: 'wp' }),
    hk: person({ role: 'coach', name: 'Harpreet Singh', title: 'Head Coach, Hockey', org: 'StickWork Academy (vendor)', sport: 'hk' }),
    cn: person({ role: 'coach', name: 'Melissa Tan', title: 'Coach, Canoeing', org: 'Paddle Lab (vendor)', sport: 'cn' }),
    at: person({ role: 'coach', name: 'Rizal Hamid', title: 'Coach, Athletics', org: 'Stride Athletics (vendor)', sport: 'at' }),
    bd: person({ role: 'coach', name: 'Grace Lim', title: 'Coach, Badminton', org: 'Shuttle Pro (vendor)', sport: 'bd' }),
    fb: person({ role: 'coach', name: 'Jonas Eriksson', title: 'Coach, Floorball', org: 'Floorball Works (vendor)', sport: 'fb' }),
    nb: person({ role: 'coach', name: 'Priya Ramasamy', title: 'Coach, Netball', org: 'Centre Court Netball (vendor)', sport: 'nb' }),
  };
  person({ role: 'coach', name: 'Aaron Chua', title: 'Assistant Coach, Water Polo C Div', org: 'AquaPro Coaching (vendor)', sport: 'wp' });
  const tic = person({ role: 'staff', name: 'Mr Lionel Ng', title: 'Programme Lead (Teacher in charge)', org: 'Ashgrove Secondary School' });
  person({ role: 'staff', name: 'Ms Farah Aziz', title: 'Programme Executive (admin, budget)', org: 'Ashgrove Secondary School' });
  const mentorNames = ['Mr Kenneth Yeo', 'Ms Joanne Ho', 'Mr Suresh Kumar', 'Mdm Rosnah Ali', 'Ms Vivian Teo', 'Mr Bryan Low'];
  const principalNames = ['Dr Adeline Wee', 'Mr Gabriel Sim', 'Mrs Lakshmi Iyer', 'Mr Hafiz Rahman', 'Ms Cheryl Goh', 'Mr Edwin Lau'];
  schools.forEach((sc, i) => {
    sc.mentor = person({ role: 'mentor', name: mentorNames[i], title: 'School Mentor', org: sc.name, school: sc.id }).id;
    sc.principal = person({ role: 'principal', name: principalNames[i], title: 'Principal', org: sc.name, school: sc.id }).id;
  });
  person({ role: 'sportsg', name: 'Ms Tricia Png', title: 'NSG Secretariat, School Sports', org: 'Sport Singapore' });
  person({ role: 'sportsg', name: 'Mr Wilson Chee', title: 'Facility Bookings, ActiveSG venues', org: 'Sport Singapore' });
  const nsa = { wp: 'Singapore Aquatics', hk: 'Singapore Hockey Federation', cn: 'Singapore Canoe Federation', at: 'Singapore Athletics', bd: 'Singapore Badminton Association', fb: 'Floorball Singapore', nb: 'Netball Singapore' };
  const nsaNames = ['Mr Calvin Ong', 'Ms Deepa Nair', 'Mr Marcus Lee', 'Ms Nur Hidayah', 'Mr Terence Yap', 'Ms Elena Chew', 'Mr Faizal Osman'];
  sports.forEach((sp, i) => person({ role: 'nsa', name: nsaNames[i], title: 'Youth Development Manager', org: nsa[sp.id], sport: sp.id }));

  /* ---------- teams: one calendar each ---------- */
  const T = (o) => ({ ...o, coach: coach[o.sport].id });
  const teams = [
    T({ id: 'wp-b', sport: 'wp', div: 'B', gender: 'Boys', days: [1, 3, 5], start: '15:30', end: '18:30', venue: 'Our Tampines Hub, competition pool', holidayTraining: true }),
    T({ id: 'wp-c', sport: 'wp', div: 'C', gender: 'Boys', days: [2, 4], start: '15:30', end: '18:00', venue: 'Toa Payoh Swimming Complex' }),
    T({ id: 'hk-b', sport: 'hk', div: 'B', gender: 'Boys', days: [1, 3, 5], start: '15:30', end: '18:00', venue: 'Sengkang Hockey Stadium', holidayTraining: true }),
    T({ id: 'hk-c', sport: 'hk', div: 'C', gender: 'Girls', days: [2, 4], start: '15:30', end: '17:30', venue: 'Sengkang Hockey Stadium' }),
    T({ id: 'cn-b', sport: 'cn', div: 'B', gender: 'Mixed', days: [2, 6], start: '15:00', end: '17:30', venue: 'Kallang Water Sports Centre' }),
    T({ id: 'cn-c', sport: 'cn', div: 'C', gender: 'Mixed', days: [3, 6], start: '15:00', end: '17:00', venue: 'Kallang Water Sports Centre' }),
    T({ id: 'at-b', sport: 'at', div: 'B', gender: 'Mixed', days: [1, 3, 5], start: '16:00', end: '18:30', venue: 'Bishan Stadium', holidayTraining: true }),
    T({ id: 'at-c', sport: 'at', div: 'C', gender: 'Mixed', days: [2, 4], start: '16:00', end: '18:00', venue: 'Bishan Stadium' }),
    T({ id: 'bd-b', sport: 'bd', div: 'B', gender: 'Girls', days: [2, 4], start: '15:30', end: '17:30', venue: 'Ashgrove Secondary School, sports hall' }),
    T({ id: 'fb-c', sport: 'fb', div: 'C', gender: 'Boys', days: [1, 4], start: '15:30', end: '17:30', venue: 'Bishan Sports Hall' }),
    T({ id: 'nb-b', sport: 'nb', div: 'B', gender: 'Girls', days: [3, 5], start: '15:30', end: '17:30', venue: 'Ashgrove Secondary School, sports hall' }),
  ];

  /* ---------- calendar of the year (dummy; replace with MOE's 2027 calendar) ---------- */
  const holidays = [
    { date: '2027-01-01', name: "New Year's Day" },
    { date: '2027-02-06', name: 'Chinese New Year' }, { date: '2027-02-07', name: 'Chinese New Year' },
    { date: '2027-02-08', name: 'Chinese New Year (in lieu)' },
    { date: '2027-03-10', name: 'Hari Raya Puasa' },
    { date: '2027-03-26', name: 'Good Friday' },
    { date: '2027-05-01', name: 'Labour Day' },
    { date: '2027-05-17', name: 'Hari Raya Haji' },
    { date: '2027-05-20', name: 'Vesak Day' },
    { date: '2027-07-02', name: 'Youth Day (school holiday)' },
    { date: '2027-08-09', name: 'National Day' },
    { date: '2027-09-03', name: "Teachers' Day (school holiday)" },
    { date: '2027-10-08', name: "Children's Day (school holiday)" },
    { date: '2027-10-28', name: 'Deepavali' },
    { date: '2027-12-25', name: 'Christmas Day' },
  ];
  const periods = [
    { start: '2027-03-13', end: '2027-03-21', name: 'March holidays', kind: 'break' },
    { start: '2027-05-04', end: '2027-05-14', name: 'Mid year exams', kind: 'exam' },
    { start: '2027-05-29', end: '2027-06-27', name: 'June holidays', kind: 'break' },
    { start: '2027-09-04', end: '2027-09-12', name: 'September holidays', kind: 'break' },
    { start: '2027-10-04', end: '2027-10-15', name: 'End of year exams', kind: 'exam' },
    { start: '2027-11-20', end: '2027-12-31', name: 'Year end holidays', kind: 'break' },
  ];
  const terms = [
    { name: 'Term 1', start: '2027-01-04', end: '2027-03-12' },
    { name: 'Term 2', start: '2027-03-22', end: '2027-05-28' },
    { name: 'Term 3', start: '2027-06-28', end: '2027-09-03' },
    { name: 'Term 4', start: '2027-09-13', end: '2027-11-19' },
  ];
  const isPH = d => holidays.some(h => h.date === d);
  const inPeriod = (d, kind) => periods.some(p => p.kind === kind && d >= p.start && d <= p.end);

  /* ---------- competitions (dates first: training skips match days) ---------- */
  const opp = ['Northvale Sec', 'Hillcrest Sec', 'Pasir Lake Sec', 'Riverside Sec', 'Westwood Sec', 'Eastbrook Sec', 'Sunridge Sec', 'Lakeview Sec'];
  const comps = [
    { id: 'c-wpb-nsg', name: 'NSG Water Polo B Division', series: 'NSG', team: 'wp-b', start: '2027-03-25', end: '2027-04-09', venue: 'Our Tampines Hub',
      fixtures: [['2027-03-25', 'Pool A', 'Northvale Sec'], ['2027-03-27', 'Pool A', 'Riverside Sec'], ['2027-03-30', 'Pool A', 'Sunridge Sec'], ['2027-04-02', 'Quarterfinal', 'TBC'], ['2027-04-06', 'Semifinal', 'TBC'], ['2027-04-09', 'Final / 3rd place', 'TBC']] },
    { id: 'c-wpc-nsg', name: 'NSG Water Polo C Division', series: 'NSG', team: 'wp-c', start: '2027-04-13', end: '2027-04-23', venue: 'Toa Payoh Swimming Complex',
      fixtures: [['2027-04-13', 'Pool B', 'Westwood Sec'], ['2027-04-15', 'Pool B', 'Lakeview Sec'], ['2027-04-20', 'Quarterfinal', 'TBC'], ['2027-04-23', 'Semifinal and final', 'TBC']] },
    { id: 'c-hkb-nsg', name: 'NSG Hockey B Division Boys', series: 'NSG', team: 'hk-b', start: '2027-04-05', end: '2027-04-30', venue: 'Sengkang Hockey Stadium',
      fixtures: [['2027-04-05', 'Group', 'Hillcrest Sec'], ['2027-04-08', 'Group', 'Eastbrook Sec'], ['2027-04-14', 'Group', 'Pasir Lake Sec'], ['2027-04-22', 'Quarterfinal', 'TBC'], ['2027-04-30', 'Semifinal and final', 'TBC']] },
    { id: 'c-hkc-nsg', name: 'NSG Hockey C Division Girls', series: 'NSG', team: 'hk-c', start: '2027-04-19', end: '2027-04-30', venue: 'Sengkang Hockey Stadium',
      fixtures: [['2027-04-19', 'Group', 'Sunridge Sec'], ['2027-04-21', 'Group', 'Northvale Sec'], ['2027-04-27', 'Quarterfinal', 'TBC']] },
    { id: 'c-atb-nsg', name: 'NSG Track and Field B Division', series: 'NSG', team: 'at-b', start: '2027-03-29', end: '2027-04-08', venue: 'Bishan Stadium' },
    { id: 'c-atc-nsg', name: 'NSG Track and Field C Division', series: 'NSG', team: 'at-c', start: '2027-04-12', end: '2027-04-16', venue: 'Bishan Stadium' },
    { id: 'c-fbc-nsg', name: 'NSG Floorball C Division Boys', series: 'NSG', team: 'fb-c', start: '2027-04-26', end: '2027-05-03', venue: 'Bishan Sports Hall',
      fixtures: [['2027-04-26', 'Group', 'Eastbrook Sec'], ['2027-04-29', 'Group', 'Westwood Sec'], ['2027-05-03', 'Knockout', 'TBC']] },
    { id: 'c-cn-nsg', name: 'NSG Canoeing (B and C Division)', series: 'NSG', team: 'cn-b', teams: ['cn-b', 'cn-c'], start: '2027-07-21', end: '2027-07-23', venue: 'Kallang Water Sports Centre' },
    { id: 'c-cn-scf', name: 'Junior Sprint Regatta', series: 'NSA', team: 'cn-b', teams: ['cn-b', 'cn-c'], start: '2027-08-14', end: '2027-08-14', venue: 'Kallang Water Sports Centre' },
    // past events, with results
    { id: 'c-wp-inv', name: 'Eastern Invitational Water Polo', series: 'Invitational', team: 'wp-b', start: '2027-01-30', end: '2027-01-31', venue: 'Our Tampines Hub', placing: '2nd',
      fixtures: [['2027-01-30', 'Group', 'Hillcrest Sec', 9, 4], ['2027-01-30', 'Group', 'Eastbrook Sec', 7, 7], ['2027-01-31', 'Semifinal', 'Pasir Lake Sec', 8, 6], ['2027-01-31', 'Final', 'Northvale Sec', 5, 8]] },
    { id: 'c-bd-nsg', name: 'NSG Badminton B Division Girls', series: 'NSG', team: 'bd-b', start: '2027-01-12', end: '2027-01-22', venue: 'Bishan Sports Hall', placing: '3rd',
      fixtures: [['2027-01-12', 'Group', 'Lakeview Sec', 3, 0], ['2027-01-14', 'Group', 'Sunridge Sec', 3, 2], ['2027-01-19', 'Quarterfinal', 'Riverside Sec', 3, 1], ['2027-01-21', 'Semifinal', 'Westwood Sec', 1, 3], ['2027-01-22', '3rd place', 'Hillcrest Sec', 3, 2]] },
    { id: 'c-nb-nsg', name: 'NSG Netball B Division Girls', series: 'NSG', team: 'nb-b', start: '2027-02-01', end: '2027-02-19', venue: 'OCBC Arena', placing: 'Quarterfinalist',
      fixtures: [['2027-02-01', 'Group', 'Eastbrook Sec', 31, 18], ['2027-02-04', 'Group', 'Pasir Lake Sec', 24, 22], ['2027-02-11', 'Quarterfinal', 'Northvale Sec', 19, 27]] },
    { id: 'c-hk-friendly', name: 'Pre season friendly', series: 'Friendly', team: 'hk-b', start: '2027-02-13', end: '2027-02-13', venue: 'Sengkang Hockey Stadium', placing: 'Won',
      fixtures: [['2027-02-13', 'Friendly', 'Westwood Sec', 3, 1]] },
    { id: 'c-at-tt', name: 'Combined Schools Time Trial', series: 'Invitational', team: 'at-b', teams: ['at-b', 'at-c'], start: '2027-02-27', end: '2027-02-27', venue: 'Bishan Stadium' },
    { id: 'c-cn-tt', name: 'Paddle Lab Winter Series, race 1', series: 'Invitational', team: 'cn-b', teams: ['cn-b', 'cn-c'], start: '2027-03-06', end: '2027-03-06', venue: 'Kallang Water Sports Centre' },
  ];
  comps.forEach(c => {
    c.teams = c.teams || [c.team];
    c.placing = c.placing || '';
    c.fixtures = (c.fixtures || []).map(([date, stage, opponent, us, them]) => ({ id: id('f'), date, stage, opponent, us: us ?? '', them: them ?? '' }));
    c.entries = [];
    c.squad = [];
  });
  // preparation checklist; drives the competitions board (squad picked is worked out from the squad itself)
  const prepNow = { 'c-wpb-nsg': [1, 1, 1, 0], 'c-hkb-nsg': [1, 1, 0, 0], 'c-atb-nsg': [1, 0, 0, 0], 'c-wpc-nsg': [1, 1, 0, 0], 'c-hkc-nsg': [1, 0, 0, 0], 'c-atc-nsg': [1, 0, 0, 0], 'c-fbc-nsg': [1, 0, 0, 0], 'c-cn-nsg': [0, 0, 0, 0], 'c-cn-scf': [0, 0, 0, 0] };
  comps.forEach(c => { const v = prepNow[c.id] || [1, 1, 1, 1]; c.prep = { entry: !!v[0], pes: !!v[1], clearance: !!v[2], letters: !!v[3] }; });
  const matchDays = {};
  comps.forEach(c => c.teams.forEach(t => { (matchDays[t] = matchDays[t] || new Set()); if (c.fixtures.length) c.fixtures.forEach(f => matchDays[t].add(f.date)); else D.range(c.start, c.end).forEach(d => D.dow(d) !== 0 && matchDays[t].add(d)); }));

  /* ---------- students ---------- */
  const NM = {
    cs: ['Tan', 'Lim', 'Lee', 'Ng', 'Ong', 'Wong', 'Goh', 'Chua', 'Teo', 'Koh', 'Chan', 'Yeo', 'Sim', 'Low', 'Ho', 'Toh', 'Seah', 'Quek'],
    cb: ['Wei Jie', 'Jun Hao', 'Zhi Hao', 'Kai Xiang', 'Yi Heng', 'Jia Le', 'Rui En', 'Zheng Yang', 'Shun Feng', 'Hao Ran'],
    cg: ['Hui Min', 'Xin Yi', 'Jia Hui', 'Yu Xuan', 'Kai Lin', 'Shu Ting', 'En Qi', 'Wen Xin', 'Le Xuan', 'Si Min'],
    eb: ['Ethan', 'Ryan', 'Jayden', 'Marcus', 'Darren', 'Nathan', 'Caleb', 'Lucas'],
    eg: ['Chloe', 'Rachel', 'Sophia', 'Kaylee', 'Ashley', 'Megan', 'Isabel', 'Natalie'],
    mb: ['Muhammad Irfan', 'Ahmad Danial', 'Haziq', 'Aqil', 'Syafiq', 'Firdaus', 'Imran', 'Adam', 'Hakim'],
    mg: ['Nur Aisyah', 'Nur Insyirah', 'Alya', 'Qistina', 'Syahirah', 'Nadhirah', 'Aqilah', 'Iman'],
    mf: ['Rahman', 'Ismail', 'Osman', 'Hassan', 'Yusof', 'Salleh', 'Kassim'],
    ib: ['Arjun', 'Rahul', 'Karthik', 'Vikram', 'Darshan', 'Pranav', 'Rohan', 'Aditya'],
    ig: ['Priya', 'Kavya', 'Divya', 'Anjali', 'Shreya', 'Meera', 'Nithya', 'Tara'],
    is: ['Pillai', 'Nair', 'Menon', 'Krishnan', 'Raj', 'Subramaniam', 'Chandran', 'Das'],
    xs: ['de Souza', 'Pereira', 'Fernandez', 'Rodrigues', 'Oliveiro'],
  };
  const used = new Set();
  const makeName = (g) => {
    for (;;) {
      const r = rnd(), girl = g === 'F'; let nm;
      if (r < .5) nm = `${pick(NM.cs)} ${pick(girl ? NM.cg : NM.cb)}`;
      else if (r < .62) nm = `${pick(girl ? NM.eg : NM.eb)} ${pick(NM.cs)} ${pick(girl ? NM.cg : NM.cb)}`;
      else if (r < .8) nm = `${pick(girl ? NM.mg : NM.mb)} ${girl ? 'binte' : 'bin'} ${pick(NM.mf)}`;
      else if (r < .95) nm = `${pick(girl ? NM.ig : NM.ib)} ${pick(NM.is)}`;
      else nm = `${pick(girl ? NM.eg : NM.eb)} ${pick(NM.xs)}`;
      if (!used.has(nm)) { used.add(nm); return nm; }
    }
  };
  const sizes = { 'wp-b': 15, 'wp-c': 14, 'hk-b': 18, 'hk-c': 16, 'cn-b': 10, 'cn-c': 9, 'at-b': 16, 'at-c': 14, 'bd-b': 10, 'fb-c': 14, 'nb-b': 12 };
  const schoolWeights = ['ags', 'ags', 'ags', 'kvs', 'kvs', 'srs', 'srs', 'tcs', 'tcs', 'tcs', 'bgs', 'mbs'];
  const students = [];
  const propensity = {};
  teams.forEach(tm => {
    for (let i = 0; i < sizes[tm.id]; i++) {
      const gender = tm.gender === 'Boys' ? 'M' : tm.gender === 'Girls' ? 'F' : (rnd() < .5 ? 'M' : 'F');
      let level;
      if (tm.div === 'C') level = rnd() < .45 ? 1 : 2;
      else level = pick([2, 3, 3, 3, 4, 4]);
      const intake = 2027 - (level - 1);
      const st = {
        id: id('s'), name: makeName(gender), gender, school: pick(schoolWeights), level, team: tm.id,
        status: 'active', statusNote: '', role: '', joined: level === 1 ? '2027-02-15' : `${intake}-02-${String(14 + Math.floor(rnd() * 10)).padStart(2, '0')}`,
        withdrawnOn: '',
      };
      if (i === 0 && tm.div === 'B') st.level = 4, st.role = 'Captain', st.joined = '2024-02-19';
      if (i === 1 && tm.div === 'B') st.role = 'Vice Captain';
      if (i === 0 && tm.div === 'C') st.level = 2, st.role = 'Captain', st.joined = '2026-02-16';
      const r = rnd();
      propensity[st.id] = .82 + rnd() * .16;
      if (!st.role && r < .09) { st.status = 'probation'; st.statusNote = pick(['Attendance below 75% in Term 1', 'Conduct: second warning, reviewed with school mentor', 'Academic watch: school asked for reduced training']); propensity[st.id] = .52 + rnd() * .2; }
      else if (!st.role && r < .14 && st.level > 1) { st.status = 'withdrawn'; st.withdrawnOn = pick(['2027-01-29', '2027-02-26', '2027-03-05']); st.statusNote = pick(['Transferred to another school', 'Medical: knee injury, cleared to rejoin next year', 'Family decision: academic focus']); }
      else if (!st.role && r < .2) propensity[st.id] = .6 + rnd() * .14; // drifting: below threshold but not yet on probation
      students.push(st);
    }
  });

  /* ---------- sessions ---------- */
  const sessions = [];
  const S = (o) => { const x = { id: id('x'), type: 'training', status: 'scheduled', note: '', kind: '', title: '', ...o }; sessions.push(x); return x; };
  const camp = D.range('2027-03-15', '2027-03-19');
  teams.forEach(tm => {
    D.range('2027-01-04', '2027-11-19').forEach(d => {
      if (!tm.days.includes(D.dow(d)) || isPH(d)) return;
      if (inPeriod(d, 'break') && !tm.holidayTraining) return;
      if (matchDays[tm.id] && matchDays[tm.id].has(d)) return;
      if (tm.id === 'wp-b' && camp.includes(d)) return;
      const x = S({ teams: [tm.id], date: d, start: tm.start, end: tm.end, venue: tm.venue });
      if (inPeriod(d, 'exam') && D.dow(d) !== 1 && !(matchDays[tm.id] && [...matchDays[tm.id]].some(m => Math.abs(D.diff(d, m)) < 10))) { x.status = 'cancelled'; x.note = 'Exam break: one session a week'; }
    });
  });
  const allTeams = teams.map(t => t.id);
  S({ type: 'special', kind: 'Leadership', title: 'Leadership training: captains and vice captains', teams: allTeams, date: '2027-01-23', start: '08:30', end: '13:00', venue: 'Ashgrove Secondary School, LT1', roleOnly: true });
  S({ type: 'special', kind: 'Bonding', title: 'Water Polo bonding day (B and C)', teams: ['wp-b', 'wp-c'], date: '2027-02-20', start: '09:00', end: '15:00', venue: 'East Coast Park, Area E' });
  S({ type: 'special', kind: 'Briefing', title: 'New intake parent briefing', teams: allTeams, date: '2027-02-27', start: '09:30', end: '11:30', venue: 'Ashgrove Secondary School, hall', noAttendance: true });
  camp.forEach(d => S({ type: 'special', kind: 'Camp', title: 'Pre NSG camp, Water Polo B', teams: ['wp-b'], date: d, start: '08:30', end: '16:30', venue: 'Our Tampines Hub, competition pool' }));
  S({ type: 'special', kind: 'Bonding', title: 'Hockey bonding day (B and C)', teams: ['hk-b', 'hk-c'], date: '2027-05-22', start: '09:00', end: '14:00', venue: 'Sengkang Riverside Park' });
  D.range('2027-06-07', '2027-06-09').forEach(d => S({ type: 'special', kind: 'Leadership', title: 'Leadership camp (all teams)', teams: allTeams, date: d, start: '08:00', end: '17:00', venue: 'Outward bound style camp, Pulau Ubin' }));
  S({ type: 'special', kind: 'Bonding', title: 'Programme sports carnival', teams: allTeams, date: '2027-07-31', start: '08:30', end: '13:00', venue: 'Bishan Stadium' });
  S({ type: 'special', kind: 'Ceremony', title: 'Colours and awards ceremony', teams: allTeams, date: '2027-10-23', start: '09:00', end: '11:30', venue: 'Ashgrove Secondary School, hall', noAttendance: true });
  const cancel = (team, date, note) => { const x = sessions.find(z => z.teams[0] === team && z.date === date && z.type === 'training'); if (x) { x.status = 'cancelled'; x.note = note; } };
  cancel('wp-c', '2027-02-02', 'Pool closed for maintenance');
  cancel('hk-b', '2027-02-17', 'Lightning risk; no wet weather venue');
  cancel('at-c', '2027-03-04', 'Coach unwell; no relief coach');
  cancel('nb-b', '2027-03-03', 'Hall booked for school event');
  cancel('hk-c', '2027-03-23', 'Pitch released to NSG matches');
  cancel('cn-b', '2027-04-06', 'Reservoir closed: water quality advisory');
  sessions.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));

  /* ---------- attendance up to the demo date ---------- */
  const today = '2027-03-22';
  const att = {};
  const onRoster = (st, x) => st.joined <= x.date && (!st.withdrawnOn || x.date < st.withdrawnOn) && x.teams.includes(st.team) && (!x.roleOnly || st.role);
  const leaveUnmarked = new Set();
  ['hk-b', 'at-b'].forEach(t => { const last = sessions.filter(x => x.teams[0] === t && x.date < today && x.status === 'scheduled').pop(); if (last) leaveUnmarked.add(last.id); });
  sessions.forEach(x => {
    if (x.date >= today || x.status !== 'scheduled' || x.noAttendance || leaveUnmarked.has(x.id)) return;
    const m = {};
    students.forEach(st => {
      if (!onRoster(st, x)) return;
      const r = rnd(), p = propensity[st.id];
      m[st.id] = r < p ? (rnd() < .08 ? 'L' : 'P') : (rnd() < .3 ? 'E' : 'A');
    });
    att[x.id] = m;
  });

  /* ---------- squads and results ---------- */
  const rosterOf = t => students.filter(st => st.team === t && st.status !== 'withdrawn');
  comps.forEach(c => {
    const pool = c.teams.flatMap(rosterOf).filter(st => st.joined <= c.start);
    const cap = { wp: 13, hk: 16, bd: 8, fb: 14, nb: 12, cn: 99, at: 99 }[c.team.slice(0, 2)];
    c.squad = pool.filter(st => st.status === 'active').slice(0, cap).map(st => st.id);
  });
  const individual = {
    'c-at-tt': ['100m', '200m', '400m', '800m', '1500m', 'Long jump', 'High jump', 'Shot put'],
    'c-cn-tt': ['K1 200m', 'K1 500m', 'C1 200m', 'K2 500m'],
  };
  Object.entries(individual).forEach(([cid, events]) => {
    const c = comps.find(z => z.id === cid);
    c.squad.forEach((sid, i) => {
      const ev = events[i % events.length];
      const placing = rnd() < .35 ? 1 + Math.floor(rnd() * 3) : 4 + Math.floor(rnd() * 6);
      const mark = /jump|put/i.test(ev) ? `${(rnd() * 3 + (ev === 'Shot put' ? 8 : ev === 'High jump' ? 1.2 : 4.5)).toFixed(2)} m`
        : ev.startsWith('K') || ev.startsWith('C') ? `${Math.floor(45 + rnd() * 90)}.${String(Math.floor(rnd() * 100)).padStart(2, '0')} s`
        : `${(Number(ev.replace('m', '')) / 7.2 + rnd() * 4).toFixed(2)} s`;
      c.entries.push({ id: id('e'), student: sid, event: ev, mark, placing: String(placing) });
    });
  });

  /* ---------- awards, colours, selections ---------- */
  const awards = [];
  const A = (st, type, title, event, date, level) => st && awards.push({ id: id('a'), student: st.id, type, title, event, date, level });
  const by = (t, k = 0) => students.filter(st => st.team === t && st.status !== 'withdrawn')[k];
  A(by('wp-b'), 'Award', 'Most Valuable Player', 'Eastern Invitational Water Polo', '2027-01-31', 'Zonal');
  A(by('wp-b', 3), 'Award', 'Best Goalkeeper', 'Eastern Invitational Water Polo', '2027-01-31', 'Zonal');
  A(by('wp-b'), 'Selection', 'Singapore U16 Water Polo development squad', 'Singapore Aquatics', '2027-02-10', 'National');
  A(by('bd-b', 1), 'Award', 'Best Doubles Pair (with team mate)', 'NSG Badminton B Division Girls', '2027-01-22', 'National');
  A(by('nb-b', 2), 'Award', 'Sportsmanship Award', 'NSG Netball B Division Girls', '2027-02-19', 'National');
  A(by('cn-b', 1), 'Selection', 'Singapore Canoe Federation youth training squad', 'Singapore Canoe Federation', '2027-03-01', 'National');
  ['wp-b', 'hk-b', 'at-b', 'bd-b', 'nb-b', 'cn-b'].forEach((t, i) => {
    A(by(t, 0), 'Colours', 'Full Colours', 'Colours and awards 2026', '2026-10-24', 'School');
    A(by(t, 1), 'Colours', 'Half Colours', 'Colours and awards 2026', '2026-10-24', 'School');
    if (i % 2 === 0) A(by(t, 2), 'Colours', 'Half Colours', 'Colours and awards 2026', '2026-10-24', 'School');
  });
  A(by('hk-c', 4), 'Award', 'Most Improved Player, Term 1', 'Hockey C Division', '2027-03-12', 'School');

  /* ---------- key dates and deadlines ---------- */
  const deadlines = [];
  const K = (date, type, title, sport, done, note = '', status) => deadlines.push({ id: id('k'), date, type, title, sport, done, status: status || (done ? 'done' : 'todo'), note, owner: tic.id });
  K('2026-12-18', 'Application', 'NSG 2027 team registration closes (all sports)', '', true);
  K('2027-01-08', 'Clearance', 'Medical clearance forms: returning athletes', '', true);
  K('2027-02-03', 'Try out', 'Sec 1 try outs (all sports), 3 to 6 Feb', '', true);
  K('2027-02-12', 'Intake', 'Add Feb 2027 intake to roster', '', true);
  K('2027-02-26', 'Ballot', 'NSG Water Polo fixture ballot', 'wp', true);
  K('2027-03-05', 'PES', 'PES submission: Water Polo B Division', 'wp', true);
  K('2027-03-12', 'PES', 'PES submission: Hockey B Division', 'hk', true);
  K('2027-03-19', 'PES', 'PES submission: Track and Field B Division', 'at', false, 'Two forms outstanding (Tampines Crest)', 'doing');
  K('2027-03-23', 'Excusal letter', 'Excusal letters to schools: Water Polo B NSG match days', 'wp', false, 'Three of five letters sent', 'doing');
  K('2027-03-24', 'Excusal letter', 'Excusal letters to schools: Track and Field B NSG', 'at', false);
  K('2027-03-26', 'Clearance', 'Player eligibility clearance: Hockey B Division', 'hk', false, '', 'doing');
  K('2027-03-31', 'Excusal letter', 'Excusal letters to schools: Hockey B NSG', 'hk', false);
  K('2027-04-02', 'PES', 'PES submission: Water Polo C Division', 'wp', false);
  K('2027-04-02', 'Ballot', 'NSG Floorball C fixture ballot', 'fb', false);
  K('2027-04-07', 'Excusal letter', 'Excusal letters to schools: Water Polo C NSG', 'wp', false);
  K('2027-04-09', 'PES', 'PES submission: Floorball C Division', 'fb', false);
  K('2027-05-28', 'Application', 'NSG Canoeing entries close', 'cn', false);
  K('2027-06-25', 'Clearance', 'Canoe safety certification renewals', 'cn', false);
  K('2027-08-20', 'Application', 'Colours nominations from coaches', '', false);
  K('2027-09-17', 'Clearance', 'Colours vetting by school principals', '', false);

  /* ---------- budget and procurement ---------- */
  const budget = { year: 2027, alloc: { shared: 18000, wp: 48000, hk: 36000, cn: 28000, at: 22000, bd: 15000, fb: 12000, nb: 14000 } };
  const STEPS = ['AOR approved', 'ITQ published', 'ITQ closed', 'Evaluation done', 'Award approved', 'PO issued', 'Delivered', 'Paid'];
  const proc = (sport, title, type, vendor, value, dates, doneN) => ({ id: id('q'), sport, title, type, vendor, value,
    steps: (type === 'SVP' ? ['AOR approved', 'Quotes obtained', 'PO issued', 'Delivered', 'Paid'] : STEPS).map((name, i) => ({ name, due: dates[i] || '', done: i < doneN })) });
  const procurements = [
    proc('wp', 'Water Polo coaching services 2027', 'ITQ', 'AquaPro Coaching', 32400, ['2026-10-12', '2026-10-19', '2026-11-02', '2026-11-13', '2026-11-27', '2026-12-04', '2027-11-19', '2027-11-30'], 6),
    proc('hk', 'Hockey coaching services 2027', 'ITQ', 'StickWork Academy', 24800, ['2026-10-12', '2026-10-19', '2026-11-02', '2026-11-13', '2026-11-27', '2026-12-04', '2027-11-19', '2027-11-30'], 6),
    proc('cn', 'Replacement K1 sprint boats and paddles', 'ITQ', 'Pending award', 9800, ['2027-02-01', '2027-02-08', '2027-02-22', '2027-03-12', '2027-03-26', '2027-04-02', '2027-05-14', '2027-05-31'], 3),
    proc('shared', 'NSG bus charter, Terms 1 and 2 (all sports)', 'ITQ', 'Pending award', 6500, ['2027-01-25', '2027-02-01', '2027-02-15', '2027-02-26', '2027-03-05', '2027-03-12', '2027-05-31', '2027-06-15'], 4),
    proc('shared', 'Team jerseys and warm up kit (all sports)', 'ITQ', 'Not yet called', 11200, ['2027-03-19', '2027-03-29', '2027-04-12', '2027-04-23', '2027-05-07', '2027-05-14', '2027-07-02', '2027-07-16'], 0),
    proc('at', 'Starting blocks and hurdles', 'SVP', 'Track Supplies SG', 2400, ['2027-01-15', '2027-01-22', '2027-01-29', '2027-02-26', '2027-03-12'], 5),
    proc('fb', 'Floorball sticks and goals', 'SVP', 'Floorball Works', 1850, ['2027-02-05', '2027-02-12', '2027-02-19', '2027-03-05', '2027-03-19'], 3),
  ];
  const spend = [];
  const P = (date, sport, vendor, item, amount, proc) => spend.push({ id: id('m'), date, sport, vendor, item, amount, proc: proc || '' });
  const qWp = procurements[0].id, qHk = procurements[1].id, qAt = procurements[5].id;
  ['2027-01-29', '2027-02-26'].forEach(d => { P(d, 'wp', 'AquaPro Coaching', 'Coaching fees, monthly', 2700, qWp); P(d, 'hk', 'StickWork Academy', 'Coaching fees, monthly', 2067, qHk); });
  P('2027-01-15', 'wp', 'ActiveSG', 'Pool lane booking, Term 1', 3840);
  P('2027-01-15', 'hk', 'ActiveSG', 'Pitch booking, Term 1', 4200);
  P('2027-01-20', 'bd', 'Shuttle Pro', 'Coaching fees, Term 1', 3600);
  P('2027-01-22', 'bd', 'Sports Direct SG', 'Shuttlecocks (40 tubes)', 980);
  P('2027-01-30', 'wp', 'Eastern Invitational', 'Tournament entry fee', 350);
  P('2027-02-05', 'nb', 'Centre Court Netball', 'Coaching fees, Term 1', 3900);
  P('2027-02-12', 'cn', 'Paddle Lab', 'Coaching fees, Term 1', 4800);
  P('2027-02-12', 'at', 'Stride Athletics', 'Coaching fees, Term 1', 4200);
  P('2027-02-19', 'fb', 'Floorball Works', 'Coaching fees, Term 1', 3300);
  P('2027-02-20', 'wp', 'East Coast Lagoon F&B', 'Bonding day meals', 620);
  P('2027-03-12', 'at', 'Track Supplies SG', 'Starting blocks and hurdles', 2400, qAt);
  P('2027-03-15', 'wp', 'Our Tampines Hub', 'Pre NSG camp: pool hire and meals', 2950);

  /* ---------- who changed what (a central server writes these for real) ---------- */
  const lead = tic.name, ex = people.find(p => p.title.startsWith('Programme Executive')).name;
  const activity = [
    ['2027-03-19T18:42', coach.wp.name, 'Marked attendance: Pre NSG camp, Water Polo B, 19 Mar'],
    ['2027-03-19T17:05', coach.at.name, 'Marked attendance: Athletics C Div, 18 Mar'],
    ['2027-03-19T09:30', lead, 'Ticked done: NSG Water Polo fixture ballot'],
    ['2027-03-18T16:20', ex, 'Added spending: Pre NSG camp: pool hire and meals ($2,950)'],
    ['2027-03-17T11:12', lead, 'Picked the squad: NSG Water Polo B Division (13 students)'],
    ['2027-03-12T15:48', coach.hk.name, 'Added award: Most Improved Player, Term 1'],
    ['2027-03-05T10:02', lead, 'Changed status to withdrawn: 3 students'],
    ['2027-02-16T08:55', lead, 'Added February intake: 31 students'],
  ].map(([at, by, summary], i) => ({ id: 'v' + i, at, by, summary }));

  return {
    meta: { version: 2, seeded: true },
    settings: { programme: 'Combined Schools Sports Programme', year: 2027, today, threshold: 75 },
    activity,
    schools, sports, teams, people, holidays, periods, terms, students, sessions, att, comps, awards, deadlines, budget, procurements, spend,
  };
}
