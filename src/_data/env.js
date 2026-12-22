// Adresse publique du site, utilisée pour les liens de partage et le plan du site.
// Elle est fournie par GitHub au moment de la construction (voir .github/workflows/deploy.yml).
export default {
  url: (process.env.SITE_URL || "https://lft-multiservices.fr").replace(/\/$/, ""),
};
