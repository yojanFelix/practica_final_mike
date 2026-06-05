const SUPABASE_URL = "https://uolpzrirbyzgokmselvv.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvbHB6cmlyYnl6Z29rbXNlbHZ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA2MDg3MDIsImV4cCI6MjA5NjE4NDcwMn0.0PGslqpx57ynMUv-TAzLCuGCcstqkW3qMXpEYQEkmfg";

let supabase;

window.addEventListener("load", async () => {
    if (typeof window.supabase === "undefined") {
        mostrarError("No se pudo cargar Supabase. Revisa tu conexión a internet.");
        return;
    }
    try {
        supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (err) {
        mostrarError("Error inicializando Supabase: " + err.message);
        return;
    }
    const badge = document.getElementById('badge-conexion');
    if (badge) { badge.textContent = 'Conectado'; badge.className = 'status-badge connected'; }
    inicializarListeners();
    cargarTodo();
});

// ─── NOTIFICACIONES ───────────────────────────────────────
function mostrarError(msg) {
    const div = document.createElement('div');
    div.style.cssText = "position:fixed;top:1rem;right:1rem;background:#ef4444;color:white;padding:1rem 1.5rem;border-radius:8px;z-index:9999;font-size:.875rem;max-width:400px;box-shadow:0 4px 12px rgba(0,0,0,.2);";
    div.innerHTML = '<strong>Error:</strong> ' + msg;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 7000);
}

function mostrarExito(msg) {
    const div = document.createElement('div');
    div.style.cssText = "position:fixed;top:1rem;right:1rem;background:#10b981;color:white;padding:1rem 1.5rem;border-radius:8px;z-index:9999;font-size:.875rem;max-width:400px;box-shadow:0 4px 12px rgba(0,0,0,.2);";
    div.textContent = msg;
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 3000);
}
// ──────────────────────────────────────────────────────────

function cambiarPestaña(moduloId, elemento) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.menu-item').forEach(i => i.classList.remove('active'));
    const modulo = document.getElementById(moduloId);
    if (modulo) modulo.classList.add('active');
    if (elemento) elemento.classList.add('active');
    if (moduloId === 'modulo-reportes') cargarReportes();
}

function cargarTodo() {
    cargarUnidades();
    cargarCarreras();
    cargarEquipos();
    cargarUsuarios();
    cargarPrestamos();
}

// ─── UNIDADES ─────────────────────────────────────────────
async function cargarUnidades() {
    const { data, error } = await supabase.from('unidades_academicas').select('*').order('nombre');
    if (error) { console.error(error.message); return; }

    const tbody = document.getElementById('tabla-unidades');
    const selectCar = document.getElementById('select-unidad-car');

    if (tbody) {
        tbody.innerHTML = (!data || data.length === 0)
            ? '<tr><td colspan="2" class="td-vacio">Sin unidades registradas</td></tr>'
            : data.map(u => `
                <tr>
                    <td>${u.nombre}</td>
                    <td><button class="btn btn-danger" onclick="eliminarFila('unidades_academicas',${u.id},this)"><i class="fa-solid fa-trash"></i> Eliminar</button></td>
                </tr>`).join('');
    }
    if (selectCar) {
        selectCar.innerHTML = '<option value="">Selecciona una unidad...</option>'
            + (data || []).map(u => `<option value="${u.id}">${u.nombre}</option>`).join('');
    }
}

// ─── CARRERAS ─────────────────────────────────────────────
async function cargarCarreras() {
    const { data, error } = await supabase.from('carreras').select('*, unidades_academicas(nombre)').order('nombre');
    if (error) { console.error(error.message); return; }

    const tbody = document.getElementById('tabla-carreras');
    const selectUsr = document.getElementById('select-carrera-usr');

    if (tbody) {
        tbody.innerHTML = (!data || data.length === 0)
            ? '<tr><td colspan="3" class="td-vacio">Sin carreras registradas</td></tr>'
            : data.map(c => `
                <tr>
                    <td>${c.nombre}</td>
                    <td>${c.unidades_academicas?.nombre || 'N/A'}</td>
                    <td><button class="btn btn-danger" onclick="eliminarFila('carreras',${c.id},this)"><i class="fa-solid fa-trash"></i> Eliminar</button></td>
                </tr>`).join('');
    }
    if (selectUsr) {
        selectUsr.innerHTML = '<option value="">Sin carrera / Tronco Común</option>'
            + (data || []).map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
    }
}

