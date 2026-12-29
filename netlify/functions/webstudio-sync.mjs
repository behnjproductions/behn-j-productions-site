// Fonction programmée de Netlify. Aucun paramètre public ne choisit la cible ou la branche.
export const config = { schedule: '4,14,24,34,44,54 * * * *' };

const dispatch = 'https://api.github.com/repos/behnjproductions/behn-j-productions-site/actions/workflows/webstudio.yml/dispatches';

export default async function synchronize(_request, context) {
  if (context?.deploy?.context !== 'production' || context.deploy.published === false) return;
  const token = process.env.BJP_WEBSTUDIO_DISPATCH?.trim();
  if (!token) throw new Error('BJP · autorisation GitHub absente dans les fonctions de production');

  let response;
  try {
    response = await fetch(dispatch, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(12_000),
      headers: {
        'User-Agent': 'BJP-Netlify-Webstudio',
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer '+token,
        'X-GitHub-Api-Version': '2026-03-10',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ref:'main'})
    });
  } catch {
    // Pas de deuxième envoi si la réponse s'est perdue. Prochaine tentative au prochain passage.
    throw new Error('BJP · GitHub indisponible lors de la demande de vérification');
  }
  if (response.status !== 200 && response.status !== 204) {
    throw new Error('BJP · contrôle Webstudio refusé par GitHub (HTTP '+response.status+')');
  }
  const result = response.status === 200 ? await response.json().catch(()=>null) : null;
  const id = Number.isSafeInteger(result?.workflow_run_id) ? ' · '+result.workflow_run_id : '';
  console.log('BJP · vérification Webstudio demandée à GitHub'+id);
}
