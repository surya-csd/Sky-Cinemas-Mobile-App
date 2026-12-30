import { parseHeroBanners } from '@/api/banners'
import { parseLegal } from '@/api/legal'

const slide = (n: number, id: string) => `<li>
  <img src="https://www.skycinemaskw.com//images/homebanners/main/banner${n}.jpg" alt="" />
  <span class="overlay" onclick="javascript:window.location.href='/movie-information/film-${n}/${id}?c=y'"></span>
  <ul class="triler-detail"><li>PG12</li></ul>
</li>`

describe('parseHeroBanners', () => {
  it('reads every slide even though each has an inner list, and links the film', () => {
    const html = `<section class="sky-sliders"><ul class="slides">${slide(1, '9999001584')}${slide(2, '9999001580')}${slide(3, '1')}${slide(4, '2')}</ul></section>`
    const banners = parseHeroBanners(html)
    expect(banners).toHaveLength(4)
    expect(banners[0]).toEqual({ id: 'main-1', imageUrl: 'https://www.skycinemaskw.com/images/homebanners/main/banner1.jpg', movieId: '9999001584' })
  })
  it('returns nothing without a slider', () => expect(parseHeroBanners('<html></html>')).toEqual([]))
})

describe('parseLegal', () => {
  it('splits terms and the privacy paragraphs', () => {
    const html = `<ul class="terms"><li>One &amp; two.</li><li>Three.</li></ul><h2>Privacy policy</h2><p>Your privacy matters.</p></section>`
    expect(parseLegal(html)).toEqual({ terms: ['One & two.', 'Three.'], privacy: ['Your privacy matters.'] })
  })
})
