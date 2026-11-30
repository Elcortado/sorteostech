// ================================================================
// CONFIGURACIÓN
// ================================================================
// Copiá este objeto desde Firebase Console > Configuración del proyecto > Tus apps.
const firebaseConfig = {
  apiKey: "AIzaSyCWgER1mTsX_JUPrztYOGIt03mDkd133nw",
  authDomain: "sorteostech.firebaseapp.com",
  projectId: "sorteostech",
  storageBucket: "sorteostech.firebasestorage.app",
  messagingSenderId: "17926538351",
  appId: "1:17926538351:web:c5cc09a5e7aaf0e84df99a",
};
const ADMIN_UID = "4f3HfCiTvqdxM7fHCE9P6kDdxUw1";
const PRECIO = 800;
const MI_WHATSAPP = "+5493624216834";
const ALIAS_TRANSFERENCIA = "alejandrobermudez.mp";
const DEMO_ADMIN_PASS = "admin123";
const PRODUCTO = {
  badge: "PRODUCTO A SORTEAR",
  nombre: "COMBO CARGADOR ULTRA RÁPIDO + CABLE",
  descripcion:
    "El número ganador se define por el sorteo de la Quiniela Chaqueña Nocturna del sábado 05/12",
  imagen: "imagen.jpg",
};

const $ = (selector) => document.querySelector(selector);
const ids = Array.from({ length: 100 }, (_, i) => String(i).padStart(2, "0"));
const isDemo = firebaseConfig.apiKey === "PEGAR_AQUI";
const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
const WA_ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.5 5.5 5.6-1.5A9.96 9.96 0 1 0 12.04 2zm5.8 14.1c-.25.7-1.4 1.3-1.95 1.35-.5.05-1.1.2-3.7-.8-3.1-1.2-5.1-4.3-5.25-4.5-.15-.2-1.25-1.65-1.25-3.15s.8-2.25 1.05-2.55c.3-.3.6-.35.8-.35h.55c.2 0 .45-.05.65.5.25.6.85 2.1.9 2.25.1.15.1.3 0 .5-.1.2-.15.3-.3.5l-.45.5c-.15.15-.3.3-.15.6.15.3.7 1.15 1.5 1.85 1 .9 1.9 1.2 2.2 1.3.3.15.45.1.65-.1.2-.25.75-.85.95-1.15.2-.3.4-.25.65-.15.25.1 1.65.8 1.95.95.3.15.5.2.55.3.1.1.1.65-.15 1.35z"/></svg>';

const phoneForWhatsApp = (value) => {
  const digits = String(value ?? "")
    .replace(/\D/g, "")
    .replace(/^0+/, "");
  return digits.startsWith("54") ? digits : `549${digits}`;
};
const whatsappLink = (phone, text) =>
  `https://wa.me/${phoneForWhatsApp(phone)}?text=${encodeURIComponent(text)}`;
const dateValue = (value) => (value?.toDate ? value.toDate() : new Date(value));
const formatDate = (value) => {
  if (!value) return "—";
  const date = dateValue(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("es-AR");
};

let numeros = {};
let mensajes = [];
let reservas = {};
let filtro = "todos";
let adminFiltro = "todos";
let sortMode = "number-asc";
let dayFilter = "";
let adminOk = false;
let stopAdminListeners = null;

const estadoDe = (id) => numeros[id]?.estado || "disponible";
const counts = () =>
  ids.reduce(
    (result, id) => {
      result[estadoDe(id)] += 1;
      return result;
    },
    { disponible: 0, pendiente: 0, confirmado: 0 },
  );

function renderProductHero() {
  $("#product-badge").textContent = PRODUCTO.badge;
  $("#product-title").textContent = PRODUCTO.nombre;
  $("#product-description").textContent = PRODUCTO.descripcion;
  $("#product-price").textContent = `$${PRECIO.toLocaleString("es-AR")}`;
  const image = $("#product-image");
  image.addEventListener(
    "error",
    () => {
      image.classList.add("hide");
      $("#hero-fallback").classList.remove("hide");
    },
    { once: true },
  );
  image.src = PRODUCTO.imagen;
}

function showModal(content) {
  $("#box").innerHTML = content;
  $("#mod").classList.remove("hide");
}
function closeModal() {
  $("#mod").classList.add("hide");
}
$("#mod").addEventListener("click", (event) => {
  if (event.target.id === "mod") closeModal();
});
addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeModal();
});

