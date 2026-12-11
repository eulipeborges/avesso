/* Avesso — ponte entre o app e o Supabase (dados, login e IA). Substitui o ambiente do claude.ai. */
window.__own = true;
(function () {
  var SB_URL = 'https://jjljhqjjhbnszngltabk.supabase.co', SB_KEY = 'sb_publishable__opVG_eqp68c26wlY5QhFQ_8AJFEbl9';
  var sbP = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').then(function (m) {
    return m.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'avesso.auth' } });
  });
  var userP = null, iaOff = false;

  /* ---------- cache local (abre mesmo sem internet) ---------- */
  function idb() { return new Promise(function (res, rej) { var r = indexedDB.open('avesso-cache', 1); r.onupgradeneeded = function () { r.result.createObjectStore('c') }; r.onsuccess = function () { res(r.result) }; r.onerror = function () { rej(r.error) } }) }
  function cGet(k) { return idb().then(function (db) { return new Promise(function (res) { var q = db.transaction('c').objectStore('c').get(k); q.onsuccess = function () { res(q.result || null) }; q.onerror = function () { res(null) } }) }).catch(function () { return null }) }
  function cPut(k, v) { return idb().then(function (db) { var t = db.transaction('c', 'readwrite'); t.objectStore('c').put(v, k) }).catch(function () { }) }

  /* ---------- tela de login ---------- */
  function loginUI(sb) {
    return new Promise(function (resolve) {
      var css = '#auth{position:fixed;inset:0;z-index:998;display:grid;place-items:center;background:var(--bg);padding:24px}#auth form{width:min(360px,100%);display:grid;gap:12px;text-align:center}#auth .ic{width:76px;height:76px;margin:0 auto 6px;border-radius:18px;display:grid;place-items:center;background:linear-gradient(180deg,rgb(255 255 255/.26),rgb(255 255 255/.06) 38%,rgb(255 255 255/0) 60%),linear-gradient(180deg,#1BC6FB,#1E8CF6 52%,#1D5FF0);box-shadow:0 10px 26px rgb(30 110 240/.3)}#auth h1{font:700 28px/1.1 -apple-system,system-ui,sans-serif;margin:0}#auth p{margin:0 0 6px;color:var(--ink2);font-size:15px}#auth input{font:17px -apple-system,system-ui,sans-serif;padding:14px 16px;border-radius:12px;border:0;background:var(--bg2);color:var(--ink);outline:none}#auth input:focus{box-shadow:0 0 0 2px var(--acc)}#auth button{font:600 17px -apple-system,system-ui,sans-serif;min-height:50px;border-radius:14px;border:0;cursor:pointer}#auth .pri{background:var(--acc);color:#fff}#auth .sec{background:none;color:var(--acc);display:block;width:100%;text-align:center;justify-content:center}#auth .msg{min-height:20px;font-size:14px;color:var(--bad)}#auth .msg.ok{color:var(--good)}';
      var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      var el = document.createElement('div'); el.id = 'auth';
      el.innerHTML = '<form autocomplete="on"><div class="ic"><svg width="62" height="62" viewBox="0 0 100 100" fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round"><path d="M50 33 24 79M50 33l26 46" stroke-width="15" opacity=".16"/><path d="M44.2 19.5a6.2 6.2 0 1 1 9.1 5.4c-2 1.1-3.3 2.5-3.3 4.8v3" stroke-width="5.4" opacity=".9"/><path d="M50 33 24 79" stroke-width="8.6" opacity=".97"/><path d="M50 33l26 46" stroke-width="8.6" opacity=".78"/><path d="M30.5 66.5h39" stroke-width="8.6" opacity=".55"/></svg></div><h1>Avesso</h1><p id="amode">Entre para ver seu armário em qualquer aparelho.</p><input id="aem" type="email" inputmode="email" autocomplete="email" placeholder="E-mail" required><input id="apw" type="password" autocomplete="current-password" placeholder="Senha (mínimo 6 caracteres)" minlength="6" required><label id="aterm" style="display:none;gap:10px;align-items:flex-start;text-align:start;font-size:13px;color:var(--ink2)"><input type="checkbox" id="acheck" style="width:20px;height:20px;padding:0;margin-top:1px;flex:none"><span>Li e aceito os <a href="termos.html" target="_blank" style="color:var(--acc)">Termos de Uso</a> e a <a href="privacidade.html" target="_blank" style="color:var(--acc)">Política de Privacidade</a>.</span></label><div class="msg" id="amsg"></div><button class="pri" type="submit" id="ago">Entrar</button><button class="sec" type="button" id="aswap">Criar conta</button><button class="sec" type="button" id="aforgot" style="font-weight:400;font-size:15px">Esqueci minha senha</button><button class="sec" type="button" id="alocal" style="font-weight:400;font-size:15px">Usar sem conta, só neste aparelho</button></form>';
      document.body.appendChild(el);
      var creating = false, $ = function (i) { return document.getElementById(i) };
      $('aswap').onclick = function () { creating = !creating; $('ago').textContent = creating ? 'Criar conta' : 'Entrar'; $('aswap').textContent = creating ? 'Já tenho conta' : 'Criar conta'; $('apw').autocomplete = creating ? 'new-password' : 'current-password'; $('amsg').textContent = ''; $('aterm').style.display = creating ? 'flex' : 'none'; $('aforgot').style.display = creating ? 'none' : 'block' };
      $('aforgot').onclick = async function () { var m = $('amsg'), em = $('aem').value.trim(); if (!em) { m.className = 'msg'; m.textContent = 'Digite seu e-mail acima e toque de novo.'; return } m.className = 'msg'; m.textContent = 'Enviando…'; var r = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname }); m.className = r.error ? 'msg' : 'msg ok'; m.textContent = r.error ? String(r.error.message) : 'Se esse e-mail tiver conta, enviamos um link para criar uma senha nova. Abra o link neste aparelho.' };
      $('alocal').onclick = function () { el.remove(); resolve(null) };
      el.querySelector('form').onsubmit = async function (ev) {
        ev.preventDefault(); var m = $('amsg'); m.className = 'msg'; m.textContent = 'Aguarde…'; $('ago').disabled = true;
        var email = $('aem').value.trim(), pw = $('apw').value;
        if (creating && !$('acheck').checked) { m.textContent = 'Para criar a conta, aceite os Termos e a Política de Privacidade.'; $('ago').disabled = false; return }
        try {
          var r = creating ? await sb.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: location.origin + location.pathname } }) : await sb.auth.signInWithPassword({ email: email, password: pw });
          if (r.error) throw r.error;
          if (r.data && r.data.session) { el.remove(); resolve(r.data.session.user); return }
          m.className = 'msg ok'; m.textContent = 'Conta criada. Confirme pelo link que chegou no seu e-mail e depois toque em Entrar.';
          creating = false; $('ago').textContent = 'Entrar'; $('aswap').textContent = 'Criar conta';
        } catch (e) {
          var t = String(e && e.message || e);
          m.textContent = /Invalid login/i.test(t) ? 'E-mail ou senha incorretos.' : /not confirmed/i.test(t) ? 'Confirme seu e-mail pelo link que enviamos e tente de novo.' : /registered/i.test(t) ? 'Esse e-mail já tem conta. Toque em "Já tenho conta".' : t;
        }
        $('ago').disabled = false;
      };
    });
  }
  function getUser() {
    if (!userP) userP = sbP.then(async function (sb) { var s = await sb.auth.getSession(); return s.data && s.data.session ? s.data.session.user : loginUI(sb) }).catch(function () { return null });
    return userP;
  }
  window.__avessoContato = '';
  sbP.then(function (sb) {
    sb.auth.getSession().then(function (r) { var u = r.data && r.data.session && r.data.session.user; if (u) window.__avessoEmail = u.email });
    sb.auth.onAuthStateChange(function (ev, session) {
      if (session && session.user) window.__avessoEmail = session.user.email;
      if (ev === 'PASSWORD_RECOVERY') setTimeout(async function () {
        var pw = prompt('Crie sua nova senha (mínimo 6 caracteres):'); if (!pw) return;
        var r = await sb.auth.updateUser({ password: pw }); alert(r.error ? 'Não consegui trocar a senha: ' + r.error.message : 'Senha alterada. Pronto!');
      }, 400);
    });
  });
  window.__avessoDelete = async function () {
    var sb = await sbP; var r = await sb.functions.invoke('avesso-conta', { body: { confirm: 'EXCLUIR' } });
    if (r.error || !r.data || !r.data.ok) throw new Error('falhou');
    await sb.auth.signOut(); try { indexedDB.deleteDatabase('avesso-cache'); localStorage.clear() } catch (e) { }
    alert('Sua conta e todos os seus dados foram excluídos.'); location.reload();
  };
  window.__avessoLogout = function () { sbP.then(function (sb) { return sb.auth.signOut() }).then(function () { try { indexedDB.deleteDatabase('avesso-cache') } catch (e) { } location.reload() }) };

  /* ---------- coleções no formato que o app espera ---------- */
  function collection(path) {
    var name = path.split('/').pop(), subs = [];
    function wrap(rows) { return { docs: rows.map(function (r) { return { id: r.id, data: function () { return r.data } } }) } }
    async function refresh() {
      try {
        var sb = await sbP; var r = await sb.from('avesso_docs').select('id,data').eq('coll', name);
        if (r.error) throw r.error; cPut(name, r.data); subs.forEach(function (s) { s[0](wrap(r.data)) });
      } catch (e) { var c = await cGet(name); if (c) subs.forEach(function (s) { s[0](wrap(c)) }); else subs.forEach(function (s) { s[1] && s[1](e) }) }
    }
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && subs.length) refresh() });
    return {
      doc: function (id) {
        return {
          set: async function (o) { var sb = await sbP; var r = await sb.from('avesso_docs').upsert({ coll: name, id: id, data: o, updated_at: new Date().toISOString() }, { onConflict: 'user_id,coll,id' }); if (r.error) throw r.error },
          delete: async function () { var sb = await sbP; var r = await sb.from('avesso_docs').delete().eq('coll', name).eq('id', id); if (r.error) throw r.error }
        };
      },
      onSnapshot: function (cb, err) { subs.push([cb, err]); cGet(name).then(function (c) { if (c) cb(wrap(c)) }); refresh(); return function () { } }
    };
  }

  /* ---------- IA (função avesso-ia no Supabase) ---------- */
  function b64(blob) { return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { res(String(f.result).split(',')[1]) }; f.onerror = rej; f.readAsDataURL(blob) }) }
  var sample = {
    limits: async function () { return { images: true } },
    json: async function (prompt, opts) {
      if (iaOff) throw new Error('IA indisponível');
      var imgs = []; for (var b of ((opts && opts.images) || [])) imgs.push({ media_type: b.type || 'image/jpeg', data: await b64(b) });
      var sb = await sbP; var r = await sb.functions.invoke('avesso-ia', { body: { prompt: prompt, images: imgs } });
      if (r.error) { try { var j = await r.error.context.json(); if (j && j.error === 'sem_chave') iaOff = true } catch (e) { } throw new Error('IA indisponível') }
      if (!r.data || !r.data.ok) throw new Error('IA indisponível'); return r.data.data;
    }
  };
  sample.text = async function (p, o) { return JSON.stringify(await sample.json(p, o)) };

  window.claude = {
    use: async function (n) {
      if (n === 'db') { var u = await getUser(); return u ? { collection: collection } : null }
      if (n === 'user') { var u2 = await getUser(); return u2 ? { id: async function () { return u2.id } } : null }
      if (n === 'sample') return sample;
      return null;
    }
  };
})();
