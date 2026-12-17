export const $ = (s) => document.querySelector(s),
  root = $("main"),
  dlg = $("dialog");
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const icon = (n) => `<i aria-hidden="true" class="bi bi-${n}"></i>`;
export const photo = (n) =>
  /^file-\d+$/.test(n)
    ? "/api/file/" + n.slice(5)
    : "/photos/" + (Number(n) || 0) + ".webp";
export const img = (n, t = "", cls = "") =>
  `<img loading="lazy" src="${photo(n)}" alt="${esc(t)}" class="${cls}">`;
export const logo = `<a class="logo" href="/"><b>${icon("airplane-fill")}</b>Time<span>Travel</span></a>`;
export const money = (v) =>
  (Number(v) || 0).toLocaleString("en-PK", { maximumFractionDigits: 2 });
export const ref = (id) => "TT-" + String(id).padStart(5, "0");
export const btn = (a, t, cls = "") =>
  `<button type="button" class="${cls}" data-do="${esc(a)}">${t}</button>`;
export const title = (s) =>
  esc(s.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()));
export const field = (
  n,
  t = title(n),
  type = "text",
  v = "",
  attrs = "required",
) =>
  `<label>${t}${
    Array.isArray(type)
      ? `<select name="${n}" ${attrs}>${type
          .map((x) => {
            let [k, s] = Array.isArray(x) ? x : [x, x];
            return `<option value="${esc(k)}" ${String(v) === String(k) ? "selected" : ""}>${esc(s)}</option>`;
          })
          .join("")}</select>`
      : type === "area"
        ? `<textarea name="${n}" ${attrs}>${esc(v)}</textarea>`
        : `<input name="${n}" type="${type}" value="${esc(v)}" ${attrs}>`
  }</label>`;
export const formData = (f) => Object.fromEntries(new FormData(f));
export function modal(t, html) {
  dlg.innerHTML =
    btn("dismiss", icon("x-lg") + '<span class="sr">Close</span>', "x") +
    `<h2>${esc(t)}</h2>` +
    html;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
const output = $("output");
let timer;
export function notify(t) {
  let o = output;
  (dlg.open ? dlg : document.body).append(o);
  o.textContent = t;
  o.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (o.hidden = true), 4500);
}
export async function api(url, data) {
  const upload = data instanceof FormData;
  let r = await fetch(
    "/api/" + url,
    data
      ? {
          method: "POST",
          headers: {
            "x-travel": "1",
            ...(upload ? {} : { "content-type": "application/json" }),
          },
          body: upload ? data : JSON.stringify(data),
        }
      : {},
  );
  if (r.ok && url === "export") return URL.createObjectURL(await r.blob());
  let v = await r.json();
  if (!r.ok) throw Object.assign(Error(v.error), { status: r.status });
  return v;
}
export function bind(click, submit) {
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-do]");
    if (!b) return;
    let [a, ...args] = b.dataset.do.split(":");
    if (a === "dismiss") return dlg.close();
    try {
      await click(a, ...args);
    } catch (err) {
      notify(err.message);
    }
  });
  document.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.busy) return;
    f.busy = true;
    f.dataset.key ||= crypto.randomUUID();
    try {
      await submit(f, formData(f), f.dataset.key);
    } catch (err) {
      notify(err.message);
    } finally {
      f.busy = false;
    }
  });
}
