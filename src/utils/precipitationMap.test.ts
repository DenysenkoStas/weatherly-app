import { describe, expect, it } from 'vitest'
import { getPrecipitationMapUrl } from './precipitationMap'

const POLTAVA = { lat: 49.5937, lon: 34.5407 }

describe('getPrecipitationMapUrl', () => {
  it('opens the map around the city at the current hour', () => {
    expect(getPrecipitationMapUrl(POLTAVA)).toBe(
      'https://maps.open-meteo.com/?variable=precipitation#10/49.59/34.54',
    )
  })

  it("opens another day at the city's midday in UTC", () => {
    expect(getPrecipitationMapUrl(POLTAVA, '2026-12-20', 'Europe/Kyiv')).toBe(
      'https://maps.open-meteo.com/?variable=precipitation&time=2026-12-20T1000#10/49.59/34.54',
    )
  })

  it('follows summer time', () => {
    expect(getPrecipitationMapUrl(POLTAVA, '2027-07-01', 'Europe/Kyiv')).toContain(
      'time=2027-07-01T0900',
    )
  })

  it('moves to the previous UTC day far east and to the next one far west', () => {
    expect(
      getPrecipitationMapUrl({ lat: -36.85, lon: 174.76 }, '2026-12-20', 'Pacific/Auckland'),
    ).toContain('time=2026-12-19T2300')
    expect(
      getPrecipitationMapUrl({ lat: 21.31, lon: -157.86 }, '2026-12-20', 'Pacific/Honolulu'),
    ).toContain('time=2026-12-20T2200')
  })

  it('drops the minutes of an offset: the map has whole hours', () => {
    expect(
      getPrecipitationMapUrl({ lat: 28.61, lon: 77.21 }, '2026-12-20', 'Asia/Kolkata'),
    ).toContain('time=2026-12-20T0600')
  })
})
