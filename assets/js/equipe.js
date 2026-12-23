(function () {
  'use strict';
  var URL_API = 'https://qtvnmgpscddlkuybdzph.supabase.co';
  var CLE_PUBLIQUE = 'sb_publishable_CiJEioCIQR6T73V8DXcXgg_vf8YYZZV'; // clé publique : les droits sont contrôlés côté serveur
  var DOMAINE = '@equipe.k9rcnr.fr';
  var TAILLE_MAX = 25 * 1024 * 1024;
  var RUBRIQUES = { ressource: 'Ressources', lien: 'Liens', outil: 'Outils', modele: 'Modèles de documents' };
  var $ = function (id) { return document.getElementById(id); };

  // La session disparaît à la fermeture de l'onglet.
  var sb = window.supabase.createClient(URL_API, CLE_PUBLIQUE, {
    auth: { storage: window.sessionStorage, persistSession: true, detectSessionInUrl: false }
  });
  var moi = null, elements = [], rubrique = 'ressource';

  function el(balise, texte, classe) {
    var e = document.createElement(balise);
    if (texte) e.textContent = texte;
    if (classe) e.className = classe;
    return e;
  }
  function bouton(texte, action, classe) {
    var b = el('button', texte, classe); b.type = 'button';
    b.addEventListener('click', action); return b;
  }
  function dire(zone, texte, ok) {
    zone.textContent = texte || ''; zone.hidden = !texte;
    zone.classList.toggle('ok', !!ok);
  }
  function montrer(vue) {
    ['connexion', 'activation', 'espace'].forEach(function (v) { $('vue-' + v).hidden = v !== vue; });
  }
  // Désactive le bouton pendant l'envoi et affiche les erreurs dans le formulaire.
  function surEnvoi(id, action) {
    var f = $(id);
    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      var zone = f.querySelector('.message'), b = f.querySelector('.principal');
      dire(zone, ''); b.disabled = true;
      try { await action(f, zone); }
      catch (err) { dire(zone, err && err.lisible ? err.message : 'Connexion au serveur impossible. Réessayez dans un instant.'); }
      b.disabled = false;
    });
  }
  function erreur(texte) { var e = new Error(texte); e.lisible = true; return e; }

  async function comptes(corps) {
    var s = (await sb.auth.getSession()).data.session;
    var entetes = { 'Content-Type': 'application/json', apikey: CLE_PUBLIQUE };
    if (s) entetes.Authorization = 'Bearer ' + s.access_token;
    var r = await fetch(URL_API + '/functions/v1/equipe-comptes', { method: 'POST', headers: entetes, body: JSON.stringify(corps) });
    var d = await r.json().catch(function () { return {}; });
    if (!r.ok) throw erreur(d.erreur || 'Action impossible.');
  }
  async function connecter(identifiant, mdp) {
    var r = await sb.auth.signInWithPassword({ email: identifiant.trim().toLowerCase() + DOMAINE, password: mdp });
    if (r.error) {
      if (r.error.status === 429) throw erreur('Trop de tentatives. Patientez quelques minutes.');
      if (r.error.status === 400) throw erreur('Identifiant ou mot de passe incorrect.');
      throw r.error;
    }
    await ouvrir();
  }
  function memeMdp(a, b) { if ($(a).value !== $(b).value) throw erreur('Les deux mots de passe sont différents.'); return $(a).value; }

  async function ouvrir() {
    var s = (await sb.auth.getSession()).data.session;
    if (!s) { montrer('connexion'); return; }
    var r = await sb.from('membres').select('id,nom,role').eq('id', s.user.id).maybeSingle();
    if (r.error) throw r.error;
    if (!r.data) { await sb.auth.signOut(); montrer('connexion'); return; }
    moi = r.data;
    $('qui').textContent = moi.nom + (moi.role === 'admin' ? ' (administrateur)' : '');
    $('btn-membres').hidden = moi.role !== 'admin';
    montrer('espace');
    await charger();
  }

  /* ---------- Ressources ---------- */
  async function charger() {
    var r = await sb.from('ressources').select('*, membres(nom)').order('cree_le', { ascending: false });
    if (r.error) { dire($('etat'), 'Chargement impossible. Rechargez la page.'); return; }
    elements = r.data; afficher();
  }
  function afficher() {
    var nav = $('onglets'), liste = $('liste'), q = $('recherche').value.trim().toLowerCase();
    nav.textContent = ''; liste.textContent = '';
    Object.keys(RUBRIQUES).forEach(function (k) {
      var n = elements.filter(function (x) { return x.categorie === k; }).length;
      var b = bouton(RUBRIQUES[k] + ' (' + n + ')', function () { rubrique = k; $('recherche').value = ''; afficher(); });
      b.setAttribute('aria-pressed', String(!q && k === rubrique)); nav.append(b);
    });
    // Une recherche porte sur toutes les rubriques.
    var vus = elements.filter(function (x) {
      return q ? [x.titre, x.description, x.fichier_nom, x.url].join(' ').toLowerCase().includes(q) : x.categorie === rubrique;
    });
    if (!vus.length) liste.append(el('li', q ? 'Aucun résultat.' : 'Cette rubrique est vide.', 'vide'));
    vus.forEach(function (x) {
      var li = el('li'), c = el('div', '', 'corps');
      c.append(el('strong', x.titre));
      if (x.description) c.append(el('p', x.description));
      c.append(el('small', [q && RUBRIQUES[x.categorie], x.fichier_nom, x.membres && x.membres.nom, new Date(x.cree_le).toLocaleDateString('fr-FR')].filter(Boolean).join(' · ')));
      li.append(c);
      if (x.url && /^https?:\/\//i.test(x.url)) {
        var a = el('a', 'Ouvrir', 'bouton'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', 'Ouvrir ' + x.titre + ' (nouvel onglet)'); li.append(a);
      }
      if (x.fichier) li.append(bouton('Télécharger', function () { telecharger(x); }));
      if (moi.role === 'admin' || x.cree_par === moi.id) li.append(bouton('Supprimer', function () { supprimer(x); }, 'danger'));
      liste.append(li);
    });
  }
  async function telecharger(x) {
    dire($('etat'), '');
    var r = await sb.storage.from('equipe').download(x.fichier);
    if (r.error) { dire($('etat'), 'Téléchargement impossible.'); return; }
    var u = URL.createObjectURL(r.data), a = el('a');
    a.href = u; a.download = x.fichier_nom || 'document'; document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 10000);
  }
  async function supprimer(x) {
    if (!window.confirm('Supprimer définitivement « ' + x.titre + ' » ?')) return;
    dire($('etat'), '');
    if (x.fichier) {
      var f = await sb.storage.from('equipe').remove([x.fichier]);
      if (f.error) { dire($('etat'), 'Suppression impossible.'); return; }
    }
    var r = await sb.from('ressources').delete().eq('id', x.id);
    if (r.error) dire($('etat'), 'Suppression impossible.');
    await charger();
  }
  surEnvoi('form-ajout', async function (f) {
    var url = $('r-url').value.trim(), fichier = $('r-fichier').files[0], chemin = null;
    if (!url && !fichier) throw erreur('Indiquez un lien ou choisissez un fichier.');
    if (url && !/^https?:\/\//i.test(url)) throw erreur('Le lien doit commencer par https:// ou http://.');
    if (fichier && fichier.size > TAILLE_MAX) throw erreur('Ce fichier dépasse 25 Mo.');
    if (fichier) {
      chemin = crypto.randomUUID();
      var d = await sb.storage.from('equipe').upload(chemin, fichier, { contentType: 'application/octet-stream' });
      if (d.error) throw erreur("L'envoi du fichier a échoué.");
    }
    var r = await sb.from('ressources').insert({
      categorie: $('r-categorie').value, titre: $('r-titre').value.trim(), description: $('r-description').value.trim() || null,
      url: url || null, fichier: chemin, fichier_nom: fichier ? fichier.name : null
    });
    if (r.error) {
      if (chemin) await sb.storage.from('equipe').remove([chemin]);
      throw erreur("L'enregistrement a échoué.");
    }
    rubrique = $('r-categorie').value; $('recherche').value = '';
    f.reset(); $('dlg-ajout').close(); await charger();
  });

  /* ---------- Comptes ---------- */
  function motDePasse() {
    var a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    while (s.length < 16) {
      var n = crypto.getRandomValues(new Uint8Array(1))[0];
      if (n < 256 - 256 % a.length) s += a[n % a.length];
    }
    return s.match(/.{4}/g).join('-');
  }
  async function listerMembres() {
    var r = await sb.from('membres').select('id,identifiant,nom,role').order('nom');
    if (r.error) throw r.error;
    var ul = $('membres'), zone = $('form-membre').querySelector('.message');
    ul.textContent = '';
    r.data.forEach(function (m) {
      var li = el('li'), c = el('div', '', 'corps');
      c.append(el('strong', m.nom), el('small', m.identifiant + (m.role === 'admin' ? ' · administrateur' : ''))); li.append(c);
      if (m.id !== moi.id) {
        li.append(bouton('Nouveau mot de passe', function () {
          if (!window.confirm('Remplacer le mot de passe de ' + m.nom + ' ?')) return;
          var p = motDePasse();
          agir(zone, { action: 'reinitialiser', id: m.id, motdepasse: p }, 'Nouveau mot de passe de ' + m.identifiant + ' : ' + p);
        }), bouton('Supprimer', function () {
          if (window.confirm('Supprimer le compte de ' + m.nom + ' ?')) agir(zone, { action: 'supprimer', id: m.id }, 'Compte supprimé.');
        }, 'danger'));
      }
      ul.append(li);
    });
  }
  async function agir(zone, corps, succes) {
    dire(zone, '');
    try { await comptes(corps); await listerMembres(); dire(zone, succes, true); }
    catch (e) { dire(zone, e.lisible ? e.message : 'Action impossible.'); }
  }
  surEnvoi('form-membre', async function (f, zone) {
    var p = motDePasse(), id = $('n-identifiant').value.trim().toLowerCase();
    await comptes({ action: 'creer', identifiant: id, nom: $('n-nom').value, role: $('n-role').value, motdepasse: p });
    f.reset(); dire(zone, 'Compte créé. Identifiant : ' + id + ' — mot de passe provisoire : ' + p + ' (à transmettre de vive voix ou par messagerie chiffrée).', true);
    await listerMembres();
  });
  surEnvoi('form-compte', async function (f, zone) {
    var r = await sb.auth.updateUser({ password: memeMdp('m-mdp', 'm-mdp2') });
    if (r.error) throw erreur(r.error.code === 'same_password' ? "Choisissez un mot de passe différent de l'actuel." : 'Changement impossible. Reconnectez-vous puis réessayez.');
    f.reset(); dire(zone, 'Mot de passe changé.', true);
  });

  /* ---------- Connexion et activation ---------- */
  surEnvoi('form-connexion', async function (f) {
    await connecter($('c-identifiant').value, $('c-mdp').value); f.reset();
  });
  var jeton = (location.hash.match(/^#activation=([\w-]+)$/) || [])[1];
  surEnvoi('form-activation', async function (f) {
    var p = memeMdp('a-mdp', 'a-mdp2'), id = $('a-identifiant').value;
    await comptes({ action: 'activer', jeton: jeton, identifiant: id, nom: $('a-nom').value, motdepasse: p });
    history.replaceState(null, '', location.pathname);
    await connecter(id, p); f.reset();
  });

  Object.keys(RUBRIQUES).forEach(function (k) { var o = el('option', RUBRIQUES[k]); o.value = k; $('r-categorie').append(o); });
  function ouvrirDialogue(id) { var z = $(id).querySelector('.message'); if (z) dire(z, ''); $(id).showModal(); }
  $('btn-ajouter').addEventListener('click', function () { $('r-categorie').value = rubrique; ouvrirDialogue('dlg-ajout'); });
  $('btn-compte').addEventListener('click', function () { ouvrirDialogue('dlg-compte'); });
  $('btn-membres').addEventListener('click', function () {
    ouvrirDialogue('dlg-membres');
    listerMembres().catch(function () { dire($('form-membre').querySelector('.message'), 'Chargement impossible.'); });
  });
  $('btn-sortir').addEventListener('click', async function () { await sb.auth.signOut({ scope: 'local' }); location.replace(location.pathname); });
  document.querySelectorAll('[data-fermer]').forEach(function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });
  $('dlg-membres').addEventListener('close', function () { dire($('form-membre').querySelector('.message'), ''); });
  $('recherche').addEventListener('input', afficher);
  sb.auth.onAuthStateChange(function (ev) { if (ev === 'SIGNED_OUT') { elements = []; moi = null; montrer('connexion'); } });

  if (jeton) montrer('activation');
  else ouvrir().catch(function () { montrer('connexion'); dire($('form-connexion').querySelector('.message'), 'Connexion au serveur impossible. Réessayez dans un instant.'); });
})();