// ─── EQUIPOS ──────────────────────────────────────────────
async function cargarEquipos() {
    const { data, error } = await supabase.from('equipos').select('*').order('nombre');
    if (error) { console.error(error.message); return; }

    const tbody = document.getElementById('tabla-equipos');
    const selectForm = document.getElementById('select-equipo');

    const badgeClase = e => e.estado === 'Disponible' ? 'badge-disponible' : e.estado === 'Prestado' ? 'badge-prestado' : 'badge-mantenimiento';

    if (tbody) {
        tbody.innerHTML = (!data || data.length === 0)
            ? '<tr><td colspan="5" class="td-vacio">Sin equipos registrados</td></tr>'
            : data.map(e => `
                <tr>
                    <td>${e.nombre}</td>
                    <td>${e.categoria}</td>
                    <td>${e.numero_inventario}</td>
                    <td><span class="badge ${badgeClase(e)}">${e.estado}</span></td>
                    <td><button class="btn btn-danger" onclick="eliminarFila('equipos',${e.id},this)"><i class="fa-solid fa-trash"></i> Eliminar</button></td>
                </tr>`).join('');
    }
    if (selectForm) {
        const disponibles = (data || []).filter(e => e.estado === 'Disponible');
        selectForm.innerHTML = '<option value="">Selecciona un equipo disponible...</option>'
            + disponibles.map(e => `<option value="${e.id}">${e.nombre} [${e.numero_inventario}]</option>`).join('');
        if (disponibles.length === 0) {
            selectForm.innerHTML += '<option disabled>— No hay equipos disponibles —</option>';
        }
    }
}

// ─── USUARIOS ─────────────────────────────────────────────
async function cargarUsuarios() {
    const { data, error } = await supabase.from('usuarios').select('*, carreras(nombre)').order('nombre_completo');
    if (error) { console.error(error.message); return; }

    const tbody = document.getElementById('tabla-usuarios');
    const selectForm = document.getElementById('select-usuario');

    if (tbody) {
        tbody.innerHTML = (!data || data.length === 0)
            ? '<tr><td colspan="5" class="td-vacio">Sin usuarios registrados</td></tr>'
            : data.map(u => `
                <tr>
                    <td>${u.nombre_completo}</td>
                    <td>${u.identificacion}</td>
                    <td><span class="badge ${u.tipo === 'Alumno' ? 'badge-alumno' : 'badge-profesor'}">${u.tipo}</span></td>
                    <td>${u.carreras?.nombre || 'Tronco Común'}</td>
                    <td><button class="btn btn-danger" onclick="eliminarFila('usuarios',${u.id},this)"><i class="fa-solid fa-trash"></i> Eliminar</button></td>
                </tr>`).join('');
    }
    if (selectForm) {
        selectForm.innerHTML = '<option value="">Selecciona un usuario...</option>'
            + (data || []).map(u => `<option value="${u.id}">${u.nombre_completo} (${u.tipo})</option>`).join('');
    }
}

// ─── PRÉSTAMOS ACTIVOS ────────────────────────────────────
async function cargarPrestamos() {
    const { data, error } = await supabase
        .from('prestamos')
        .select(`id, fecha_salida, fecha_devolucion_estimada, observaciones, estado,
                 usuarios(nombre_completo, identificacion),
                 equipos(nombre, numero_inventario)`)
        .eq('estado', 'Activo')
        .order('fecha_salida', { ascending: false });

    if (error) { console.error(error.message); return; }

    const tbody = document.getElementById('tabla-prestamos');
    if (!tbody) return;

    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="td-vacio">No hay préstamos activos</td></tr>';
        return;
    }

    const ahora = new Date();
    tbody.innerHTML = data.map(p => {
        const atrasado = new Date(p.fecha_devolucion_estimada) < ahora;
        return `
            <tr ${atrasado ? 'class="fila-atrasada"' : ''}>
                <td>${p.usuarios?.nombre_completo || 'N/A'}<br><small style="color:#94a3b8">${p.usuarios?.identificacion || ''}</small></td>
                <td>${p.equipos?.nombre || 'N/A'}<br><small style="color:#94a3b8">${p.equipos?.numero_inventario || ''}</small></td>
                <td>${formatFecha(p.fecha_salida)}</td>
                <td>${formatFecha(p.fecha_devolucion_estimada)}${atrasado ? ' <span class="badge badge-atrasado">Atrasado</span>' : ''}</td>
                <td>${p.observaciones || '—'}</td>
                <td><button class="btn btn-success" onclick="devolverEquipo(${p.id})"><i class="fa-solid fa-rotate-left"></i> Recibir</button></td>
            </tr>`;
    }).join('');
}

