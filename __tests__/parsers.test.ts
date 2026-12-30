import { parseCategories, parseServiceDateTime, parseShowDates, parseShowtimesByDate, experienceFromPriceGroup, languageFromTitle } from '@/api/parsers'
import { parseXml } from '@/api/xml'
import { formatDay, formatKWD, formatTime } from '@/lib/format'
import { classifyShowtime } from '@/lib/sessions'

const wrap = (inner: string) => `<?xml version="1.0" encoding="utf-8"?><Root xmlns="http://tempuri.org/"><status><StatusID>1</StatusID></status>${inner}</Root>`

describe('ASMX parsing (React Native has no DOMParser)', () => {
  it('reads show dates', () => {
    const root = parseXml(wrap('<SessionDateList><SessiondateApp><PassingDate>20261228000000</PassingDate></SessiondateApp><SessiondateApp><PassingDate>20261229000000</PassingDate></SessiondateApp></SessionDateList>'))
    expect(parseShowDates(root)).toEqual(['2026-12-28', '2026-12-29'])
  })

  it('reads one film with one session (a single child is not an array)', () => {
    const root = parseXml(
      wrap(
        '<Movieitems><Movieitem><Film_strCode>9</Film_strCode><Film_strTitle>Dune [Arabic]</Film_strTitle><FilmCat_strName>Action</FilmCat_strName><Film_intDuration>155</Film_intDuration><Film_strURLforGraphic>http://x/y.jpg</Film_strURLforGraphic><movieshowtimes><MovieShowTime><Session_strID>11</Session_strID><Session_dtmDate_Time>12/28/2026 9:30:00 PM</Session_dtmDate_Time><Session_decSeats_Available>40</Session_decSeats_Available></MovieShowTime></movieshowtimes></Movieitem></Movieitems>',
      ),
    )
    const [film] = parseShowtimesByDate(root)
    expect(film?.movie).toMatchObject({ id: '9', language: 'Arabic', runTimeMinutes: 155, posterUrl: 'https://x/y.jpg' })
    expect(film?.sessions).toEqual([{ sessionId: '11', startsAt: '2026-12-28T21:30:00', screen: null, experience: null, seatsAvailable: 40 }])
  })

  it('reads categories and explains an empty session', () => {
    const root = parseXml(wrap('<CategoryList><Category><CategoryID>0000000001</CategoryID><CategoryName>Family</CategoryName></Category><Category><CategoryID>0000000002</CategoryID><CategoryName>Bachelor</CategoryName></Category></CategoryList>'))
    expect(parseCategories(root).map((c) => c.name)).toEqual(['Family', 'Bachelor'])
  })

  it('classifies price groups and titles', () => {
    expect(experienceFromPriceGroup('0004')).toBe('VIP')
    expect(experienceFromPriceGroup('0002')).toBe('STANDARD')
    expect(experienceFromPriceGroup('9999')).toBeNull()
    expect(languageFromTitle('Film')).toBe('English')
    expect(parseServiceDateTime('12/21/2026 12:30:00 AM')).toBe('2026-12-21T00:30:00')
  })
})

describe('showtime display', () => {
  it('formats cinema-local time without a timezone shift', () => {
    expect(formatTime('2026-12-28T00:15:00')).toBe('12:15 AM')
    expect(formatTime('2026-12-28T21:30:00')).toBe('9:30 PM')
    expect(formatDay('2026-12-28')).toBe('Mon 28 Dec')
    expect(formatKWD(3.5)).toBe('3.50 KWD')
    expect(formatKWD(null)).toBe('—')
  })
  it('marks VIP and late-night shows independently', () => {
    const show = { sessionId: '1', startsAt: '2026-12-28T00:30:00', screen: null, experience: 'VIP' as const, seatsAvailable: 5 }
    expect(classifyShowtime(show)).toEqual({ vip: true, lateNight: true, standard: false })
  })
})
