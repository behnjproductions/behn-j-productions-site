// Même envoi Netlify que la page React, sans recharger le site ou ouvrir un nouvel onglet.
const form = document.querySelector('#bjp-contact form[name="project-contact"]');
if (form) {
  const submit = form.querySelector('button[type="submit"]');
  const feedback = document.createElement('p');
  feedback.tabIndex = -1;
  feedback.hidden = true;
  feedback.setAttribute('role', 'status');
  feedback.style.cssText = 'font:inherit;margin:0;grid-column:1/-1;line-height:1.5';
  submit.before(feedback);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    const original = [...submit.childNodes];
    const data = new FormData(form);
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    feedback.hidden = true;
    submit.textContent = 'Envoi en cours…';
    try {
      await submitContact(data, {
        signal: AbortSignal.timeout(25000),
        fetcher: async (url, options) => {
          const response = await fetch(url, options);
          if ((await response.clone().text()).includes('name="bjp-webstudio"')) {
            throw new Error('Réponse inattendue');
          }
          return response;
        }
      });
      form.reset();
      feedback.style.color = '#245a40';
      feedback.textContent = 'Merci, votre demande a bien été transmise à Behn J. Productions.';
    } catch {
      feedback.style.color = '#9f1204';
      feedback.textContent = 'Envoi non confirmé. Réessayez dans quelques instants ou appelez-nous au 514 458-4730.';
    } finally {
      submit.replaceChildren(...original);
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      feedback.hidden = false;
      feedback.focus();
    }
  });
}
