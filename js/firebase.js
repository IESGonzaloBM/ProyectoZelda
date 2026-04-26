import { initializeApp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, deleteDoc, doc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";

// Estas son mis creedenciales de FireBase, en una practica real supongo que deberia de estar en un .env encriptado de alguna forma
const firebaseConfig = {
    apiKey: "AIzaSyAALUHQQdqcazRjci4KJUGC5qhdE3BeIkM",
    authDomain: "dawzelda.firebaseapp.com",
    projectId: "dawzelda",
    storageBucket: "dawzelda.firebasestorage.app",
    messagingSenderId: "990513602884",
    appId: "1:990513602884:web:bb247f60fe6cc6867c3711",
    measurementId: "G-YRH05LXP4S"
};

let app, db;
try {
    if (Object.keys(firebaseConfig).length > 0) {
        app = initializeApp(firebaseConfig);
        db = getFirestore(app);
    } else {
        console.warn("Falta configuración de Firebase en js/firebase.js");
    }
} catch(e) {
    console.error("Error inicializando Firebase:", e);
}

const FAVORITOS_COLLECTION = 'favoritos';

export async function obtenerFavoritos() {
    if (!db) throw new Error("Firebase no está configurado aún.");
    const favsCol = collection(db, FAVORITOS_COLLECTION);
    const favsSnapshot = await getDocs(favsCol);
    return favsSnapshot.docs.map(doc => ({ id_firebase: doc.id, ...doc.data() }));
}

export async function agregarFavorito(entidad, tipo) {
    if (!db) throw new Error("Firebase no está configurado aún.");
    const favsCol = collection(db, FAVORITOS_COLLECTION);
    
    const favs = await obtenerFavoritos();
    if(favs.find(f => f.id === entidad.id)) {
        throw new Error("La entidad ya está en favoritos");
    }

    const nuevoFav = {
        id: entidad.id || 'sin-id',
        name: entidad.name || 'Sin nombre',
        description: entidad.description || 'Sin descripción disponible',
        tipo: tipo || 'Desconocido',
        fechaAdicion: serverTimestamp()
    };
    
    const docRef = await addDoc(favsCol, nuevoFav);
    return { id_firebase: docRef.id, ...nuevoFav };
}

export async function eliminarFavorito(idFirebase) {
    if (!db) throw new Error("Firebase no está configurado aún.");
    const docRef = doc(db, FAVORITOS_COLLECTION, idFirebase);
    await deleteDoc(docRef);
}

export async function vaciarFavoritos() {
    if (!db) throw new Error("Firebase no está configurado aún.");
    const favs = await obtenerFavoritos();
    const promesas = favs.map(f => eliminarFavorito(f.id_firebase));
    await Promise.all(promesas);
}