// ─── REPORTES ─────────────────────────────────────────────
async function cargarReportes() {
    const [resP, resE] = await Promise.all([
        supabase.from('prestamos').select('id, estado, fecha_devolucion_estimada'),
        supabase.from('equipos').select('id, estado')
    ]);

    const todos = resP.data || [];
    const ahora = new Date();
    const activos   = todos.filter(p => p.estado === 'Activo').length;
    const devueltos = todos.filter(p => p.estado === 'Devuelto').length;
    const atrasados = todos.filter(p => p.estado === 'Activo' && new Date(p.fecha_devolucion_estimada) < ahora).length;
    const equipos   = resE.data || [];
    const disponibles = equipos.filter(e => e.estado === 'Disponible').length;
    const prestados   = equipos.filter(e => e.estado === 'Prestado').length;

    const statsEl = document.getElementById('reporte-stats');
    if (statsEl) {
        statsEl.innerHTML = `
            <div class="stat-card"><div class="stat-number">${activos}</div><div class="stat-label">Préstamos Activos</div></div>
            <div class="stat-card"><div class="stat-number">${devueltos}</div><div class="stat-label">Devueltos</div></div>
            <div class="stat-card stat-warn"><div class="stat-number">${atrasados}</div><div class="stat-label">Atrasados</div></div>
            <div class="stat-card"><div class="stat-number">${disponibles}</div><div class="stat-label">Equipos Disponibles</div></div>
            <div class="stat-card stat-danger"><div class="stat-number">${prestados}</div><div class="stat-label">Equipos Prestados</div></div>`;
    }

    const { data: historial, error } = await supabase
        .from('prestamos')
        .select(`id, fecha_salida, fecha_devolucion_estimada, fecha_devolucion_real, estado,
                 usuarios(nombre_completo, tipo),
                 equipos(nombre, numero_inventario)`)
        .order('fecha_salida', { ascending: false })
        .limit(50);

    if (error) { console.error(error.message); return; }

    const tbody = document.getElementById('tabla-historial');
    if (!tbody) return;
    tbody.innerHTML = (!historial || historial.length === 0)
        ? '<tr><td colspan="6" class="td-vacio">Sin historial</td></tr>'
        : historial.map(p => {
            const cls = p.estado === 'Activo' ? 'badge-prestado' : p.estado === 'Devuelto' ? 'badge-disponible' : 'badge-atrasado';
            return `
                <tr>
                    <td>${p.usuarios?.nombre_completo || 'N/A'}</td>
                    <td>${p.equipos?.nombre || 'N/A'}</td>
                    <td>${formatFecha(p.fecha_salida)}</td>
                    <td>${formatFecha(p.fecha_devolucion_estimada)}</td>
                    <td>${p.fecha_devolucion_real ? formatFecha(p.fecha_devolucion_real) : '—'}</td>
                    <td><span class="badge ${cls}">${p.estado}</span></td>
                </tr>`;
          }).join('');
}

