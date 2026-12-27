const root = document.documentElement
const still = matchMedia("(prefers-reduced-motion: reduce)").matches
const $$ = (selector) => [...document.querySelectorAll(selector)]

// Years since a start year, so the page stays right between builds
const year = new Date().getFullYear()
$$("[data-start-year]").forEach((el) => (el.textContent = year - el.dataset.startYear))
document.querySelector(".current-year").textContent = year

// ---------- Skins: saved in localStorage; the new skin spreads out from the clicked swatch ----------
const radios = $$("input[name=skin]")
const showSkin = (radio) => {
  root.dataset.skin = radio.value
  radio.checked = true
  document.getElementById("skin-name").textContent = radio.ariaLabel
}
showSkin(radios.find((r) => r.value === root.dataset.skin) || radios[0])

radios.forEach((radio) => radio.addEventListener("change", () => {
  try { localStorage.setItem("skin", radio.value) } catch {}
  if (!document.startViewTransition || still) return showSkin(radio)
  const box = radio.getBoundingClientRect()
  root.style.setProperty("--x", `${box.x + box.width / 2}px`)
  root.style.setProperty("--y", `${box.y + box.height / 2}px`)
  document.startViewTransition(() => showSkin(radio)).ready.catch(() => {}) // skipped when another skin is picked mid-way
}))

// ---------- Scrolling: parallax, step lists, gems, status bar ----------
const sections = $$("main > section")
const links = $$("#menu a")
const flows = $$("[data-flow]")
const gems = $$("[data-gem]")
const layers = $$("[data-parallax]").map((el) => ({ el, speed: +el.dataset.parallax }))
let marks = []

const measure = () => {
  layers.forEach((layer) => {
    layer.el.style.translate = "none"
    const box = layer.el.getBoundingClientRect()
    // Layers rest in place at mid-screen; those already visible on load rest at the top of the page
    const top = box.top + scrollY
    layer.rest = top < innerHeight ? 0 : top + box.height / 2 - innerHeight / 2
  })
  marks = sections.map((section) => section.offsetTop)
  update()
}

const update = () => {
  if (!still) layers.forEach(({ el, speed, rest }) => (el.style.translate = `0 ${((scrollY - rest) * speed).toFixed(1)}px`))

  // Steps light up one by one as their list crosses the screen
  flows.forEach((flow) => {
    const box = flow.getBoundingClientRect()
    const done = still ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.8 - box.top) / Math.max(innerHeight * 0.45, box.height)))
    flow.style.setProperty("--done", done)
    ;[...flow.children].forEach((step, i, all) => step.classList.toggle("done", done >= i / (all.length - 1)))
  })

  const room = root.scrollHeight - innerHeight
  const read = room > 0 ? Math.min(1, scrollY / room) : 1
  root.style.setProperty("--read", read)
  document.getElementById("percent").textContent = `${Math.round(read * 100)}%`

  // The gem breaks apart on the way out of the hero and comes back together at the contact section
  if (!still) gems.forEach((gem) => {
    const split = gem.dataset.gem === "open" ? scrollY / innerHeight : (room - scrollY) / innerHeight
    gem.style.setProperty("--split", Math.min(1, Math.max(0, split)).toFixed(3))
  })

  const current = read > 0.995 ? sections.at(-1) : sections[Math.max(0, marks.findLastIndex((top) => top <= scrollY + innerHeight * 0.4))]
  document.getElementById("where").textContent = current.id
  links.forEach((a) => (a.ariaCurrent = a.hash === `#${current.id}` ? "true" : null))
}

let queued = false
addEventListener("scroll", () => {
  if (queued) return
  queued = true
  requestAnimationFrame(() => { queued = false; update() })
}, { passive: true })
new ResizeObserver(measure).observe(document.body)

// ---------- Panels come into focus and headings wipe in, once ----------
const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return
  target.classList.add("seen")
  seen.unobserve(target)
}), { rootMargin: "0px 0px -12% 0px" })
$$("[data-reveal]").forEach((el) => seen.observe(el))

$$("#menu a").forEach((a) => a.addEventListener("click", () => {
  const menu = document.getElementById("menu")
  if (menu.matches(":popover-open")) menu.hidePopover()
}))

// ---------- Hero console: each button runs a command and prints its answer ----------
const log = document.getElementById("log")
const answers = {
  "erwin.stack": `{ ruby:   ["Rails", "Hanami", "RSpec"],
  node:   ["Express", "Koa"],
  python: ["FastAPI"],
  web:    ["React", "Angular", "Vue"],
  data:   ["Postgres", "MySQL", "Kafka"] }`,
  "erwin.years_with(:rails)": String(year - 2012),
  "erwin.industries": `["fintech", "legaltech", "logistics", "commerce",
   "healthcare", "operations", "marketing"]`,
  "erwin.available?": "true"
}
$$(".commands button").forEach((button) => button.addEventListener("click", () => {
  const input = document.createElement("p")
  const output = document.createElement("output")
  input.textContent = button.textContent
  output.textContent = answers[button.textContent]
  log.append(input, output)
  log.scrollTop = log.scrollHeight
}))

// ---------- Local time in the Philippines ----------
const clock = document.getElementById("clock")
const tick = () => (clock.textContent = new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }))
tick()
setInterval(tick, 10000)