function renderPublic() {
  const count = counts();
  $("#cont").innerHTML =
    `<span>Disponibles: <b>${count.disponible}</b> / 100</span><span>Reservados: <b>${count.pendiente}</b></span><span>Confirmados: <b>${count.confirmado}</b></span>`;
  document
    .querySelectorAll("#fil .filter")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.filter === filtro),
    );
  $("#board").innerHTML =
    ids
      .filter((id) => filtro === "todos" || estadoDe(id) === filtro)
      .map((id) => {
        const state = estadoDe(id);
        if (state === "disponible")
          return `<button class="number-card available" data-id="${id}" aria-label="Reservar número ${id}"><span class="number">${id}</span><small>Disponible</small></button>`;
        const text = state === "pendiente" ? "Reservado" : "Confirmado";
        return `<div class="number-card ${state === "pendiente" ? "pending" : "confirmed"}"><span class="number">${id}</span><small>${text}</small></div>`;
      })
      .join("") ||
    '<p class="sub board-message">No hay números en esta categoría.</p>';
}

const reservationDate = (row) => dateValue(row.createdAt || row.fechaReserva);
const localDayKey = (value) => {
  const date = dateValue(value);
  if (Number.isNaN(date.getTime())) return "";
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
const sortReservations = (rows) =>
  rows.sort((a, b) => {
    if (sortMode === "number-asc" || sortMode === "number-desc") {
      const difference = Number(a.numero) - Number(b.numero);
      return sortMode === "number-asc" ? difference : -difference;
    }
    const difference =
      reservationDate(b).getTime() - reservationDate(a).getTime();
    return sortMode === "date-desc" ? difference : -difference;
  });

function renderAdmin() {
  if (!adminOk) return;
  const count = counts();
  $("#res").innerHTML =
    `<div>Confirmados<b>${count.confirmado}</b></div><div>Pendientes<b>${count.pendiente}</b></div><div>Disponibles<b>${count.disponible}</b></div><div>Recaudación<b>$${(count.confirmado * PRECIO).toLocaleString("es-AR")}</b></div>`;
  $("#message-count").textContent = mensajes.length;
  document
    .querySelectorAll("#afil .filter")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.filter === adminFiltro),
    );

  const reservationRows = mensajes
    .map((message) => {
      const reservation = reservas[message.id] || {};
      const number = String(
        message.numero ?? reservation.numero ?? "",
      ).padStart(2, "0");
      const state =
        estadoDe(number) === "disponible" ? message.estado : estadoDe(number);
      return { ...message, ...reservation, numero: number, estado: state };
    })
    .filter(
      (message) =>
        !dayFilter || localDayKey(reservationDate(message)) === dayFilter,
    );

  const reservedRows = sortReservations(
    reservationRows.filter((message) => message.estado !== "disponible"),
  );
  $("#reserved-numbers").innerHTML = reservedRows.length
    ? reservedRows
        .map(
          (message) =>
            `<div class="reserved-number ${message.estado === "confirmado" ? "confirmed" : ""}"><span class="number">${escapeHtml(message.numero)}</span><small>${message.estado === "confirmado" ? "Confirmado" : "Reservado"}</small></div>`,
        )
        .join("")
    : '<p class="empty">No hay números reservados para este filtro.</p>';

  const query = $("#q").value.trim().toLowerCase();
  const rows = sortReservations(
    reservationRows.filter((message) => {
      const searchable =
        `${message.numero} ${message.nombre} ${message.telefono}`.toLowerCase();
      return (
        (adminFiltro === "todos" || message.estado === adminFiltro) &&
        (!query || searchable.includes(query))
      );
    }),
  );

  $("#empty-messages").classList.toggle("hide", rows.length > 0);
  $("#tbody").innerHTML = rows
    .map((message) => {
      const confirmed = message.estado === "confirmado";
      const text = confirmed
        ? `Hola ${message.nombre}, tu número ${message.numero} quedó CONFIRMADO en SORTEOS TECH. ¡Mucha suerte! ⚡`
        : `Muchas Gracias por participar! Para confirmar el número, realizá la transferencia al siguiente alias:\n${ALIAS_TRANSFERENCIA}\n\nEl número queda confirmado al realizarse la transferencia.\nEnviá el comprobante a este mismo número.`;
      const confirmButton = confirmed
        ? ""
        : `<button class="action confirm" data-action="confirm" data-id="${escapeHtml(message.id)}" data-number="${message.numero}">✔ Confirmar</button>`;
      return `<tr>
      <td class="number">${escapeHtml(message.numero)}</td>
      <td class="message-cell" title="${escapeHtml(message.mensaje)}">${escapeHtml(message.mensaje)}</td>
      <td>${escapeHtml(message.nombre)}</td>
      <td>${escapeHtml(message.telefono)}</td>
      <td><span class="status ${confirmed ? "confirmed" : "pending"}">${confirmed ? "Confirmado" : "Pendiente"}</span></td>
      <td>${formatDate(message.createdAt || message.fechaReserva)}</td>
      <td>
        ${confirmButton}
        <button class="action delete" data-action="delete" data-id="${escapeHtml(message.id)}" data-number="${message.numero}">Borrar</button>
        <a class="action whatsapp" target="_blank" rel="noopener" href="${whatsappLink(message.telefono, text)}">${WA_ICON} WhatsApp</a>
      </td>
    </tr>`;
    })
    .join("");
}
function renderAll() {
  renderPublic();
  renderAdmin();
}

