// ============================================================================
// PERMANECER - CONFIGURACIÓN FIREBASE
// ============================================================================
// Este archivo centraliza la configuración de Firebase y funciones auxiliares

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  collection,
  updateDoc,
  arrayUnion,
  arrayRemove,
  addDoc,
  Timestamp
} from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

// ============================================================================
// CONFIGURACIÓN FIREBASE
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyDEMO_REEMPLAZA_CON_TU_CLAVE",
  authDomain: "vidaplena-app.firebaseapp.com",
  projectId: "vidaplena-app",
  storageBucket: "vidaplena-app.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef1234567890"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ============================================================================
// ESTRUCTURAS DE BASE DE DATOS
// ============================================================================

/**
 * USUARIOS (profesionales y pacientes)
 * /usuarios/{uid}
 */
const userStructure = {
  uid: "string",
  email: "string",
  tipo: "profesional | paciente",
  nombre: "string",
  edad: "number", // solo pacientes
  fechaInicio: "Timestamp", // solo pacientes
  medicacion: ["string"], // solo pacientes - ej: ["Litio 500mg", "Paroxetina 20mg"]
  dosis: ["string"], // solo pacientes - ej: ["1 vez/día", "2 veces/día"]
  profesionales: ["uid"], // solo pacientes - UIDs de profesionales asignados
  contacto: "string", // solo pacientes - teléfono o email
  codigoAcceso: "string", // solo profesionales - código único para que pacientes se vinculen
  pacientes: ["uid"], // solo profesionales - UIDs de pacientes asignados
  createdAt: "Timestamp",
  updatedAt: "Timestamp"
};

/**
 * REGISTRO DIARIO (DBT)
 * /registros/{uid_paciente}/diarios/{id}
 */
const registroDiarioStructure = {
  id: "string",
  pacienteUID: "string",
  semana: "number", // 1-52
  año: "number",
  fecha: "Timestamp",
  // Conductas problema registradas
  conductasProblema: [
    {
      nombre: "string",
      veces: "number",
      intensidad: "number" // 0-10
    }
  ],
  // Habilidades usadas
  habilidades: [
    {
      nombre: "string", // ej: "Mindfulness", "Tolerancia al Malestar", etc.
      veces: "number",
      tiempoMinutos: "number"
    }
  ],
  // Crisis y planes
  planesUsosCrisis: [
    {
      nombre: "string",
      veces: "number"
    }
  ],
  notas: "string",
  notasProfesional: [
    {
      autorUID: "string",
      autor: "string",
      contenido: "string",
      fecha: "Timestamp"
    }
  ],
  createdAt: "Timestamp",
  updatedAt: "Timestamp"
};

/**
 * REGISTRO ANÍMICO (Bipolaridad)
 * /registros/{uid_paciente}/animicos/{id}
 */
const registroAnimicoStructure = {
  id: "string",
  pacienteUID: "string",
  mes: "number", // 1-12
  año: "number",
  datos: [
    {
      dia: "number", // 1-31
      animo: "number", // -3 a +3 (deprimido grave a eufórico grave)
      ansiedad: "number", // 0-5
      irritabilidad: "number", // 0-5
      horasSueño: "number", // ej: 7.5
      notas: "string" // notas del día
    }
  ],
  notasProfesional: [
    {
      autorUID: "string",
      autor: "string",
      contenido: "string",
      fecha: "Timestamp"
    }
  ],
  createdAt: "Timestamp",
  updatedAt: "Timestamp"
};

// ============================================================================
// FUNCIONES UTILIDAD
// ============================================================================

/**
 * Registrar nuevo usuario (paciente o profesional)
 */
async function registrarUsuario(email, password, tipo, datosAdicionales) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;
    
    const nuevoUsuario = {
      uid,
      email,
      tipo,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      ...datosAdicionales
    };
    
    // Generar código de acceso si es profesional
    if (tipo === "profesional") {
      nuevoUsuario.codigoAcceso = generarCodigo();
      nuevoUsuario.pacientes = [];
    }
    
    // Inicializar arrays si es paciente
    if (tipo === "paciente") {
      nuevoUsuario.profesionales = [];
    }
    
    await setDoc(doc(db, "usuarios", uid), nuevoUsuario);
    return { success: true, uid, usuario: nuevoUsuario };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Login
 */
