/* Association K9RCNR — interactions du site (vanilla JS, sans dépendance) */
(function () {
  'use strict';
  var CONTACT_EMAIL = 'contact@k9rcnr.fr';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var euro = function (n) { return n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };

  var yearEl = $('#current-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Menu mobile ---------- */
  var menuBtn = $('#mobile-menu-btn'), menu = $('#mobile-menu');
  if (menuBtn && menu) {
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-controls', 'mobile-menu');
    menuBtn.addEventListener('click', function () {
      var open = menu.classList.toggle('hidden') === false;
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    $$('.mobile-link', menu).forEach(function (a) {
      a.addEventListener('click', function () { menu.classList.add('hidden'); menuBtn.setAttribute('aria-expanded', 'false'); });
    });
  }

  /* ---------- Détails des missions ---------- */
  $$('[data-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = document.getElementById(btn.getAttribute('data-toggle'));
      if (!panel) return;
      var open = panel.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  /* ---------- Modales ---------- */
  var lastFocus = null;
  function openModal(id) {
    var m = document.getElementById(id);
    if (!m) return;
    lastFocus = document.activeElement;
    m.classList.remove('hidden'); m.classList.add('flex');
    document.body.classList.add('overflow-hidden');
    var f = $('input, select, textarea, button', m);
    if (f) setTimeout(function () { f.focus(); }, 30);
  }
  function closeModal(m) {
    m.classList.add('hidden'); m.classList.remove('flex');
    if (!$$('[role="dialog"].flex').length) document.body.classList.remove('overflow-hidden');
    if (lastFocus) lastFocus.focus();
  }
  $$('[role="dialog"]').forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target === m) closeModal(m); });
    $$('[data-close]', m).forEach(function (b) { b.addEventListener('click', function () { closeModal(m); }); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') $$('[role="dialog"].flex').forEach(closeModal);
  });
  $$('[data-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(btn.getAttribute('data-open'));
    });
  });

  /* ---------- Partage : copie du lien ---------- */
  var copyBtn = $('#share-copy');
  if (copyBtn) {
    copyBtn.setAttribute('aria-live', 'polite');
    copyBtn.addEventListener('click', function () {
      var url = copyBtn.getAttribute('data-url');
      var done = function () {
        copyBtn.textContent = 'Lien copié';
        setTimeout(function () { copyBtn.textContent = 'Copier le lien'; }, 2500);
      };
      var manual = function () { window.prompt('Copiez ce lien :', url); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, manual); else manual();
    });
  }

  /* ---------- Envoi des formulaires par messagerie ---------- */
  function feedback(el, ok, html) {
    if (!el) return;
    el.className = ok
      ? 'rounded-xl p-3.5 text-xs font-semibold bg-navyOfficial text-white border-l-4 border-brassGold'
      : 'rounded-xl p-3.5 text-xs font-semibold bg-red-50 border border-red-200 text-crimsonOfficial';
    el.innerHTML = html;
  }
  function validate(form) {
    var ok = true;
    $$('input, select, textarea', form).forEach(function (f) {
      var bad = !f.checkValidity();
      f.classList.toggle('field-error', bad);
      if (bad) ok = false;
    });
    return ok;
  }
  function sendMail(subject, lines) {
    var href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    window.location.href = href;
  }
  var mailNote = 'Votre messagerie s\'ouvre avec le message pré-rempli : il ne vous reste qu\'à l\'envoyer. Si rien ne s\'ouvre, écrivez-nous directement à <a class="underline" href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a>.';
  var val = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; };

  var contactForm = $('#main-contact-form');
  if (contactForm) contactForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var fb = $('#contact-feedback');
    if (!validate(contactForm)) { feedback(fb, false, 'Merci de compléter tous les champs obligatoires (*) et d\'accepter le traitement RGPD.'); return; }
    var subj = $('#contact-subject');
    sendMail('[K9RCNR] ' + subj.options[subj.selectedIndex].text, [
      'Objet : ' + subj.options[subj.selectedIndex].text,
      'Nom & prénom : ' + val('contact-name'),
      'Téléphone : ' + val('contact-phone'),
      'Email : ' + val('contact-email'),
      'Département / commune : ' + val('contact-dept'),
      '', val('contact-message'), '',
      'J\'accepte le traitement confidentiel de ces informations conformément au RGPD.'
    ]);
    feedback(fb, true, mailNote);
  });

  var memberForm = $('#member-application-form');
  if (memberForm) memberForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var fb = $('#member-feedback');
    if (!validate(memberForm)) { feedback(fb, false, 'Merci de compléter tous les champs obligatoires (*) et d\'accepter le traitement RGPD.'); return; }
    sendMail('[K9RCNR] Demande d\'adhésion de soutien — ' + val('app-firstname') + ' ' + val('app-lastname'), [
      'Nom : ' + val('app-lastname'), 'Prénom : ' + val('app-firstname'),
      'Département / région : ' + val('app-region'),
      'Email : ' + val('app-email'), 'Téléphone : ' + (val('app-phone') || 'non renseigné'),
      '', 'Je souhaite adhérer à l\'Association K9RCNR pour soutenir sa cause. Merci de m\'adresser les modalités d\'adhésion.',
      '', val('app-message'), '',
      'J\'accepte le traitement confidentiel de ces informations conformément au RGPD.'
    ]);
    feedback(fb, true, mailNote);
  });

  var sponsorForm = $('#sponsor-form');
  if (sponsorForm) sponsorForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var fb = $('#sponsor-feedback');
    if (!validate(sponsorForm)) { feedback(fb, false, 'Merci de compléter tous les champs obligatoires (*).'); return; }
    sendMail('[K9RCNR] Demande de Dossier de Mécénat — ' + val('sp-company'), [
      'Entreprise : ' + val('sp-company'), 'Interlocuteur & fonction : ' + val('sp-contact'),
      'Email : ' + val('sp-email'), 'Téléphone : ' + val('sp-phone'),
      'Type de mécénat : ' + val('sp-type'), '', 'Précisions :', val('sp-notes')
    ]);
    feedback(fb, true, mailNote);
  });

  /* ---------- Module de don ---------- */
  var state = { amount: 50, monthly: false };
  var FREQ_ON = 'py-2.5 px-3 rounded-lg bg-navyOfficial text-white font-display font-bold text-xs uppercase tracking-wider shadow transition';
  var FREQ_OFF = 'py-2.5 px-3 rounded-lg text-navyOfficial hover:bg-white/60 font-display font-bold text-xs uppercase tracking-wider transition';
  var AMT_ON = 'don-amount-btn py-3 rounded-xl border-2 border-crimsonOfficial bg-crimsonOfficial/10 text-sm font-display font-extrabold text-crimsonOfficial transition';
  var AMT_OFF = 'don-amount-btn py-3 rounded-xl border border-slate-300 bg-white text-sm font-display font-bold text-navyOfficial hover:border-crimsonOfficial transition';
  var amtBtns = $$('.don-amount-btn'), custom = $('#custom-donation-input');
  var pon = $('#freq-ponctuel'), men = $('#freq-mensuel');

  function freqLabel() { return state.monthly ? 'mensuel' : 'ponctuel'; }
  function render() {
    var a = state.amount || 0, suffix = state.monthly ? ' / mois' : '';
    if (pon && men) {
      pon.className = state.monthly ? FREQ_OFF : FREQ_ON; pon.setAttribute('aria-pressed', String(!state.monthly));
      men.className = state.monthly ? FREQ_ON : FREQ_OFF; men.setAttribute('aria-pressed', String(state.monthly));
    }
    amtBtns.forEach(function (b) {
      var on = parseFloat(b.getAttribute('data-amount')) === a && !(custom && custom.value);
      b.className = on ? AMT_ON : AMT_OFF; b.setAttribute('aria-pressed', String(on));
    });
    var g = $('#sim-gross'), n = $('#sim-net'), l = $('#donation-submit-label');
    if (g) g.textContent = (a ? a.toLocaleString('fr-FR') : 0) + ' €' + suffix;
    if (n) n.textContent = euro(Math.round(a * 34) / 100) + suffix;
    if (l) l.textContent = a > 0 ? 'Valider mon don ' + freqLabel() + ' de ' + a.toLocaleString('fr-FR') + ' €' + suffix : 'Choisissez un montant';
  }
  if (pon) pon.addEventListener('click', function () { state.monthly = false; render(); });
  if (men) men.addEventListener('click', function () { state.monthly = true; render(); });
  amtBtns.forEach(function (b) {
    b.addEventListener('click', function () { if (custom) custom.value = ''; state.amount = parseFloat(b.getAttribute('data-amount')); render(); });
  });
  if (custom) custom.addEventListener('input', function () {
    var v = parseFloat(custom.value.replace(',', '.'));
    state.amount = v > 0 ? Math.round(v * 100) / 100 : 0; render();
  });
  render();

  var donBtn = $('#donation-submit');
  if (donBtn) donBtn.addEventListener('click', function () {
    if (!(state.amount > 0)) { if (custom) { custom.focus(); custom.classList.add('field-error'); } return; }
    if (custom) custom.classList.remove('field-error');
    var t = $('#donation-modal-title'), box = $('#donation-summary-box');
    if (t) t.textContent = state.monthly ? 'Don Mensuel Solidaire K9RCNR' : 'Don Ponctuel Solidaire K9RCNR';
    if (box) box.innerHTML = 'Vous souhaitez soutenir l\'Association K9RCNR par un <strong>don ' + freqLabel() + ' de ' +
      state.amount.toLocaleString('fr-FR') + ' €' + (state.monthly ? ' par mois' : '') + '</strong>. Coût réel estimé après réduction d\'impôt de 66 % : <strong>' +
      euro(Math.round(state.amount * 34) / 100) + (state.monthly ? ' par mois' : '') + '</strong>.<br>Laissez-nous vos coordonnées : nous vous adressons le lien de paiement sécurisé ou le RIB associatif, puis votre reçu fiscal.';
    var fb = $('#donation-feedback'); if (fb) { fb.className = 'hidden'; fb.innerHTML = ''; }
    openModal('donation-modal');
  });
  var donForm = $('#donation-confirm-form');
  if (donForm) donForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var fb = $('#donation-feedback');
    if (!validate(donForm)) { feedback(fb, false, 'Merci de compléter tous les champs (obligatoires pour l\'émission du reçu fiscal).'); return; }
    var f = $$('input', donForm).map(function (i) { return i.value.trim(); });
    sendMail('[K9RCNR] Promesse de don ' + freqLabel() + ' — ' + state.amount + ' €', [
      'Montant : ' + state.amount.toLocaleString('fr-FR') + ' €' + (state.monthly ? ' par mois (don mensuel)' : ' (don ponctuel)'),
      'Nom : ' + f[0], 'Prénom : ' + f[1], 'Email : ' + f[2], 'Adresse postale : ' + f[3], '',
      'Merci de m\'adresser le lien de paiement sécurisé ou le RIB associatif, ainsi que le reçu fiscal.'
    ]);
    feedback(fb, true, mailNote);
  });

  /* ---------- Mentions légales, charte, RGPD ---------- */
  var LEGAL = {
    mentions: ['Mentions Légales',
      '<h4>Éditeur du site</h4><p>Association K9RCNR — Recherches de Corps Non Retrouvés, Équipe Cynophile et d\'Investigation. Association régie par la loi du 1er juillet 1901, enregistrée en préfecture sous le n° RNA <strong>W391007379</strong>.</p>' +
      '<p>Contact : <a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a></p>' +
      '<h4>Directeur de la publication</h4><p>Le Président de l\'Association K9RCNR, en sa qualité de représentant légal.</p>' +
      '<h4>Hébergement</h4><p>GitHub Pages — GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.</p>' +
      '<h4>Propriété intellectuelle</h4><p>Le logo, l\'emblème, les textes et la carte de membre K9RCNR sont la propriété exclusive de l\'association. Toute reproduction sans autorisation écrite est interdite.</p>' +
      '<h4>Responsabilité</h4><p>Les informations publiées sont fournies à titre indicatif. L\'association intervient sur mandat des forces de l\'ordre, à la demande des familles, ou de sa propre initiative sur des cas non résolus sélectionnés, toujours après déclaration officielle de disparition et dans le respect des prérogatives des autorités. En cas d\'urgence, composez le 17 ou le 112.</p>'],
    charte: ['Charte Déontologique',
      '<p>Chaque membre de l\'équipe de l\'Association K9RCNR s\'engage, par la signature de la présente charte, à respecter les principes suivants :</p><ul>' +
      '<li><strong>Gratuité absolue</strong> : aucune contrepartie financière n\'est jamais demandée aux familles.</li>' +
      '<li><strong>Respect des autorités</strong> : intervention sur mandat des forces de l\'ordre, à la demande des familles, ou de notre propre initiative sur des cas non résolus sélectionnés. Dans tous les cas, la disparition a été officiellement déclarée, les prérogatives des OPJ sont respectées et toute découverte est signalée immédiatement aux services d\'enquête.</li>' +
      '<li><strong>Préservation des indices</strong> : aucune manipulation sur une zone d\'indication ; marquage GPS, sécurisation à distance et alerte immédiate des enquêteurs.</li>' +
      '<li><strong>Secret et discrétion</strong> : respect du secret de l\'enquête, aucune communication publique (presse, réseaux sociaux) sur une mission sans accord des autorités et de la famille.</li>' +
      '<li><strong>Dignité et respect</strong> des personnes disparues, de leurs proches et des défunts.</li>' +
      '<li><strong>Bien-être animal</strong> : entraînement raisonné, suivi vétérinaire strict, aucun engagement d\'un chien fatigué ou blessé.</li>' +
      '<li><strong>Sécurité de l\'équipe</strong> : respect des consignes du chef de mission, port des équipements de protection, formation au secourisme.</li>' +
      '<li><strong>Usage de la carte de membre</strong> : strictement personnel, restituée en cas de départ ; elle ne confère aucune prérogative de puissance publique.</li></ul>'],
    rgpd: ['Confidentialité & RGPD',
      '<h4>Données collectées</h4><p>Ce site ne dépose aucun cookie publicitaire ni traceur et n\'enregistre aucune donnée de ses visiteurs sur un serveur. Les formulaires préparent un e-mail dans votre propre messagerie : les informations ne sont transmises à l\'association que lorsque vous envoyez ce message. Les boutons de partage sont de simples liens : aucun réseau social n\'est contacté tant que vous ne cliquez pas dessus.</p>' +
      '<h4>Finalités</h4><p>Traitement des demandes d\'appui des familles, liaison avec les autorités, gestion des adhésions, des dons (émission des reçus fiscaux) et des partenariats de mécénat.</p>' +
      '<h4>Conservation</h4><p>Les données sont conservées pendant la durée nécessaire au traitement de la demande, puis selon les obligations légales (notamment comptables et fiscales pour les dons).</p>' +
      '<h4>Vos droits</h4><p>Conformément au RGPD et à la loi Informatique et Libertés, vous disposez d\'un droit d\'accès, de rectification, d\'effacement, de limitation et d\'opposition. Écrivez à <a href="mailto:' + CONTACT_EMAIL + '">' + CONTACT_EMAIL + '</a>. Vous pouvez également saisir la CNIL (<a href="https://www.cnil.fr" target="_blank" rel="noopener">www.cnil.fr</a>).</p>' +
      '<p class="text-xs text-slate-500">Les données transmises ne sont jamais cédées ni vendues à des tiers. Elles peuvent être communiquées aux services d\'enquête uniquement dans le cadre d\'une procédure officielle.</p>']
  };
  $$('[data-legal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var d = LEGAL[btn.getAttribute('data-legal')]; if (!d) return;
      $('#legal-modal-title').textContent = d[0];
      var c = $('#legal-modal-content'); c.innerHTML = d[1]; c.classList.add('legal-content');
      openModal('legal-modal');
    });
  });
})();
