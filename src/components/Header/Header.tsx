import type { ReactNode } from 'react'
import styles from './Header.module.scss'

interface HeaderProps {
  title: string
  search: ReactNode
  favorites: ReactNode
  actions: ReactNode
}

/** The page header: on a phone the search and the favorites take their own rows */
export function Header({ title, search, favorites, actions }: HeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.logo}>{title}</h1>
      <div className={styles.search}>{search}</div>
      <div className={styles.favorites}>{favorites}</div>
      <div className={styles.actions}>{actions}</div>
    </header>
  )
}
