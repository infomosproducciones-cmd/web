"use strict";

// Número de WhatsApp con prefijo de país (34 = España), sin + ni espacios
const WHATSAPP = "34689602837";

// --- Medición (solo si el visitante acepta las cookies) ---
const META_PIXEL = "1592509272897577";
const CLARITY_ID = "zpurfbxrsv"; // ID del proyecto de Microsoft Clarity (vacío = Clarity desactivado)
const CK_KEY = "mos-cookies"; // "si" o "no": guarda la elección del visitante

let midiendo = false;
function track(evento, datos, personalizado, eventID) {
  if (!midiendo) return;
  if (window.fbq) {
    if (eventID) fbq(personalizado ? "trackCustom" : "track", evento, datos || {}, { eventID });
    else fbq(personalizado ? "trackCustom" : "track", evento, datos || {});
  }
  if (window.clarity) clarity("event", evento);
}
function empezarAMedir() {
  if (midiendo) return;
  midiendo = true;
  // Código oficial del píxel de Meta
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,"script","https://connect.facebook.net/en_US/fbevents.js");
  fbq("init", META_PIXEL);
  fbq("track", "PageView");
  // Código oficial de Microsoft Clarity
  if (CLARITY_ID) {
    (function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",CLARITY_ID);
    clarity("consentv2", { ad_Storage: "granted", analytics_Storage: "granted" });
  }
}
function borrarCookiesDeMedicion() {
  const dominios = ["", location.hostname, "." + location.hostname.split(".").slice(-2).join(".")];
  document.cookie.split(";").map(c => c.split("=")[0].trim())
    .filter(n => /^(_fbp|_fbc|_clck|_clsk|CLID|MUID)$/.test(n))
    .forEach(n => dominios.forEach(d => {
      document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
    }));
}
const ck = document.getElementById("ck");
document.getElementById("ck-yes").addEventListener("click", () => {
  localStorage.setItem(CK_KEY, "si");
  ck.classList.remove("on");
  empezarAMedir();
});
document.getElementById("ck-no").addEventListener("click", () => {
  localStorage.setItem(CK_KEY, "no");
  ck.classList.remove("on");
  if (midiendo) { borrarCookiesDeMedicion(); location.reload(); }
});
document.getElementById("ck-open").addEventListener("click", () => ck.classList.add("on"));
if (localStorage.getItem(CK_KEY) === "si") empezarAMedir();
else if (localStorage.getItem(CK_KEY) !== "no") ck.classList.add("on");

