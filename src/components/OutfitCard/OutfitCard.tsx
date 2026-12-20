import type { Ref } from 'react'
import type { DayPart, Outfit } from '../../utils'
import { getOutfitIcon, hasSmallOutfitIcon, outfitExtraIcons } from '../../utils/outfitIcons'
import { useClock } from '../../hooks/useTimeFormat'
import { MeteoIcon } from '../MeteoIcon'
import { formatHourRange, formatOutfitExtra, formatPartAdvice } from './outfitText'
import type { OutfitTextTranslations } from './outfitText'
import styles from './OutfitCard.module.scss'

export interface OutfitCardTranslations extends OutfitTextTranslations {
  outfit: string
  outfit_parts: Record<DayPart, string>
  outfit_feels: string
  outfit_remember: string
  today: string
  days_full: readonly string[]
  months: readonly string[]
}

interface OutfitCardProps {
  outfit: Outfit
  /** The day it is for, "2026-12-20" */
  date: string
  isToday: boolean
  ref?: Ref<HTMLElement>
  t: OutfitCardTranslations
}

// Without the letter, as in the days overview: the unit is shown elsewhere
const degrees = (value: number) => `${value}°`

/** What to wear in the morning, the afternoon and the evening of the selected day, and what to take */
export function OutfitCard({ outfit, date, isToday, ref, t }: OutfitCardProps) {
  const clock = useClock()
  const day = new Date(date)
  const dayLabel = isToday
    ? t.today
    : `${t.days_full[day.getUTCDay()]} ${day.getUTCDate()} ${t.months[day.getUTCMonth()]}`
  const title = `${t.outfit} · ${dayLabel}`

  return (
    <section ref={ref} className={styles.card} aria-label={title} tabIndex={-1}>
      <h2 className={styles.title}>{title}</h2>
      <ul className={styles.parts}>
        {outfit.parts.map((part) => (
          <li key={part.part} className={styles.part}>
            <MeteoIcon
              className={`${styles.icon} ${hasSmallOutfitIcon(part.level) ? styles.smallIcon : ''}`}
              icon={getOutfitIcon(part.level)}
              alt=""
            />
            <div className={styles.head}>
              <span className={styles.name}>{t.outfit_parts[part.part]}</span>
              <span className={styles.time}>{formatHourRange(part.start, part.end, clock)}</span>
              <span className={styles.feels} title={t.outfit_feels}>
                <span className={styles.visuallyHidden}>, </span>
                {/* Mostly only the numbers: the word stays for screen readers and the title */}
                <span className={styles.feelsWord}>{t.outfit_feels} </span>
                {part.low === part.high
                  ? degrees(part.low)
                  : `${degrees(part.low)}…${degrees(part.high)}`}
              </span>
            </div>
            <p className={styles.advice}>{formatPartAdvice(part, t)}</p>
          </li>
        ))}
      </ul>
      {outfit.extras.length > 0 && (
        <div className={styles.extras}>
          <h3 className={styles.extrasTitle}>{t.outfit_remember}</h3>
          <ul className={styles.extrasList}>
            {outfit.extras.map((extra) => (
              <li key={extra.kind} className={styles.extra}>
                <MeteoIcon
                  className={`${styles.extraIcon} ${extra.kind === 'hood' ? styles.paleIcon : ''}`}
                  icon={outfitExtraIcons[extra.kind]}
                  alt=""
                />
                {formatOutfitExtra(extra, t, clock)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
