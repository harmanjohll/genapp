/* The "How to use" clips. Each step is both a caption in the video and a line under it on the page.
   To change a clip: edit its steps here, adjust its actions in record.js, and record again (see README). */
window.CLIPS = [
  {
    id: 'getting-around', title: 'Getting around', role: 'programme lead',
    summary: 'What the dashboard shows, and how to switch between the lead and a coach.',
    steps: [
      'The dashboard opens first: students, this week\'s training, the next competition and attendance.',
      'Needs attention lists what to act on: unmarked sessions, low attendance and deadlines.',
      'This week at a glance shows every team\'s sessions. Click one for details.',
      'Further down: headcount by sport, school and level, and recent changes by everyone.',
      'Viewing as shows the app as a coach would see it. Coaches see only their own teams.',
      'The sidebar takes you to each part of the app.',
    ],
  },
  {
    id: 'roster', title: 'Roster and the February intake', role: 'programme lead',
    summary: 'Find a student, update their record, and add the new intake each February.',
    steps: [
      'Roster lists every student. Filter by sport, division, school, level or status.',
      'Click a student to see their record, attendance, contacts and competitions.',
      'Edit changes school, level, team, status or role. Give a reason for probation.',
      'Each February, open February intake, pick the team and paste one student per line.',
      'The preview checks every line. Add them and they join the roster.',
    ],
  },
  {
    id: 'calendar', title: 'Training calendar', role: 'programme lead or coach',
    summary: 'Read a team\'s calendar by week or month, cancel a session, and add one.',
    steps: [
      'Week view shows each day by the hour, for every team.',
      'Pick a team to see only its calendar. Water Polo B and C have separate ones.',
      'Click a session to open it. To cancel, give a reason and press Cancel session.',
      'Click an empty time to add a session. Set Repeat weekly to add a run of them.',
      'Add special day covers leadership training, bonding days, camps and briefings.',
      'Month view shows the whole month. Calendar file puts it on students\' phones.',
    ],
  },
  {
    id: 'attendance', title: 'Marking attendance', role: 'coach',
    summary: 'A coach marks a session, then checks who is falling below the threshold.',
    steps: [
      'Coaches mark attendance. Here, Coach Harpreet Singh opens Attendance.',
      'Sessions not yet marked show in red. Pick one.',
      'Press All present, then change anyone who was late, excused or absent.',
      'Save. The session turns green and stops being flagged.',
      'Summary and flags shows every student\'s rate. Below the threshold shows in red.',
    ],
  },
  {
    id: 'competitions', title: 'Competitions: flow board, squads and letters', role: 'programme lead or coach',
    summary: 'Move each event through its preparation, pick a squad, enter scores and send excusal letters.',
    steps: [
      'Competitions opens on the flow board: planning, paperwork, squad and letters, ready, competing, results.',
      'Drag a card to the next column as work gets done, or open it and tick items off.',
      'Calendar shows the same events by date. List shows them as cards.',
      'Open a competition to see its dates, venue, division and squad.',
      'Tick students in or out of the squad. Anyone on probation is marked.',
      'Enter the score after each match; the result fills in.',
      'The excusal list groups the squad by school. Letter opens a ready letter for each principal.',
    ],
  },
  {
    id: 'results', title: 'Results and achievements', role: 'programme lead',
    summary: 'Record awards and colours, and print a summary for management.',
    steps: [
      'Achievements lists every placing, award, colours and selection.',
      'Placings come in from competition results on their own. Add the rest here.',
      'Competition results shows each event\'s record and placing.',
      'Reports gives a one page summary for management, ready to print.',
    ],
  },
  {
    id: 'admin', title: 'Key dates, contacts and budget', role: 'programme lead',
    summary: 'Keep on top of deadlines, find the right person, and track spending.',
    steps: [
      'Key dates opens as a board: to do, in progress and done. Late items show in red.',
      'Drag a card as work moves along. Calendar shows the same dates by month.',
      'Contacts: type a student\'s name to get their coach, school mentor and principal.',
      'Budget shows spending by sport against the year\'s allocation.',
      'Procurement has a board too: drag an ITQ along, or open it to tick steps and set dates.',
    ],
  },
  {
    id: 'settings', title: 'Themes, sharing and settings', role: 'anyone',
    summary: 'Choose a look, add teams or schools, and see who changed what.',
    steps: [
      'In Settings, pick one of four themes. Your choice does not change anyone else\'s.',
      'Add a sport, team or school here. A new team gets its weekly sessions.',
      'Everyone shares one copy of the data. Recent changes shows who did what, and when.',
      'Export saves all the data to one file, ready to load into the real system.',
    ],
  },
];
