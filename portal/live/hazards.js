/* Usual hazards for a school event, to start a risk assessment with. A teacher ticks the ones that fit, then changes the words.
   How bad and how likely are left empty on purpose: only a person who knows the event can judge them.
   when: ticked for the teacher already, from what the event says about itself. */
const out = a => a.in_school !== 'yes', kind = (...k) => a => k.includes(a.kind);
export const STARTERS = [
  { key: 'bus', step: 'Bus to and from the venue', hazard: 'Road accident', injury: 'Injury to passengers', controls: 'Licensed bus company. Everyone seated, with seat belts on. A teacher at the front and one at the back. Count students on and off.', when: (a, has) => has('bus') },
  { key: 'mrt', step: 'Public bus or MRT', hazard: 'Fall, or separated from the group', injury: 'Bruises, distress', controls: 'Small groups, each with a teacher. Everyone knows the stop and the meeting point. Count before boarding and after getting off.', when: (a, has) => out(a) && !has('bus') },
  { key: 'road', step: 'Walking along and across roads', hazard: 'Hit by a vehicle', injury: 'Serious injury', controls: 'Use crossings only. One teacher in front and one behind. Walk in pairs, away from the road.' },
  { key: 'lost', step: 'Moving around the venue', hazard: 'Student separated from the group', injury: 'Distress, delay', controls: 'Each group has a named teacher. Fixed meeting point and times. Count at every stop. Students know what to do if they are lost.', when: out },
  { key: 'slip', step: 'Moving around the venue', hazard: 'Slip, trip and fall', injury: 'Bruises, sprain or fracture', controls: 'Walk, do not run. Covered shoes. Look at the place before the event. First aid kit with a teacher.', when: () => true },
  { key: 'ill', step: 'During the event', hazard: 'Student falls ill, or has a known condition', injury: 'Illness gets worse', controls: 'Ask about medical conditions in the consent form. The teacher in charge carries the details and the first aid kit. Nearest clinic and hospital are known. Parents are called at once.', when: () => true },
  { key: 'food', step: 'Meals', hazard: 'Food allergy or food poisoning', injury: 'Allergic reaction, stomach illness', controls: 'Ask about allergies in the consent form. Licensed caterer. Eat within the time stated. Wash hands first.' },
  { key: 'heat', step: 'Being outdoors', hazard: 'Heat', injury: 'Heat injury', controls: 'Water, shade and rest breaks. Check the heat stress level before and during. Students who are unwell do not take part.', when: kind('Camp', 'CCA Activity') },
  { key: 'storm', step: 'Being outdoors', hazard: 'Lightning and heavy rain', injury: 'Lightning strike, slips', controls: 'Check the lightning alert before and during. Go indoors at once. A wet weather plan is ready.', when: kind('Camp') },
  { key: 'haze', step: 'Being outdoors', hazard: 'Haze', injury: 'Breathing difficulty', controls: 'Check the PSI on the day and follow the MOE guide. Students with asthma carry their inhalers.' },
  { key: 'sport', step: 'Sports and physical activity', hazard: 'Strain, sprain or collision', injury: 'Muscle or joint injury', controls: 'Trained instructor. Warm up and cool down. Check the place and the equipment first. Proper attire.' },
  { key: 'water', step: 'Water activities', hazard: 'Drowning', injury: 'Death or serious injury', controls: 'Qualified instructors and lifeguards. Life jackets. Know who cannot swim. Nobody enters the water without permission.' },
  { key: 'high', step: 'Climbing and high elements', hazard: 'Fall from height', injury: 'Fracture or serious injury', controls: 'Certified operator and equipment. Two people check each harness and helmet. A student may say no.' },
  { key: 'tools', step: 'Tools, chemicals or hot items', hazard: 'Cut, burn or splash', injury: 'Skin or eye injury', controls: 'Briefing first. Goggles and gloves. Small groups, each with a trained adult.', when: kind('Workshop') },
  { key: 'load', step: 'Moving equipment', hazard: 'Heavy load', injury: 'Back strain, crushed fingers', controls: 'Two people to a load, or a trolley. Covered shoes. Clear the way first.' },
  { key: 'night', step: 'Staying overnight', hazard: 'A student leaves, or is unsafe at night', injury: 'Distress, injury', controls: 'Boys and girls in separate areas. Teachers on duty through the night. Count at lights out and in the morning.', when: kind('Camp') },
  { key: 'public', step: 'In a public place', hazard: 'Strangers', injury: 'Distress, loss of belongings', controls: 'Students stay in their groups. They do not follow or share details with strangers. A teacher is always in sight.' },
];
/** What the numbers 1 to 5 mean. */
export const SEVERITY = ['Very slight', 'First aid', 'Needs a doctor', 'Serious injury', 'Death'], LIKELY = ['Very unlikely', 'Unlikely', 'Possible', 'Likely', 'Almost certain'];
