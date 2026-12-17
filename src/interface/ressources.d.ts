// Images importées par Vite en adresse data: (suffixe ?inline), pour qu'elles voyagent avec le code (jeu et atelier).
declare module '*.webp?inline' {
  const adresse: string;
  export default adresse;
}
