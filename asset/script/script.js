const header = document.querySelector('header')
const toggle = document.querySelector('.toggle')
const navLinks = document.querySelectorAll('nav a')
const sections = Array.from(navLinks, link => document.querySelector(link.hash))
const year = document.querySelector('#copyright-year')
year.textContent = new Date().getFullYear()
const hero = document.querySelector('.hero')
const compactScreen = window.matchMedia('(max-width: 920px)')
let heroWidth = 0
let sectionStarts = []
let activeSection = -1
let atTop = true

// Keep one viewport measurement through toolbar changes and fractional resizes.
function sizeHero() {
  const width = document.documentElement.clientWidth
  if (hero.style.getPropertyValue('--hero-screen') && compactScreen.matches && Math.abs(width - heroWidth) < 32) return
  heroWidth = width
  hero.style.removeProperty('--hero-screen')
  if (compactScreen.matches) {
    hero.style.setProperty('--hero-screen', getComputedStyle(hero).minHeight)
  }
}

function anchorOffset(section) {
  return parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) +
    parseFloat(getComputedStyle(section).scrollMarginTop)
}

function updateHeader() {
  const y = window.scrollY
  if (atTop !== (y <= 0)) {
    atTop = y <= 0
    scheduleSlide()
  }
  header.classList.toggle('scrolled', y > 8)
  const index = sectionStarts.findLastIndex(start => start <= y + 2)
  if (index === activeSection) return
  navLinks[activeSection]?.removeAttribute('aria-current')
  navLinks[index]?.setAttribute('aria-current', 'location')
  activeSection = index
}

// Measure section positions only when the layout changes, not on every scroll.
function measureSections() {
  sectionStarts = sections.map(section => section.getBoundingClientRect().top + window.scrollY - anchorOffset(section))
  updateHeader()
}

sizeHero()
const layoutObserver = new ResizeObserver(measureSections)
document.querySelectorAll('main > section, header, footer').forEach(element => layoutObserver.observe(element))
document.addEventListener('scroll', updateHeader, { passive: true })
window.addEventListener('resize', () => {
  sizeHero()
  measureSections()
})

function setMenu(open) {
  header.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', String(open))
}

toggle.addEventListener('click', () => setMenu(!header.classList.contains('open')))
const transition = document.querySelector('.page-transition')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
transition.addEventListener('animationend', event => {
  if (event.animationName === 'reveal-page') transition.classList.remove('show')
})
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) setMenu(false)
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const target = document.getElementById(link.hash.slice(1))
  if (!target || reducedMotion.matches) return
  const destination = Math.max(0, target.getBoundingClientRect().top + window.scrollY - anchorOffset(target))
  if (Math.abs(destination - window.scrollY) > 2) transition.classList.add('show')
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false)
    toggle.focus()
  }
})
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false)
})

const slides = document.querySelectorAll('.slide')
const counter = document.querySelector('.counter b')
const track = document.querySelector('.track')
const carousel = document.querySelector('.slides')
const autoplay = document.querySelector('.autoplay')
let paused = reducedMotion.matches
let slideTimer
let current = 0
let touchStart

function canAutoplay() {
  return !paused && !document.hidden && !touchStart && window.scrollY <= 0
}

function scheduleSlide() {
  clearTimeout(slideTimer)
  if (canAutoplay()) {
    slideTimer = setTimeout(() => {
      if (canAutoplay()) changeSlide(1)
    }, 5000)
  }
}

function setPaused(value) {
  paused = value
  autoplay.classList.toggle('paused', paused)
  autoplay.setAttribute('aria-label', paused ? 'Avvia carosello' : 'Pausa carosello')
  carousel.setAttribute('aria-live', paused ? 'polite' : 'off')
  scheduleSlide()
}

autoplay.addEventListener('click', () => setPaused(!paused))
document.addEventListener('visibilitychange', scheduleSlide)
carousel.addEventListener('focusin', event => {
  if (event.target.matches(':focus-visible')) setPaused(true)
})
measureSections()
setPaused(paused)

