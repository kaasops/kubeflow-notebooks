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

  // Centered in the web app's title bar, styled after its Material components.
  var CSS =
    '.kfnb-ns{position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:1000;' +
    'display:flex;align-items:center;gap:12px;padding:2px 2px 2px 14px;background:#fff;' +
    'border:1px solid rgba(0,0,0,.12);border-radius:20px;box-shadow:0 1px 3px rgba(0,0,0,.12);' +
    'font:500 14px/20px Roboto,"Helvetica Neue",sans-serif;color:rgba(0,0,0,.6)}' +
    '.kfnb-ns-select{appearance:none;-webkit-appearance:none;min-width:200px;margin:0;' +
    'padding:4px 34px 4px 12px;font:400 14px/20px Roboto,"Helvetica Neue",sans-serif;' +
    'color:rgba(0,0,0,.87);background-color:#fff;border:1px solid rgba(0,0,0,.24);' +
    'border-radius:16px;cursor:pointer;outline:none;transition:border-color .15s,box-shadow .15s;' +
    'background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 ' +
    'width=%2710%27 height=%276%27%3E%3Cpath d=%27M0 0l5 6 5-6z%27 fill=%27%23757575%27/%3E%3C/svg%3E");' +
    'background-repeat:no-repeat;background-position:right 14px center}' +
    '.kfnb-ns-select:hover{border-color:rgba(0,0,0,.6)}' +
    '.kfnb-ns-select:focus{border-color:#1976d2;box-shadow:0 0 0 3px rgba(25,118,210,.2)}' +
    '.kfnb-ns-message{padding-right:12px;color:rgba(0,0,0,.6)}';

  function container() {
    if (!document.getElementById('kfnb-ns-style')) {
      var style = document.createElement('style');
      style.id = 'kfnb-ns-style';
      style.textContent = CSS;
      document.head.appendChild(style);
    }
    var box = document.createElement('div');
    box.className = 'kfnb-ns';
    document.body.appendChild(box);
    return box;
  }

  function showMessage(text) {
    var message = document.createElement('span');
    message.className = 'kfnb-ns-message';
    message.textContent = text;
    container().appendChild(message);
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
    label.setAttribute('for', 'kfnb-ns-select');
    label.textContent = 'Namespace';
    var select = document.createElement('select');
    select.id = 'kfnb-ns-select';
    select.className = 'kfnb-ns-select';
    var options = [ALL].concat(namespaces);
    for (var i = 0; i < options.length; i++) {
      var option = document.createElement('option');
      option.value = options[i];
      option.textContent = options[i] === ALL ? 'All namespaces' : options[i];
      select.appendChild(option);
    }
    select.value = initial;
    select.addEventListener('change', function () { apply(cdeh, select.value, namespaces); });
    box.appendChild(label);
    box.appendChild(select);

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
