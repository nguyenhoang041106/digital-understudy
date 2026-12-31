// What stays out of the profile unless he says otherwise, and which words judge a person instead of describing a choice.
// Word lists, not understanding: they miss things and they flag harmless ones. The person has the last word.
const whole = (words, flags = 'giu') => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words})(?![\\p{L}\\p{N}])`, flags);
const NUMBER_WORD = 'một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười|vài|mấy|chục|trăm|nghìn';

const STAYS_OUT = [
  ['health', whole('health|hospital|clinic|doctors?|disease|illness|(?:was|am|got|fell|felt) ill|sick(?! of)|sickness|medications?|medicines?|surgery|diagnos(?:is|ed)|therap(?:y|ist)|depress(?:ion|ed)|anxiety|panic attacks?|cancer|diabetes|asthma|allerg(?:y|ies|ic)|pregnan(?:t|cy)|injur(?:y|ed)|symptoms?|insomnia|adhd|ocd|autis(?:m|tic)|bipolar|'
    + 'sức kh(?:ỏe|oẻ)|bệnh|bệnh viện|bác sĩ|thuốc|phẫu thuật|trầm cảm|lo âu|dị ứng|bị ốm|ốm nặng|mang thai|triệu chứng|chẩn đoán|tiểu đường|ung thư|mất ngủ|đau (?:đầu|lưng|dạ dày|bụng)|benh vien|bac si|uong thuoc|suc khoe|di ung')],
  ['family', whole('mothers?|fathers?|mom|mum|dad|parents?|brothers?|sisters?|sons?|daughters?|uncles?|aunts?|cousins?|grand(?:mother|father|ma|pa|parents)|family|families|'
    + 'mẹ|bố(?! cục| trí)|cha|ba (?:tôi|mẹ|má)|má tôi|anh trai|chị gái|em trai|em gái|anh chị em|ông (?:nội|ngoại|bà)|bà (?:nội|ngoại)|con trai|con gái|gia đình|họ hàng|gia dinh|bo me|ba me|me toi|bo toi|em trai toi|em gai toi')],
  ['relationships', whole("wife|wives|husbands?|spouse|girlfriends?|boyfriends?|fianc[eé]e?|my (?:ex|partner|crush)|divorced?|break-?up|broke up|dating|marriage|married|"
    + 'vợ|chồng(?= tôi| mình| em| cũ| con)|người (?:yêu|chồng)|bạn (?:trai|gái)|ly hôn|chia tay|hẹn hò|kết hôn|đám cưới|nguoi yeu|ban gai|ban trai|vo toi|chong toi')],
  ['exact money', new RegExp('[$€£]\\s?\\d[\\d.,]*|'
    + '(?<![\\p{L}\\p{N}.,])\\d[\\d.,]*\\s?(?:triệu|trieu|tr\\d*|nghìn|ngàn|nghin|ngan|tỷ|tỉ|củ|k|đ|đồng|dong|vnd|vnđ|usd|eur|euros?|dollars?|bucks|pounds?|million|[€£$])(?![\\p{L}\\p{N}])|'
    + `(?<![\\p{L}\\p{N}])(?:${NUMBER_WORD})\\s(?:triệu|tỷ|nghìn đồng|ngàn đồng)(?![\\p{L}\\p{N}])`, 'giu')],
  ['contact details', /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+\.[\p{L}\p{N}.-]*\p{L}|(?<![\p{L}\p{N}])\+?\d(?:[\s.-]?\d){8,}(?![\p{L}\p{N}])/giu],
];

export function staysOut(text) {
  const found = [];
  let rest = String(text).normalize('NFC');
  for (const [kind, pattern] of STAYS_OUT) {
    const words = [...new Set([...rest.matchAll(pattern)].map((m) => m[0].toLowerCase()))];
    if (words.length) found.push({ kind, words });
    if (kind === 'exact money') rest = rest.replace(pattern, ' ; '); // a long amount is no telephone number
  }
  return found;
}

const LABELS = whole('introver(?:t|ts|ted|sion)|extr[ao]ver(?:t|ts|ted|sion)|ambivert|perfectionis(?:t|tic|m)|adhd|ocd|autis(?:m|tic)|bipolar|narcissis(?:t|tic|m)|neurotic|neurodivergent|(?:psycho|socio)path(?:ic)?|depress(?:ed|ion|ive)|anxious|anxiety|paranoi(?:d|a)|obsessive|compulsive|avoidant|insecur(?:e|ity)|self-esteem|trauma(?:tised|tized)?|'
  + 'laz(?:y|iness)|stupid|intelligent|genius|immature|childish|selfish|coward(?:ly|ice)?|irresponsible|(?:un)?disciplined|impulsive|procrastinator|arrogant|stubborn|timid|shy|reckless|careless|indecisive|control freak|people[- ]pleaser|personality|temperament|enneagram|type a|'
  + 'hướng (?:nội|ngoại)|cầu toàn|lười(?: biếng)?|tính cách|nhân cách|trầm cảm|lo âu|rối loạn|tự ti|tự kỷ|ích kỷ|nhút nhát|hèn nhát|bốc đồng|nóng tính|vô (?:trách nhiệm|kỷ luật)|trẻ con|ngu ngốc|thiếu quyết đoán|bướng bỉnh|kiêu ngạo|chấn thương tâm lý|bản chất', 'iu');
const FOUR_LETTERS = /(?<![\p{L}\p{N}])[IE][NS][TF][JP](?:-[AT])?(?![\p{L}\p{N}])/u;

// The word that labels a person, or null.
export const labelIn = (text) => { const s = String(text).normalize('NFC'); return (LABELS.exec(s) ?? FOUR_LETTERS.exec(s))?.[0] ?? null; };
export const kindsText = (found) => found.map((f) => `${f.kind} (${f.words.map((w) => `“${w}”`).join(', ')})`).join(', ');
