import { describe, expect, it } from 'vitest'
import { getHighSpread, getUncertainHighs } from './reliability'

const time = ['2026-12-27', '2026-12-28', '2026-12-29']

describe('getHighSpread', () => {
  it('leaves the lowest and the highest tenth of the members out', () => {
    // Eleven members, from -5 to 5 in a mixed order
    const highs = [0, 5, -5, 3, -2, 1, -4, 4, -1, 2, -3]
    const members = Object.fromEntries(
      highs.map((high, i) => [
        i === 0 ? 'temperature_2m_max' : `temperature_2m_max_member${String(i).padStart(2, '0')}`,
        [high],
      ]),
    )

    expect(getHighSpread({ daily: { time: [time[0]], ...members } })).toEqual({
      [time[0]]: { low: -4, high: 4 },
    })
  })

  it('leaves out the days the ensemble does not reach', () => {
    const spread = getHighSpread({
      daily: { time, temperature_2m_max: [1, 2, null], temperature_2m_max_member01: [3, 4, null] },
    })

    expect(Object.keys(spread)).toEqual(time.slice(0, 2))
  })
})

describe('getUncertainHighs', () => {
  const forecast = { time, temperature_2m_max: [0, 0.4, 0.6] }

  it('gives a range only to the days with a difference of 5° or more', () => {
    const spread = {
      [time[0]]: { low: -1.4, high: 3.4 },
      [time[1]]: { low: -1.6, high: 3.4 },
      [time[2]]: { low: -2, high: 5.3 },
    }

    expect(getUncertainHighs(forecast, spread, 'celsius')).toEqual([
      null,
      { low: -2, high: 3 },
      { low: -2, high: 5 },
    ])
  })

  it('includes the forecast that is outside of the spread', () => {
    const spread = { [time[0]]: { low: 2.3, high: 6.3 } }

    expect(
      getUncertainHighs({ time: [time[0]], temperature_2m_max: [-1.1] }, spread, 'celsius'),
    ).toEqual([{ low: -1, high: 6 }])
  })

  it('gives the days past the end of the ensemble its last spread', () => {
    const spread = { [time[0]]: { low: 0, high: 1 }, [time[1]]: { low: -4, high: 5 } }

    expect(getUncertainHighs(forecast, spread, 'celsius')[2]).toEqual({ low: -4, high: 5 })
  })

  it('compares in the units of the forecast', () => {
    // 5°C apart is 9°F; a little less is not enough
    const highs = { time: time.slice(0, 2), temperature_2m_max: [32, 32] }
    const spread = { [time[0]]: { low: 0, high: 5 }, [time[1]]: { low: 0, high: 4.5 } }

    expect(getUncertainHighs(highs, spread, 'fahrenheit')).toEqual([{ low: 32, high: 41 }, null])
  })

  it('marks nothing until the spread is known', () => {
    expect(getUncertainHighs(forecast, null, 'celsius')).toEqual([null, null, null])
  })
})
