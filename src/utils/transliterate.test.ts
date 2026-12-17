import { describe, expect, it } from 'vitest'
import { transliterate } from './transliterate'

describe('transliterate', () => {
  it.each([
    ['Калашники', 'kalashnyky'],
    ['Розсошенці', 'rozsoshentsi'],
    ['Щербані', 'shcherbani'],
    ['Ґалаґан', 'galagan'],
    ['Гадяч', 'hadiach'],
    // Different at the start of a word
    ['Якутськ', 'yakutsk'],
    ['Єнакієве', 'yenakiieve'],
    ['Їжакевич', 'yizhakevych'],
    ['Йосипівка', 'yosypivka'],
    ['Нова Юшківка', 'nova yushkivka'],
    ['Івано-Яблунівка', 'ivano-yablunivka'],
    // "зг" is not "zh", which is "ж"
    ['Згурівка', 'zghurivka'],
    // The apostrophe is dropped and does not start a word
    ["Кам'янець", 'kamianets'],
    ['Кам’янець', 'kamianets'],
    ['Камʼянець', 'kamianets'],
  ])('%s → %s', (name, latin) => {
    expect(transliterate(name)).toBe(latin)
  })

  it('returns null for a text that is not Ukrainian', () => {
    expect(transliterate('Poltava')).toBeNull()
    expect(transliterate('Выборг')).toBeNull()
  })
})
