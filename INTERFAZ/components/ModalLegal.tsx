import React from 'react';
import { Modal, View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export const ModalLegal = ({ visible, onClose }: Props) => {
  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Avisos Legales</Text>
          
          <ScrollView style={styles.modalScroll}>
            <Text style={styles.modalText}>
  <Text style={{fontWeight: 'bold', color: '#fff'}}>TÉRMINOS Y CONDICIONES{"\n\n"}</Text>
  
  1. <Text style={{fontWeight: 'bold', color: '#fff'}}>OBJETIVO:</Text> La presente aplicación tiene como fin facilitar la consulta de boletas y el registro de asistencia para la comunidad del CBTis 149.{"\n\n"}
  
  2. <Text style={{fontWeight: 'bold', color: '#fff'}}>USO DE CUENTA:</Text> El acceso es personal e intransferible. El usuario es responsable del resguardo de su número de control y contraseña.{"\n\n"}
  
  3. <Text style={{fontWeight: 'bold', color: '#fff'}}>NOTIFICACIONES:</Text> Al aceptar, el usuario autoriza el envío de notificaciones push relacionadas con avisos escolares y actualizaciones de calificaciones.{"\n\n"}

  <Text style={{fontWeight: 'bold', color: '#fff'}}>AVISO DE PRIVACIDAD{"\n\n"}</Text>
  
  4. <Text style={{fontWeight: 'bold', color: '#fff'}}>DATOS RECAUDADOS:</Text> El sistema utiliza datos académicos (nombre, grupo, especialidad) provenientes de la base de datos institucional únicamente para fines de consulta.{"\n\n"}
  
  5. <Text style={{fontWeight: 'bold', color: '#fff'}}>PROTECCIÓN:</Text> Sus datos no serán compartidos con terceros ajenos a la institución. La seguridad de la información almacenada en Railway sigue protocolos de cifrado estándar.{"\n\n"}
  
  6. <Text style={{fontWeight: 'bold', color: '#fff'}}>CONTACTO:</Text> Para aclaraciones sobre sus datos, favor de acudir al departamento de Servicios Escolares del plantel.
</Text>
          </ScrollView>
          
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>HE LEÍDO Y ENTIENDO</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', padding: 25 },
  modalContent: { backgroundColor: '#111', borderRadius: 15, padding: 20, maxHeight: '80%', borderWidth: 1, borderColor: '#222' },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  modalScroll: { marginBottom: 15 },
  modalText: { color: '#aaa', fontSize: 14, lineHeight: 22 },
  closeButton: { backgroundColor: '#9e2323', height: 45, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  closeButtonText: { color: '#fff', fontWeight: 'bold' }
});