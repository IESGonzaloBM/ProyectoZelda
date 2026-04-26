import { buscarEntidades } from './api.js';
import { obtenerFavoritos, agregarFavorito, eliminarFavorito, vaciarFavoritos } from './firebase.js';
import { cargarCatalogoXML, exportarCSV } from './transform.js';

let debounceTimer;
let datosCatalogoActual = [];
let favoritosActuales = [];

const inputBuscador = document.getElementById('buscadorInput');
const selectTipo = document.getElementById('buscadorTipo');
const estadoBuscador = document.getElementById('buscadorEstado');
const gridResultados = document.getElementById('resultadosGrid');

const gridFavoritos = document.getElementById('favoritosGrid');
const estadoFavoritos = document.getElementById('favoritosEstado');
const ordenFav = document.getElementById('ordenFav');
const btnOrdenarFecha = document.getElementById('btnOrdenarFecha');
const btnRestaurarFavs = document.getElementById('btnRestaurar');
const btnVaciarFavs = document.getElementById('btnVaciarFavoritos');
const filtroTipoFav = document.getElementById('filtroTipoFav');

let ordenNombreAsc = true;
let ordenFechaDesc = true;
let currentSort = 'original';

const btnCargarXML = document.getElementById('btnCargarXML');
const btnExportarCSV = document.getElementById('btnExportarCSV');
const tablaCatalogoBody = document.getElementById('catalogoBody');

inputBuscador.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    
    const termino = inputBuscador.value.trim();
    const tipo = selectTipo.value;

    if (termino === '') {
        gridResultados.innerHTML = '';
        estadoBuscador.textContent = '';
        estadoBuscador.className = 'estado__mensaje';
        return;
    }

    estadoBuscador.textContent = 'Buscando...';
    estadoBuscador.className = 'estado__mensaje estado__mensaje--cargando';

    debounceTimer = setTimeout(async () => {
        try {
            const resultados = await buscarEntidades(tipo, termino);
            mostrarResultados(resultados, tipo);
        } catch (error) {
            estadoBuscador.textContent = 'Error de red al conectar con Zelda API.';
            estadoBuscador.className = 'estado__mensaje estado__mensaje--error';
            gridResultados.innerHTML = '';
        }
    }, 500);
});

selectTipo.addEventListener('change', () => inputBuscador.dispatchEvent(new Event('input')));

function mostrarResultados(resultados, tipo) {
    gridResultados.innerHTML = '';
    
    if (resultados.length === 0) {
        estadoBuscador.textContent = 'No se encontraron resultados.';
        estadoBuscador.className = 'estado__mensaje estado__mensaje--error';
        return;
    }

    estadoBuscador.textContent = `Se encontraron ${resultados.length} resultados locales.`;
    estadoBuscador.className = 'estado__mensaje estado__mensaje--exito';

    resultados.forEach(item => {
        const card = document.createElement('article');
        card.className = 'card';
        
        let desc = item.description || 'Sin descripcion disponible en la API.';

        card.innerHTML = `
            <h3 class="card__title">${item.name}</h3>
            <span class="card__subtitulo">ID: ${item.id}</span>
            <p class="card__desc" title="${desc}">${desc}</p>
            <button class="card__btn" data-id="${item.id}">Anadir a favorito</button>
        `;

        const btnAdd = card.querySelector('.card__btn');
        
        if (favoritosActuales.some(f => f.id === item.id)) {
            btnAdd.textContent = 'Eliminar favorito';
            btnAdd.classList.add('card__btn--borrar');
        }

        btnAdd.addEventListener('click', () => gestionarFavoritoUI(item, tipo, btnAdd));
        gridResultados.appendChild(card);
    });
}


async function cargarFavoritosUI() {
    estadoFavoritos.textContent = 'Cargando favoritos desde la nube...';
    estadoFavoritos.className = 'estado__mensaje estado__mensaje--cargando';
    try {
        favoritosActuales = await obtenerFavoritos();
        renderizarFavoritos(favoritosActuales);
        estadoFavoritos.textContent = `${favoritosActuales.length} favoritos recuperados correctamente.`;
        estadoFavoritos.className = 'estado__mensaje estado__mensaje--exito';
    } catch (error) {
        estadoFavoritos.textContent = error.message;
        estadoFavoritos.className = 'estado__mensaje estado__mensaje--error';
    }
}

