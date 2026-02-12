function renderEquipe() {
    const lista = document.getElementById('lista-equipe');
    lista.innerHTML = '';
    const equipe = usuarios.filter(u => u.company === currentUser.company);
    equipe.forEach((u, i) => {
        const realIndex = usuarios.findIndex(user => user.user === u.user);
        let btnDelete = u.user !== currentUser.user ? `<button class="btn-danger-ghost" style="padding:5px 10px; font-size:0.8rem; cursor:pointer; border-radius:4px" onclick="delUsuario(${realIndex})"><i class="bi bi-trash"></i> Remover</button>` : `<span style="font-size:0.8rem; color:#aaa; font-style:italic">Você</span>`;
        lista.innerHTML += `<div style="display:flex; justify-content:space-between; align-items:center; padding:15px; border-bottom:1px solid #eee; background:#fff"><div><div style="font-weight:600">${u.name}</div><div style="font-size:0.8rem; color:#666">Login: <b>${u.user}</b> | Cargo: ${u.role === 'admin' ? '<span style="color:var(--primary)">Admin</span>' : 'Instrutor'}</div></div><div>${btnDelete}</div></div>`;
    });
}

function addUsuarioEquipe() {
    const nome = document.getElementById('team-nome').value,
        user = document.getElementById('team-user').value.toLowerCase().trim(),
        pass = document.getElementById('team-pass').value,
        role = document.getElementById('team-role').value;
    if (!nome || !user || !pass) return showToast('Preencha todos os campos', 'error');
    if (usuarios.find(u => u.user === user)) return showToast('Login em uso', 'error');
    usuarios.push({ user, pass, name: nome, role, company: currentUser.company });
    localStorage.setItem('db_usuarios', JSON.stringify(usuarios));
    document.getElementById('team-nome').value = '';
    document.getElementById('team-user').value = '';
    document.getElementById('team-pass').value = '';
    renderEquipe();
    showToast('Usuário adicionado!');
}

function delUsuario(index) {
    if (confirm('Remover usuário?')) {
        usuarios.splice(index, 1);
        localStorage.setItem('db_usuarios', JSON.stringify(usuarios));
        renderEquipe();
        showToast('Removido');
    }
}

function navegar(t) {
    if ((t === 'salas' || t === 'equipe') && currentUser.role === 'instrutor') return showToast('Acesso restrito!', 'error');
    document.querySelectorAll('.view-section').forEach(e => e.classList.remove('active'));
    document.getElementById('view-' + t).classList.add('active');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    const btn = Array.from(document.querySelectorAll('.nav-btn')).find(b => b.getAttribute('onclick').includes(`'${t}'`));
    if (btn) btn.classList.add('active');
    document.getElementById('page-title').innerText = t.charAt(0).toUpperCase() + t.slice(1);
    if (t === 'inicial') atualizarDash();
    if (t === 'calendario') renderCalendar();
    if (t === 'salas') renderSalas();
    if (t === 'listagem') renderListagem();
    if (t === 'equipe') renderEquipe();
    if (t === 'cadastro') renderSelects();
}

function pegarDataLocal() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function atualizarDash() {
    const hojeStr = pegarDataLocal();
    const agora = new Date();
    const ocupadasAgora = reservas.filter(r => {
        const i = new Date(r.dataInicio + 'T' + r.horaInicio);
        const f = new Date((r.multi ? r.dataFim : r.dataInicio) + 'T' + r.horaFim);
        return agora >= i && agora <= f;
    }).length;
    const eventosHoje = reservas.filter(r => {
        const fim = r.multi ? r.dataFim : r.dataInicio;
        return hojeStr >= r.dataInicio && hojeStr <= fim;
    });
    document.getElementById('kpi-total').innerText = reservas.length;
    document.getElementById('kpi-livres').innerText = Math.max(0, salas.length - ocupadasAgora);
    document.getElementById('kpi-ocupadas').innerText = ocupadasAgora;
    const tl = document.getElementById('today-timeline');
    tl.innerHTML = '';
    if (eventosHoje.length === 0) {
        tl.innerHTML = '<p style="color:#999; text-align:center; padding:20px">Nenhuma reunião hoje.</p>';
    } else {
        eventosHoje.sort((a, b) => a.horaInicio.localeCompare(b.horaInicio));
        eventosHoje.forEach(r => {
            const cor = (salas.find(s => s.name === r.sala) || { color: '#ccc' }).color;
            tl.innerHTML += `<div class="timeline-item"><div class="t-time">${r.horaInicio}</div><div style="flex:1"><div style="font-weight:600">${r.titulo}</div><span class="t-room" style="background:${cor}">${r.sala}</span><div style="font-size:0.75rem; color:#666">Resp: ${r.resp}</div></div></div>`;
        });
    }
    renderCharts();
}