const filters = [
  ["todos", "Todos"],
  ["disponible", "Disponibles"],
];
$("#fil").innerHTML = filters
  .map(
    ([key, label]) =>
      `<button class="filter ${key === "disponible" ? "available-filter" : ""}" data-filter="${key}">${label}</button>`,
  )
  .join("");
$("#fil").addEventListener("click", (event) => {
  if (event.target.dataset.filter) {
    filtro = event.target.dataset.filter;
    renderPublic();
  }
});
const adminFilters = [
  ["todos", "Todos"],
  ["pendiente", "Pendientes"],
  ["confirmado", "Confirmados"],
];
$("#afil").innerHTML = adminFilters
  .map(
    ([key, label]) =>
      `<button class="filter" data-filter="${key}">${label}</button>`,
  )
  .join("");
$("#afil").addEventListener("click", (event) => {
  if (event.target.dataset.filter) {
    adminFiltro = event.target.dataset.filter;
    renderAdmin();
  }
});
$("#q").addEventListener("input", renderAdmin);
$("#sort-messages").addEventListener("change", (event) => {
  sortMode = event.target.value;
  renderAdmin();
});
$("#day-filter").addEventListener("change", (event) => {
  dayFilter = event.target.value;
  renderAdmin();
});
$("#board").addEventListener("click", (event) => {
  const button = event.target.closest(".available");
  if (button) openReservation(button.dataset.id);
});

function openReservation(number) {
  showModal(`<p>Estás reservando el número:</p><div class="big-number">${number}</div>
    <label for="reservation-name">Nombre y Apellido</label><input id="reservation-name" autocomplete="name" placeholder="Ej: Juan Pérez">
    <label for="reservation-phone">WhatsApp / Teléfono</label><input id="reservation-phone" inputmode="numeric" autocomplete="tel" placeholder="3624123456 (sin 0 ni 15)">
    <div id="form-error" class="error"></div><button id="save-reservation" class="btn">RESERVAR MI NÚMERO</button><button id="cancel-reservation" class="btn outline">Cancelar</button>`);
  $("#reservation-phone").addEventListener("input", (event) => {
    event.target.value = event.target.value.replace(/\D/g, "");
  });
  $("#cancel-reservation").onclick = closeModal;
  $("#save-reservation").onclick = async () => {
    const name = $("#reservation-name").value.trim();
    const phone = $("#reservation-phone").value.trim();
    const error = $("#form-error");
    if (name.length < 3) {
      error.textContent = "Ingresá tu nombre y apellido.";
      return;
    }
    if (phone.length < 10 || phone.length > 13) {
      error.textContent = "El teléfono debe tener entre 10 y 13 dígitos.";
      return;
    }
    $("#save-reservation").disabled = true;
    error.textContent = "";
    try {
      await api.reserve(number, name, phone);
      showModal(
        `<div class="big-number">${number}</div><p class="success">¡Listo! Tu número ${number} quedó reservado. Te vamos a contactar por WhatsApp.</p><button id="close-success" class="btn">CERRAR</button>`,
      );
      $("#close-success").onclick = closeModal;
    } catch (errorValue) {
      $("#save-reservation").disabled = false;
      error.textContent =
        errorValue.message === "TAKEN"
          ? "Ese número acaba de ser reservado por otra persona."
          : "No se pudo reservar. Probá de nuevo.";
    }
  };
}

