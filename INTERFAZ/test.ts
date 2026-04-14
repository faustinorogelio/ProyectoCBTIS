// Reemplaza localhost por TU IP LOCAL (ej. 192.168.1.75) 
// porque el celular no entiende qué es 'localhost'
const URL_API = "http://192.168.1.7:5000/api/test";

fetch(URL_API)
  .then(response => response.json())
  .then(data => console.log("Respuesta del servidor:", data.message))
  .catch(error => console.error("Error de conexión:", error));