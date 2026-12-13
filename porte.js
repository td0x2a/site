// La porte. Le chemin demandé sert de clé : s'il est le bon, la page s'ouvre ; sinon, rien ne se passe.
(async () => {
  const seg = decodeURIComponent(location.pathname.split("/").filter(Boolean)[0] || "");
  if (!seg || !window.crypto || !crypto.subtle) return;
  const enc = new TextEncoder();
  const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  try {
    const empreinte = hex(await crypto.subtle.digest("SHA-256", enc.encode(seg)));
    const r = await fetch("/portes/" + empreinte.slice(0, 24) + ".json");
    if (!r.ok) return;
    const p = await r.json();
    const base = await crypto.subtle.importKey("raw", enc.encode(seg), "PBKDF2", false, ["deriveKey"]);
    const cle = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(p.s), iterations: 150000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const clair = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(p.i) }, cle, b64(p.d))));
    // Deux langues derrière la même porte : #en ou #fr choisit, sinon la langue du navigateur.
    const montrer = () => {
      const h = location.hash.slice(1);
      const langue = h === "en" || h === "fr" ? h : (navigator.language || "fr").toLowerCase().startsWith("fr") ? "fr" : "en";
      const page = langue === "en" && clair.en ? clair.en : clair;
      const main = document.querySelector("main");
      document.title = page.titre;
      document.documentElement.lang = page === clair ? "fr" : "en";
      const poser = (sel, fait) => { const e = document.querySelector(sel); if (e && fait) fait(e); };
      poser("header nav", page.nav && ((e) => { e.innerHTML = page.nav; }));
      poser("header .sig", page.racine && ((e) => { e.href = page.racine; }));
      poser("footer span:last-child", page.pied && ((e) => { e.textContent = page.pied; }));
      poser("a.visually-hidden", page.saut && ((e) => { e.textContent = page.saut; }));
      main.innerHTML = page.html;
      window.scrollTo(0, 0);
      main.focus();
    };
    montrer();
    addEventListener("hashchange", montrer);
  } catch (e) { /* mauvaise clé : on reste sur la page d'erreur */ }
})();