// --- Vídeos: se reproducen al pulsar; solo uno a la vez ---
const players = document.querySelectorAll(".player");
players.forEach(p => {
  const v = p.querySelector("video");
  const esVsl = p.classList.contains("vsl");
  const empezarConSonido = () => {
    players.forEach(o => { if (o !== p) o.querySelector("video").pause(); });
    v.controls = true;
    p.classList.remove("auto");
    p.classList.add("on");
    v.play();
  };
  p.addEventListener("click", () => {
    if (p.classList.contains("on")) return;
    if (p.classList.contains("auto")) {
      // Estaba en silencio: vuelve al principio con sonido
      v.loop = false;
      v.muted = false;
      v.currentTime = 0;
      p.dataset.contado = "1";
      track("ViewContent", { content_name: "VSL" });
      empezarConSonido();
      return;
    }
    empezarConSonido();
  });
  v.addEventListener("play", () => {
    if (v.muted) return; // el arranque en silencio de la VSL no para otros vídeos
    players.forEach(o => { if (o !== p) o.querySelector("video").pause(); });
  });

  // VSL: arranca sola en silencio (en móvil, versión ligera)
  if (esVsl) {
    const ahorro = navigator.connection && navigator.connection.saveData;
    if (window.matchMedia("(max-width: 768px)").matches && v.dataset.movil) v.src = v.dataset.movil;
    if (!ahorro) {
      v.muted = true;
      v.loop = true;
      v.preload = "auto";
      const intento = v.play();
      if (intento) intento.then(() => p.classList.add("auto")).catch(() => { v.pause(); v.muted = false; v.loop = false; });
      // Si la sacan de pantalla mientras va en silencio, se para (ahorra datos)
      {
        let pendiente = false;
        const revisar = () => {
          pendiente = false;
          if (!p.classList.contains("auto")) return;
          const r = p.getBoundingClientRect();
          const visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height * 0.25;
          const otroSonando = [...players].some(o => o !== p && !o.querySelector("video").paused);
          if (visible && !otroSonando) { if (v.paused) v.play().catch(() => {}); }
          else if (!v.paused) v.pause();
        };
        addEventListener("scroll", () => { if (!pendiente) { pendiente = true; setTimeout(revisar, 150); } }, { passive: true });
      }
    }
  }

  // Medición de vídeos (la VSL cuenta como vista al activar el sonido)
  const nombre = esVsl ? "vsl" : v.getAttribute("src").split("/").pop().replace(".mp4", "");
  let visto = false;
  v.addEventListener("play", () => {
    if (visto || v.muted) return;
    visto = true;
    if (nombre === "vsl") { if (!p.dataset.contado) track("ViewContent", { content_name: "VSL" }); }
    else track("VideoReproducido", { video: nombre }, true);
  });
  if (nombre === "vsl") {
    const marcas = [25, 50, 75, 95], hechas = new Set();
    v.addEventListener("timeupdate", () => {
      if (!v.duration || v.muted) return;
      const pct = (v.currentTime / v.duration) * 100;
      marcas.forEach(m => {
        if (pct >= m && !hechas.has(m)) { hechas.add(m); track("VSL" + m, { porcentaje: m }, true); }
      });
    });
  }
});

// --- Tarifas vistas: se registra una vez cuando al menos la mitad de las tarjetas de precios está en pantalla ---
// Sirve para saber cuánta gente empieza el cuestionario sin haber visto los precios.
const tarifas = document.querySelector("#servicios .offers");
if (tarifas && "IntersectionObserver" in window) {
  const obs = new IntersectionObserver(entradas => {
    entradas.forEach(e => {
      // Si aún no ha aceptado las cookies, se sigue observando para contarlo cuando acepte y vuelva a verlas.
      if (e.isIntersecting && midiendo) { track("TarifasVistas", {}, true); obs.disconnect(); }
    });
  }, { threshold: 0.5 });
  obs.observe(tarifas);
}

// --- Contenido externo (Spotify, Google Maps): solo se carga si el visitante lo pide ---
// Así no se conecta con Spotify ni con Google (ni se ponen sus cookies) sin permiso.
document.querySelectorAll("[data-embed]").forEach(box => {
  box.querySelector("button").addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = box.dataset.embed;
    f.title = box.dataset.title;
    f.loading = "lazy";
    f.referrerPolicy = "strict-origin-when-cross-origin";
    if (box.dataset.allow) f.allow = box.dataset.allow;
    box.replaceChildren(f);
    box.classList.add("loaded");
  });
});

// --- Ver captura original ---
const lb = document.getElementById("lb");
document.querySelectorAll(".proof").forEach(b => b.addEventListener("click", () => {
  lb.querySelector("img").src = b.dataset.img;
  lb.classList.add("on");
}));
lb.addEventListener("click", () => lb.classList.remove("on"));
document.addEventListener("keydown", e => { if (e.key === "Escape") lb.classList.remove("on"); });

