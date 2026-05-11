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
              {/* Pega aquí todo tu texto legal */}
              TÉRMINOS Y CONDICIONES Y AVISO DE PRIVACIDAD {"\n\n"}
              1. USO DE LA APLICACIÓN: Esta aplicación es para uso exclusivo del CBTis 149. {"\n\n"}
              2. PROTECCIÓN DE DATOS: Sus datos personales son tratados con confidencialidad para fines académicos. {"\n\n"}
              3. SEGURIDAD: El usuario es responsable de su contraseña. {"\n\n"}
              4. NOTIFICACIONES: Autoriza el envío de notificaciones push relacionadas con su actividad escolar.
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