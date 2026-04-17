
const getBaseUrl = () => {
  // En el entorno de ejecución de Expo Go, podemos intentar obtener la IP
  // a través de las variables globales de desarrollo si Constants falla.
  try {
    // Intentamos acceder de forma segura a propiedades globales de Expo si existen
    const globalExpo = (global as any).Expo;
    const debuggerHost = globalExpo?.Constants?.expoConfig?.hostUri || 
                         globalExpo?.Constants?.manifest?.debuggerHost;

    if (debuggerHost) {
      const ip = debuggerHost.split(':')[0];
      return `http://${ip}:5000`;
    }
  } catch (e) {
    // Silenciar errores de acceso global
  }

  // Fallback: IP dinámica manual o por defecto.
  // IMPORTANTE: Si la detección automática falla en tu red específica,
  // cambia este valor por la IP de la computadora de tu compañero.
  return 'http://192.168.1.7:5000'; 
};

export const API_URL = getBaseUrl();

export const API_HEADERS = {
  'Content-Type': 'application/json',
  'Accept': 'application/json',
  'ngrok-skip-browser-warning': '69420', // Por si usan ngrok en el futuro
};