// --- Cuestionario ---
// Filtro: si el presupuesto es menor de 500 €, no se abre WhatsApp.
const lowQ = document.getElementById("q-low");
const qs = [...document.querySelectorAll(".q")].filter(q => q !== lowQ);
const answers = {};
let i = 0;
const bar = document.getElementById("bar"), back = document.getElementById("back");
function show(n) {
  lowQ.classList.remove("on");
  qs.forEach((q, k) => q.classList.toggle("on", k === n));
  i = n;
  bar.style.width = (n / qs.length) * 100 + "%";
  back.style.visibility = n > 0 ? "visible" : "hidden";
}
let quizEmpezado = false;
qs.forEach((q, k) => q.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
  if (!quizEmpezado) { quizEmpezado = true; track("QuizIniciado", {}, true); }
  if (b.hasAttribute("data-low")) {
    track("QuizDescartado", { motivo: "presupuesto menor de 500 €" }, true);
    qs.forEach(x => x.classList.remove("on"));
    lowQ.classList.add("on");
    back.style.visibility = "hidden";
    return;
  }
  answers[q.dataset.key] = b.textContent.trim();
  show(k + 1);
})));
document.getElementById("low-back").addEventListener("click", () => show(qs.findIndex(q => q.dataset.key === "presupuesto")));
back.addEventListener("click", () => show(Math.max(0, i - 1)));
// Cada respuesta del cuestionario se convierte en una frase natural para el WhatsApp.
// Si algún día cambia el texto de un botón y no está aquí, se usa la respuesta tal cual.
const FRASES = {
  servicio: {
    "Crear mi canción desde cero": "Me gustaría crear contigo una canción desde cero.",
    "Ya tengo mi instrumental": "Ya tengo mi instrumental y me gustaría grabar mis voces contigo.",
    "Tengo varias canciones, ¿por cuál empiezo?": "Tengo varias canciones y me gustaría que me aconsejaras por cuál empezar."
  },
  punto: {
    "Solo tengo la idea o la letra": "De momento tengo la idea o la letra.",
    "Tengo una maqueta": "Ya tengo una maqueta.",
    "Ya está grabada": "La canción ya está grabada."
  },
  experiencia: {
    "Menos de un año, estoy empezando": "Llevo menos de un año haciendo música.",
    "Entre 1 y 5 años": "Llevo entre 1 y 5 años haciendo música.",
    "Más de 5 años": "Llevo más de 5 años haciendo música."
  },
  donde: {
    "Vivo cerca, me va perfecto": "Vivo cerca, así que puedo ir al estudio sin problema.",
    "Vivo lejos, pero puedo viajar": "Vivo lejos, pero puedo viajar para ir al estudio.",
    "Necesitaría trabajar online": "Me pilla lejos, así que necesitaría trabajar online."
  },
  presupuesto: {
    "Entre 500 y 900 €": "Tengo pensado invertir entre 500 y 900 €",
    "Entre 900 y 2.000 €": "Tengo pensado invertir entre 900 y 2.000 €",
    "Más de 2.000 €": "Tengo pensado invertir más de 2.000 €"
  },
  cuando: {
    "Lo antes posible": "y me gustaría empezar lo antes posible.",
    "En 1–3 meses": "y me gustaría empezar en los próximos 1 a 3 meses.",
    "Sin prisa": "y no tengo prisa por empezar."
  }
};
function frase(key) {
  const a = answers[key] || "";
  return (FRASES[key] && FRASES[key][a]) || a;
}

document.getElementById("enviar").addEventListener("click", () => {
  const input = document.getElementById("nombre");
  const nombre = input.value.trim().slice(0, 60);
  if (!nombre) { input.focus(); return; }
  const msg =
`¡Hola, Mos! Soy ${nombre} y te escribo desde tu web. ${frase("experiencia")}

${frase("servicio")} ${frase("punto")} ${frase("donde")}

${frase("presupuesto")} ${frase("cuando")}

¿Cuándo podemos hablar?`;
  bar.style.width = "100%";
  // Lead para Meta. No se envía el nombre: solo las respuestas generales.
  // El eventID servirá para no contar dos veces el lead cuando se conecte la API de conversiones.
  track("Lead", {
    content_name: "Cuestionario WhatsApp",
    servicio: answers.servicio, punto: answers.punto, experiencia: answers.experiencia, donde: answers.donde,
    presupuesto: answers.presupuesto, cuando: answers.cuando
  }, false, "lead-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8));
  window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
});
