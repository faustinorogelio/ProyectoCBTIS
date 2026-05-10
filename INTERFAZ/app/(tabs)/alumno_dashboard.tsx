// ============================================================
// BLOQUE 1: IMPORTACIONES — sin cambios
// ============================================================
import React, { useState, useEffect } from 'react';
import {
  View, Text, Image, StyleSheet,
  TouchableOpacity, ScrollView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import HamburgerAlumno from '../../components/HamburgerAlumno';

export default function DashboardAlumno() {

  // ============================================================
  // BLOQUE 2: ESTADOS — sin cambios
  // ============================================================
  const [hasMounted, setHasMounted] = useState(false);
  const [aleatorio, setAleatorio]   = useState('');
  const [fotoError, setFotoError]   = useState(false);
  const params = useLocalSearchParams();
  const router = useRouter();

  // ============================================================
  // BLOQUE 3: PARÁMETROS — sin cambios
  // inicial → primera letra para el avatar circular
  // ============================================================
  const numControl = Array.isArray(params.numControl)
    ? params.numControl[0] : params.numControl;
  const nombre = (Array.isArray(params.nombre)
    ? params.nombre[0] : params.nombre) || '';
  const apellido_paterno = (Array.isArray(params.apellido_paterno)
    ? params.apellido_paterno[0] : params.apellido_paterno)
    || (Array.isArray(params.ap_pat) ? params.ap_pat[0] : params.ap_pat) || '';
  const apellido_materno = (Array.isArray(params.apellido_materno)
    ? params.apellido_materno[0] : params.apellido_materno)
    || (Array.isArray(params.ap_mat) ? params.ap_mat[0] : params.ap_mat) || '';
  const grupo = Array.isArray(params.grupo) ? params.grupo[0] : params.grupo;
  const aula = Array.isArray(params.aula) ? params.turno[0] : params.aula;
  const especialidad = Array.isArray(params.especialidad) ? params.especialidad[0] : params.especialidad;
  const nombreCompleto = `${nombre} ${apellido_paterno} ${apellido_materno}`.trim();
  const inicial = nombre ? nombre.charAt(0).toUpperCase() : '?';
  // Dentro del Bloque 3
  const valorRecibido = Array.isArray(params.enLaEscuela) 
  ? params.enLaEscuela[0] 
  : params.enLaEscuela;

  // Esto detecta "1" (string) o 1 (number) y lo convierte en un true/false real
  const [enLaEscuela, setEnLaEscuela] = useState(String(valorRecibido) === "1");
  // ============================================================
  // BLOQUE 4: EFECTO DE MONTAJE — sin cambios
  // ============================================================
  useEffect(() => {
  const consultarEstadoSimple = async () => {
    try {
      // Usamos la nueva ruta que solo devuelve el estado
      const respuesta = await fetch(
        `https://proyectocbtis-production.up.railway.app/api/alumno/estado/${numControl}?t=${Date.now()}`
      );
      
      const data = await respuesta.json();
      
      if (respuesta.ok) {
        // Como la respuesta es simple {"enLaEscuela": 1}, la asignación es directa
        const estaPresente = String(data.enLaEscuela) === "1";
        setEnLaEscuela(estaPresente);
        
        // Debug para que lo veas en tu consola
        console.log(`Estado actualizado para ${numControl}: ${estaPresente}`);
      }
    } catch (e) {
      console.error("Error al consultar estado:", e);
    }
  };

  // Ejecución inmediata al cargar
  consultarEstadoSimple();

  // Intervalo cada 10 segundos
  const intervalo = setInterval(consultarEstadoSimple, 10000);

  setHasMounted(true);
  return () => clearInterval(intervalo);
}, [numControl]);
  if (!hasMounted) return <View style={{ flex: 1, backgroundColor: '#0a0a0a' }} />;

  // ============================================================
  // BLOQUE 5: URL DEL QR — sin cambios
  // ============================================================
  const qrUrl = `https://proyectocbtis-production.up.railway.app/api/get_qr/${numControl}/${aleatorio}`;

  return (
// ✅ DESPUÉS — todos los parámetros se conservan siempre
    <HamburgerAlumno
      nombre={nombre}
      nombreCompleto={nombreCompleto}
      numControl={numControl ?? ''}
      grupo={grupo ?? ''}
      params={{
        ...Object.fromEntries(
          Object.entries(params).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])
        ),
        especialidad: especialidad ?? '',
        aula: aula ?? '',
        nombre: nombre,
        apellido_paterno: apellido_paterno,
        apellido_materno: apellido_materno,
        numControl: numControl ?? '',
        grupo: grupo ?? '',
      }}
    >
      <ScrollView contentContainerStyle={styles.container}>

        {/* ══════════════════════════════════════════
            HERO CARD
            Layout: avatar izquierda + datos derecha
            heroLine     → barra de degradado arriba de la tarjeta
            heroCircle1/2 → círculos decorativos de fondo
            avatarStatus → punto verde "conectado"
            heroStats    → fila de grado/grupo/turno abajo
        ══════════════════════════════════════════ */}
        <View style={styles.heroCard}>
          {/* Línea degradada en la parte superior de la tarjeta */}
          <View style={styles.heroLine} />
          {/* Círculos decorativos semitransparentes de fondo */}
          <View style={styles.heroCircle1} />
          <View style={styles.heroCircle2} />

          {/* Fila superior: avatar + nombre + pills */}
          <View style={styles.heroTop}>
            <View style={styles.avatarWrap}>
                {/* Foto o Inicial */}
                {!fotoError ? (
                  <Image
                    source={{ uri: `https://proyectocbtis-production.up.railway.app/api/get_foto/${numControl}` }}
                    style={styles.avatarPhoto}
                    onError={() => setFotoError(true)}
                  />
                ) : (
                  <View style={styles.avatar}>
                    <Text style={styles.avatarLetter}>{inicial}</Text>
                  </View>
                )}

                {/* EL PUNTO VERDE: Se controla con el estado booleano */}
                {enLaEscuela && <View style={styles.avatarStatus} />}
              </View>

            <View style={styles.heroText}>
              <Text style={styles.heroTag}>👩‍🎓 Estudiante · CBTis 149</Text>
              <Text style={styles.heroName}>{nombreCompleto}</Text>
              <Text style={{ color: 'yellow', fontSize: 10 }}>
                Estado: {enLaEscuela ? "PRESENTE (1)" : "AUSENTE (0)"} | Recibido: {params.enLaEscuela}
            </Text>
              <View style={styles.pillsRow}>
                {/* Pill guinda para el grupo */}
                <View style={styles.pillGrupo}>
                  <Text style={styles.pillGrupoText}>Grupo {grupo}</Text>
                </View>
                {/* Pill gris para el número de control */}
                <View style={styles.pillCtrl}>
                  <Text style={styles.pillCtrlText}>No. {numControl}</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Línea separadora antes de las estadísticas */}
          <View style={styles.heroStatsDivider} />

          {/* Fila de datos rápidos: grado, grupo, turno */}
          <View style={styles.heroStats}>
            <View style={styles.hStat}>
              <Text style={styles.hStatNum}>{especialidad ?? '—'}</Text>
              <Text style={styles.hStatLabel}>Especialidad</Text>
            </View>
            <View style={styles.hStatSep} />
            <View style={styles.hStat}>
              <Text style={styles.hStatNum}>{grupo ?? '—'}</Text>
              <Text style={styles.hStatLabel}>Grupo</Text>
            </View>
            <View style={styles.hStatSep} />
            <View style={styles.hStat}>
              <Text style={styles.hStatNum}>{aula ?? 'Mat'}</Text>
              <Text style={styles.hStatLabel}>Aula</Text>
            </View>
          </View>
        </View>

        {/* ══════════════════════════════════════════
            SECCIÓN QR
            qrTopRow  → título izquierda + chip ACTIVO derecha
            qrOuter   → capa 1: degradado guinda→naranja→guinda
            qrMid     → capa 2: separador oscuro
            qrFrame   → capa 3: marco con 4 esquinas guinda
            qrWrapper → fondo blanco con imagen del QR real
            qrFooter  → tarjeta con nombre + número abajo
        ══════════════════════════════════════════ */}
        <View style={styles.qrSection}>

          {/* Fila: título izquierda, chip verde derecha */}
          <View style={styles.qrTopRow}>
            <Text style={styles.qrLabel}>Código de asistencia</Text>
            <View style={styles.qrChip}>
              <View style={styles.chipDot} />
              <Text style={styles.chipText}>ACTIVO</Text>
            </View>
          </View>

          {/* Capa 1 — degradado exterior */}
          <View style={styles.qrOuter}>
            {/* Capa 2 — separador oscuro */}
            <View style={styles.qrMid}>
              {/* Capa 3 — marco con esquinas */}
              <View style={styles.qrFrame}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />

                {/* Fondo blanco con imagen QR del servidor */}
               <View style={styles.qrWrapper}>
                        <Image
                          source={{ 
                            uri: `https://proyectocbtis-production.up.railway.app/api/get_qr/${numControl}/${aleatorio}`,
                            cache: 'reload' 
                          }}
                          style={styles.qrImage}
                          // Usamos el aleatorio en la key para que React sepa que DEBE redibujar
                          key={`${numControl}-${aleatorio}`} 
                          onLoadStart={() => console.log("Cargando QR...")}
                          onError={(e) => console.error("Error QR:", e.nativeEvent.error)}
                        />
                      </View>
              </View>
            </View>
          </View>

          {/* Tarjeta footer con nombre y número del alumno */}
          <View style={styles.qrFooter}>
            <View>
              <Text style={styles.qrFooterName}>{nombreCompleto}</Text>
              <Text style={styles.qrFooterSub}>No. Control · {numControl}</Text>
            </View>
            <Text style={styles.qrFooterIcon}>🎓</Text>
          </View>

        </View>
        {/* ══════════════════════════════════════════
            AVISOS DEL DÍA
            Sección nueva debajo del QR.
            Cada tarjeta tiene: acento de color izquierdo,
            icono con fondo, título del aviso y horario.
            Los colores cambian según el tipo de aviso:
              guinda  → importante/urgente
              azul    → eventos próximos
              verde   → confirmaciones
        ══════════════════════════════════════════ */}
        <View style={styles.noticesSection}>
          <Text style={styles.noticesTitle}>Avisos del día</Text>

          {/* Aviso importante — acento guinda */}
          <View style={[styles.noticeCard, styles.noticeRed]}>
            <View style={[styles.noticeAccent, { backgroundColor: '#9e2323' }]} />
            <View style={[styles.noticeIcon, { backgroundColor: 'rgba(158,35,35,0.12)' }]}>
              <Text style={styles.noticeEmoji}>📢</Text>
            </View>
            <View style={styles.noticeBody}>
              <Text style={[styles.noticeLabel, { color: '#9e2323' }]}>Importante</Text>
              <Text style={styles.noticeText}>Examen parcial de Matemáticas</Text>
              <Text style={styles.noticeTime}>Hoy · Aula 12 · 9:00 am</Text>
            </View>
          </View>

          {/* Evento próximo — acento azul */}
          <View style={[styles.noticeCard, styles.noticeBlue]}>
            <View style={[styles.noticeAccent, { backgroundColor: '#2c3e50' }]} />
            <View style={[styles.noticeIcon, { backgroundColor: 'rgba(44,62,80,0.2)' }]}>
              <Text style={styles.noticeEmoji}>📅</Text>
            </View>
            <View style={styles.noticeBody}>
              <Text style={[styles.noticeLabel, { color: '#5b8db8' }]}>Próximo evento</Text>
              <Text style={styles.noticeText}>Semana cultural CBTis 149</Text>
              <Text style={styles.noticeTime}>Lun 28 Abr · Todo el día</Text>
            </View>
          </View>

          {/* Confirmación asistencia — acento verde */}
          <View style={[styles.noticeCard, styles.noticeGreen]}>
            <View style={[styles.noticeAccent, { backgroundColor: '#1a6b3c' }]} />
            <View style={[styles.noticeIcon, { backgroundColor: 'rgba(26,107,60,0.15)' }]}>
              <Text style={styles.noticeEmoji}>✅</Text>
            </View>
            <View style={styles.noticeBody}>
              <Text style={[styles.noticeLabel, { color: '#4caf7d' }]}>Asistencia</Text>
              <Text style={styles.noticeText}>Tu asistencia de hoy fue registrada</Text>
              <Text style={styles.noticeTime}>Hoy · 7:05 am</Text>
            </View>
          </View>

        </View>

        {/* ══════════════════════════════════════════
            CERRAR SESIÓN
            Discreto con solo borde para no competir
            con el QR. Lleva al index igual que antes.
        ══════════════════════════════════════════ */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => router.replace('/')}
        >
          <Text style={styles.logoutText}>CERRAR SESIÓN</Text>
        </TouchableOpacity>

      </ScrollView>
    </HamburgerAlumno>
  );
}

