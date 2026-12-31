/* ═══════════════════════════════════════════════════════════
   Rochane Kherbouche · ia.rochane.fr
   Scripts partagés : navigation, trait du correcteur,
   assistant conversationnel, formulaire de contact.
   ═══════════════════════════════════════════════════════════ */
(function () {
  // Témoin lu par le script inline du head : sans lui, la classe .js est
  // retirée et les replis sans script (menu déplié, traits statiques) reviennent.
  window.__siteJs = true;

  // ── WIDGET CHAT : markup injecté sur toutes les pages ──
  var CHAT_HTML = `
<div id="chat-container" class="chat-container">
  <button id="chat-toggle-btn" class="chat-toggle-btn" aria-label="Ouvrir l'assistant de discussion" aria-expanded="false" aria-controls="chat-widget">
    <svg class="fa-comment-dots" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 5.94 2 10.8c0 2.1.84 4.03 2.24 5.55-.18 1.4-.77 2.65-1.55 3.6-.16.2-.02.5.23.48 1.93-.18 3.6-.86 4.9-1.66 1.27.46 2.67.73 4.18.73 5.52 0 10-3.94 10-8.8S17.52 2 12 2zM7.5 12.1a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z"/></svg>
    <svg class="fa-times" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
    <span class="chat-badge" id="chat-badge"></span>
  </button>
  <div class="chat-nudge" id="chat-nudge">
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 5.94 2 10.8c0 2.1.84 4.03 2.24 5.55-.18 1.4-.77 2.65-1.55 3.6-.16.2-.02.5.23.48 1.93-.18 3.6-.86 4.9-1.66 1.27.46 2.67.73 4.18.73 5.52 0 10-3.94 10-8.8S17.52 2 12 2zM7.5 12.1a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6zm4.5 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6z"/></svg> Une question ? Je suis là !
    <button class="chat-nudge-close" id="chat-nudge-close" aria-label="Masquer ce message">✕</button>
  </div>
  <div id="chat-widget" class="chat-widget" role="dialog" aria-label="Assistant de discussion" hidden>
    <div class="chat-header">
      <div class="chat-header-top">
        <div class="chat-header-title">Une question ?</div>
        <button class="chat-header-close" id="chat-close-btn" aria-label="Fermer l'assistant">✕</button>
      </div>
      <div class="chat-header-sub">Je réponds sur les interventions, formats et disponibilités de Rochane.</div>
    </div>
    <div id="chat-messages" class="chat-messages" role="log" aria-live="polite" aria-atomic="false"></div>
    <div class="chat-input-area">
      <textarea id="chat-input" rows="1" placeholder="Votre question ici..." aria-label="Votre question"></textarea>
      <button id="chat-send-btn">Envoyer</button>
    </div>
  </div>
</div>
`;

  function mountChat() {
    if (document.getElementById('chat-container')) return;
    document.body.insertAdjacentHTML('beforeend', CHAT_HTML);
  }

  function initNav() {
  // NAV SCROLL
  window.addEventListener('scroll', () => {
    document.getElementById('main-nav').classList.toggle('scrolled', window.scrollY > 10);
  }, { passive: true });

  // MENU MOBILE
  const navEl = document.getElementById('main-nav');
  const burger = document.getElementById('nav-burger');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = navEl.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    });
    const fermer = () => {
      navEl.classList.remove('menu-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Ouvrir le menu');
    };
    navEl.querySelectorAll('.nav-links a').forEach(a => a.addEventListener('click', fermer));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navEl.classList.contains('menu-open')) { fermer(); burger.focus(); }
    });
    // Le menu ne reste jamais ouvert au-dessus d'un focus ou d'un clic hors de la nav
    navEl.addEventListener('focusout', (e) => {
      if (e.relatedTarget && !navEl.contains(e.relatedTarget)) fermer();
    });
    // En phase de capture : le clic qui referme le menu n'active rien dessous
    document.addEventListener('click', (e) => {
      if (navEl.classList.contains('menu-open') && !navEl.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        fermer();
      }
    }, true);
  }
  }

  // ── TRAIT DU CORRECTEUR ──
  // Seul accent animé du site. Les tracés SVG sont posés ici, à la taille
  // réelle de leur cible ; GSAP (CDN) les dessine à l'entrée dans l'écran.
  // Mouvement réduit, GSAP absent ou bloqué : les traits restent affichés.
  var GSAP_URL = 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js';
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function initTraits() {
    var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var anime = !reduit && 'IntersectionObserver' in window;
    var marques = [];   // { cible, type, svgs, trace }
    var r = function (n) { return Math.round(n * 10) / 10; };

    function svg(cls, w, h, chemins) {
      var s = document.createElementNS(SVG_NS, 'svg');
      s.setAttribute('class', 'trait ' + cls);
      s.setAttribute('viewBox', '0 0 ' + r(w) + ' ' + r(h));
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('focusable', 'false');
      chemins.forEach(function (d) {
        var p = document.createElementNS(SVG_NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('pathLength', '1');
        s.appendChild(p);
      });
      return s;
    }

    // Double soulignement : un tracé par ligne de texte de la cible
    function souligner(m) {
      var hote = m.cible.closest('h1, h2') || m.cible.parentNode;
      hote.classList.add('trait-host');
      var base = hote.getBoundingClientRect();
      var corps = parseFloat(getComputedStyle(m.cible).fontSize);
      Array.prototype.forEach.call(m.cible.getClientRects(), function (l) {
        var w = l.width, h = Math.max(9, corps * 0.2);
        var s = svg('trait-souligne', w, h, [
          'M2 ' + r(h * 0.3) + ' C ' + r(w * 0.25) + ' ' + r(h * 0.1) + ', ' + r(w * 0.6) + ' ' + r(h * 0.48) + ', ' + r(w - 2) + ' ' + r(h * 0.22),
          'M5 ' + r(h * 0.82) + ' C ' + r(w * 0.3) + ' ' + r(h * 0.62) + ', ' + r(w * 0.7) + ' ' + r(h * 0.96) + ', ' + r(w - 6) + ' ' + r(h * 0.72)
        ]);
        s.style.left = r(l.left - base.left) + 'px';
        s.style.top = r(l.bottom - base.top - corps * 0.1) + 'px';
        s.style.width = r(w) + 'px';
        s.style.height = r(h) + 'px';
        hote.appendChild(s);
        m.svgs.push(s);
      });
    }

    // Tiret de marge : il croise la ligne rouge à hauteur du titre
    function cocher(m) {
      m.cible.classList.add('trait-host');
      var s = svg('trait-marge', 28, 8, []);
      m.cible.appendChild(s);
      var b = s.getBoundingClientRect(), w = b.width, h = b.height;
      s.setAttribute('viewBox', '0 0 ' + r(w) + ' ' + r(h));
      var p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', 'M1.5 ' + r(h - 1.5) + ' C ' + r(w * 0.3) + ' ' + r(h * 0.3) + ', ' + r(w * 0.62) + ' ' + r(h * 0.75) + ', ' + r(w - 1.5) + ' 1.5');
      p.setAttribute('pathLength', '1');
      s.appendChild(p);
      m.svgs.push(s);
    }

    // Note entourée : la boucle du correcteur autour d'un chiffre
    function entourer(m) {
      m.cible.classList.add('trait-host');
      var b = m.cible.getBoundingClientRect(), w = b.width, h = b.height;
      var s = svg('trait-note', w, h, [
        'M' + r(w * 0.2) + ' ' + r(h * 0.2) +
        ' C ' + r(w * 0.45) + ' ' + r(h * 0.02) + ', ' + r(w * 0.97) + ' ' + r(h * 0.06) + ', ' + r(w * 0.975) + ' ' + r(h * 0.5) +
        ' C ' + r(w * 0.97) + ' ' + r(h * 0.97) + ', ' + r(w * 0.4) + ' ' + r(h * 0.99) + ', ' + r(w * 0.12) + ' ' + r(h * 0.84) +
        ' C ' + r(w * -0.02) + ' ' + r(h * 0.7) + ', ' + r(w * 0.01) + ' ' + r(h * 0.26) + ', ' + r(w * 0.2) + ' ' + r(h * 0.13) +
        ' C ' + r(w * 0.3) + ' ' + r(h * 0.05) + ', ' + r(w * 0.42) + ' ' + r(h * 0.03) + ', ' + r(w * 0.54) + ' ' + r(h * 0.05)
      ]);
      m.cible.appendChild(s);
      m.svgs.push(s);
    }

    var POSE = { souligne: souligner, marge: cocher, note: entourer };

    function poser(m) {
      m.svgs.forEach(function (s) { s.remove(); });
      m.svgs = [];
      POSE[m.type](m);
      if (anime && !m.trace) m.svgs.forEach(function (s) { s.classList.add('trait-attente'); });
    }

    function recenser(selecteur, type) {
      document.querySelectorAll(selecteur).forEach(function (cible) {
        marques.push({ cible: cible, type: type, svgs: [], trace: false });
      });
    }
    recenser('.hero-title em, .page-title em', 'souligne');
    recenser('.section-title, .article-prose h2', 'marge');
    recenser('.comm-num', 'note');
    if (!marques.length) return;

    function toutPoser() { marques.forEach(poser); }
    function toutMontrer() {
      marques.forEach(function (m) {
        m.trace = true;
        m.svgs.forEach(function (s) { s.classList.remove('trait-attente'); });
      });
    }

    function tracer(m) {
      if (m.trace) return;
      m.trace = true;
      var chemins = [];
      m.svgs.forEach(function (s) {
        s.classList.remove('trait-attente');
        Array.prototype.push.apply(chemins, s.querySelectorAll('path'));
      });
      window.gsap.fromTo(chemins,
        { strokeDasharray: 1, strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          duration: m.type === 'marge' ? 0.45 : 0.9,
          delay: m.type === 'souligne' ? 0.25 : 0,
          stagger: 0.16,
          ease: 'power3.out',
          clearProps: 'strokeDasharray,strokeDashoffset'
        });
    }

    function animer() {
      var io = new IntersectionObserver(function (entrees) {
        entrees.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          marques.forEach(function (m) { if (m.cible === e.target) tracer(m); });
        });
      }, { threshold: 0.6 });
      marques.forEach(function (m) { io.observe(m.cible); });
    }

    function demarrer() {
      toutPoser();
      if (!anime) return;
      var garde = setTimeout(toutMontrer, 3000);
      var s = document.createElement('script');
      s.src = GSAP_URL;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = function () {
        clearTimeout(garde);
        if (window.gsap) animer(); else toutMontrer();
      };
      s.onerror = function () { clearTimeout(garde); toutMontrer(); };
      document.head.appendChild(s);
    }

    // Les mesures attendent les polices : la largeur d'une ligne en dépend
    if (document.fonts && document.fonts.ready) {
      var parti = false;
      var go = function () { if (!parti) { parti = true; demarrer(); } };
      document.fonts.ready.then(go);
      setTimeout(go, 1200);
    } else {
      demarrer();
    }

    // Les traits suivent leur cible : largeur d'écran, zoom du texte, police
    // arrivée après coup. Écritures groupées dans une seule frame.
    var minuteur;
    function reposer() {
      clearTimeout(minuteur);
      minuteur = setTimeout(function () { requestAnimationFrame(toutPoser); }, 150);
    }
    if ('ResizeObserver' in window) {
      var ro = new ResizeObserver(reposer);
      marques.forEach(function (m) { ro.observe(m.cible); });
    } else {
      window.addEventListener('resize', reposer);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reposer);
    window.addEventListener('beforeprint', toutMontrer);
  }

    // ── CHAT ──
    var INITIAL_MSG = "Bonjour ! Je suis l'assistant virtuel de Rochane Kherbouche. Posez-moi vos questions sur ses interventions en entreprise ou en formation, ses outils et son livre.";
    var history = [];

    function getElements() {
      return {
        container: document.getElementById('chat-container'),
        toggle:    document.getElementById('chat-toggle-btn'),
        widget:    document.getElementById('chat-widget'),
        messages:  document.getElementById('chat-messages'),
        input:     document.getElementById('chat-input'),
        send:      document.getElementById('chat-send-btn'),
        closeBtn:  document.getElementById('chat-close-btn'),
        badge:     document.getElementById('chat-badge'),
        nudge:     document.getElementById('chat-nudge'),
        nudgeX:    document.getElementById('chat-nudge-close')
      };
    }

    function escapeHTML(s) {
      return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    // Rendu markdown minimal sur une chaîne DÉJÀ échappée. Seuls quatre motifs
    // produisent des balises : gras, retours à la ligne, listes à puces,
    // liens https absolus. Le texte échappé ne contient plus ni < ni guillemets
    // bruts, les URLs restaurées dans href="" sont donc inertes.
    function renderMarkdown(escaped) {
      // Neutraliser tout octet nul du texte source : \x00 est réservé aux
      // placeholders de liens ci-dessous
      escaped = escaped.replace(/\x00/g, '');
      var links = [];
      // Liens Markdown [label](https://url) : placeholders \x00N\x00, un octet
      // nul ne peut pas provenir du texte échappé
      var processed = escaped.replace(/\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)/g, function (_, label, url) {
        var i = links.length;
        links.push('<a href="' + url + '" target="_blank" rel="noopener" class="chat-link">' + label + ' <span aria-hidden="true">↗</span></a>');
        return '\x00' + i + '\x00';
      });
      // URLs https brutes restantes, ponctuation finale laissée hors du lien
      processed = processed.replace(/https:\/\/[^\s\x00]+/g, function (url) {
        var trail = (url.match(/(?:&quot;|&#39;|[.,;:!?»)\]])+$/) || [''])[0];
        if (trail) url = url.slice(0, url.length - trail.length);
        var i = links.length;
        links.push('<a href="' + url + '" target="_blank" rel="noopener" class="chat-link chat-link-url">' + url + '</a>');
        return '\x00' + i + '\x00' + trail;
      });
      // Gras
      processed = processed.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      // Listes à puces et retours à la ligne
      var html = '';
      var inList = false;
      var needBr = false;
      processed.split('\n').forEach(function (line) {
        var item = line.match(/^\s*[-*]\s+(.*)$/);
        if (item) {
          if (!inList) { html += '<ul>'; inList = true; }
          html += '<li>' + item[1] + '</li>';
          needBr = false;
        } else {
          if (inList) { html += '</ul>'; inList = false; }
          if (needBr) html += '<br>';
          html += line;
          needBr = true;
        }
      });
      if (inList) html += '</ul>';
      // Restaurer les liens
      return html.replace(/\x00(\d+)\x00/g, function (_, i) { return links[+i]; });
    }

    function addMsg(text, who, els) {
      var d = document.createElement('div');
      d.className = 'chat-message ' + who;
      if (who === 'user') {
        // Jamais d'interprétation HTML côté utilisateur
        d.textContent = text;
        d.style.whiteSpace = 'pre-wrap';
      } else {
        d.innerHTML = renderMarkdown(escapeHTML(text));
      }
      els.messages.appendChild(d);
      els.messages.scrollTop = els.messages.scrollHeight;
      return d;
    }

    function openChat(els) {
      // Rendre le panneau au flux avant .open : le reflow forcé laisse la
      // transition opacity/transform se jouer malgré le changement de display
      els.widget.hidden = false;
      void els.widget.offsetWidth;
      els.container.classList.add('open');
      els.toggle.setAttribute('aria-expanded', 'true');
      els.toggle.setAttribute('aria-label', "Fermer l'assistant de discussion");
      if (els.badge) els.badge.style.display = 'none';
      if (els.nudge) els.nudge.classList.remove('visible');
      if (els.messages.children.length === 0) addMsg(INITIAL_MSG, 'ai', els);
      els.input.focus();
    }

    function closeChat(els) {
      els.container.classList.remove('open');
      els.toggle.setAttribute('aria-expanded', 'false');
      els.toggle.setAttribute('aria-label', "Ouvrir l'assistant de discussion");
      // hidden retire le panneau de l'ordre de tabulation, posé après la
      // transition de fermeture (.25s), sauf réouverture entre-temps
      window.setTimeout(function () {
        if (!els.container.classList.contains('open')) els.widget.hidden = true;
      }, 260);
      els.toggle.focus();
    }

    var sending = false;

    async function send(els) {
      if (sending) return;
      var text = els.input.value.trim();
      if (!text) return;
      sending = true;
      if (els.send) els.send.disabled = true;
      // readOnly et non disabled : le focus reste dans le dialogue pendant l'attente
      els.input.readOnly = true;
      addMsg(text, 'user', els);
      els.input.value = '';
      els.input.style.height = 'auto';
      history.push({ role: 'user', parts: [{ text: text }] });

      var loader = document.createElement('div');
      loader.className = 'chat-message ai loading';
      loader.innerHTML = '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span><span class="sr-only">L\'assistant rédige une réponse…</span>';
      els.messages.appendChild(loader);
      els.messages.scrollTop = els.messages.scrollHeight;

      try {
        // Le prompt système est géré côté serveur (_worker.js) : rien d'autre que
        // l'historique de conversation ne transite depuis le navigateur.
        var ctrl = 'AbortController' in window ? new AbortController() : null;
        var delai = ctrl && setTimeout(function () { ctrl.abort(); }, 20000);
        var res = await fetch('/api/chat', {
          signal: ctrl ? ctrl.signal : undefined,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: history })
        });
        clearTimeout(delai);
        if (!res.ok) throw new Error('reponse non ok');
        var data = await res.json();
        els.messages.removeChild(loader);
        var reply = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
        var replyText = reply || 'Désolé, pas de réponse disponible.';
        addMsg(replyText, 'ai', els);
        if (reply) history.push({ role: 'model', parts: [{ text: reply }] });
      } catch(e) {
        // Repli unique (échec réseau, statut HTTP en erreur ou JSON invalide),
        // sans détail technique dans le fil
        if (loader.parentNode) els.messages.removeChild(loader);
        addMsg("L'assistant est momentanément indisponible. Réessayez dans un instant.", 'ai', els);
        // La question non aboutie sort de l'historique et revient dans le champ
        if (history.length && history[history.length - 1].role === 'user') history.pop();
        els.input.value = text;
      } finally {
        sending = false;
        if (els.send) els.send.disabled = false;
        els.input.readOnly = false;
        els.input.focus();
      }
    }

    function init() {
      var els = getElements();
      if (!els.container || !els.toggle) return;

      els.toggle.addEventListener('click', function() {
        if (els.container.classList.contains('open')) {
          closeChat(els);
        } else {
          openChat(els);
        }
      });

      if (els.closeBtn) {
        els.closeBtn.addEventListener('click', function(e) {
          e.stopPropagation();
          closeChat(els);
        });
      }

      if (els.send) {
        els.send.addEventListener('click', function() { send(els); });
      }

      if (els.input) {
        els.input.addEventListener('keydown', function(e) {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(els); }
        });
        els.input.addEventListener('input', function() {
          els.input.style.height = 'auto';
          els.input.style.height = els.input.scrollHeight + 'px';
        });
      }

      if (els.nudgeX) {
        els.nudgeX.addEventListener('click', function(e) {
          e.stopPropagation();
          if (els.nudge) els.nudge.classList.remove('visible');
        });
      }

      if (els.nudge) {
        els.nudge.addEventListener('click', function(e) {
          if (e.target === els.nudgeX) return;
          openChat(els);
        });
      }

      // Escape ferme le panneau (closeChat rend le focus au déclencheur)
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && els.container.classList.contains('open')) {
          closeChat(els);
        }
      });

      // Piège de focus : Tab boucle sur les éléments focusables du panneau
      els.widget.addEventListener('keydown', function(e) {
        if (e.key !== 'Tab') return;
        var focusables = els.widget.querySelectorAll(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) { e.preventDefault(); last.focus(); }
        } else if (document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      });

      // Un clic hors du panneau le referme
      document.addEventListener('click', function (e) {
        if (els.container.classList.contains('open') && !els.container.contains(e.target)) closeChat(els);
      });

      // Bulle d'invite : proposée une fois par session à mi-page, retirée dès
      // que le pied de page entre à l'écran pour ne pas en couvrir les liens.
      var nudgeVu = false;
      try { nudgeVu = sessionStorage.getItem('chat-nudge') === '1'; } catch (_) {}
      var pied = document.querySelector('footer');
      var dernierY = window.scrollY;
      // Au clavier, le bouton reste en place : il doit rester atteignable et visible
      var auClavier = false;
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Tab') return;
        auClavier = true;
        els.container.classList.remove('chat-retrait');
      });
      window.addEventListener('scroll', function () {
        if (auClavier) return;
        var y = window.scrollY;
        var descend = y > dernierY + 4, monte = y < dernierY - 4;
        if (descend || monte) {
          els.container.classList.toggle('chat-retrait', descend && !els.container.classList.contains('open'));
          dernierY = y;
        }
      }, { passive: true });
      if (els.nudge && !nudgeVu) {
        window.addEventListener('scroll', function () {
          var contact = document.getElementById('contact');
          if ((pied && pied.getBoundingClientRect().top < window.innerHeight) ||
              (contact && contact.getBoundingClientRect().top < window.innerHeight)) {
            els.nudge.classList.remove('visible');
            return;
          }
          if (!nudgeVu && window.scrollY + window.innerHeight >= document.body.scrollHeight * 0.55) {
            nudgeVu = true;
            try { sessionStorage.setItem('chat-nudge', '1'); } catch (_) {}
            els.nudge.classList.add('visible');
          }
        }, { passive: true });
      }
    }

    // ── CONTACT FORM ──
    function initForm() {
      var form = document.getElementById('contact-form');
      if (!form) return;
      // Erreur de saisie affichée sous le champ, reliée par aria-describedby.
      // Un message par champ et par cause ; à défaut, celui du navigateur.
      var MESSAGES = {
        'cf-nom': { valueMissing: 'Indiquez votre nom.' },
        'cf-email': {
          valueMissing: 'Indiquez votre adresse email.',
          typeMismatch: 'Cette adresse email est incomplète. Exemple : nom@domaine.fr'
        },
        'cf-message': { valueMissing: 'Décrivez votre projet en quelques mots.' }
      };
      // Une adresse sans point dans le domaine (nom@domaine) est refusée
      function controler(c) {
        if (c.type !== 'email') return;
        var v = c.value.trim();
        c.setCustomValidity(v && !/^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(v) ? MESSAGES['cf-email'].typeMismatch : '');
      }
      function messagePour(c) {
        var m = MESSAGES[c.id] || {};
        for (var cause in m) { if (c.validity[cause]) return m[cause]; }
        return c.validationMessage;
      }
      form.setAttribute('novalidate', '');
      var champs = form.querySelectorAll('input:not([type="hidden"]), textarea, select');
      function marquer(c) {
        controler(c);
        var id = c.id + '-err', p = document.getElementById(id);
        if (c.validity.valid) {
          if (p) p.remove();
          c.removeAttribute('aria-invalid');
          c.removeAttribute('aria-describedby');
          return true;
        }
        if (!p) {
          p = document.createElement('p');
          p.id = id;
          p.className = 'field-err';
          c.insertAdjacentElement('afterend', p);
        }
        p.textContent = messagePour(c);
        c.setAttribute('aria-invalid', 'true');
        c.setAttribute('aria-describedby', id);
        return false;
      }
      champs.forEach(function (c) {
        if (!c.id) return;
        c.addEventListener('input', function () { if (c.hasAttribute('aria-invalid')) marquer(c); });
      });
      form.addEventListener('submit', function (e) {
        var premier = null;
        champs.forEach(function (c) { if (c.id && !marquer(c) && !premier) premier = c; });
        if (premier) { e.preventDefault(); e.stopImmediatePropagation(); premier.focus(); }
      });
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        var btn = document.getElementById('submit-btn');
        var ok = document.getElementById('form-success');
        var err = document.getElementById('form-error');
        btn.textContent = 'Envoi...';
        btn.disabled = true;
        err.hidden = true;
        var envoye = false;
        try {
          var r = await fetch(form.action, {
            method: 'POST',
            body: new FormData(form),
            headers: { 'Accept': 'application/json' }
          });
          if (r.ok) {
            ok.hidden = false;
            err.hidden = true;
            form.reset();
            btn.textContent = 'Envoyé ✓';
            envoye = true;
          } else { throw new Error(); }
        } catch(_) {
          // La saisie reste en place ; le message d'erreur porte le lien courriel
          err.hidden = false;
          btn.textContent = 'Envoyer';
          btn.disabled = false;
          err.focus();
        }
        // Navigation vers la page de confirmation, uniquement sur succes reel de la
        // requete. Hors du try : une navigation qui echouerait ne doit pas retomber
        // dans le catch et declencher le repli mailto. Le message de confirmation
        // reste affiche en place, il sert de repli si la navigation n'aboutit pas.
        if (envoye) window.location.assign('/merci');
      });
    }

  // ── FILTRES DE LA BIBLIOTHÈQUE RESSOURCES ──
  function initFilters() {
    var bar = document.querySelector('.filter-bar');
    if (!bar) return;
    var sections = document.querySelectorAll('[data-res-section]');
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('.filter-btn');
      if (!btn) return;
      var f = btn.dataset.filter;
      bar.querySelectorAll('.filter-btn').forEach(function (b) {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      sections.forEach(function (s) {
        s.style.display = (f === 'all' || s.dataset.resSection === f) ? '' : 'none';
      });
    });
  }


    // ── MESURE D'AUDIENCE, EVENEMENTS UMAMI ──
    // Cablage par delegation sur document : le contenu de ressources.html evolue,
    // aucun ecouteur n'est attache a une liste figee de liens.
    function umamiPret() {
      return !!(window.umami && typeof window.umami.track === 'function');
    }

    function envoyer(nom, props) {
      if (!umamiPret()) return;
      if (props) window.umami.track(nom, props);
      else window.umami.track(nom);
    }

    function initAnalytics() {
      // Conversion du formulaire : declenchee a l'arrivee sur merci.html, pas au clic
      // sur le bouton. Seule une page de confirmation reellement atteinte prouve que
      // Formspree a accepte l'envoi.
      if (location.pathname === '/merci' || location.pathname === '/merci.html') {
        envoyer('conversion-formulaire-contact');
      }

      document.addEventListener('click', function (e) {
        var a = e.target.closest('a[href]');
        if (!a) return;

        var href = a.getAttribute('href') || '';
        var nom = null, props = null;

        if (href.indexOf('cal.com/rochane') !== -1) {
          nom = 'clic-cal-com';
        } else if (href.indexOf('chroniquesociale.com') !== -1) {
          nom = 'clic-bon-de-commande-livre';
        } else if (href.indexOf('livre.rochane.fr') !== -1) {
          nom = 'telechargement-extrait-livre';
        } else if (href.indexOf('chat.whatsapp.com') !== -1) {
          nom = 'clic-communaute-whatsapp';
        } else if (href.indexOf('/guides/') !== -1 && /\.pdf$/.test(href)) {
          // Guides pratiques servis par le site : un seul evenement, le nom du
          // fichier part en propriete, reutilisable pour les guides suivants.
          nom = 'telechargement-guide';
          props = { guide: href.slice(href.lastIndexOf('/') + 1).replace(/\.pdf$/, '') };
        } else if (a.matches('.essai-lien, [data-ressource]')) {
          // Ressources mises en avant : cartes a essayer, entree par besoin, offres
          var r = a.querySelector('.essai-nom');
          nom = 'clic-ressource';
          props = { ressource: (r ? r.textContent : a.dataset.ressource).trim() };
        } else if (a.classList.contains('proj-card') && a.closest('#outils, #guides-pratiques')) {
          // Le nom de l'outil part en propriete, pas en evenement distinct :
          // un seul evenement quel que soit le nombre d'outils listes.
          var t = a.querySelector('.proj-name');
          nom = 'clic-outil-externe';
          props = { outil: (t ? t.textContent : href).trim() };
        }
        if (!nom) return;

        // Tous les liens instrumentes portent target="_blank" : la page courante
        // n'est pas dechargee, la requete a le temps de partir. Le cas d'une
        // navigation dans le meme onglet est traite par securite, le contenu du
        // site pouvant evoluer : l'evenement part d'abord, la navigation suit,
        // avec un delai de garde pour ne jamais bloquer le visiteur.
        var memeOnglet = a.target !== '_blank'
          && !e.defaultPrevented
          && e.button === 0
          && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

        if (!memeOnglet || !umamiPret()) {
          envoyer(nom, props);
          return;
        }

        e.preventDefault();
        var parti = false;
        var suivre = function () {
          if (parti) return;
          parti = true;
          window.location.href = a.href;
        };
        var envoi = props ? window.umami.track(nom, props) : window.umami.track(nom);
        Promise.resolve(envoi).then(suivre, suivre);
        setTimeout(suivre, 1000);
      });
    }

  // Livre 3D : l'iframe (three.js) n'est chargée qu'à l'approche de l'écran
  function initLivre() {
    var cadres = document.querySelectorAll('iframe[data-src]');
    if (!cadres.length) return;
    var charger = function (f) {
      if (!f.dataset.src) return;
      f.src = f.dataset.src;
      f.removeAttribute('data-src');
      f.removeAttribute('tabindex');
    };
    // Le focus clavier qui entre dans le cadre l'amène à l'écran
    window.addEventListener('blur', function () {
      var a = document.activeElement;
      if (a && a.tagName === 'IFRAME' && a.closest('.book3d-frame')) {
        a.scrollIntoView({ block: 'center' });
      }
    });
    if (!('IntersectionObserver' in window)) { cadres.forEach(charger); return; }
    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { io.unobserve(e.target); charger(e.target); }
      });
    }, { rootMargin: '300px 0px' });
    cadres.forEach(function (f) { io.observe(f); });
    // Navigation clavier : le cadre est chargé avant que le focus ne l'atteigne
    document.addEventListener('keydown', function surTab(e) {
      if (e.key !== 'Tab') return;
      document.removeEventListener('keydown', surTab);
      io.disconnect();
      document.querySelectorAll('iframe[data-src]').forEach(charger);
    });
  }

  // Séries défilantes de l'accueil sur téléphone : la carte qui reçoit le focus
  // clavier est amenée entière dans la série
  function initSeries() {
    var series = document.querySelectorAll('#offres .offers-grid, #demarche .steps-grid, #preuves .case-grid');
    series.forEach(function (s) {
      // Série sans lien (les étapes) : la zone défilante devient atteignable au
      // clavier et prend le nom du titre de sa section
      var section = s.closest('.section-wrap');
      var titre = section && section.querySelector('.section-title');
      if (titre && !s.querySelector('a, button')) {
        s.setAttribute('role', 'group');
        s.setAttribute('aria-label', titre.textContent.replace(/\s+/g, ' ').trim());
        var mq = window.matchMedia('(max-width: 35em)');
        var regler = function () { if (mq.matches) s.tabIndex = 0; else s.removeAttribute('tabindex'); };
        regler();
        if (mq.addEventListener) mq.addEventListener('change', regler);
      }
      s.addEventListener('focusin', function (e) {
        if (s.scrollWidth <= s.clientWidth) return;
        var carte = e.target.closest ? e.target : null;
        while (carte && carte.parentNode !== s) carte = carte.parentNode;
        if (carte) carte.scrollIntoView({ inline: 'nearest', block: 'nearest' });
      });
    });
  }

  // Le formulaire de l'accueil reprend le format de la page d'où vient le visiteur
  function initOrigine() {
    var TYPES = { '/conferences': 'Conférence', '/ateliers-formations': 'Formation / Atelier', '/accompagnement': 'Accompagnement' };
    var chemin = location.pathname.replace(/\.html$/, '');
    if (TYPES[chemin]) {
      document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a[href$="#contact"]');
        if (a) { try { sessionStorage.setItem('contact-type', TYPES[chemin]); } catch (_) {} }
      });
    }
    var sel = document.getElementById('cf-type');
    if (!sel) return;
    try {
      var t = sessionStorage.getItem('contact-type');
      if (t && !sel.value) { sel.value = t; sessionStorage.removeItem('contact-type'); }
    } catch (_) {}
  }

  function boot() {
    mountChat();
    initNav();
    initSeries();
    initOrigine();
    initTraits();
    initLivre();
    initFilters();
    init();
    initForm();
    initAnalytics();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