function changeSlide(step) {
  slides[current].inert = true
  slides[current].classList.remove('active')
  current = (current + step + slides.length) % slides.length
  slides[current].inert = false
  slides[current].classList.add('active')
  counter.textContent = String(current + 1).padStart(2, '0')
  track.style.setProperty('--offset', current * 100 + '%')
  scheduleSlide()
}

const [previous, next] = document.querySelectorAll('.controls button')
previous.addEventListener('click', () => changeSlide(-1))
next.addEventListener('click', () => changeSlide(1))

hero.addEventListener('touchstart', event => {
  clearTimeout(slideTimer)
  touchStart = event.touches.length === 1 ? event.touches[0] : null
}, { passive: true })

// A vertical drag must never turn into a slide change at the end of the gesture.
hero.addEventListener('touchmove', event => {
  if (!touchStart) return
  const { clientX, clientY } = event.touches[0]
  const dy = Math.abs(clientY - touchStart.clientY)
  if (dy > 10 && dy >= Math.abs(clientX - touchStart.clientX)) touchStart = null
}, { passive: true })

hero.addEventListener('touchcancel', () => {
  touchStart = null
  scheduleSlide()
})

hero.addEventListener('touchend', event => {
  if (event.touches.length) return
  if (!touchStart) {
    scheduleSlide()
    return
  }
  const end = event.changedTouches[0]
  const dx = end.clientX - touchStart.clientX
  const dy = end.clientY - touchStart.clientY
  touchStart = null
  if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    changeSlide(dx < 0 ? 1 : -1)
  } else {
    scheduleSlide()
  }
})

const map = document.querySelector('#mappa')
const comparison = document.querySelector('.views')
const slider = comparison.querySelector('input')
const viewOptions = document.querySelectorAll('.view-options button')

function updateComparison() {
  const percent = slider.valueAsNumber
  comparison.style.setProperty('--position', percent + '%')
  const isSplit = percent > 0 && percent < 100
  comparison.toggleAttribute('data-full', !isSplit)
  slider.setAttribute('aria-valuetext', percent + '% rilievo, ' + (100 - percent) + '% modello 3D')
  for (const button of viewOptions) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.position) === (isSplit ? 50 : percent)))
  }
}

slider.addEventListener('input', updateComparison)
updateComparison()
viewOptions.forEach(button => {
  button.addEventListener('click', () => {
    slider.value = button.dataset.position
    updateComparison()
  })
})

function moveDivider(event) {
  const bounds = comparison.getBoundingClientRect()
  slider.valueAsNumber = 100 * (event.clientX - bounds.left) / bounds.width
  updateComparison()
}

comparison.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return
  comparison.setPointerCapture(event.pointerId)
  slider.focus({ preventScroll: true })
  if (event.pointerType === 'mouse') moveDivider(event)
})
function onDrag(event) {
  if (event.isPrimary && comparison.hasPointerCapture(event.pointerId)) moveDivider(event)
}
comparison.addEventListener('pointermove', onDrag)
comparison.addEventListener('pointerup', onDrag)

const gaze = document.querySelector('[aria-controls="scenario"]')
const [port, recording] = document.querySelectorAll('#scenario img')
const caption = document.querySelector('.experiment figcaption')
const initialCaption = caption.textContent

gaze.addEventListener('click', () => {
  const showRecording = recording.hidden
  port.hidden = showRecording
  recording.hidden = !showRecording
  gaze.setAttribute('aria-pressed', String(showRecording))
  gaze.textContent = showRecording ? 'Torna allo scenario' : 'Mostra il tracciato'
  caption.textContent = showRecording
    ? 'Tracciato originale di una prova di volo · AUSILIUM, pagina 6'
    : initialCaption
})
const places = document.querySelectorAll('.places button')
const addresses = document.querySelectorAll('.offices a')

places.forEach((place, index) => {
  place.addEventListener('click', () => {
    if (place.getAttribute('aria-pressed') === 'true') return
    places.forEach(button => button.setAttribute('aria-pressed', String(button === place)))
    const url = new URL(map.src)
    url.searchParams.set('q', new URL(addresses[index].href).searchParams.get('query'))
    map.title = 'Google Maps · ' + place.textContent
    map.src = url.href
  })
})
