// Envoi des e-mails (confirmation de l'adresse, mot de passe oublié) par Resend (resend.com), choisi par Julian le
// 13/12/2026. Sans clé RESEND_API_KEY, rien ne part : le lien est écrit dans le journal du serveur (développement).

export interface Courriel {
  a: string;
  sujet: string;
  /** Texte brut ; le HTML en est tiré par mettreEnPage. */
  texte: string;
  /** Lien principal du message, mis en bouton dans la version HTML. */
  lien: { libelle: string; url: string };
}

export interface Expediteur {
  envoyer(c: Courriel): Promise<void>;
}

const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Version HTML : parchemin, encre et or, comme le jeu (couleurs de la charte, docs/direction-artistique/tokens). */
export function mettreEnPage(c: Courriel): string {
  const paragraphes = c.texte.split('\n\n').map((p) => `<p style="margin:0 0 14px">${echapper(p).replace(/\n/g, '<br>')}</p>`).join('');
  return `<!DOCTYPE html><html lang="fr"><body style="margin:0;padding:24px;background:#15110E">
  <div style="max-width:520px;margin:0 auto;background:#EFE5CC;border:2px solid #C9A96A;border-radius:6px;padding:28px 32px;font-family:Georgia,'EB Garamond',serif;font-size:16px;line-height:1.5;color:#1E1712">
    <p style="margin:0 0 18px;font-size:22px;letter-spacing:3px;color:#7A4B22;text-align:center">ERASER</p>
    ${paragraphes}
    <p style="margin:22px 0;text-align:center"><a href="${echapper(c.lien.url)}" style="display:inline-block;padding:10px 22px;background:#1E1712;color:#EFE5CC;border:1px solid #C9A96A;border-radius:4px;text-decoration:none">${echapper(c.lien.libelle)}</a></p>
    <p style="margin:0;font-size:13px;color:#7A4B22">Si le bouton ne marche pas, copiez cette adresse dans votre navigateur :<br>${echapper(c.lien.url)}</p>
  </div></body></html>`;
}

/** Envoi réel par l'API de Resend. */
export function expediteurResend(cle: string, de: string): Expediteur {
  return {
    async envoyer(c) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: de, to: [c.a], subject: c.sujet, text: `${c.texte}\n\n${c.lien.libelle} : ${c.lien.url}`, html: mettreEnPage(c) }),
      });
      if (!r.ok) throw new Error(`Resend a refusé l'envoi (${r.status}) : ${(await r.text()).slice(0, 300)}`);
    },
  };
}

/** Pas de clé : le message est écrit dans le journal du serveur, lien compris (pour essayer en local). */
export const expediteurJournal: Expediteur = {
  async envoyer(c) {
    console.log(`[e-mail non envoyé, pas de RESEND_API_KEY] à ${c.a} : « ${c.sujet} » → ${c.lien.url}`);
  },
};

/** Pour les tests : garde les messages. */
export function expediteurMemoire(): Expediteur & { envoyes: Courriel[] } {
  const envoyes: Courriel[] = [];
  return { envoyes, async envoyer(c) { envoyes.push(c); } };
}
