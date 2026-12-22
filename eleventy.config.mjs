import { HtmlBasePlugin } from "@11ty/eleventy";
import QRCode from "qrcode";

export default function (cfg) {
  // Préfixe les liens (/services/ → /nom-du-depot/services/) tant que le site
  // est servi sur xxx.github.io/nom-du-depot/. Avec le nom de domaine : "/".
  cfg.addPlugin(HtmlBasePlugin);
  cfg.addPassthroughCopy({ "src/assets": "assets" });

  // {{ valeur | tr(lang) }} : prend la version fr ou en d'un texte {fr:"…", en:"…"}
  cfg.addFilter("tr", (v, lang) =>
    v && typeof v === "object" && !Array.isArray(v) && lang in v ? v[lang] : v
  );
  cfg.addFilter("json", (v) => JSON.stringify(v));
  cfg.addFilter("nbServices", (univers) => univers.reduce((n, u) => n + u.services.length, 0));
  cfg.addFilter("nomUnivers", (id, univers, lang) => {
    const u = univers.find((x) => x.id === id);
    return u ? u.nom[lang] : "";
  });

  // {{ lien | qr | safe }} : QR code (image SVG) qui ouvre ce lien quand on le scanne
  cfg.addAsyncFilter("qr", async (lien) =>
    lien ? QRCode.toString(String(lien), { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#2b2f33", light: "#ffffff" } }) : ""
  );

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    pathPrefix: process.env.PATH_PREFIX || "/",
    templateFormats: ["njk"],
    htmlTemplateEngine: "njk",
  };
}