function renderCharts() {
    if (charts['semana']) charts['semana'].destroy();
    if (charts['salas']) charts['salas'].destroy();
    const labelsS = [], dataS = [];
    const hoje = new Date();
    for (let i = 0; i < 7; i++) {
        const d = new Date(hoje);
        d.setDate(hoje.getDate() + i);
        const diaStr = d.toISOString().split('T')[0];
        labelsS.push(String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'));
        const qtd = reservas.filter(r => {
            const fim = r.multi ? r.dataFim : r.dataInicio;
            return diaStr >= r.dataInicio && diaStr <= fim;
        }).length;
        dataS.push(qtd);
    }
    charts['semana'] = new Chart(document.getElementById('chartSemana'), {
        type: 'bar',
        data: { labels: labelsS, datasets: [{ label: 'Reservas', data: dataS, backgroundColor: '#4f46e5', borderRadius: 4 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
    });
    const labelsR = salas.map(s => s.name);
    const dataR = salas.map(s => reservas.filter(r => r.sala === s.name).length);
    const colorsR = salas.map(s => s.color);
    charts['salas'] = new Chart(document.getElementById('chartSalas'), {
        type: 'doughnut',
        data: { labels: labelsR, datasets: [{ data: dataR, backgroundColor: colorsR, borderWidth: 0 }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right' } } }
    });
}

function renderSalas() {
    const l = document.getElementById('lista-salas');
    l.innerHTML = '';
    salas.forEach((s, i) => {
        l.innerHTML += `<div style="display:flex; justify-content:space-between; padding:10px; border-bottom:1px solid #eee; align-items:center"><div style="display:flex; align-items:center; gap:10px"><div style="width:15px; height:15px; border-radius:50%; background:${s.color}"></div>${s.name}</div><button class="btn-danger-ghost" style="padding:4px 8px; border-radius:4px; cursor:pointer" onclick="delSala(${i})"><i class="bi bi-trash"></i></button></div>`;
    });
}

function addSala() {
    const n = document.getElementById('nova-sala').value,
        c = document.getElementById('cor-sala').value;
    if (n) {
        salas.push({ name: n, color: c });
        localStorage.setItem('db_salas', JSON.stringify(salas));
        document.getElementById('nova-sala').value = '';
        renderSalas();
        showToast('Sala adicionada!');
    }
}

function delSala(i) {
    if (confirm('Tem certeza que deseja remover esta sala?')) {
        salas.splice(i, 1);
        localStorage.setItem('db_salas', JSON.stringify(salas));
        renderSalas();
    }
}

function renderSelects() {
    const s = document.getElementById('sala-select');
    s.innerHTML = '';
    salas.forEach(x => s.innerHTML += `<option value="${x.name}">${x.name}</option>`);
    document.getElementById('resp').value = currentUser.name;
}

function toggleFim() {
    document.getElementById('div-fim').style.display = document.getElementById('multi').checked ? 'block' : 'none';
}

function delRes(event, i) {
    event.stopPropagation();
    if (confirm('Tem certeza que deseja excluir esta reserva?')) {
        reservas.splice(i, 1);
        localStorage.setItem('db_reservas', JSON.stringify(reservas));
        renderListagem();
        showToast('Reserva excluída.');
    }
}

function limpar() {
    document.getElementById('titulo').value = '';
    document.getElementById('edit-idx').value = '';
    document.getElementById('dt-ini').value = '';
    document.getElementById('dt-fim').value = '';
    document.getElementById('hr-ini').value = '';
    document.getElementById('hr-fim').value = '';
    document.getElementById('multi').checked = false;
    toggleFim();
    document.getElementById('btn-cancel').style.display = 'none';
}

let curDate = new Date();

function mudarMes(d) {
    curDate.setMonth(curDate.getMonth() + d);
    renderCalendar();
}

function renderCalendar() {
    const g = document.getElementById('cal-grid');
    g.innerHTML = '';
    const y = curDate.getFullYear();
    const m = curDate.getMonth();
    document.getElementById('cal-month').innerText = new Date(y, m).toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
    ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].forEach(d => g.innerHTML += `<div style="text-align:center; font-weight:bold; color:#64748b; font-size:0.8rem; border-bottom:1px solid #eee; margin-bottom:5px">${d}</div>`);
    const fDay = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < fDay; i++) g.innerHTML += `<div style="min-height:90px"></div>`;
    for (let d = 1; d <= days; d++) {
        const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const evs = reservas.filter(r => iso >= r.dataInicio && iso <= (r.multi ? r.dataFim : r.dataInicio));
        let h = `<div style="background:#fff; border:1px solid #e2e8f0; border-radius:6px; padding:5px; min-height:90px; font-size:0.8rem; display:flex; flex-direction:column; gap:2px"><div style="font-weight:bold; color:${evs.length ? 'var(--primary)' : '#333'}">${d}</div>`;
        evs.forEach(e => {
            const c = (salas.find(s => s.name === e.sala) || { color: '#ccc' }).color;
            h += `<div style="background:${c}; color:#fff; border-radius:3px; padding:2px 4px; font-size:0.7rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis" title="${e.horaInicio} - ${e.titulo}">${e.horaInicio.substr(0, 2)}h ${e.titulo}</div>`;
        });
        g.innerHTML += h + '</div>';
    }
}

function iniciarClima() {
    const latPadrao = -19.9406;
    const lonPadrao = -43.4831;
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (pos) => buscarDadosClima(pos.coords.latitude, pos.coords.longitude),
            (err) => buscarDadosClima(latPadrao, lonPadrao), { timeout: 5000 }
        );
    } else {
        buscarDadosClima(latPadrao, lonPadrao);
    }
}

async function buscarDadosClima(lat, lon) {
    try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto` );
        const data = await res.json();
        document.getElementById('w-temp').innerText = `${Math.round(data.current_weather.temperature)}°C`;
        document.getElementById('weather-widget').classList.add('visible');
    } catch (e) {
        console.error(e);
    }
}

function showToast(m, t = 'success') {
    const d = document.createElement('div');
    d.style.cssText = `background:${t == 'error' ? '#ef4444' : '#10b981'}; color:#fff; padding:10px 20px; border-radius:8px; margin-bottom:10px; box-shadow:0 4px 10px rgba(0,0,0,0.1); animation:fadeIn 0.3s`;
    d.innerText = m;
    document.getElementById('toast-container').appendChild(d);
    setTimeout(() => d.remove(), 3000);
}