function renderizarFavoritos(lista) {
    gridFavoritos.innerHTML = '';
    if (lista.length === 0) {
        gridFavoritos.innerHTML = '<p class="estado__mensaje" style="grid-column: 1 / -1;">No hay personajes o monstruos en tus favoritos.</p>';
        return;
    }

    lista.forEach(fav => {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
            <h3 class="card__title">${fav.name}</h3>
            <span class="card__subtitulo">Tipo: ${fav.tipo || 'Desconocido'}</span>
            <p class="card__desc">${fav.description || 'Sin descripcion'}</p>
            <button class="card__btn card__btn--borrar">Eliminar</button>
        `;
        
        const btnDelete = card.querySelector('button');
        btnDelete.addEventListener('click', async () => {
            try {
                estadoFavoritos.textContent = 'Eliminando de Firebase...';
                await eliminarFavorito(fav.id_firebase);
                await cargarFavoritosUI(); 
                inputBuscador.dispatchEvent(new Event('input'));
            } catch (e) {
                estadoFavoritos.textContent = 'Error al intentar eliminar de Firebase.';
                estadoFavoritos.className = 'estado__mensaje estado__mensaje--error';
            }
        });
        
        gridFavoritos.appendChild(card);
    });
}

async function gestionarFavoritoUI(item, tipo, btnElement) {
    try {
        const favExistente = favoritosActuales.find(f => f.id === item.id);
        if (favExistente) {
            // Ya es favorito, toca borrarlo
            await eliminarFavorito(favExistente.id_firebase);
            btnElement.textContent = 'Anadir a favoritos';
            btnElement.classList.remove('card__btn--borrar');
        } else {
            // AÃ±adir a Firestore
            await agregarFavorito(item, tipo);
            btnElement.textContent = 'Eliminar favorito';
            btnElement.classList.add('card__btn--borrar');
        }
        await cargarFavoritosUI();
    } catch (error) {
        estadoFavoritos.textContent = error.message;
        estadoFavoritos.className = 'estado__mensaje estado__mensaje--error';
    }
}


function actualizarVistaFavoritos() {
    let lista = [...favoritosActuales];
    if (filtroTipoFav && filtroTipoFav.value !== 'todos') {
        lista = lista.filter(f => f.tipo === filtroTipoFav.value);
    }
    if (currentSort === 'nombre') {
        lista.sort((a, b) => ordenNombreAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));
    } else if (currentSort === 'fecha') {
        lista.sort((a, b) => {
            const fechaA = a.fechaAdicion ? a.fechaAdicion.toMillis() : 0;
            const fechaB = b.fechaAdicion ? b.fechaAdicion.toMillis() : 0;
            return ordenFechaDesc ? fechaB - fechaA : fechaA - fechaB;
        });
    }
    renderizarFavoritos(lista);
}

filtroTipoFav?.addEventListener('change', actualizarVistaFavoritos);

ordenFav?.addEventListener('change', () => {
    const val = ordenFav.value;
    if (val === 'defecto') { currentSort = 'original'; }
    else if (val === 'az') { currentSort = 'nombre'; ordenNombreAsc = true; }
    else if (val === 'za') { currentSort = 'nombre'; ordenNombreAsc = false; }
    else if (val === 'recientes') { currentSort = 'fecha'; ordenFechaDesc = true; }
    else if (val === 'antiguos') { currentSort = 'fecha'; ordenFechaDesc = false; }
    actualizarVistaFavoritos();
});

btnRestaurarFavs.addEventListener('click', () => {
    currentSort = 'original';
    if(filtroTipoFav) filtroTipoFav.value = 'todos';
    if(ordenFav) ordenFav.value = 'defecto';
    actualizarVistaFavoritos();
});

btnVaciarFavs.addEventListener('click', async () => {
    if(favoritosActuales.length === 0) return;
    try {
        estadoFavoritos.textContent = 'Vaciando la coleccion...';
        await vaciarFavoritos();
        await cargarFavoritosUI();
        inputBuscador.dispatchEvent(new Event('input')); 
    } catch (e) {
        estadoFavoritos.textContent = 'Error al intentar vaciar favoritos.';
        estadoFavoritos.className = 'estado__mensaje estado__mensaje--error';
    }
});


btnCargarXML.addEventListener('click', async () => {
    tablaCatalogoBody.innerHTML = '<tr><td colspan="5" class="tabla__mensaje">Cargando y parseando XML...</td></tr>';
    try {
        datosCatalogoActual = await cargarCatalogoXML();
        
        tablaCatalogoBody.innerHTML = '';
        datosCatalogoActual.forEach((juego, index) => {
            const tr = document.createElement('tr');
            if (index % 2 !== 0) {
                tr.classList.add('fila-par');
            }
            tr.innerHTML = `
                <td>${juego.id}</td>
                <td><strong>${juego.titulo}</strong></td>
                <td>${juego.plataforma}</td>
                <td>${juego.anio}</td>
                <td>${juego.puntuacion}</td>
            `;
            tablaCatalogoBody.appendChild(tr);
        });

        btnExportarCSV.disabled = false;
        btnExportarCSV.classList.remove('boton--inactivo');
        btnExportarCSV.classList.add('boton--activado');
        
    } catch (error) {
        tablaCatalogoBody.innerHTML = '<tr><td colspan="5" class="tabla__mensaje estado__mensaje--error">Error al cargar o parsear el catÃ¡logo XML.</td></tr>';
    }
});


btnExportarCSV.addEventListener('click', () => exportarCSV(datosCatalogoActual));
document.addEventListener('DOMContentLoaded', () => cargarFavoritosUI());

