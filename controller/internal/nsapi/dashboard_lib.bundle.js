// Stand-in for the Kubeflow central dashboard library that the Jupyter web app
// loads from /dashboard_lib.bundle.js. Without a dashboard the web app opens
// the hard-coded "kubeflow-user" namespace; this script instead selects a
// namespace the user can access (from /api/namespaces) and renders the
// namespace picker the web app hides while "connected" to a dashboard.
(function () {
  'use strict';

  var STORAGE_KEY = 'kubeflow-notebooks:namespace';
  var ALL = '{all}';

  function remember(value) {
    try { window.localStorage.setItem(STORAGE_KEY, value); } catch (e) { /* private mode */ }
  }

  function remembered() {
    try { return window.localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function apply(cdeh, value, namespaces) {
    if (value === ALL) {
      if (cdeh.onAllNamespacesSelected) { cdeh.onAllNamespacesSelected(namespaces); }
    } else if (cdeh.onNamespaceSelected) {
      cdeh.onNamespaceSelected(value);
    }
    remember(value);
  }

  function container() {
    var box = document.createElement('div');
    box.setAttribute('data-kubeflow-notebooks-namespace', '');
    box.style.cssText = 'position:fixed;top:12px;right:16px;z-index:1000;' +
      'font:14px Roboto,"Helvetica Neue",sans-serif;background:#fff;padding:6px 10px;' +
      'border-radius:4px;box-shadow:0 1px 4px rgba(0,0,0,.25);display:flex;gap:8px;align-items:center';
    document.body.appendChild(box);
    return box;
  }

  function showMessage(text) {
    container().textContent = text;
  }

  function render(cdeh, namespaces) {
    if (namespaces.length === 0) {
      showMessage('No namespaces available. Ask an administrator for access.');
      return;
    }
    var saved = remembered();
    var initial = (saved === ALL || namespaces.indexOf(saved) !== -1) ? saved : namespaces[0];

    var box = container();
    var label = document.createElement('label');
    label.textContent = 'Namespace';
    var select = document.createElement('select');
    select.style.cssText = 'font:inherit;padding:2px 4px';
    var options = [ALL].concat(namespaces);
    for (var i = 0; i < options.length; i++) {
      var option = document.createElement('option');
      option.value = options[i];
      option.textContent = options[i] === ALL ? 'All namespaces' : options[i];
      select.appendChild(option);
    }
    select.value = initial;
    select.addEventListener('change', function () { apply(cdeh, select.value, namespaces); });
    label.appendChild(select);
    box.appendChild(label);

    apply(cdeh, initial, namespaces);
  }

  function load(cdeh) {
    fetch('/api/namespaces', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(function (resp) {
        if (!resp.ok) { throw new Error('HTTP ' + resp.status); }
        return resp.json();
      })
      .then(function (body) { render(cdeh, body.namespaces || []); })
      .catch(function (err) { showMessage('Failed to load namespaces: ' + err.message); });
  }

  // The web app calls init(callback) on window "load" and assigns
  // onNamespaceSelected / onAllNamespacesSelected on the handler it receives.
  window.centraldashboard = {
    CentralDashboardEventHandler: {
      init: function (callback) {
        var cdeh = {};
        callback(cdeh, false);
        load(cdeh);
      }
    }
  };
})();
