



const fileInput = document.getElementById('img');


const contenedorPreviews = document.getElementById('imgsPreview');



// Validamos que existan en la página actual antes de HACER  el evento
if (fileInput && contenedorPreviews) {
  console.log("Formulario de creación detectado. Activando previews...");



fileInput.addEventListener('change', (e) => {


// limpiamos lo anterior

  contenedorPreviews.innerHTML = '';


 const archivos = e.target.files;

    // Recorremos los archivos seleccionados
    for (let indice = 0; indice < archivos.length; indice++) {

      const file = archivos[indice];

      // Saltamos archivos que no sean imágenes
      if (!file.type.startsWith('image/')) continue;

      // Creamos una URL temporal para mostrar la imagen
      const url = URL.createObjectURL(file);


 const col = document.createElement('div');
 col.classList.add('col-4'); // 3 imágenes por fila

 //vista previa
const img = document.createElement('img');
      img.src = url;
      img.classList.add('img-fluid', 'rounded');
      img.style.height = '150px';
      img.style.objectFit = 'cover';

      // Libera la memoria RAM una vez que la imagen ya cargó
      img.onload = () => URL.revokeObjectURL(url);

      col.appendChild(img);

 // Creamos el texto del selector
      const label = document.createElement('label');
      label.classList.add('form-label', 'mt-2');
      label.textContent = 'Licencia de esta imagen';

      // Creamos el selector de licencia
      const select = document.createElement('select');
      select.classList.add('form-select');

      // cada selector tiene su propio índice
      //relaciono cada licencia con su imagen
      select.name = `licencias[${indice}]`;

      // Opción pública
      const opcionPublica = document.createElement('option');
      opcionPublica.value = 'sincopyright';
      opcionPublica.textContent = '🔓 Pública';

      // Opción privada
      const opcionPrivada = document.createElement('option');
      opcionPrivada.value = 'copyright';
      opcionPrivada.textContent = '🔒 Privada';

      select.appendChild(opcionPublica);
      select.appendChild(opcionPrivada);

      col.appendChild(label);
      col.appendChild(select);

      // Agregamos todo al contenedor

      contenedorPreviews.appendChild(col);

  }

});
}