// ─── LISTENERS ────────────────────────────────────────────
function inicializarListeners() {

    document.getElementById('form-unidad')?.addEventListener('submit', async e => {
        e.preventDefault();
        const nombre = document.getElementById('uni-nombre').value.trim();
        if (!nombre) return;
        const { error } = await supabase.from('unidades_academicas').insert([{ nombre }]);
        if (error) { mostrarError(error.message); return; }
        mostrarExito('Unidad registrada');
        e.target.reset();
        cargarTodo();
    });

    document.getElementById('form-carrera')?.addEventListener('submit', async e => {
        e.preventDefault();
        const nombre = document.getElementById('car-nombre').value.trim();
        const unidad_id = document.getElementById('select-unidad-car').value;
        if (!nombre || !unidad_id) { mostrarError("Completa todos los campos"); return; }
        const { error } = await supabase.from('carreras').insert([{ nombre, unidad_id: parseInt(unidad_id) }]);
        if (error) { mostrarError(error.message); return; }
        mostrarExito('Carrera registrada');
        e.target.reset();
        cargarTodo();
    });

    document.getElementById('form-equipo')?.addEventListener('submit', async e => {
        e.preventDefault();
        const nombre = document.getElementById('eq-nombre').value.trim();
        const categoria = document.getElementById('eq-categoria').value.trim();
        const numero_inventario = document.getElementById('eq-inventario').value.trim().toUpperCase();
        if (!nombre || !categoria || !numero_inventario) { mostrarError("Completa todos los campos"); return; }
        const { error } = await supabase.from('equipos').insert([{ nombre, categoria, numero_inventario }]);
        if (error) { mostrarError(error.message); return; }
        mostrarExito('Equipo registrado');
        e.target.reset();
        cargarTodo();
    });

    document.getElementById('form-usuario')?.addEventListener('submit', async e => {
        e.preventDefault();
        const nombre_completo = document.getElementById('usr-nombre').value.trim();
        const identificacion = document.getElementById('usr-identificacion').value.trim();
        const tipo = document.getElementById('usr-tipo').value;
        const carrera_id = document.getElementById('select-carrera-usr').value || null;
        if (!nombre_completo || !identificacion) { mostrarError("Completa los campos obligatorios"); return; }
        const { error } = await supabase.from('usuarios').insert([{
            nombre_completo, identificacion, tipo,
            carrera_id: carrera_id ? parseInt(carrera_id) : null
        }]);
        if (error) { mostrarError(error.message); return; }
        mostrarExito('Usuario registrado');
        e.target.reset();
        cargarTodo();
    });

    document.getElementById('form-prestamo')?.addEventListener('submit', async e => {
        e.preventDefault();
        const usuario_id = document.getElementById('select-usuario').value;
        const equipo_id  = document.getElementById('select-equipo').value;
        const fecha_est  = document.getElementById('fecha-retorno').value;
        const observaciones = document.getElementById('obs-prestamo').value.trim();
        if (!usuario_id || !equipo_id || !fecha_est) { mostrarError("Selecciona usuario, equipo y fecha"); return; }

        const { error: ep } = await supabase.from('prestamos').insert([{
            usuario_id: parseInt(usuario_id),
            equipo_id: parseInt(equipo_id),
            fecha_devolucion_estimada: new Date(fecha_est).toISOString(),
            observaciones: observaciones || null
        }]);
        if (ep) { mostrarError("Error al crear préstamo: " + ep.message); return; }

        await supabase.from('equipos').update({ estado: 'Prestado' }).eq('id', parseInt(equipo_id));
        mostrarExito('Préstamo registrado correctamente');
        e.target.reset();
        cargarTodo();
    });
}

// ─── ELIMINAR ─────────────────────────────────────────────
async function eliminarFila(tabla, id, btn) {
    if (!confirm('¿Eliminar este registro?')) return;
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    const { error } = await supabase.from(tabla).delete().eq('id', id);
    if (error) {
        mostrarError("No se puede eliminar (tiene datos relacionados): " + error.message);
        if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-trash"></i> Eliminar'; }
        return;
    }
    mostrarExito('Eliminado correctamente');
    cargarTodo();
}

// ─── DEVOLUCIÓN ───────────────────────────────────────────
async function devolverEquipo(prestamoId) {
    if (!confirm('¿Confirmar devolución?')) return;
    const { data, error } = await supabase.from('prestamos').select('equipo_id').eq('id', prestamoId).single();
    if (error || !data) { mostrarError("No se encontró el préstamo"); return; }
    await Promise.all([
        supabase.from('equipos').update({ estado: 'Disponible' }).eq('id', data.equipo_id),
        supabase.from('prestamos').update({ estado: 'Devuelto', fecha_devolucion_real: new Date().toISOString() }).eq('id', prestamoId)
    ]);
    mostrarExito('Devolución registrada');
    cargarTodo();
}

// ─── UTIL ─────────────────────────────────────────────────
function formatFecha(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('es-MX', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
}