/* Preenche a página com os dados de dados.js (só texto, nada de HTML). */
(function () {
  var D = window.PAGINA || {};
  document.querySelectorAll("[data-p]").forEach(function (el) {
    var v = D[el.getAttribute("data-p")];
    if (typeof v === "string" && v.trim()) el.textContent = v;
  });
  var numero = String(D.whatsapp || "").replace(/\D/g, "");
  var msg = String(D.mensagem || "Olá! Quero saber mais sobre o sistema.").replace("{sistema}", document.body.getAttribute("data-sistema") || "");
  document.querySelectorAll("[data-whats]").forEach(function (a) {
    a.setAttribute("href", "https://wa.me/" + numero + "?text=" + encodeURIComponent(msg));
    a.setAttribute("rel", "noopener");
    a.setAttribute("target", "_blank");
  });
  if (D.cor && /^#[0-9a-fA-F]{6}$/.test(D.cor)) document.documentElement.style.setProperty("--cor", D.cor);
  document.title = (document.body.getAttribute("data-sistema") || "Sistema") + " | " + (D.empresa || "");
})();
