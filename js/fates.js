// Seven fortune classifications
export const categories = [
  ['大凶', 'Great Misfortune'], ['凶', 'Misfortune'], ['末凶', 'Minor Misfortune'],
  ['平', 'Neutral'], ['微吉', 'Minor Fortune'], ['吉', 'Good Fortune'], ['大吉', 'Great Fortune'],
];

// Original project correspondences. Tarot IDs link motifs to the stated theme.
const entries = [
  [-3, 'Collapse', 'An unstable structure is giving way. Protect what can survive the change.', 'The roof falls where the beam was hollow.', '梁木已空／屋瓦將墜／先護所惜／再立新基', [16, 13, 4]],
  [-3, 'Confinement', 'A binding condition limits movement. Recognize what keeps you in place.', 'The key turns on the other side.', '門鎖聲響／鑰在彼方／步履受限／先察其由', [15, 12, 7]],
  [-3, 'Unavoidable Loss', 'Something you hoped to hold on to must go. Take care of what remains.', 'The water carries away what the hand cannot hold.', '潮水已至／門扉難閉／先護所惜／再立新基', [16, 13, 15]],
  [-2, 'Obstruction', 'An obstacle makes direct progress costly. Look for a narrower route.', 'The stone in the road has a path around it.', '路中有石／正途難行／側尋小徑／一步一停', [7, 12, 16]],
  [-2, 'Uncertainty', 'The path ahead remains unclear. Seeking another answer will not change the outcome.', 'Fog hides the far edge of the bridge.', '月隱雲中／前路未明／欲求新途／終歸原處', [18, 2, 0]],
  [-2, 'Conflict', 'Competing demands collide. Choose carefully where you will stand.', 'Two voices rise and neither can hear the other.', '雙聲未和／兩岸相望／且待風息／方可同行', [6, 11, 4]],
  [-1, 'Delay', 'Progress is stalled. Prepare quietly while you wait for conditions to change.', 'The gate opens with the tide.', '潮水未至／門扉尚閉／靜候其時／備舟待行', [12, 7, 9]],
  [-1, 'Disappointment', 'An expected result falls short. Give yourself time before choosing what comes next.', 'Dawn comes without the star you waited for.', '曉色漸明／一星不現／回望來路／且待時日', [17, 19, 21]],
  [-1, 'Instability', 'The conditions around you keep shifting. Build on what you can verify.', 'Even the familiar road shifts beneath your feet.', '秤盤微傾／遠路未明／緩行一步／方識其紋', [10, 18, 16]],
  [0, 'Balance', 'Adjust competing demands until neither has to carry the whole weight.', 'The scales settle when the hand withdraws.', '兩端皆重／秤盤微傾／緩移其重／方得平衡', [11, 14, 6]],
  [0, 'Reflection', 'Step back and pay attention to the pattern your recent choices have made.', 'Still water returns the face above it.', '水靜如鏡／人影自現／回望來路／方識其紋', [9, 2, 20]],
  [0, 'Stillness', 'There is room to pause. Notice what stays steady when you stop intervening.', 'The water clears when the wind settles.', '水靜如鏡／細雨無聲／靜候其時／方識其紋', [9, 12, 14]],
  [1, 'Recovery', 'A small sign of renewal is enough to guide your next step.', 'One star remains visible at dawn.', '曉色將明／一星猶在／循光一步／前路漸開', [17, 19, 13]],
  [1, 'Gradual Progress', 'Small advances are beginning to add up. Continue at a pace you can sustain.', 'A path appears one footprint at a time.', '新雪初落／足跡一行／遠路未明／且踏一步', [7, 8, 3]],
  [1, 'Patience', 'Conditions are still forming. Keep tending what you have started.', 'Roots take hold before the first shoot appears.', '根在土中／細雨無聲／且待時日／新枝自長', [8, 14, 12]],
  [2, 'Opportunity', 'A favorable turn rewards attention and deliberate action.', 'A door opens while the hallway is quiet.', '長廊無聲／一門忽開／時機已至／定心前行', [10, 1, 7]],
  [2, 'Harmony', 'Shared purpose returns when each person makes room for the others.', 'Two voices find the same note.', '雙聲相和／各留餘地／同心相應／風亦平息', [6, 14, 19]],
  [2, 'Growth', 'Patient cultivation is giving a small effort room to mature.', 'The first branches give the garden shade.', '根在土中／細雨無聲／且待時日／新枝自長', [3, 8, 21]],
  [3, 'Fulfillment', 'Something you have long worked toward is coming together. Take time to recognize it.', 'The last piece fits into the place you left for it.', '長路既盡／晨光初現／勤勞結實／可收其成', [21, 19, 3]],
  [3, 'Achievement', 'A long effort is ready to bear fruit. Finish what you began.', 'The last stair leads into daylight.', '長路既盡／晨光初現／勤勞結實／可收其成', [19, 21, 8]],
  [3, 'Transformation', 'A lasting change opens a way forward. Give the new form room to grow.', 'A new branch catches the morning light.', '晨光初現／新枝自長／循光一步／前路漸開', [13, 17, 20]],
];

export const fates = entries.map(([score, theme, meaning, poem, verse, tarotMotifs], index) => ({
  id: `F-${String(index + 1).padStart(2, '0')}`,
  score, theme, meaning, poem, tarotMotifs,
  category: categories[score + 3],
  verse: verse.split('／'),
  corrupted: `${theme}. ${theme}. ${theme}.`,
  final: 'You did not discover your fate. It was assigned to you.',
}));

// Oracle dialogue by narrative stage
export const stages = [
  '', 'Your fate has been written.', 'Your fate was written long ago.',
  'Your fate cannot be rewritten.', 'Your fate does not require your consent.',
  'Your choices have never mattered.', 'You were never choosing.',
];