function openAdminLogin() {
  if (adminOk) {
    showAdmin(true);
    return;
  }
  showModal(`<h2 id="modal-title">ACCESO ADMINISTRADOR</h2>
    ${isDemo ? '<p class="sub">Demo: contraseña admin123</p>' : '<label for="admin-email">Correo administrador</label><input id="admin-email" type="email" autocomplete="username" placeholder="admin@tudominio.com">'}
    <label for="admin-password">Contraseña</label><input id="admin-password" type="password" autocomplete="current-password">
    <div id="admin-error" class="error"></div><button id="admin-login" class="btn">ENTRAR</button><button id="cancel-admin" class="btn outline">Cancelar</button>`);
  $("#cancel-admin").onclick = closeModal;
  const login = async () => {
    const error = $("#admin-error");
    const password = $("#admin-password").value;
    if (!password) {
      error.textContent = "Ingresá la contraseña.";
      return;
    }
    $("#admin-login").disabled = true;
    try {
      if (isDemo) {
        if (password !== DEMO_ADMIN_PASS)
          throw new Error("Credenciales incorrectas.");
        adminOk = true;
      } else {
        const email = $("#admin-email").value.trim();
        const user = await api.signIn(email, password);
        const token = await user.getIdTokenResult(true);
        const allowed =
          token.claims.admin === true ||
          (ADMIN_UID !== "PEGAR_UID_ADMIN_AQUI" && user.uid === ADMIN_UID);
        if (!allowed) {
          await api.signOut();
          throw new Error("Este usuario no tiene permisos de administrador.");
        }
        adminOk = true;
      }
      closeModal();
      showAdmin(true);
      startAdminListeners();
    } catch (loginError) {
      $("#admin-login").disabled = false;
      error.textContent = loginError.message || "No se pudo iniciar sesión.";
    }
  };
  $("#admin-login").onclick = login;
  $("#admin-password").onkeydown = (event) => {
    if (event.key === "Enter") login();
  };
  $("#admin-email")?.focus();
}
$("#adminBtn").onclick = openAdminLogin;
$("#salir").onclick = async () => {
  adminOk = false;
  stopAdminListeners?.();
  stopAdminListeners = null;
  if (!isDemo) await api.signOut();
  showAdmin(false);
};
function showAdmin(on) {
  $("#pub").classList.toggle("hide", on);
  $("#adm").classList.toggle("hide", !on);
  scrollTo(0, 0);
  renderAll();
}
$("#tbody").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const number = button.dataset.number;
  try {
    if (button.dataset.action === "confirm")
      await api.confirm(button.dataset.id, number);
    if (
      button.dataset.action === "delete" &&
      confirm(`¿Borrar el mensaje y liberar el número ${number}?`)
    )
      await api.remove(button.dataset.id, number);
  } catch (error) {
    alert(`Error: ${error.message}`);
  }
});

function startAdminListeners() {
  stopAdminListeners?.();
  stopAdminListeners = api.listenAdmin((newMessages, newReservations) => {
    mensajes = newMessages;
    reservas = newReservations;
    renderAdmin();
  });
}

