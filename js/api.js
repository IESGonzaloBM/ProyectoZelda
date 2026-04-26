
const API_BASE_URL = 'https://zelda.fanapis.com/api';

export async function buscarEntidades(tipo, termino) {
    if (!termino.trim()) return [];

    // Aqui he buscado una forma en internet par formatear el contenido porque la api es sensible a mayusculas y minusculas
    const terminoFormateado = termino.trim().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');

    const cacheKey = `zelda_v2_${tipo}_${terminoFormateado}`;
    const cacheResult = localStorage.getItem(cacheKey);

    if (cacheResult) {
        console.log(`[Cache] Resultado recuperado para ${cacheKey}`);
        return JSON.parse(cacheResult);
    }

    const url = `${API_BASE_URL}/${tipo}?name=${encodeURIComponent(terminoFormateado)}`;
    
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);

        const data = await response.json();
        const resultados = data.data || [];
        
        localStorage.setItem(cacheKey, JSON.stringify(resultados));
        console.log(`[API] Resultado guardado en caché para ${cacheKey}`);
        
        return resultados;
    } catch (error) {
        console.error("Error al buscar en la API de Zelda:", error);
        throw error;
    }
}