async function login(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const usuario = await obtenerUsuario(userCredential.user.uid);
    return { success: true, usuario };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Logout
 */
async function logout() {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Obtener datos del usuario actual
 */
async function obtenerUsuario(uid) {
  try {
    const docSnap = await getDoc(doc(db, "usuarios", uid));
    if (docSnap.exists()) {
      return docSnap.data();
    }
    return null;
  } catch (error) {
    console.error("Error obteniendo usuario:", error);
    return null;
  }
}

/**
 * Obtener lista de pacientes de un profesional
 */
async function obtenerPacientes(uidProfesional) {
  try {
    const profesional = await obtenerUsuario(uidProfesional);
    if (!profesional || !profesional.pacientes) return [];
    
    const pacientes = [];
    for (const uidPaciente of profesional.pacientes) {
      const paciente = await obtenerUsuario(uidPaciente);
      if (paciente) pacientes.push(paciente);
    }
    return pacientes;
  } catch (error) {
    console.error("Error obteniendo pacientes:", error);
    return [];
  }
}

/**
 * Crear código de acceso único para profesional
 */
function generarCodigo() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

/**
 * Vincular paciente a profesional usando código de acceso
 */
async function vincularConProfesional(uidPaciente, codigoAcceso) {
  try {
    // Buscar profesional por código
    const q = query(collection(db, "usuarios"), where("codigoAcceso", "==", codigoAcceso), where("tipo", "==", "profesional"));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      return { success: false, error: "Código de acceso inválido" };
    }
    
    const docProfesional = querySnapshot.docs[0];
    const uidProfesional = docProfesional.id;
    
    // Agregar profesional a lista del paciente
    await updateDoc(doc(db, "usuarios", uidPaciente), {
      profesionales: arrayUnion(uidProfesional),
      updatedAt: Timestamp.now()
    });
    
    // Agregar paciente a lista del profesional
    await updateDoc(doc(db, "usuarios", uidProfesional), {
      pacientes: arrayUnion(uidPaciente),
      updatedAt: Timestamp.now()
    });
    
    return { success: true, uidProfesional };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Crear registro diario
 */
async function crearRegistroDiario(uidPaciente, datos) {
  try {
    const ahora = new Date();
    const semana = obtenerSemanaDelAño(ahora);
    const año = ahora.getFullYear();
    
    const nuevoRegistro = {
      id: doc(collection(db, "temp")).id,
      pacienteUID: uidPaciente,
      semana,
      año,
      fecha: Timestamp.now(),
      conductasProblema: datos.conductasProblema || [],
      habilidades: datos.habilidades || [],
      planesUsosCrisis: datos.planesUsosCrisis || [],
      notas: datos.notas || "",
      notasProfesional: [],
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    };
    
    const docRef = await addDoc(
      collection(db, "registros", uidPaciente, "diarios"),
      nuevoRegistro
    );
    
    nuevoRegistro.id = docRef.id;
    return { success: true, registro: nuevoRegistro };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Crear registro anímico
 */
async function crearRegistroAnimico(uidPaciente, mes, año, datos) {
  try {
    const nuevoRegistro = {
      id: doc(collection(db, "temp")).id,
      pacienteUID: uidPaciente,
      mes,
      año,
      datos: datos || [], // array de días
      notasProfesional: [],
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    };
    
    const docRef = await addDoc(
      collection(db, "registros", uidPaciente, "animicos"),
      nuevoRegistro
    );
    
    nuevoRegistro.id = docRef.id;
    return { success: true, registro: nuevoRegistro };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Obtener todos los registros diarios de un paciente
 */
async function obtenerRegistrosDiarios(uidPaciente, filtros = {}) {
  try {
    let q = collection(db, "registros", uidPaciente, "diarios");
    const registros = [];
    
    const querySnapshot = await getDocs(q);
    querySnapshot.forEach((doc) => {
      registros.push({ id: doc.id, ...doc.data() });
    });
    
    // Ordenar por fecha descendente
    registros.sort((a, b) => b.fecha.toMillis() - a.fecha.toMillis());
    
    return registros;
  } catch (error) {
    console.error("Error obteniendo registros diarios:", error);
    return [];
  }
}

/**
 * Obtener todos los registros anímicos de un paciente
 */
async function obtenerRegistrosAnimicos(uidPaciente) {
  try {
    const querySnapshot = await getDocs(collection(db, "registros", uidPaciente, "animicos"));
    const registros = [];
    
    querySnapshot.forEach((doc) => {
      registros.push({ id: doc.id, ...doc.data() });
    });
    
    // Ordenar por año y mes descendente
    registros.sort((a, b) => {
      if (b.año !== a.año) return b.año - a.año;
      return b.mes - a.mes;
    });
    
    return registros;
  } catch (error) {
    console.error("Error obteniendo registros anímicos:", error);
    return [];
  }
}

/**
 * Agregar nota de profesional a un registro
 */
async function agregarNotaRegistro(uidPaciente, tipoRegistro, idRegistro, uidProfesional, nombreProfesional, contenido) {
  try {
    const coleccion = tipoRegistro === "diario" ? "diarios" : "animicos";
    const nota = {
      autorUID: uidProfesional,
      autor: nombreProfesional,
      contenido,
      fecha: Timestamp.now()
    };
    
    await updateDoc(doc(db, "registros", uidPaciente, coleccion, idRegistro), {
      notasProfesional: arrayUnion(nota),
      updatedAt: Timestamp.now()
    });
    
    return { success: true, nota };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Obtener número de semana del año
 */
function obtenerSemanaDelAño(fecha) {
  const primeroEnero = new Date(fecha.getFullYear(), 0, 1);
  const diferencia = fecha - primeroEnero;
  const unDia = 24 * 60 * 60 * 1000;
  return Math.ceil((diferencia / unDia + primeroEnero.getDay() + 1) / 7);
}

/**
 * Monitorear cambios de autenticación
 */
function onAuthChange(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      const usuarioData = await obtenerUsuario(user.uid);
      callback(usuarioData);
    } else {
      callback(null);
    }
  });
}

// ============================================================================
// EXPORTAR
// ============================================================================
export {
  auth,
  db,
  registrarUsuario,
  login,
  logout,
  obtenerUsuario,
  obtenerPacientes,
  vincularConProfesional,
  crearRegistroDiario,
  crearRegistroAnimico,
  obtenerRegistrosDiarios,
  obtenerRegistrosAnimicos,
  agregarNotaRegistro,
  onAuthChange,
  generarCodigo
};
