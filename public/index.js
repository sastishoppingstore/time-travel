import {
  $,
  root,
  dlg,
  esc as h,
  icon as i,
  photo,
  img,
  logo,
  money,
  btn as b,
  field as F,
  modal,
  api,
  bind,notify,
} from "./utils.js";
const offline = !!document.querySelector('meta[name="mode"][content="preview"]')
let { site: s, today } = offline ? {site:await (await fetch("/content.json")).json(),today:new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Karachi"}).format(new Date())} : await api("site"),
  slide = 0,
  paused = matchMedia("(prefers-reduced-motion:reduce)").matches,
  trip = "Return",
  legs = 2;
const preview = location.search === "?preview" && sessionStorage.preview;
if (preview) s = JSON.parse(sessionStorage.preview);
const link = (a, t, c = "") => `<a class="${c}" href="#${a}">${t}</a>`;
const wa = (t = "my trip") =>
  s.whatsapp
    ? `<a class="btn green" href="https://wa.me/${s.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hello Time Travel, please send a quote for " + t)}" target="_blank" rel="noopener">${i("whatsapp")} WhatsApp</a>`
    : "";
const nav = [
  ["home", "Home"],
  ["book", "Flights"],
  ["umrah", "Umrah"],
  ["tours", "Tours"],
  ["groups", "Group Tickets"],
  ["about", "About"],
  ["blog", "Blog"],
  ["contact", "Contact"],
];
const tabs = [
 ["airplane","Flights"],["buildings","Hotels"],["passport","Visa consultation"],
 ["suitcase-lg","Tour plans"],["moon-stars","Umrah"],["people","Group tickets"]
];
const routeFields = (name,label,ic,placeholder)=>F(name,i(ic)+" "+label,"text","","required placeholder='"+placeholder+"'")
const destination=()=>routeFields("destination","Destination","geo-alt","City or country")
const preferences = () => [
 null,
 [destination()+date("checkIn","Check-in")+date("checkOut","Check-out")+num("guests","Guests"),
 num("rooms","Rooms")+F("hotelClass","Hotel preference",["Any","Budget","3 star","4 star","5 star"])+num("children","Children",0,0),"Hotel booking","Find a stay"],
 [routeFields("country","Visiting","globe","Country")+F("type","Visa type",["Tourist","Business","Family visit","Study","Transit","Other"])+routeFields("nationality","Nationality","person","Nationality")+date("departure","Travel date"),
 num("people","Applicants")+F("consultation","Contact preference",["Phone call","WhatsApp","Office visit"]),"Visa consultation","Consult an expert"],
 [destination()+F("month","Travel month","month","","required min="+today.slice(0,7))+num("people","Travellers")+F("budget","Budget · PKR","number","","min=1 placeholder=Flexible"),num("days","Days",5)+F("interests","Interests","text","","placeholder=Optional"),"Tour plan","Plan a tour"],
 [F("package","Package",[...s.umrah.map(x=>x.title),"Custom Umrah"])+routeFields("origin","Leaving from","airplane","City")+date("departure","Departure")+num("people","Travellers"),F("rooms","Room sharing",["Double","Triple","Quad","Flexible"])+num("days","Days",14),"Umrah","Plan Umrah"],
 [routeFields("from","From","airplane","City")+routeFields("to","To","geo-alt","Destination")+date("departure","Departure")+num("people","Group size",10,2),F("group","Group name")+F("flexibility","Date flexibility",["Fixed","± 3 days","Flexible"]),"Group tickets","Get group fares"]
]
let active=0, pending={}, drafts={}
function selectTab(n){
 const panel=$("#panel")
 drafts[active]=Object.fromEntries(new FormData(panel.querySelector('form')))
 active=n
 document.querySelectorAll(".tabs button").forEach((el,j)=>{el.classList.toggle("active",n===j);el.setAttribute("aria-pressed",String(n===j))})
 if(n===0)return flight(drafts[0])
 const [fields,,service,label]=preferences()[n]
 panel.innerHTML='<form id="travel-search"><div class="choice">'+i(tabs[n][0])+' '+h(service)+' · Personalised quote</div><div class="route">'+fields+'<button>'+label+' '+i("arrow-right")+'</button></div></form>'
 for(const [key,value] of Object.entries(drafts[n]||{}))if($("#travel-search").elements[key])$("#travel-search").elements[key].value=value
}
const head = (k, t, a = "") =>
  `<div class="heading"><div><small>${h(k)}</small><h2>${h(t)}</h2></div>${a}</div>`;
const ask = (t) =>
  b("ask:" + encodeURIComponent(t), "Get a quote " + i("arrow-up-right"));
const price = (x) =>
  x.price ? "PKR " + money(x.price) + " / person" : "Request price";
function cards(k) {
  return s[k]
    .map(
      (x, j) =>
        `<article data-index="${j}"><div class="cover">${img(x.image, x.title)}${x.days ? `<strong>${i("clock")} ${h(x.days)} days</strong>` : ""}</div><div class="body"><h3>${h(x.title)}</h3><p>${h(x.description)}</p>${["umrah", "tours", "offers"].includes(k) ? `<b>${price(x)}</b>` : ""}<div class="row">${k === "blog" ? `<a href="/blog/${j}">Read article →</a>` : b("show:" + k + ":" + j, "View details " + i("arrow-up-right"), "soft") + wa(x.title)}</div></div></article>`,
    )
    .join("");
}
const contact = () => offline ? '<p class="wide">Preview only. Save a draft on this device. Nothing will be sent to the agency.</p>'+F("notes","Notes (optional)","area","","") : 
  F("name", "Full name") +
  F("phone", "WhatsApp number", "tel", "", 'required minlength="7"') +
  F("email", "Email (optional)", "email", "", "") +
  F("notes", "Notes (optional)", "area", "", 'maxlength="900"') +
  '<input hidden tabindex="-1" name="website"><p class="wide">We use these details to respond to your enquiry. Please leave out passport or payment details.</p>';
const send = (t) => `<button class="wide">${offline?"Save draft":t} ${i("arrow-right")}</button>`;
const form = (service, extra = "") =>
  `<form class="fields" data-service="${h(service)}">${extra + contact() + send("Send enquiry")}</form>`;
const date = (n, t) => F(n, t, "date", "", 'required min="' + today + '"');
const num = (n, t, v = 1, min = 1) =>
  F(n, t, "number", v, 'required min="' + min + '" max="1000"');
const group =
  F("group", "Group name") +
  F("route", "Travel route") +
  date("departure", "Preferred departure") +
  num("people", "Group size", 10, 2) +
  F("flexibility", "Date flexibility", ["Fixed", "± 3 days", "Flexible"]);
const tour =
  F("destination", "Destination") +
  F("month", "Travel month", "month") +
  num("people", "Travellers") +
  F("budget", "Budget in PKR", "number", "", 'min="1"') +
  F("interests", "Interests", "text", "", "");
const section = (id, body, c = "") =>
  `<section id="${id}" class="${c}"><div class="wrap">${body}</div></section>`;
const picture = (x, j, k) =>
  `<button class="picture" data-do="${k}:${j}">${img(x.image, x.title)}<span>${h(x.title)} ${i("arrow-up-right")}</span></button>`;
const review = () => b("review", "Share your experience", "soft");
const header = `<header><div class="wrap">${s.logo ? '<a href="/">' + img(s.logo, "Time Travel", "brand") + "</a>" : logo}<nav>${nav.map(([a, t]) => link(a, t)).join("")}</nav>${b("ask:Travel", "Get a Quote " + i("arrow-up-right"), "quote") + b("menu", i("list") + '<span class="sr">Menu</span>', "menu")}</div></header>`;
function render() {
  root.innerHTML =
    header +
    `
<div id="home" class="hero"><div class="scene"></div><div class="wrap">
<div class="copy"><div class="eyebrow">${i("airplane-fill")} YOUR TRAVEL PARTNER</div>
<h1>${h(s.headline)}<br><em>${h(s.accent)}</em></h1><p>${h(s.intro)}</p>
<div class="row">${link("book", "Plan your trip " + i("arrow-right"), "btn amber") + link("tours", i("compass") + " Explore Packages", "btn glass")}</div></div>
<div class="atlas" hidden><div class="halo"></div><div class="orb"></div>
<button class="pin pin1" data-do="ask:Istanbul">${img(5,'Istanbul')}<span>${i("geo-alt-fill")} Istanbul</span></button>
<button class="pin pin2" data-do="ask:Dubai">${img(4,'Dubai')}<span>${i("geo-alt-fill")} Dubai</span></button></div><div class="slider"></div></div></div>
<div class="wrap book" id="book"><div class="tabs">${tabs.map(([ic, t], j) => b("tab:" + j, i(ic) + "<span>" + t+"</span>", j === 0 ? "active" : "")).join("")}</div><div id="panel"></div></div>` +
    section(
      "umrah",
      head("Sacred journeys", "Umrah packages", ask("Custom Umrah")) +
        '<div class="grid">' +
        cards("umrah") +
        "</div>",
    ) +
    section(
      "tours",
      head(
        "Handpicked escapes",
        "Tour plans",
        b("custom", "Plan my own trip +"),
      ) +
        `<div class="row filters">${F("region", "Destination", ["All", "Pakistan", "International"]) + F("duration", "Duration", ["Any", "Up to 4 days", "5+ days"]) + F("budget", "Max PKR", "number", "", 'placeholder="Any price" min=0')}</div><div class="grid">${cards("tours")}</div><p id="nomatch" hidden>No matching published price or itinerary. Request a custom quote.</p>`,
      "tint",
    ) +
    section(
      "groups",
      `<div class="banner">${img(25, "Friends travelling together")}<div><small>Group tickets</small><h2>One trip, everyone together.</h2><p>Family holidays, school trips, business travel and pilgrimages. Tell us who’s coming and when you want to fly.</p>${b("group", "Request group seats " + i("arrow-right"), "amber")}</div></div>`,
    ) +
    section(
      "about",
      `<div class="split">${img(9, "Planning a route on a travel map")}<div>${head("About Time Travel", "A real person behind your itinerary.")}<p>${h(s.about)}</p>${link("contact", "Talk to our team →", "btn")}</div></div>`,
      "tint",
    ) +
    section(
      "services",
      head("Our services", "From takeoff to check-in") +
        '<div class="grid services">' +
        cards("services") +
        "</div>",
    ) +
    section(
      "why",
      `<div class="split"><div>${head("Why choose us", "Travel with a clear plan")}${["Itemised quotes before you commit", "A coordinator for your itinerary", "Receipts for each payment", "Written change and cancellation terms"].map((x) => "<p>" + i("check-circle-fill") + " " + x + "</p>").join("")}</div>${img(0, "Sunrise over an aircraft wing")}</div>`,
      "tint",
    ) +
    section(
      "destinations",
      head("Popular destinations", "Where to next?") +
        '<div class="grid four">' +
        s.destinations.map((x, j) => picture(x, j, "dest")).join("") +
        "</div>",
    ) +
    section(
      "offers",
      s.offers.length
        ? head("Featured offers", "Limited departures") +
            '<div class="grid">' +
            cards("offers") +
            "</div>"
        : `<div class="banner">${img(3, "Beach at sunrise")}<div><small>Featured offers</small><h2>Flexible on dates?</h2><p>Ask about fares and package offers for your travel month.</p>${ask("Current offers")}</div></div>`,
    ) +
    section(
      "steps",
      head("How booking works", "Four steps to departure") +
        `<div class="grid four">${["Send your enquiry", "Review your quote", "Approve the itinerary", "Receive confirmation"].map((t, j) => `<div>${img([26, 27, 24, 38][j], t)}<h3>0${j + 1} &nbsp; ${t}</h3></div>`).join("")}</div><p>We issue a receipt for each recorded payment. Your agency confirmation is separate from your enquiry.</p>`,
      "dark",
    ) +
    section(
      "gallery",
      head("Travel gallery", "A little inspiration") +
        '<div class="grid">' +
        s.gallery.map((x, j) => picture(x, j, "zoom")).join("") +
        "</div>",
    ) +
    section(
      "reviews",
      `<div class="split">${img(10, "Hot air balloons at dawn")}<div>${head("Customer reviews", "Traveller stories")}${s.reviews.map((x) => `<blockquote>“${h(x.description)}”<p>${h(x.title)}</p></blockquote>`).join("") || "<p>Travelled with us? Tell us what made your trip memorable and where we could improve.</p>"}${review()}</div></div>`,
      "tint",
    ) +
    section(
      "blog",
      head("Travel blog", "Before you go") +
        '<div class="grid">' +
        cards("blog") +
        "</div>",
    ) +
    section(
      "faq",
      `<div class="split"><div>${head("FAQs", "Good to know")}${s.faq.map((x) => `<details><summary>${h(x.title)}</summary><p>${h(x.description)}</p></details>`).join("")}</div>${img(30, "Departures lounge")}</div>`,
      "tint",
    ) +
    section(
      "contact",
      `<div class="split"><div>${head("Contact us", "Let’s plan your journey.")}<p>${[s.address, s.hours, s.email, s.phone].filter(Boolean).map(h).join("<br>")}</p>${wa() + (s.phone ? '<a class="btn" href="tel:' + h(s.phone) + '">Call office</a>' : "")}${img(31, "View above the clouds")}</div>${form("Contact")}</div>`,
    ) +
    `<footer><div class="wrap">${logo}<div class="row">${nav
      .slice(1, 5)
      .map(([a, t]) => link(a, t))
      .join(
        "",
      )}</div><div class="row">${b("terms", "Terms & privacy", "glass")}${["instagram", "facebook"].map((k) => (/^https:\/\//.test(s[k]) ? '<a href="' + h(s[k]) + '">' + k + "</a>" : "")).join("")}${offline?'Preview · Bookings offline':'<a href="/office">Staff Login</a>'}</div>© ${new Date().getFullYear()} Time Travel</div></footer>
<div class="bottom">${[
      ["home", "house", "Home"],
      ["book", "airplane", "Tickets"],
      ["umrah", "moon-stars", "Umrah"],
      ["contact", "chat", "Contact"],
    ]
      .map(([a, ic, t]) => link(a, i(ic) + t))
      .join("")}</div>`;
  carousel();
  flight();
  $("nav").onclick = () => $("nav").classList.remove("open");
  $(".filters").oninput = () => {
    let [r, d, m] = [
        ...document.querySelectorAll(".filters select,.filters input"),
      ].map((x) => x.value),
      count = 0;
    document.querySelectorAll("#tours article").forEach((el, j) => {
      const x = s.tours[j];
      el.hidden = !!(
        (r !== "All" &&
          (r === "Pakistan") !== (x.description === "Pakistan")) ||
        (d !== "Any" && (d === "5+ days") !== x.days >= 5) ||
        (m && (!x.price || +x.price > +m))
      );
      if (!el.hidden) count++;
    });
    $("#nomatch").hidden = !!count;
  };
}
function carousel() {
  const x = s.hero[slide];
  const scene=$(".scene")
  $(".atlas").hidden=String(x.image)==="50"
  $(".hero").classList.toggle("sunrise",String(x.image)==="50")
  scene.style.setProperty("--focus",String(x.image)==="50"?"66%":"55%")
  if(scene.lastElementChild?.getAttribute("src")!==photo(x.image)){
   const next=new Image()
   next.alt=x.title
   next.fetchPriority="high"
   next.onload=()=>{if(x!==s.hero[slide])return;scene.append(next); setTimeout(()=>{if(next.parentNode===scene)while(next.previousSibling)next.previousSibling.remove()},880)}
   next.src=photo(x.image)
  }
  $(".slider").innerHTML =
    `<div class="loc">${i("geo-alt-fill")} ${h(x.title)}, ${h(x.description)}</div><div class="row">${s.hero.map((a, j) => b("slide:" + j, img(a.image, a.title), slide === j ? "picked" : "")).join("")}${b("pause", i(paused ? "play-fill" : "pause-fill") + '<span class="sr">Toggle slideshow</span>', "glass")}</div>`;
  $(".hero").classList.toggle("paused", paused);
}
setInterval(() => {
  if (
    !paused &&
    !document.hidden &&
    !dlg.open &&
    scrollY < 500 &&
    $(".scene")
  ) {
    slide = (slide + 1) % s.hero.length;
    carousel();
  }
}, 14500);
function flight(old = {}) {
  const route = (j) =>
    F(
      "from" + j,
      i("airplane-engines") + " From",
      "text",
      old["from" + j] || "",
      'required placeholder="Departure city"',
    ) +
    F(
      "to" + j,
      i("geo-alt") + " To",
      "text",
      old["to" + j] || "",
      'required placeholder="Destination"',
    ) +
    date("date" + j, i("calendar3") + " Departure");
  $("#panel").innerHTML =
    `<form id="flights"><div class="radios">${["Return", "One way", "Multi-city"].map((t) => `<label><input type="radio" name="trip" value="${t}" ${t === trip ? "checked" : ""}> ${t}</label>`).join("")}</div><div class="route">${route(0)}${trip === "Return" ? date("returnDate", i("calendar3") + " Return") : ""}${trip === "Multi-city" ? "" : "<button>Get fares " + i("arrow-right") + "</button>"}</div>${trip === "Multi-city" ? Array.from({ length: legs - 1 }, (_, j) => '<div class="route">' + route(j + 1) + "</div>").join("") + '<div class="row">' + b("leg", "+ Add flight", "soft") + b("less", "Remove leg", "soft") + "<button>Get fares →</button></div>" : ""}</form>`;
  $("#flights .route").insertAdjacentHTML("beforeend",b("swap",i("arrow-left-right")+'<span class="sr">Swap cities</span>',"swap"))
  for (const [k, v] of Object.entries(old))
    if (k !== "trip" && $("#flights").elements[k])
      $("#flights").elements[k].value = v;
  $("#flights").onchange = (e) => {
    if (e.target.name === "trip") {
      trip = e.target.value;
      flight(Object.fromEntries(new FormData($("#flights"))));
    }
  };
}
let current;
bind(
  (a, k, j) => {
    if (a === "menu") $("nav").classList.toggle("open");
    if (a === "pause") {
      paused = !paused;
      carousel();
    }
    if (a === "slide") {
      slide = +k;
      carousel();
    }
    if (a === "leg" || a === "less") {
      legs = Math.max(2, Math.min(6, legs + (a === "leg" ? 1 : -1)));
      flight(Object.fromEntries(new FormData($("#flights"))));
    }
    if (a==="tab")selectTab(+k)
    if (a==="swap"){
      const form=$("#flights").elements
      ;[form.from0.value,form.to0.value]=[form.to0.value,form.from0.value]
    }
    if (a === "group") modal("Group tickets", form("Group Tickets", group));
    if (a === "custom") modal("Plan your tour", form("Custom tour", tour));
    if (a === "ask")
      modal(
        "Request a quote",
        form(
          decodeURIComponent(k),
          F("request", "Travel plans", "text", decodeURIComponent(k)),
        ),
      );
    if (a === "review")
      modal(
        "Share a review",
        form(
          "Review",
          F("review", "Your review", "area") +
            F(
              "consent",
              "I agree to publication of my name and review",
              "checkbox",
              "yes",
            ),
        ),
      );
    if (a === "dest") {
      document.querySelector(".tabs button").click();
      $("#flights").elements.to0.value = s.destinations[k].title;
      $("#book").scrollIntoView();
    }
    if (a === "zoom") {
      const x = s.gallery[k];
      modal(x.title, img(x.image, x.title));
    }
    if (a === "terms")
      modal(
        "Terms & privacy",
        "<p>" +
          h(s.terms) +
          "</p><p>Your enquiry is stored by Time Travel for quotations and booking support. Contact the office for corrections. WhatsApp opens only when you choose it.</p>",
      );
    if (a === "show") {
      const x = s[k][j];
      modal(
        x.title,
        img(x.image, x.title) +
          `<p>${h(x.description)}</p><p class="pre">${h(x.details)}</p>${["departure", "rooms", "hotels", "includes", "excludes", "expiry"].map((t) => (x[t] ? "<p>" + t.toUpperCase() + " · " + h(x[t]) + "</p>" : "")).join("")}<b>${price(x)}</b><div class="row">${ask(x.title) + wa(x.title)}</div>`,
      );
    }
  },
  async (f, p, key) => {
    if(f.id==="travel-search"){
      if(active===1 && p.checkOut<=p.checkIn)return notify("Check-out must be after check-in.")
      if(active===5 && p.from.trim().toLowerCase()===p.to.trim().toLowerCase())return notify("Select two different cities.")
      pending=p
      const [,more,service]=preferences()[active]
      modal(service,"<p>"+Object.values(p).filter(Boolean).map(h).join(" · ")+"</p>"+form(service,more))
      dlg.querySelector("form").dataset.details="1"
      return
    }
    if (f.id === "flights") {
      if(p.returnDate&&p.returnDate<p.date0)return notify("Choose a return date on or after departure.")
      if(p.from0.trim().toLowerCase()===p.to0.trim().toLowerCase())return notify("Select two different cities.")
      current = {
        trip,
        legs: Array.from(
          { length: trip === "Multi-city" ? legs : 1 },
          (_, n) => ({
            from: p["from" + n],
            to: p["to" + n],
            date: p["date" + n],
          }),
        ),
        returnDate: p.returnDate,
      };
      modal(
        "Request flight quote",
        `<p>${current.legs.map((l) => h(l.from) + " → " + h(l.to) + " · " + h(l.date)).join("<br>")}</p><form class="fields" data-service="Flights">${num("adults", "Adults") + num("children", "Children", 0, 0) + num("infants", "Infants", 0, 0) + F("cabin", "Cabin", ["Economy", "Premium economy", "Business", "First"]) + F("flexible", "Dates", ["Fixed", "Flexible"]) + contact() + send("Request flight quote")}</form>`,
      );
      return;
    }
    p.service = f.dataset.service;
    if (p.service === "Flights") Object.assign(p, current);
    if (f.dataset.details)Object.assign(p,pending);
    if(offline){
      const lines=Object.entries(p).filter(([,v])=>v).map(([k,v])=>k==="legs"?v.map(l=>l.from+" → "+l.to+" · "+l.date).join("\n"):k+" · "+v)
      const file=new Blob(["Time Travel — draft only\n"+lines.join("\n")],{type:"text/plain"})
      const a=document.createElement("a")
      a.href=URL.createObjectURL(file);a.download="Time-Travel-Draft.txt";a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      modal("Your travel draft","<p>This draft stays on your device. No booking or enquiry has been sent.</p>"+b("dismiss","Done"))
      return
    }
    const r = await api("enquiry", { key, p });
    f.reset();
    delete f.dataset.key;
    modal(
      "Request received",
      `<p>Reference <b>TT-ENQ-${String(r.id).padStart(4, "0")}</b></p><p>${p.service === "Review" ? "Thank you. Our team will review your submission." : "Our team will confirm availability and price. This is an enquiry, not an issued ticket."}</p>${b("dismiss", "Done")}`,
    );
  },
);
if (location.pathname.startsWith("/blog/")) {
  let j = Number(location.pathname.split("/").pop()),
    x = s.blog[j];
  if (x) {
    document.title = x.title + " | Time Travel";
    root.innerHTML = `<div class="wrap story">${logo}<p><a href="/#blog">← All travel guides</a></p><h1>${h(x.title)}</h1>${img(x.image, x.title)}<p class="pre">${h(x.details)}</p>${ask(x.title)}<h2>More travel guides</h2>${s.blog.map((v, n) => (n !== j ? `<p><a href="/blog/${n}">${h(v.title)}</a></p>` : "")).join("")}</div>`;
  } else root.innerHTML = '<a href="/">Return home</a>';
} else {
  render();
  if (location.hash)
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

if ($(".hero")) import("./motion.js");
if($(".hero")){
 const showGlobe=()=>{if(!$(".atlas").hidden){import("./globe.js").catch(()=>{});obs.disconnect()}}
 const obs=new MutationObserver(showGlobe)
 obs.observe($(".atlas"),{attributes:true,attributeFilter:["hidden"]});showGlobe()
}
