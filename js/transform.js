
export async function cargarCatalogoXML() {
    const response = await fetch('data/juegos.xml');
    if (!response.ok) throw new Error(`Error HTTP al cargar XML: ${response.status}`);

    const textoXML = await response.text();
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(textoXML, 'application/xml');

    const errorNode = xmlDoc.querySelector('parsererror');
    if (errorNode) throw new Error('El XML contiene errores de sintaxis.');

    const juegosXML = xmlDoc.querySelectorAll('juego');
    const juegosJSON = [];

    juegosXML.forEach(juego => {
        juegosJSON.push({
            id: juego.getAttribute('id'),
            titulo: juego.querySelector('titulo').textContent,
            desarrolladora: juego.querySelector('desarrolladora').textContent,
            publicadora: juego.querySelector('publicadora').textContent,
            plataforma: juego.querySelector('plataforma').textContent,
            anio: Number(juego.querySelector('anio').textContent),
            puntuacion: Number(juego.querySelector('puntuacion').textContent)
        });
    });

    return juegosJSON;
}


export function exportarCSV(juegos) {
    if (!juegos || juegos.length === 0) return;

    const cabeceras = ['id', 'titulo', 'desarrolladora', 'publicadora', 'plataforma', 'anio', 'puntuacion'];
    const filas = juegos.map(juego =>
        cabeceras.map(campo => {
            let valor = String(juego[campo]);
            if (valor.includes(',') || valor.includes('"') || valor.includes('\n')) valor = '"' + valor.replace(/"/g, '""') + '"';
            return valor;
        }).join(',')
    );

    const contenidoCSV = [cabeceras.join(','), ...filas].join('\n');

    const blob = new Blob([contenidoCSV], { type: 'text/csv;charset=utf-8;' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = 'catalogo_zelda.csv';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
}
