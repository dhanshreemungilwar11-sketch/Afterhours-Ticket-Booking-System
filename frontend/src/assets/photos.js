/*
  Photo catalogue. Every photo is a free Unsplash photo (Unsplash License: free to use,
  no attribution required, credited in the footer anyway), chosen to match its subject.
  `alt` describes what is actually in the picture.

  Events may have their own imageUrl from the API. When they don't, or it fails to load,
  a photo from their category is used instead (picked by event code, so it's stable).
*/

/** Unsplash image URL at a given width (Unsplash resizes and serves modern formats). */
export function unsplash(id, width = 1200) {
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
}

export const CATEGORY_PHOTOS = {
  concert: [
    { id: 'photo-1470229722913-7c0e2dbbafd3', alt: 'Stage lights shining over a concert audience' },
    { id: 'photo-1501386761578-eac5c94b800a', alt: 'An excited crowd cheering at a concert' },
    { id: 'photo-1511192336575-5a79af67a629', alt: 'A trumpet player performing at night' },
  ],
  conference: [
    { id: 'photo-1587825140708-dfaf72ae4b04', alt: 'A speaker on stage addressing a large audience' },
    { id: 'photo-1475721027785-f74eccf877e2', alt: 'A microphone on stage, in shallow focus' },
    { id: 'photo-1627931539006-d5c4677e05ea', alt: 'An audience watching a speaker in front of a bright screen' },
  ],
  sports: [
    { id: 'photo-1540747913346-19e32dc3e97e', alt: 'A crowd in the stands of a stadium' },
    { id: 'photo-1593341646782-e0b495cff86d', alt: 'A cricket batsman hitting the ball' },
    { id: 'photo-1552674605-db6ffd4facb5', alt: 'Silhouettes of three runners on a road' },
  ],
  theatre: [
    { id: 'photo-1514306191717-452ec28c7814', alt: 'A red theatre curtain' },
    { id: 'photo-1576724196706-3f23f51ea351', alt: 'An audience watching a stage performance' },
    { id: 'photo-1558970439-add78fc68990', alt: 'A stage set with chairs and tables under blue spotlights' },
  ],
};

/** Photos used by the brand pages (hero, auth, call-to-action). */
export const BRAND_PHOTOS = {
  heroMain: { id: 'photo-1533174072545-7a4b6ad7a6c3', alt: 'A crowd gathered in front of an outdoor festival stage' },
  heroConfetti: { id: 'photo-1603910234616-3b5f4a6be2b4', alt: 'Purple confetti falling over a concert crowd under stage lights' },
  heroHands: { id: 'photo-1459749411175-04bf5292ceea', alt: 'Hands raised towards the stage at a concert' },
  login: { id: 'photo-1619229725920-ac8b63b0631a', alt: 'A concert crowd at night' },
  register: { id: 'photo-1520095972714-909e91b038e5', alt: 'A woman raising her arms in the air at a festival campsite' },
  finalCta: { id: 'photo-1657208431551-cbf415b8ef26', alt: 'Teal and purple spotlights cutting through haze' },
};

/** Sample-event photos, shared with the backend seed (server/database/seed.ts). */
export const SAMPLE_EVENT_PHOTOS = {
  'NGP-JAZZ-01': 'photo-1415201364774-f6f0bb35f28f',
  'PUN-DEVCON-26': 'photo-1540575467063-178a50c2df87',
  'VCA-T20-FINAL': 'photo-1675693303492-9a5bc898bf94',
  'MUM-HAMLET': 'photo-1503095396549-807759245b35',
  'NGP-INDIE-NITE': 'photo-1506157786151-b8491531f063',
  'MUM-DESIGNWK': 'photo-1505373877841-8d25f7d46678',
  'PUN-HALFMARA': 'photo-1452626038306-9aae5e071dd3',
  'NGP-NATAK-07': 'photo-1579539760267-b2e78d9d735e',
  'NGP-QUIZ-NIGHT': 'photo-1594122230689-45899d9e6f69',
  'PUN-FOUNDERS-AM': 'photo-1775163560631-6ff15eb2fa1f', // people mingling at an indoor event, warm light
  'NGP-CITY-DERBY': 'photo-1762013315117-1c8005ad2b41', // football match in a packed stadium at night
  'MUM-FOLK-RAJ': 'photo-1782407439539-b86498ab28c4', // man in an orange turban playing a stringed instrument
  'MUM-RAGA-AM': 'photo-1646765495885-8a61595cb9cf', // musician playing at a microphone
  'MUM-TUGHLAQ': 'photo-1741681001273-db60e15e623d', // actors in a dramatic scene on stage
  'NGP-WIT-PANEL': 'photo-1772690445981-78b22eacda4b', // panel discussion with an audience
  'NGP-KUSHTI': 'photo-1771238113598-c4b3ffd37e4c', // two wrestlers grappling in a dirt ring
};
