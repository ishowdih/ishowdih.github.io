(function () {
  'use strict';

  var USER = 'ishowdih';
  var API = 'https://api.github.com/users/' + USER;

  var LANG_COLORS = {
    JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
    HTML: '#e34c26', CSS: '#563d7c', Java: '#b07219', C: '#555555',
    'C++': '#f34b7d', 'C#': '#178600', Go: '#00ADD8', Rust: '#dea584',
    Shell: '#89e051', Lua: '#000080', PHP: '#4F5D95', Ruby: '#701516',
    Swift: '#F05138', Kotlin: '#A97BFF', Dart: '#00B4AB', Zig: '#ec915c',
    'Jupyter Notebook': '#DA5B0B'
  };

  var repos = [];
  var profile = null;

  // ---------- mobile nav ----------

  var toggle = document.getElementById('nav-toggle');
  var links = document.getElementById('nav-links');

  toggle.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });

  links.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      links.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  // ---------- helpers ----------

  function getJSON(url) {
    return fetch(url, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      });
  }

  function relTime(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 3600) return 'just now';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 2592000) return Math.floor(s / 86400) + 'd ago';
    if (s < 31536000) return Math.floor(s / 2592000) + 'mo ago';
    return Math.floor(s / 31536000) + 'y ago';
  }

  function esc(str) {
    var d = document.createElement('div');
    d.textContent = str == null ? '' : String(str);
    return d.innerHTML;
  }

  function langColor(lang) {
    return LANG_COLORS[lang] || '#5b6873';
  }

  // ---------- rendering ----------

  function repoCard(r) {
    var lang = r.language
      ? '<span><span class="lang-dot" style="background:' +
        langColor(r.language) + '"></span>' + esc(r.language) + '</span>'
      : '';
    var desc = r.description
      ? esc(r.description)
      : '<span style="color:var(--faint)">no description</span>';
    var flags = [];
    if (r.fork) flags.push('<span>fork</span>');
    if (r.archived) flags.push('<span>archived</span>');
    return '<article class="card repo-card">' +
      '<a class="repo-title" href="' + esc(r.html_url) + '" target="_blank" rel="noopener">' +
      esc(r.name) + '</a>' +
      '<p class="repo-desc">' + desc + '</p>' +
      '<div class="repo-meta">' + lang +
      '<span>&#9733; ' + r.stargazers_count + '</span>' +
      '<span>&#9737; ' + r.forks_count + '</span>' +
      flags.join('') +
      '<span class="spacer"></span>' +
      '<span>updated ' + relTime(r.updated_at) + '</span>' +
      '</div></article>';
  }

  function currentList() {
    var q = document.getElementById('repo-search').value.trim().toLowerCase();
    var lang = document.getElementById('lang-filter').value;
    var sort = document.getElementById('repo-sort').value;

    var list = repos.filter(function (r) {
      if (lang && r.language !== lang) return false;
      if (q && (r.name + ' ' + (r.description || '')).toLowerCase().indexOf(q) === -1) {
        return false;
      }
      return true;
    });

    list.sort(function (a, b) {
      if (sort === 'stars') return b.stargazers_count - a.stargazers_count;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
    return list;
  }

  function renderRepos() {
    var grid = document.getElementById('repo-grid');
    var empty = document.getElementById('repo-empty');
    var list = currentList();
    grid.innerHTML = list.map(repoCard).join('');
    empty.hidden = list.length > 0;
  }

  function populateLangs() {
    var sel = document.getElementById('lang-filter');
    var langs = {};
    repos.forEach(function (r) { if (r.language) langs[r.language] = true; });
    Object.keys(langs).sort().forEach(function (l) {
      var opt = document.createElement('option');
      opt.value = l;
      opt.textContent = l;
      sel.appendChild(opt);
    });
  }

  function showProfile(p) {
    profile = p;
    if (p.bio) {
      document.getElementById('bio').textContent = p.bio;
      document.getElementById('about-bio').textContent = p.bio;
    }
    var joined = p.created_at ? new Date(p.created_at).getUTCFullYear() : '';
    var bits = [];
    if (p.name && p.name !== p.login) bits.push(p.name);
    if (p.location) bits.push(p.location);
    bits.push(p.public_repos + ' repos',
              p.followers + ' followers',
              p.following + ' following');
    if (joined) bits.push('on github since ' + joined);
    document.getElementById('profile-meta').textContent = bits.join(' \u00b7 ');
    document.getElementById('about-meta').textContent = bits.join(' \u00b7 ');
  }

  function showError() {
    document.getElementById('repo-grid').innerHTML = '';
    document.getElementById('repo-error').hidden = false;
  }

  // ---------- data loading ----------

  function load() {
    document.getElementById('repo-error').hidden = true;
    var grid = document.getElementById('repo-grid');
    grid.innerHTML = '<div class="skeleton card"></div>'.repeat(3);

    getJSON(API).then(showProfile).catch(function () {});

    getJSON(API + '/repos?per_page=100&sort=updated')
      .then(function (list) {
        repos = list.filter(function (r) { return !r.fork; });
        if (repos.length === 0) repos = list;
        populateLangs();
        renderRepos();
      })
      .catch(showError);
  }

  document.getElementById('repo-search').addEventListener('input', renderRepos);
  document.getElementById('lang-filter').addEventListener('change', renderRepos);
  document.getElementById('repo-sort').addEventListener('change', renderRepos);
  document.getElementById('retry-btn').addEventListener('click', load);

  load();
})();