// ============================================================
// BLOQUE 7: ESTILOS
// ============================================================
const styles = StyleSheet.create({

  // Fondo general del ScrollView
  container: {
    flexGrow: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    paddingBottom: 60,
    paddingHorizontal: 18,
    paddingTop: 18,
  },

  // ── Hero card ──
  // Fondo con degradado rojizo, bordes redondeados grandes
  heroCard: {
    width: '100%',
    backgroundColor: '#110808',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#2a1515',
    marginBottom: 16,
    position: 'relative',
    overflow: 'hidden',
  },
  // Línea de degradado guinda→rojo→guinda en la parte superior
  heroLine: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 2,
    backgroundColor: '#9e2323',
  },
  // Círculo decorativo grande esquina superior derecha
  heroCircle1: {
    position: 'absolute',
    top: -50, right: -50,
    width: 150, height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(158,35,35,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(158,35,35,0.08)',
  },
  // Círculo decorativo pequeño esquina inferior izquierda
  heroCircle2: {
    position: 'absolute',
    bottom: -30, left: -20,
    width: 90, height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(158,35,35,0.04)',
  },
  // Fila superior del hero
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 0,
  },
  avatarWrap: { position: 'relative', overflow: "visible", zIndex: 10,},
  // Avatar circular guinda con sombra de luz
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#9e2323',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(196,48,48,0.5)',
  },
  avatarLetter: {
    fontSize: 24,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
  },
  // Punto verde de "activo" en la esquina del avatar
  avatarStatus: {
  position: 'absolute',
  bottom: 2, 
  right: 2,
  width: 16, 
  height: 16,
  borderRadius: 8,
  backgroundColor: '#4caf7d',
  borderWidth: 3,
  borderColor: '#110808', // Que coincida con el fondo de la heroCard
  zIndex: 999, // <--- Obliga a que esté por encima de la foto
  elevation: 5, // Para Android
},
  heroText: { flex: 1 },
  heroTag: {
    fontSize: 8,
    letterSpacing: 2,
    color: '#9e2323',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  heroName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
    lineHeight: 20,
    marginBottom: 10,
  },
  pillsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  pillGrupo: {
    backgroundColor: 'rgba(158,35,35,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(158,35,35,0.4)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pillGrupoText: { color: '#ff6666', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  pillCtrl: {
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#1e1e1e',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pillCtrlText: { color: '#555', fontSize: 9, letterSpacing: 1 },

  // Línea separadora entre nombre y stats
  heroStatsDivider: {
    width: '100%',
    height: 1,
    backgroundColor: '#1a1a1a',
    marginVertical: 14,
  },
  // Fila de estadísticas: grado, grupo, turno
  heroStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  hStat: { flex: 1, alignItems: 'center' },
  hStatNum: {
    fontSize: 18,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
  },
  hStatLabel: {
    fontSize: 8,
    letterSpacing: 2,
    color: '#555',
    textTransform: 'uppercase',
    marginTop: 3,
  },
  // Separador vertical entre stats
  hStatSep: {
    width: 1,
    height: 30,
    backgroundColor: '#1a1a1a',
  },

  // ── Sección QR ──
  qrSection: {
    alignItems: 'center',
    width: '100%',
    gap: 14,
    marginBottom: 16,
  },
  // Fila: título izquierda, chip derecha
  qrTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  qrLabel: {
    fontSize: 9,
    letterSpacing: 3,
    color: '#555',
    textTransform: 'uppercase',
  },
  // Chip verde "ACTIVO"
  qrChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(76,175,61,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(76,175,61,0.3)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipDot: {
    width: 6, height: 6,
    borderRadius: 3,
    backgroundColor: '#4caf7d',
  },
  chipText: { color: '#4caf7d', fontSize: 8, fontWeight: '700', letterSpacing: 1 },

  // Capa 1 — borde degradado exterior
  qrOuter: {
    padding: 3,
    borderRadius: 26,
    borderWidth: 3,
    borderColor: '#9e2323',
  },
  // Capa 2 — separador oscuro
  qrMid: {
    backgroundColor: '#0a0a0a',
    borderRadius: 22,
    padding: 8,
  },
  // Capa 3 — marco interior con esquinas
  qrFrame: {
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 14,
    position: 'relative',
  },
  // Esquinas decorativas guinda
  corner: { position: 'absolute', width: 18, height: 18 },
  cornerTL: { top: 7, left: 7, borderTopWidth: 2, borderLeftWidth: 2, borderColor: '#9e2323', borderTopLeftRadius: 3 },
  cornerTR: { top: 7, right: 7, borderTopWidth: 2, borderRightWidth: 2, borderColor: '#9e2323', borderTopRightRadius: 3 },
  cornerBL: { bottom: 7, left: 7, borderBottomWidth: 2, borderLeftWidth: 2, borderColor: '#9e2323', borderBottomLeftRadius: 3 },
  cornerBR: { bottom: 7, right: 7, borderBottomWidth: 2, borderRightWidth: 2, borderColor: '#9e2323', borderBottomRightRadius: 3 },

  // Fondo blanco con imagen del QR
  qrWrapper: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 10,
  },
  qrImage: { width: 220, height: 220 },

  // Tarjeta footer debajo del QR
  qrFooter: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qrFooterName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ccc',
    fontStyle: 'italic',
    marginBottom: 3,
  },
  qrFooterSub: {
    fontSize: 9,
    letterSpacing: 2,
    color: '#444',
    textTransform: 'uppercase',
  },
  qrFooterIcon: { fontSize: 22 },

  // Cerrar sesión discreto
  logoutButton: {
    width: '100%',
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 10,
    alignItems: 'center',
  },
  logoutText: {
    color: '#333',
    fontSize: 10,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  // ── Sección de avisos ──
noticesSection: {
  width: '100%',
  gap: 10,
  marginBottom: 4,
},
// Título de la sección
noticesTitle: {
  fontSize: 9,
  letterSpacing: 3,
  color: '#555',
  textTransform: 'uppercase',
  marginBottom: 4,
},
// Tarjeta base de cada aviso
noticeCard: {
  width: '100%',
  backgroundColor: '#111',
  borderRadius: 12,
  padding: 14,
  borderWidth: 1,
  borderColor: '#1a1a1a',
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: 12,
  position: 'relative',
  overflow: 'hidden',
},
// Barra de color izquierda según tipo de aviso
noticeAccent: {
  position: 'absolute',
  top: 0, left: 0, bottom: 0,
  width: 3,
  borderTopLeftRadius: 12,
  borderBottomLeftRadius: 12,
},
// Icono con fondo coloreado
noticeIcon: {
  width: 36,
  height: 36,
  borderRadius: 10,
  justifyContent: 'center',
  alignItems: 'center',
  flexShrink: 0,
},
noticeEmoji: { fontSize: 16 },
noticeBody: { flex: 1 },
// Label pequeño de tipo (Importante, Evento, etc.)
noticeLabel: {
  fontSize: 8,
  letterSpacing: 2,
  textTransform: 'uppercase',
  marginBottom: 3,
},
// Texto principal del aviso
noticeText: {
  fontSize: 12,
  color: '#ccc',
  fontWeight: '600',
  marginBottom: 4,
},
// Hora/fecha del aviso
noticeTime: {
  fontSize: 9,
  color: '#444',
  letterSpacing: 1,
},
noticeRed: {},
noticeBlue: {},
noticeGreen: {},

// Foto circular de perfil
avatarPhoto: {
  width: 62,
  height: 62,
  borderRadius: 31,
  borderWidth: 2,
  borderColor: 'rgba(196,48,48,0.5)',
},

});