let api;
if (isDemo) {
  $("#demo").classList.remove("hide");
  const key = "sorteostech_demo_v2";
  const read = () => {
    try {
      return (
        JSON.parse(localStorage.getItem(key)) || {
          numeros: {},
          reservas: {},
          mensajes: {},
        }
      );
    } catch {
      return { numeros: {}, reservas: {}, mensajes: {} };
    }
  };
  const write = (value) => localStorage.setItem(key, JSON.stringify(value));
  const emit = () => {
    const value = read();
    numeros = value.numeros;
    renderAll();
    if (adminOk) {
      mensajes = Object.values(value.mensajes);
      reservas = value.reservas;
      renderAdmin();
    }
  };
  api = {
    listenNumbers(callback) {
      callback(read().numeros);
      addEventListener("storage", emit);
    },
    listenAdmin(callback) {
      const notify = () => {
        const value = read();
        callback(Object.values(value.mensajes), value.reservas);
      };
      notify();
      const handler = () => {
        emit();
        notify();
      };
      addEventListener("storage", handler);
      return () => removeEventListener("storage", handler);
    },
    async reserve(number, name, phone) {
      const value = read();
      if (value.numeros[number]?.estado !== undefined) throw new Error("TAKEN");
      const id = `demo-${Date.now()}`;
      const now = new Date().toISOString();
      const message = {
        id,
        numero: number,
        nombre: name,
        telefono: phone,
        estado: "pendiente",
        mensaje: `Nueva reserva del número ${number}. Nombre: ${name}. WhatsApp: ${phone}.`,
        createdAt: now,
      };
      value.numeros[number] = {
        numero: number,
        estado: "pendiente",
        mensajeId: id,
        updatedAt: now,
      };
      value.reservas[id] = { ...message, fechaReserva: now };
      value.mensajes[id] = message;
      write(value);
      emit();
    },
    async confirm(messageId, number) {
      const value = read();
      const now = new Date().toISOString();
      value.numeros[number].estado = "confirmado";
      value.numeros[number].updatedAt = now;
      value.reservas[messageId].estado = "confirmado";
      value.mensajes[messageId].estado = "confirmado";
      write(value);
      emit();
    },
    async remove(messageId, number) {
      const value = read();
      delete value.numeros[number];
      delete value.reservas[messageId];
      delete value.mensajes[messageId];
      write(value);
      emit();
    },
    async signIn() {
      return {};
    },
    async signOut() {},
  };
} else {
  const version = "10.12.2";
  const { initializeApp } = await import(
    `https://www.gstatic.com/firebasejs/${version}/firebase-app.js`
  );
  const { getAuth, signInWithEmailAndPassword, signOut } = await import(
    `https://www.gstatic.com/firebasejs/${version}/firebase-auth.js`
  );
  const firestore = await import(
    `https://www.gstatic.com/firebasejs/${version}/firebase-firestore.js`
  );
  const {
    getFirestore,
    collection,
    doc,
    onSnapshot,
    runTransaction,
    writeBatch,
    serverTimestamp,
    query,
    orderBy,
  } = firestore;
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  api = {
    listenNumbers(callback) {
      return onSnapshot(
        collection(db, "numeros"),
        (snapshot) => {
          const value = {};
          snapshot.forEach((item) => {
            value[item.id] = item.data();
          });
          callback(value);
        },
        (error) => alert(`Error de Firebase: ${error.message}`),
      );
    },
    listenAdmin(callback) {
      let messageData = [],
        reservationData = {};
      const update = () => callback(messageData, reservationData);
      const stopMessages = onSnapshot(
        query(collection(db, "mensajes"), orderBy("createdAt", "desc")),
        (snapshot) => {
          messageData = snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }));
          update();
        },
        (error) => alert(`No se pudieron leer los mensajes: ${error.message}`),
      );
      const stopReservations = onSnapshot(
        collection(db, "reservas"),
        (snapshot) => {
          reservationData = {};
          snapshot.forEach((item) => {
            reservationData[item.id] = { id: item.id, ...item.data() };
          });
          update();
        },
        (error) => alert(`No se pudieron leer las reservas: ${error.message}`),
      );
      return () => {
        stopMessages();
        stopReservations();
      };
    },
    reserve(number, name, phone) {
      return runTransaction(db, async (transaction) => {
        const numberRef = doc(db, "numeros", number);
        const numberSnapshot = await transaction.get(numberRef);
        if (
          numberSnapshot.exists() &&
          numberSnapshot.data().estado !== "disponible"
        )
          throw new Error("TAKEN");
        const messageRef = doc(collection(db, "mensajes"));
        const reservationRef = doc(db, "reservas", messageRef.id);
        const message = `Nueva reserva del número ${number}. Nombre: ${name}. WhatsApp: ${phone}.`;
        const fields = {
          numero: number,
          nombre: name,
          telefono: phone,
          estado: "pendiente",
          mensajeId: messageRef.id,
          fechaReserva: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        transaction.set(numberRef, {
          numero: number,
          estado: "pendiente",
          mensajeId: messageRef.id,
          updatedAt: serverTimestamp(),
        });
        transaction.set(reservationRef, fields);
        transaction.set(messageRef, {
          ...fields,
          mensaje: message,
          createdAt: serverTimestamp(),
        });
      });
    },
    confirm(messageId, number) {
      const batch = writeBatch(db);
      batch.update(doc(db, "numeros", number), {
        estado: "confirmado",
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, "reservas", messageId), {
        estado: "confirmado",
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, "mensajes", messageId), {
        estado: "confirmado",
        updatedAt: serverTimestamp(),
      });
      return batch.commit();
    },
    remove(messageId, number) {
      const batch = writeBatch(db);
      batch.delete(doc(db, "numeros", number));
      batch.delete(doc(db, "reservas", messageId));
      batch.delete(doc(db, "mensajes", messageId));
      return batch.commit();
    },
    signIn(email, password) {
      return signInWithEmailAndPassword(auth, email, password).then(
        (result) => result.user,
      );
    },
    signOut() {
      return signOut(auth);
    },
  };
}

$("#wa").href =
  `https://wa.me/${MI_WHATSAPP}?text=${encodeURIComponent("Hola, quiero información sobre SORTEOS TECH")}`;
$("#wa").innerHTML = WA_ICON;
renderProductHero();
api.listenNumbers((value) => {
  numeros = value || {};
  renderAll();
});
renderAll();
