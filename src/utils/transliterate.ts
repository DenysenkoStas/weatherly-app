// The official Ukrainian romanization (Cabinet of Ministers resolution No. 55 of 2010), lowercase
const LETTERS: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ie',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  ї: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'iu',
  я: 'ia',
}

// These are written differently at the start of a word
const WORD_START: Record<string, string> = { є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' }

/**
 * A Ukrainian name in Latin letters, lowercase: "Калашники" → "kalashnyky".
 * Null for a text that is not Ukrainian: without Cyrillic letters, or with those of another language.
 */
export function transliterate(text: string): string | null {
  if (!/\p{Script=Cyrillic}/u.test(text)) return null

  const latin = text
    .toLowerCase()
    .replace(/['’ʼ`]/g, '')
    .replaceAll('зг', 'zgh')
    .replace(/(^|\P{L})([єїйюя])/gu, (_, before, letter) => before + WORD_START[letter])
    .replace(/\p{Script=Cyrillic}/gu, (letter) => LETTERS[letter] ?? letter)

  return /\p{Script=Cyrillic}/u.test(latin) ? null : latin
}
