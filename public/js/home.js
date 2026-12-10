


//querySelectorAll('.miniatura'): Busca todas las fotos pequeñas de la página.

console.log('HOME.JS SE ESTÁ EJECUTANDO');

console.log(
  'Miniaturas encontradas:',
  document.querySelectorAll('.miniatura').length
);


document.querySelectorAll('.miniatura').forEach((mini)=>{


  

  mini.addEventListener('click', ()=>{




    const card = mini.closest('.card');

   
  console.log('HICE CLICK EN MINIATURA:', mini.dataset.id);


// Cambia la foto principal: Copia la URL de la miniatura cliqueada (mini.src) y se la pone a la imagen grande (principal.src).
    const principal = card.querySelector('.imagenPrincipal');
    if (principal) {
      principal.src = mini.src;
    }


// Actualizar imagen seleccionada para denunciar
const inputDenuncia = card.querySelector('.formDenunciaImagenId');

if (inputDenuncia) {
  inputDenuncia.value = mini.dataset.id;
}

// Reiniciar el formulario de denuncia al cambiar de imagen
const formularioDenuncia = card.querySelector('.formDenuncia');
const mensajeDenuncia = card.querySelector('.mensajeDenuncia');

if (formularioDenuncia) {
  formularioDenuncia.style.display = '';
}

if (mensajeDenuncia) {
  mensajeDenuncia.textContent = '';
  mensajeDenuncia.classList.add('d-none');
}



// Actualizar la licencia de la imagen principal
const licenciaPrincipal = card.querySelector('.licenciaPrincipal');

if (licenciaPrincipal) {
  if (mini.dataset.licencia === 'copyright') {
    licenciaPrincipal.textContent = '🔒 Privada';
    licenciaPrincipal.className = 'badge bg-danger licenciaPrincipal mt-2';
  } else {
    licenciaPrincipal.textContent = '🔓 Pública';
    licenciaPrincipal.className = 'badge bg-success licenciaPrincipal mt-2';
  }
}


const promedio = card.querySelector('.promedioValoracion');
const cantidad = card.querySelector('.cantidadValoraciones');

const valoracionContainer =  card.querySelector('.valoracionContainer');





if (promedio) {
  promedio.textContent = mini.dataset.promedio || 0;
}

if (cantidad) {
  cantidad.textContent = mini.dataset.cantidad || 0;
}





// Cambiar action del form
const form = card.querySelector('.formComentario');



if (valoracionContainer) {
  // CASO A: El usuario ya votó esta imagen en particular

  if (mini.dataset.mivoto) {

    const voto = Number(mini.dataset.mivoto);

    let estrellas = '';

    for (let i = 1; i <= 5; i++) {
      estrellas += i <= voto ? '★' : '☆';
    }

    valoracionContainer.innerHTML = `
      <span style="color:#FFD700;font-size:1.2rem;">
        ${estrellas}
      </span>
      <small class="ms-2">¡Ya votaste!</small>
    `;
// CASO B: El usuario no votó y TIENE permiso (no es autor, está logueado)
  } else if (mini.dataset.puedevotar === 'true') {

    valoracionContainer.innerHTML = `
      <form class="formValoracion d-flex align-items-center gap-1"
            action="/valoraciones/imagenes/${mini.dataset.id}/valorar"
            method="POST">

        <button class="btn btn-link p-0 border-0"
                type="submit"
                name="puntaje"
                value="1">★</button>

        <button class="btn btn-link p-0 border-0"
                type="submit"
                name="puntaje"
                value="2">★</button>

        <button class="btn btn-link p-0 border-0"
                type="submit"
                name="puntaje"
                value="3">★</button>

        <button class="btn btn-link p-0 border-0"
                type="submit"
                name="puntaje"
                value="4">★</button>

        <button class="btn btn-link p-0 border-0"
                type="submit"
                name="puntaje"
                value="5">★</button>

      </form>
    `;
// CASO C: No puede votar
} else {

  if (mini.dataset.logueado === 'false') {

    valoracionContainer.innerHTML = `
      <p class="text-muted small">
        <a href="/auth/login">Iniciá sesión</a>
        para puntuar esta imagen.
      </p>
    `;

  } else {

    valoracionContainer.innerHTML =
      '<p class="text-muted small">No podés valorar tu propia publicación.</p>';
  }
}
}


    if (form) {
      form.action = `/comentarios/${mini.dataset.id}`;
    }

  

// 3. Actualizar comentarios visibles en base al data-comentarios de la miniatura
    const contenedor = card.querySelector('.comentariosContainer');

    if (contenedor) {
    const comentarios = JSON.parse(mini.dataset.comentarios || '[]');

    if (comentarios.length === 0) {
      contenedor.innerHTML = '<p class="text-muted">No hay comentarios</p>';
    } else {
      contenedor.innerHTML = comentarios.map(comen => `
        <div class="mb-2">
          <strong>${comen.usuario?.nombre ?? 'Usuario'}: </strong>
          <span>${comen.contenido}</span>
        </div>
      `).join('');
    }
  }
  });
});




//Lo que hace: al cargar /home?imagenActiva=id que sea,
//  busca la miniatura con data-id="id que seaaaa",
//  le hace click automático 
// ahi  actualiza imagen, comentarios y form  y hace scroll hasta ella.



const params = new URLSearchParams(window.location.search);
const imagenActiva = params.get('imagenActiva');

if (imagenActiva) {
  const miniActiva = document.querySelector(`.miniatura[data-id="${imagenActiva}"]`);
    
  
  if (miniActiva) {
    miniActiva.click();
    miniActiva.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

  









